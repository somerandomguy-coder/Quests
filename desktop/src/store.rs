//! The quest database: one SQLite file. Tables keep the Python version's names,
//! so an old `database.db` can be opened and upgraded.

use crate::{
    quest_file::{usual_reward, Changes, NewQuest},
    rules,
};
use chrono::{Local, NaiveDate};
use rusqlite::{params, Connection, OptionalExtension, Result, Row};
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, path::Path};

const TABLES: &str = "
CREATE TABLE IF NOT EXISTS player(
    player_id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL CHECK(length(trim(name)) > 0),
    character_class TEXT NOT NULL DEFAULT 'Peasant',
    level INTEGER NOT NULL DEFAULT 1 CHECK(level >= 1),
    xp INTEGER NOT NULL DEFAULT 0 CHECK(xp >= 0),
    xp_full INTEGER NOT NULL DEFAULT 100 CHECK(xp_full > 0),
    join_date TEXT NOT NULL,
    saved_timestamp TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS task(
    task_id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL CHECK(length(trim(name)) > 0),
    difficulty INTEGER NOT NULL CHECK(difficulty IN (1, 2, 3)),
    important_level INTEGER NOT NULL DEFAULT 50 CHECK(important_level BETWEEN 0 AND 100),
    description TEXT NOT NULL DEFAULT '',
    reward_xp INTEGER NOT NULL CHECK(reward_xp > 0),
    deadline TEXT,
    is_finished INTEGER NOT NULL DEFAULT 0 CHECK(is_finished IN (0, 1)),
    tags TEXT NOT NULL DEFAULT '',
    completed_at TEXT,
    created_at TEXT NOT NULL,
    player_id TEXT NOT NULL REFERENCES player(player_id) ON DELETE CASCADE
);
-- Quests already taken from a file, so reading it again adds nothing twice.
CREATE TABLE IF NOT EXISTS taken(
    file TEXT NOT NULL,
    quest TEXT NOT NULL,
    PRIMARY KEY(file, quest)
);
-- Choices on screen that outlive a restart, such as the title you wear.
CREATE TABLE IF NOT EXISTS kept(
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
);";

/// What you decided about a quest for today. Tomorrow it no longer counts.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Choice {
    In,
    Out,
}

#[derive(Debug, Clone, Default, Serialize)]
pub struct Quest {
    pub id: String,
    pub name: String,
    pub description: String,
    pub difficulty: i64,
    pub importance: i64,
    /// What finishing pays if it's done now, or what it paid.
    pub reward_xp: i64,
    pub deadline: Option<String>,
    pub days_left: Option<i64>,
    pub urgency: i64,
    pub tags: Vec<String>,
    pub created_at: String,
    pub finished_on: Option<String>,
    /// With the time, so quests finished on one day keep their order. Older quests only have the day.
    pub finished_at: Option<String>,
    pub can_undo: bool,
    pub today: Option<Choice>,
}

#[derive(Debug, Serialize)]
pub struct Player {
    pub name: String,
    pub class: String,
    pub level: i64,
    pub xp: i64,
    pub xp_full: i64,
}

#[derive(Debug, Default, Serialize)]
pub struct Finished {
    pub easy: i64,
    pub medium: i64,
    pub hard: i64,
    pub today: i64,
}

/// Everything finished in one group, which is a quest's first tag. It never shrinks when you take a break.
#[derive(Debug, PartialEq, Serialize)]
pub struct Skill {
    pub group: String,
    pub finished: i64,
    pub xp: i64,
}

#[derive(Debug, Serialize)]
pub struct Board {
    pub player: Option<Player>,
    pub mission: Vec<Quest>,
    pub later: Vec<Quest>,
    pub done: Vec<Quest>,
    pub put_away: Vec<Quest>,
    pub finished: Finished,
    pub skills: Vec<Skill>,
    pub kept: BTreeMap<String, String>,
}

#[derive(Debug, Serialize)]
pub struct Reward {
    pub xp: i64,
    pub level: i64,
    pub levelled_up: bool,
}

#[derive(Debug, Default, Serialize)]
pub struct Import {
    pub added: usize,
    pub already_here: usize,
    pub problems: Vec<String>,
}

pub struct Store(Connection);

impl Store {
    pub fn open(file: &Path) -> Result<Self> {
        Self::prepare(Connection::open(file)?)
    }

    fn prepare(db: Connection) -> Result<Self> {
        db.execute_batch(TABLES)?;
        // An old database, or one from before these columns, gets them here.
        for (column, kind) in [("xp_gained", "INTEGER"), ("put_away_at", "TEXT"), ("finished_at", "TEXT"), ("planned", "TEXT")] {
            if !db.prepare("SELECT 1 FROM pragma_table_info('task') WHERE name = ?1")?.exists([column])? {
                db.execute_batch(&format!("ALTER TABLE task ADD COLUMN {column} {kind};"))?;
            }
        }
        db.execute_batch("PRAGMA foreign_keys = ON; PRAGMA user_version = 5;")?;
        Ok(Self(db))
    }

    fn player_row(&self) -> Result<Option<(String, Player)>> {
        self.0
            .query_row("SELECT player_id, name, character_class, level, xp FROM player ORDER BY saved_timestamp DESC LIMIT 1", [], |r| {
                let level = r.get(3)?;
                Ok((r.get(0)?, Player { name: r.get(1)?, class: r.get(2)?, level, xp: r.get(4)?, xp_full: rules::xp_for_level(level) }))
            })
            .optional()
    }

    fn player_id(&self) -> std::result::Result<String, String> {
        self.player_row().map_err(text)?.map(|(id, _)| id).ok_or_else(|| "Write your name first.".into())
    }

    pub fn start(&self, name: &str) -> std::result::Result<(), String> {
        let name = name.trim();
        if name.is_empty() {
            return Err("Write your name first.".into());
        }
        if self.player_row().map_err(text)?.is_some() {
            return Ok(());
        }
        let now = Local::now().naive_local();
        self.0
            .execute(
                "INSERT INTO player(player_id, name, join_date, saved_timestamp) VALUES (?1, ?2, ?3, ?4)",
                params![uuid::Uuid::new_v4().to_string(), name, now.date().to_string(), stamp()],
            )
            .map(drop)
            .map_err(text)
    }

    pub fn board(&self) -> Result<Board> {
        let finished = self.0.query_row(
            "SELECT COALESCE(SUM(difficulty = 1), 0), COALESCE(SUM(difficulty = 2), 0), COALESCE(SUM(difficulty = 3), 0),
                    COALESCE(SUM(completed_at = ?1), 0) FROM task WHERE is_finished = 1",
            [today().to_string()],
            |r| Ok(Finished { easy: r.get(0)?, medium: r.get(1)?, hard: r.get(2)?, today: r.get(3)? }),
        )?;
        let pays_now = |mut q: Quest| {
            q.reward_xp = rules::reward(q.reward_xp, q.difficulty, finished.today);
            q
        };
        let mut open: Vec<Quest> = self.quests("is_finished = 0 AND put_away_at IS NULL")?.into_iter().map(pays_now).collect();
        rules::sort(&mut open);
        let (mission, later) = rules::mission(open);
        let put_away = self.quests("is_finished = 0 AND put_away_at IS NOT NULL ORDER BY put_away_at DESC, created_at DESC")?;
        let done = self.quests("is_finished = 1 ORDER BY completed_at DESC, finished_at DESC, created_at DESC")?;
        Ok(Board {
            player: self.player_row()?.map(|(_, p)| p),
            mission,
            later,
            skills: skills(&done),
            kept: self.0.prepare("SELECT key, value FROM kept")?.query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?.collect::<Result<_>>()?,
            done,
            put_away: put_away.into_iter().map(pays_now).collect(),
            finished,
        })
    }

    fn quests(&self, which: &str) -> Result<Vec<Quest>> {
        let sql = format!(
            "SELECT task_id, name, description, difficulty, important_level, COALESCE(xp_gained, reward_xp), deadline, tags, created_at,
                    completed_at, xp_gained IS NOT NULL, finished_at, planned FROM task WHERE {which}"
        );
        self.0.prepare(&sql)?.query_map([], quest)?.collect()
    }

    /// Returns the new quest's id.
    pub fn add(&self, new: NewQuest) -> std::result::Result<String, String> {
        let new = new.check()?;
        let reward = new.reward_xp.unwrap_or(usual_reward(new.difficulty));
        let id = uuid::Uuid::new_v4().to_string();
        self.0
            .execute(
                "INSERT INTO task(task_id, name, description, difficulty, important_level, reward_xp, deadline, tags, created_at, player_id)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
                params![
                    id, new.name, new.description.trim(), new.difficulty, new.importance,
                    reward, new.deadline, new.tags.join(","), stamp(), self.player_id()?
                ],
            )
            .map_err(text)?;
        Ok(id)
    }

    /// Changes an unfinished quest, with the same checks as a new one. A new difficulty brings its usual reward.
    pub fn edit(&self, id: &str, changes: Changes) -> std::result::Result<(), String> {
        let old = self.0.query_row(
            "SELECT name, description, difficulty, important_level, deadline, tags, reward_xp FROM task WHERE task_id = ?1 AND is_finished = 0",
            [id],
            |r| {
                let quest = NewQuest {
                    name: r.get(0)?,
                    description: r.get(1)?,
                    difficulty: r.get(2)?,
                    importance: r.get(3)?,
                    deadline: r.get(4)?,
                    tags: split(&r.get::<_, String>(5)?),
                    reward_xp: None,
                };
                Ok((quest, r.get::<_, i64>(6)?))
            },
        );
        let (old, reward) = old.optional().map_err(text)?.ok_or("That quest is already finished.")?;
        let same_size = changes.difficulty.is_none_or(|d| d == old.difficulty);
        let new = NewQuest {
            name: changes.name.unwrap_or(old.name),
            description: changes.description.unwrap_or(old.description),
            difficulty: changes.difficulty.unwrap_or(old.difficulty),
            importance: changes.importance.unwrap_or(old.importance),
            deadline: changes.deadline.unwrap_or(old.deadline),
            tags: changes.tags.unwrap_or(old.tags),
            reward_xp: None,
        }
        .check()?;
        let reward = if same_size { reward } else { usual_reward(new.difficulty) };
        self.0
            .execute(
                "UPDATE task SET name = ?2, description = ?3, difficulty = ?4, important_level = ?5, deadline = ?6, tags = ?7, reward_xp = ?8
                 WHERE task_id = ?1",
                params![id, new.name, new.description.trim(), new.difficulty, new.importance, new.deadline, new.tags.join(","), reward],
            )
            .map(drop)
            .map_err(text)
    }

    /// Adds the quests in a file. A quest is taken from the same file once, even after it's finished,
    /// and never added while one with the same name is open.
    pub fn import(&mut self, file: &str, contents: &str) -> std::result::Result<Import, String> {
        self.player_id()?;
        let (quests, problems) = crate::quest_file::read(contents);
        let mut result = Import { problems, ..Default::default() };
        self.0.execute_batch("BEGIN IMMEDIATE").map_err(text)?;
        let done = quests.into_iter().try_for_each(|new| {
            let key = new.name.to_lowercase();
            let first_time = self.0.execute("INSERT OR IGNORE INTO taken(file, quest) VALUES (?1, ?2)", [file, &key]).map_err(text)? == 1;
            let open = self.open_names().map_err(text)?.contains(&key);
            if first_time && !open {
                self.add(new)?;
                result.added += 1;
            } else {
                result.already_here += 1;
            }
            Ok::<_, String>(())
        });
        self.0.execute_batch(if done.is_ok() { "COMMIT" } else { "ROLLBACK" }).map_err(text)?;
        done.map(|()| result)
    }

    /// Lowercased here because SQLite only lowercases English letters.
    fn open_names(&self) -> Result<Vec<String>> {
        self.0.prepare("SELECT name FROM task WHERE is_finished = 0")?.query_map([], |r| Ok(r.get::<_, String>(0)?.to_lowercase()))?.collect()
    }

    pub fn finish(&mut self, id: &str) -> std::result::Result<Reward, String> {
        let (player_id, player) = self.player_row().map_err(text)?.ok_or("Write your name first.")?;
        let tx = self.0.transaction().map_err(text)?;
        let today = today().to_string();
        let (base, difficulty) = tx
            .query_row("SELECT reward_xp, difficulty FROM task WHERE task_id = ?1 AND is_finished = 0", [id], |r| Ok((r.get(0)?, r.get(1)?)))
            .optional()
            .map_err(text)?
            .ok_or("That quest is already finished.")?;
        let finished_today = tx.query_row("SELECT COUNT(*) FROM task WHERE completed_at = ?1", [&today], |r| r.get(0)).map_err(text)?;
        let gain = rules::reward(base, difficulty, finished_today);
        let (level, xp) = rules::add_xp(player.level, player.xp, gain);
        tx.execute(
            "UPDATE task SET is_finished = 1, completed_at = ?2, xp_gained = ?3, finished_at = ?4, put_away_at = NULL WHERE task_id = ?1",
            params![id, today, gain, stamp()],
        )
        .map_err(text)?;
        save_level(&tx, &player_id, level, xp).map_err(text)?;
        tx.commit().map_err(text)?;
        Ok(Reward { xp: gain, level, levelled_up: level > player.level })
    }

    pub fn undo(&mut self, id: &str) -> std::result::Result<(), String> {
        let (player_id, player) = self.player_row().map_err(text)?.ok_or("Write your name first.")?;
        let tx = self.0.transaction().map_err(text)?;
        let gained: i64 = tx
            .query_row("SELECT xp_gained FROM task WHERE task_id = ?1 AND is_finished = 1 AND xp_gained IS NOT NULL", [id], |r| r.get(0))
            .optional()
            .map_err(text)?
            .ok_or("That quest can't be undone.")?;
        let (level, xp) = rules::remove_xp(player.level, player.xp, gained);
        tx.execute("UPDATE task SET is_finished = 0, completed_at = NULL, xp_gained = NULL, finished_at = NULL WHERE task_id = ?1", [id]).map_err(text)?;
        save_level(&tx, &player_id, level, xp).map_err(text)?;
        tx.commit().map_err(text)
    }

    /// Off the board but never deleted.
    pub fn put_away(&self, id: &str, away: bool) -> Result<()> {
        let at = away.then(stamp);
        self.0.execute("UPDATE task SET put_away_at = ?2, planned = NULL WHERE task_id = ?1 AND is_finished = 0", params![id, at]).map(drop)
    }

    /// Takes a quest into today or leaves it for another day. Without a choice, the usual rules decide again.
    pub fn plan_today(&self, id: &str, choice: Option<Choice>) -> std::result::Result<(), String> {
        let planned = choice.map(|c| format!("{} {}", today(), if c == Choice::In { "in" } else { "out" }));
        let changed = self.0.execute("UPDATE task SET planned = ?2 WHERE task_id = ?1 AND is_finished = 0 AND put_away_at IS NULL", params![id, planned]);
        (changed.map_err(text)? == 1).then_some(()).ok_or_else(|| "That quest isn't open any more.".into())
    }

    /// Remembers one choice from the screen, or forgets it.
    pub fn keep(&self, key: &str, value: Option<&str>) -> Result<()> {
        match value {
            Some(value) => self.0.execute("INSERT INTO kept(key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [key, value]),
            None => self.0.execute("DELETE FROM kept WHERE key = ?1", [key]),
        }
        .map(drop)
    }
}

fn save_level(db: &Connection, player_id: &str, level: i64, xp: i64) -> Result<()> {
    db.execute(
        "UPDATE player SET level = ?2, xp = ?3, xp_full = ?4, saved_timestamp = ?5 WHERE player_id = ?1",
        params![player_id, level, xp, rules::xp_for_level(level), stamp()],
    )
    .map(drop)
}

fn skills(done: &[Quest]) -> Vec<Skill> {
    let mut skills: Vec<Skill> = Vec::new();
    for q in done {
        let group = q.tags.first().map_or("other", |t| t);
        match skills.iter_mut().find(|s| s.group == group) {
            Some(s) => (s.finished, s.xp) = (s.finished + 1, s.xp + q.reward_xp),
            None => skills.push(Skill { group: group.into(), finished: 1, xp: q.reward_xp }),
        }
    }
    skills.sort_by(|a, b| b.xp.cmp(&a.xp).then_with(|| a.group.cmp(&b.group)));
    skills
}

/// The database keeps tags in one comma-separated field.
fn split(tags: &str) -> Vec<String> {
    tags.split(',').filter(|t| !t.is_empty()).map(str::to_string).collect()
}

fn quest(r: &Row) -> Result<Quest> {
    let deadline: Option<String> = r.get(6)?;
    let days_left = deadline
        .as_deref()
        .and_then(|d| NaiveDate::parse_from_str(d, "%Y-%m-%d").ok())
        .map(|d| (d - today()).num_days());
    Ok(Quest {
        id: r.get(0)?,
        name: r.get(1)?,
        description: r.get(2)?,
        difficulty: r.get(3)?,
        importance: r.get(4)?,
        reward_xp: r.get(5)?,
        urgency: rules::urgency(days_left),
        deadline,
        days_left,
        tags: split(&r.get::<_, String>(7)?),
        created_at: r.get(8)?,
        finished_on: r.get(9)?,
        can_undo: r.get(10)?,
        finished_at: r.get(11)?,
        today: r.get::<_, Option<String>>(12)?.and_then(|p| match p.strip_prefix(&today().to_string())? {
            " in" => Some(Choice::In),
            " out" => Some(Choice::Out),
            _ => None,
        }),
    })
}

fn today() -> NaiveDate {
    Local::now().date_naive()
}

fn stamp() -> String {
    Local::now().naive_local().format("%Y-%m-%dT%H:%M:%S%.6f").to_string()
}

pub fn text(e: impl std::fmt::Display) -> String {
    e.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn store() -> Store {
        let s = Store::prepare(Connection::open_in_memory().unwrap()).unwrap();
        s.start("Nam").unwrap();
        s
    }

    const FILE: &str = "# QUEST: Học tiếng Trung\n- Difficulty: 2\n---\n# QUEST: Two Sum\n";

    #[test]
    fn the_same_file_adds_each_quest_once() {
        let mut s = store();
        assert_eq!(s.import("week-1.md", FILE).unwrap().added, 2);
        let id = s.board().unwrap().mission[0].id.clone();
        s.finish(&id).unwrap();
        let again = s.import("week-1.md", &format!("{FILE}---\n# QUEST: New one\n")).unwrap();
        assert_eq!((again.added, again.already_here), (1, 2), "a finished quest must not come back");
        let other = s.import("week-2.md", FILE).unwrap();
        assert_eq!(other.added, 1, "next week may repeat a finished quest, but not an open one");
    }

    #[test]
    fn finish_undo_and_put_away() {
        let mut s = store();
        s.import("a.md", FILE).unwrap();
        let id = s.board().unwrap().mission[0].id.clone();
        let reward = s.finish(&id).unwrap();
        assert_eq!((reward.xp, reward.levelled_up), (60, false));
        assert!(s.finish(&id).is_err(), "a double click must not pay twice");
        let b = s.board().unwrap();
        assert_eq!((b.finished.medium, b.finished.today, b.player.unwrap().xp), (1, 1, 60));

        s.undo(&id).unwrap();
        assert!(s.undo(&id).is_err());
        let b = s.board().unwrap();
        assert_eq!((b.mission.len(), b.finished.medium, b.player.unwrap().xp), (2, 0, 0));

        s.put_away(&id, true).unwrap();
        let b = s.board().unwrap();
        assert_eq!((b.mission.len(), b.put_away.len()), (1, 1));
        s.put_away(&id, false).unwrap();
        assert_eq!(s.board().unwrap().mission.len(), 2);
    }

    fn changes(json: &str) -> Changes {
        serde_json::from_str(json).unwrap()
    }

    #[test]
    fn edits_only_what_is_sent() {
        let mut s = store();
        s.import("a.md", "# QUEST: Two Sum\n- Difficulty: 1\n- Deadline: 2027-01-31\n- Tags: leetcode, review\n- Reward: 30\n").unwrap();
        let first = |s: &Store| s.board().unwrap().mission.remove(0);
        let old = first(&s);

        s.edit(&old.id, changes(r#"{"importance": 90}"#)).unwrap();
        let q = first(&s);
        assert_eq!((q.importance, q.name, q.deadline, q.tags, q.reward_xp), (90, old.name, old.deadline, old.tags, old.reward_xp));

        s.edit(&old.id, changes(r#"{"deadline": null, "name": "  Học   bài ", "tags": ["Chinese", "chinese"]}"#)).unwrap();
        let q = first(&s);
        assert_eq!((q.deadline, q.name.as_str(), q.tags), (None, "Học bài", vec!["chinese".to_string()]));

        s.edit(&old.id, changes(r#"{"difficulty": 3}"#)).unwrap();
        assert_eq!(first(&s).reward_xp, 145);
        assert!(s.edit(&old.id, changes(r#"{"name": " "}"#)).is_err());
        assert!(s.edit(&old.id, changes(r#"{"difficulty": 4}"#)).is_err());
        assert!(s.edit(&old.id, changes(r#"{"deadline": "soon"}"#)).is_err());
        assert_eq!((first(&s).name.as_str(), first(&s).difficulty), ("Học bài", 3), "a refused change must change nothing");

        s.finish(&old.id).unwrap();
        assert!(s.edit(&old.id, changes(r#"{"importance": 1}"#)).is_err());
    }

    #[test]
    fn the_board_says_what_finishing_pays() {
        let mut s = store();
        for n in 0..9 {
            s.add(NewQuest { name: format!("Small {n}"), difficulty: 1, importance: 50, reward_xp: Some(100), ..Default::default() }).unwrap();
        }
        for _ in 0..9 {
            let next = s.board().unwrap().mission.remove(0);
            assert_eq!(s.finish(&next.id).unwrap().xp, next.reward_xp);
            assert_eq!(s.board().unwrap().done[0].reward_xp, next.reward_xp);
        }
    }

    #[test]
    fn keeps_every_finished_quest_in_order_and_adds_up_skills() {
        let mut s = store();
        let mut add = |name: &str, difficulty, tag: &str| {
            let tags = if tag.is_empty() { vec![] } else { vec![tag.to_string(), "extra".into()] };
            let id = s.add(NewQuest { name: name.into(), difficulty, importance: 50, tags, ..Default::default() }).unwrap();
            s.finish(&id).unwrap();
            id
        };
        let hard = add("Train a model", 3, "ai");
        for n in 0..119 {
            add(&format!("Card {n}"), 2, "chinese");
        }
        let last = add("Water the plants", 2, "");
        let b = s.board().unwrap();
        assert_eq!((b.done.len(), &b.done[0].id, &b.done[120].id), (121, &last, &hard), "newest first, even within one day");
        let skill = |group: &str, finished, xp| Skill { group: group.into(), finished, xp };
        assert_eq!(b.skills, [skill("chinese", 119, 119 * 60), skill("ai", 1, 145), skill("other", 1, 60)]);
        s.undo(&hard).unwrap();
        assert_eq!(s.board().unwrap().skills.len(), 2);
    }

    #[test]
    fn choices_for_today_last_until_tomorrow() {
        let mut s = store();
        s.import("a.md", "# QUEST: Hard A\n- Difficulty: 3\n- Important Level: 90\n---\n# QUEST: Hard B\n- Difficulty: 3\n").unwrap();
        let b = s.board().unwrap();
        let (a, other) = (b.mission[0].id.clone(), b.later[0].id.clone());
        s.plan_today(&other, Some(Choice::In)).unwrap();
        assert_eq!((s.board().unwrap().mission.len(), s.board().unwrap().later.len()), (2, 0));
        s.plan_today(&a, Some(Choice::Out)).unwrap();
        let b = s.board().unwrap();
        assert_eq!((b.mission[0].id.as_str(), b.later[0].id.as_str(), b.later[0].today), (other.as_str(), a.as_str(), Some(Choice::Out)));
        s.0.execute("UPDATE task SET planned = '2026-12-31 ' || substr(planned, 12)", []).unwrap();
        let b = s.board().unwrap();
        assert_eq!((b.mission.len(), b.mission[0].id.as_str(), b.mission[0].today), (1, a.as_str(), None));
        s.plan_today(&a, Some(Choice::Out)).unwrap();
        s.plan_today(&a, None).unwrap();
        assert_eq!(s.board().unwrap().mission[0].id, a);
        s.finish(&a).unwrap();
        assert!(s.plan_today(&a, Some(Choice::In)).is_err());
    }

    #[test]
    fn keeps_and_forgets_choices() {
        let s = store();
        s.keep("title", Some("first")).unwrap();
        s.keep("title", Some("Người mở đường")).unwrap();
        assert_eq!(s.board().unwrap().kept, BTreeMap::from([("title".into(), "Người mở đường".into())]));
        s.keep("title", None).unwrap();
        assert!(s.board().unwrap().kept.is_empty());
    }

    #[test]
    fn opens_a_database_from_the_python_version() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(
            "CREATE TABLE player(player_id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, character_class TEXT NOT NULL DEFAULT 'Peasant',
                level INTEGER NOT NULL DEFAULT 1, xp INTEGER NOT NULL DEFAULT 0, xp_full INTEGER NOT NULL DEFAULT 100,
                last_finish_task TEXT NOT NULL DEFAULT '', total_quest_completed INTEGER NOT NULL DEFAULT 0, streak_count INTEGER NOT NULL DEFAULT 0,
                join_date TEXT NOT NULL, saved_timestamp TEXT NOT NULL);
             CREATE TABLE task(task_id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, difficulty INTEGER NOT NULL, description TEXT NOT NULL DEFAULT '',
                current_progress REAL NOT NULL DEFAULT 0, full_progress REAL NOT NULL DEFAULT 1, reward_xp INTEGER NOT NULL, deadline TEXT,
                is_finished INTEGER NOT NULL DEFAULT 0, recurrence TEXT NOT NULL DEFAULT 'none', tags TEXT NOT NULL DEFAULT '', completed_at TEXT,
                created_at TEXT NOT NULL, player_id TEXT NOT NULL, important_level INTEGER NOT NULL DEFAULT 50);
             INSERT INTO player(player_id, name, level, xp, join_date, saved_timestamp) VALUES ('p', 'Nam', 9, 172, '2026-04-14', '2026-06-16');
             INSERT INTO task(task_id, name, difficulty, reward_xp, is_finished, completed_at, created_at, player_id)
                VALUES ('old-done', 'Lab', 3, 60, 1, '2026-06-16', '2026-04-23', 'p'), ('old-open', 'Exam', 2, 50, 0, NULL, '2026-04-15', 'p');",
        )
        .unwrap();
        let mut s = Store::prepare(db).unwrap();
        let b = s.board().unwrap();
        assert_eq!((b.player.unwrap().level, b.mission.len(), b.done.len(), b.done[0].can_undo), (9, 1, 1, false));
        assert_eq!((b.done[0].finished_at.as_deref(), b.skills[0].xp), (None, 60));
        s.import("a.md", FILE).unwrap();
        assert_eq!(s.board().unwrap().mission.len(), 3);
    }
}
