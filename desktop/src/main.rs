#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod quest_file;
mod rules;
mod store;

use quest_file::{Changes, NewQuest};
use serde::{Deserialize, Serialize};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::{Mutex, MutexGuard},
};
use store::{text, Board, Choice, Import, Reward, Store};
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

const USUAL_SIZE: (f64, f64) = (1080.0, 760.0);

#[tauri::command]
fn board(app: State<App>) -> Answer<Board> {
    app.store().board().map_err(text)
}

#[tauri::command]
fn start(app: State<App>, name: String) -> Answer<()> {
    app.store().start(&name)
}

#[tauri::command]
fn add_quest(app: State<App>, quest: NewQuest) -> Answer<String> {
    app.store().add(quest)
}

#[tauri::command]
fn edit_quest(app: State<App>, id: String, changes: Changes) -> Answer<()> {
    app.store().edit(&id, changes)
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
fn plan_today(app: State<App>, id: String, choice: Option<Choice>) -> Answer<()> {
    app.store().plan_today(&id, choice)
}

#[tauri::command]
fn keep(app: State<App>, key: String, value: Option<String>) -> Answer<()> {
    app.store().keep(&key, value.as_deref()).map_err(text)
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
    if off_screen().is_some() {
        return;
    }
    const ERROR_ICON: u32 = 0x10;
    let wide = |s: &str| s.encode_utf16().chain([0]).collect::<Vec<u16>>();
    let (text, title) = (wide(message), wide("Quests"));
    unsafe { MessageBoxW(std::ptr::null(), text.as_ptr(), title.as_ptr(), ERROR_ICON) };
}

/// For tests: `QUESTS_OFF_SCREEN=958x1048` keeps a window of that size away from whoever is using the PC.
/// Anything else, such as `1`, means the usual size.
fn off_screen() -> Option<(f64, f64)> {
    let size = std::env::var("QUESTS_OFF_SCREEN").ok()?;
    Some(size.split_once('x').and_then(|(w, h)| Some((w.parse().ok()?, h.parse().ok()?))).unwrap_or(USUAL_SIZE))
}

/// Shows the window far to the left, as a dialog, because tiling window managers such as komorebi would pull a normal one back onto the screen.
/// Tauri's own `show` would put the normal style back.
fn show_untiled(window: *mut std::ffi::c_void) {
    #[link(name = "user32")]
    extern "system" {
        fn GetWindowLongPtrW(window: *mut std::ffi::c_void, index: i32) -> isize;
        fn SetWindowLongPtrW(window: *mut std::ffi::c_void, index: i32, value: isize) -> isize;
        fn SetWindowPos(window: *mut std::ffi::c_void, after: isize, x: i32, y: i32, width: i32, height: i32, how: u32) -> i32;
    }
    const EXTENDED_STYLE: i32 = -20;
    const DIALOG_FRAME: isize = 0x1;
    const TOOL_WINDOW: isize = 0x80;
    const SHOW_SAME_SIZE_ORDER_AND_FOCUS: u32 = 0x40 | 0x1 | 0x4 | 0x10;
    unsafe {
        let style = GetWindowLongPtrW(window, EXTENDED_STYLE);
        SetWindowLongPtrW(window, EXTENDED_STYLE, style | DIALOG_FRAME | TOOL_WINDOW);
        SetWindowPos(window, 0, -4000, 0, 0, 0, SHOW_SAME_SIZE_ORDER_AND_FOCUS);
    }
}

fn main() {
    let app = open_app().unwrap_or_else(|problem| {
        show_problem(&format!("Quests can't open.\n\n{problem}"));
        std::process::exit(1);
    });
    tauri::Builder::default()
        .manage(app)
        .invoke_handler(tauri::generate_handler![
            board, start, add_quest, edit_quest, finish, undo, put_away, plan_today, keep, import_text, check_folder,
            instructions, open_folder
        ])
        .setup(|app| {
            let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("Quests")
                .inner_size(USUAL_SIZE.0, USUAL_SIZE.1)
                .min_inner_size(560.0, 480.0);
            if let Some((width, height)) = off_screen() {
                let window = window.inner_size(width, height).focused(false).skip_taskbar(true).visible(false).build()?;
                show_untiled(window.hwnd()?.0);
            } else {
                window.center().build()?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Quests could not start");
}
