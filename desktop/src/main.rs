#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod quest_file;
mod rules;
mod store;

use quest_file::NewQuest;
use serde::{Deserialize, Serialize};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::{Mutex, MutexGuard},
};
use store::{text, Board, Import, Reward, Store};
use tauri::{State, WebviewUrl, WebviewWindowBuilder};

/// `settings.json`, next to the database. Change it in any editor, then restart.
#[derive(Serialize, Deserialize)]
struct Settings {
    /// New `.md` files here become quests. AI agents write to this folder.
    quest_files_folder: PathBuf,
}

struct App {
    store: Mutex<Store>,
    settings: Settings,
}

impl App {
    fn store(&self) -> MutexGuard<'_, Store> {
        self.store.lock().unwrap_or_else(|broken| broken.into_inner())
    }
}

type Answer<T> = Result<T, String>;

#[tauri::command]
fn board(app: State<App>) -> Answer<Board> {
    app.store().board().map_err(text)
}

#[tauri::command]
fn start(app: State<App>, name: String) -> Answer<()> {
    app.store().start(&name)
}

#[tauri::command]
fn add_quest(app: State<App>, quest: NewQuest) -> Answer<()> {
    app.store().add(quest)
}

#[tauri::command]
fn finish(app: State<App>, id: String) -> Answer<Reward> {
    app.store().finish(&id)
}

#[tauri::command]
fn undo(app: State<App>, id: String) -> Answer<()> {
    app.store().undo(&id)
}

#[tauri::command]
fn put_away(app: State<App>, id: String, away: bool) -> Answer<()> {
    app.store().put_away(&id, away).map_err(text)
}

#[tauri::command]
fn import_text(app: State<App>, file: String, contents: String) -> Answer<Import> {
    app.store().import(&file, &contents)
}

/// Reads every quest file in the folder. Quests taken before are skipped, so this is safe to run often.
#[tauri::command]
fn check_folder(app: State<App>) -> Answer<Import> {
    import_folder(&mut app.store(), &app.settings.quest_files_folder)
}

fn import_folder(store: &mut Store, folder: &Path) -> Answer<Import> {
    let Ok(entries) = fs::read_dir(folder) else {
        return Err(format!("Can't open the quest folder: {}", folder.display()));
    };
    let mut files: Vec<PathBuf> =
        entries.flatten().map(|e| e.path()).filter(|p| p.is_file() && p.extension().is_some_and(|x| x.eq_ignore_ascii_case("md"))).collect();
    files.sort();
    let mut all = Import::default();
    for file in files {
        let name = file.file_name().unwrap_or_default().to_string_lossy().into_owned();
        match fs::read_to_string(&file) {
            Ok(contents) => {
                let one = store.import(&name, &contents)?;
                all.added += one.added;
                all.already_here += one.already_here;
                all.problems.extend(one.problems.into_iter().map(|p| format!("{name}: {p}")));
            }
            Err(e) => all.problems.push(format!("{name}: {e}")),
        }
    }
    Ok(all)
}

#[tauri::command]
fn instructions(app: State<App>) -> String {
    include_str!("instructions.md").replace("{folder}", &app.settings.quest_files_folder.display().to_string())
}

#[tauri::command]
fn open_folder(app: State<App>) -> Answer<()> {
    std::process::Command::new("explorer").arg(&app.settings.quest_files_folder).spawn().map(drop).map_err(text)
}

/// `%APPDATA%\Quests`, away from the code, so quests can't end up on GitHub.
/// `QUESTS_DATA_FOLDER` points somewhere else, for tests.
fn data_folder() -> PathBuf {
    std::env::var_os("QUESTS_DATA_FOLDER").map(PathBuf::from).unwrap_or_else(|| dirs::config_dir().expect("no AppData folder").join("Quests"))
}

fn load_settings(data: &Path) -> Answer<Settings> {
    let file = data.join("settings.json");
    if file.exists() {
        let contents = fs::read_to_string(&file).map_err(text)?;
        return serde_json::from_str(contents.trim_start_matches('\u{feff}')).map_err(|e| format!("{} isn't valid: {e}", file.display()));
    }
    let settings = Settings { quest_files_folder: dirs::document_dir().unwrap_or_else(|| data.to_path_buf()).join("Quests") };
    fs::write(&file, serde_json::to_string_pretty(&settings).map_err(text)?).map_err(text)?;
    Ok(settings)
}

fn open_app() -> Answer<App> {
    let data = data_folder();
    fs::create_dir_all(&data).map_err(text)?;
    let settings = load_settings(&data)?;
    fs::create_dir_all(&settings.quest_files_folder).map_err(text)?;
    let store = Store::open(&data.join("quests.db")).map_err(text)?;
    Ok(App { store: Mutex::new(store), settings })
}

/// A plain Windows message box, because there is no window or console yet.
fn show_problem(message: &str) {
    #[link(name = "user32")]
    extern "system" {
        fn MessageBoxW(window: *const u8, text: *const u16, title: *const u16, kind: u32) -> i32;
    }
    eprintln!("{message}");
    if off_screen() {
        return;
    }
    const ERROR_ICON: u32 = 0x10;
    let wide = |s: &str| s.encode_utf16().chain([0]).collect::<Vec<u16>>();
    let (text, title) = (wide(message), wide("Quests"));
    unsafe { MessageBoxW(std::ptr::null(), text.as_ptr(), title.as_ptr(), ERROR_ICON) };
}

/// For tests: `QUESTS_OFF_SCREEN` keeps the window away from whoever is using the PC.
fn off_screen() -> bool {
    std::env::var_os("QUESTS_OFF_SCREEN").is_some()
}

fn main() {
    let app = open_app().unwrap_or_else(|problem| {
        show_problem(&format!("Quests can't open.\n\n{problem}"));
        std::process::exit(1);
    });
    tauri::Builder::default()
        .manage(app)
        .invoke_handler(tauri::generate_handler![
            board, start, add_quest, finish, undo, put_away, import_text, check_folder, instructions, open_folder
        ])
        .setup(|app| {
            let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("Quests")
                .inner_size(1080.0, 760.0)
                .min_inner_size(560.0, 480.0);
            let window = if off_screen() {
                window.position(-4000.0, 0.0).focused(false).skip_taskbar(true)
            } else {
                window.center()
            };
            window.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Quests could not start");
}
