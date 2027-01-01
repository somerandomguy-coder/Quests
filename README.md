# Quests

A mission board for a Windows PC. Any AI that knows your plans can write your quests: it saves a Markdown file in a folder, and the quests appear on the board by themselves.

![Today: the quest to do now in the middle, what's up next on the left, what you won on the right](docs/screenshots/today.webp)

## What it does

- **One board for every plan.** Your roadmaps stay where they are. Each week an AI turns them into one file of quests.
- **A short list.** The mission holds at most 1 hard, 3 medium and 5 easy quests. Whatever is due comes first, then the most important. The rest waits under Later.
- **Quests are cards.** Easy is bronze, medium is silver and hard is gold. Finish one and you win its card.
- **Six ways to look at them.** Today, an Eisenhower matrix, tiers, a roadmap, all quests with sorting and groups, and your hero.
- **Your hero grows with you.** XP brings levels, and levels bring things to wear, titles and a story. What exactly is a surprise.
- **Music.** Tavern, medieval and adventure tracks, shuffled when you open Quests. Turn it off and it stays off.
- **No streaks.** Missing a day costs nothing.
- **Nothing is deleted.** Finishing can be undone, and quests you don't want can be put away and brought back.

![Tiers: quests in five rows, from Legendary to Common](docs/screenshots/tiers.webp)

![Roadmap: finished quests draw the land, and the next ones wait at the end of each road](docs/screenshots/roadmap.webp)

## Install

You need Windows 11 and [Rust](https://rustup.rs) with Visual Studio's C++ tools.

```powershell
git clone https://github.com/somerandomguy-coder/Quests.git
powershell -ExecutionPolicy Bypass -File Quests\desktop\install.ps1
```

This builds the app and puts a **Quests** shortcut on your Desktop. Run it again after changing the code.

## Get quests from an AI

1. In the app, choose **Ask an AI**, then **Copy the instructions**.
2. Paste them into a chat that knows your plans.
3. If that AI can save files, you're done. If not, paste its answer back into the app.

The app looks in the folder when it opens, when you return to it, and once a minute. Each quest is taken from a file once, so editing or reading a file again never makes copies. The full format is in [`instructions.md`](desktop/src/instructions.md).

## Your data

Everything stays on your PC, in `%APPDATA%\Quests`:

| File | What it is |
|---|---|
| `quests.db` | Your quests and level (SQLite). Copy it to make a backup |
| `settings.json` | `quest_files_folder`: where the app looks for quest files. Restart after changing it |

To bring your quests over from the Python version, copy its `src/database.db` to `%APPDATA%\Quests\quests.db` before the first start.

## How it's built

Rust and [Tauri 2](https://tauri.app), with plain HTML, CSS and JavaScript in the window. No framework and no web server.

| File in `desktop/` | Job |
|---|---|
| `src/rules.rs` | Which quest comes first, and what it's worth |
| `src/quest_file.rs` | Reads quest files |
| `src/store.rs` | The database |
| `src/main.rs` | The window, the settings and the quest folder |
| `ui/` | What you see. `js/app.js` is the start, and `js/foil.js` draws the metal with WebGL |

Run the tests with `cargo test` in `desktop/`. Diagrams are in [`docs/diagrams`](docs/diagrams/README.md).

Playing for the surprises? Then don't read `legend`, `scenes`, `hero` and `wardrobe` in `ui/js/`.

For tests, `QUESTS_DATA_FOLDER` uses another data folder and `QUESTS_OFF_SCREEN=958x1048` opens a window of that size out of sight, also with a tiling window manager.

## The Python version

The first version was written in Python with GTK4 for Linux. It's still here in `app.py` and `src/`, with [its own guide](docs/python-version.md).

## License

MIT for the code. The [pictures](desktop/ui/art/CREDITS.md), the [music](desktop/ui/music/CREDITS.md) and the [font](desktop/ui/fonts/Brygada1918-OFL.txt) have their own open licences.
