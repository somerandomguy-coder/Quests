//! Reads quest files: Markdown blocks split by `---`, each starting with `# QUEST: name`.
//! The same format as the Python version (`src/import_prompt.md`).

use chrono::NaiveDate;
use serde::{Deserialize, Deserializer, Serialize};

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct NewQuest {
    pub name: String,
    pub description: String,
    pub difficulty: i64,
    pub importance: i64,
    pub reward_xp: Option<i64>,
    pub deadline: Option<String>,
    pub tags: Vec<String>,
}

/// What to change on a quest. Anything left out stays as it is, and a deadline of `null` takes it away.
#[derive(Debug, Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Changes {
    pub name: Option<String>,
    pub description: Option<String>,
    pub difficulty: Option<i64>,
    pub importance: Option<i64>,
    #[serde(deserialize_with = "even_null")]
    pub deadline: Option<Option<String>>,
    pub tags: Option<Vec<String>>,
}

/// Serde reads `null` and "not there" the same way. Here they mean different things.
fn even_null<'de, D: Deserializer<'de>>(d: D) -> Result<Option<Option<String>>, D::Error> {
    Option::deserialize(d).map(Some)
}

/// What a quest pays when its file doesn't say.
pub fn usual_reward(difficulty: i64) -> i64 {
    [10, 50, 100][(difficulty.clamp(1, 3) - 1) as usize]
}

impl NewQuest {
    /// The checks every quest passes, whether it came from a file or from the form.
    pub fn check(mut self) -> Result<Self, String> {
        self.name = self.name.split_whitespace().collect::<Vec<_>>().join(" ");
        if self.name.is_empty() {
            return Err("A quest needs a name.".into());
        }
        if !(1..=3).contains(&self.difficulty) {
            return Err(format!("{}: difficulty must be 1, 2 or 3.", self.name));
        }
        if !(0..=100).contains(&self.importance) {
            return Err(format!("{}: importance must be from 0 to 100.", self.name));
        }
        if self.reward_xp.is_some_and(|xp| !(1..=1000).contains(&xp)) {
            return Err(format!("{}: the reward must be from 1 to 1000 XP.", self.name));
        }
        self.deadline = self.deadline.filter(|d| !d.trim().is_empty());
        if let Some(d) = &self.deadline {
            let day = NaiveDate::parse_from_str(d.trim(), "%Y-%m-%d")
                .map_err(|_| format!("{}: write the deadline as 2027-01-31.", self.name))?;
            self.deadline = Some(day.to_string());
        }
        let mut tags: Vec<String> = Vec::new();
        for tag in self.tags.iter().map(|t| t.trim().to_lowercase()) {
            // The database keeps tags in one comma-separated field.
            if !tag.is_empty() && !tag.contains(',') && !tags.contains(&tag) {
                tags.push(tag);
            }
        }
        self.tags = tags;
        Ok(self)
    }
}

/// Returns the good quests, and one sentence for each problem.
pub fn read(text: &str) -> (Vec<NewQuest>, Vec<String>) {
    let (mut quests, mut problems) = (Vec::new(), Vec::new());
    let text = text.trim_start_matches('\u{feff}');
    let mut block = String::new();
    for line in text.lines().chain(["---"]) {
        if line.trim() != "---" {
            block.push_str(line);
            block.push('\n');
            continue;
        }
        if !block.trim().is_empty() {
            match read_block(&block) {
                Ok(q) => quests.push(q),
                Err(problem) => problems.push(problem),
            }
        }
        block.clear();
    }
    (quests, problems)
}

fn read_block(block: &str) -> Result<NewQuest, String> {
    let mut quest = NewQuest { difficulty: 1, importance: 50, ..Default::default() };
    for line in block.lines().map(str::trim) {
        if quest.name.is_empty() && line.starts_with('#') {
            if let Some((label, name)) = line.trim_start_matches('#').split_once(':') {
                if label.trim().eq_ignore_ascii_case("quest") {
                    quest.name = name.trim().to_string();
                }
            }
            continue;
        }
        let Some((key, value)) = line.strip_prefix(['-', '*']).and_then(|l| l.split_once(':')) else { continue };
        let (key, value) = (key.replace('*', "").trim().to_lowercase(), value.trim().trim_start_matches("**").trim());
        if value.is_empty() {
            continue;
        }
        let number = || {
            let first = value.split_whitespace().next().unwrap_or("");
            first.parse::<i64>().map_err(|_| format!("{}: {key} should be a number, not \"{value}\".", quest.name))
        };
        match key.as_str() {
            "description" => quest.description = value.to_string(),
            "difficulty" => quest.difficulty = number()?,
            "reward" | "reward xp" => quest.reward_xp = Some(number()?),
            "important level" | "importance" | "important" => quest.importance = number()?,
            "deadline" => quest.deadline = Some(value.to_string()),
            "tags" => quest.tags = value.split(',').map(str::to_string).collect(),
            _ => {} // extra fields do no harm
        }
    }
    if quest.name.is_empty() {
        return Err("Skipped a block without a \"# QUEST:\" title.".into());
    }
    quest.check()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_file() {
        let (quests, problems) = read(
            "# QUEST: Describe my keyboard\r\n- Description: Use 用来…的东西: no English.\r\n- Difficulty: 2\r\n- Reward: 50 XP\r\n- Deadline: 2027-01-02\r\n- Tags: Chinese, speaking, chinese\r\n- **Important Level**: 80\r\n\r\n---\r\n\r\n# QUEST: Only a name\r\n",
        );
        assert_eq!(problems, Vec::<String>::new());
        assert_eq!(quests[0], NewQuest {
            name: "Describe my keyboard".into(),
            description: "Use 用来…的东西: no English.".into(),
            difficulty: 2,
            importance: 80,
            reward_xp: Some(50),
            deadline: Some("2027-01-02".into()),
            tags: vec!["chinese".into(), "speaking".into()],
        });
        assert_eq!((quests[1].difficulty, quests[1].importance, &quests[1].deadline), (1, 50, &None));
    }

    #[test]
    fn one_bad_quest_does_not_stop_the_rest() {
        let (quests, problems) = read(
            "Here are your quests!\n---\n# QUEST: Bad date\n- Deadline: Friday\n---\n# QUEST: Too hard\n- Difficulty: 9\n---\n# QUEST: Fine\n",
        );
        assert_eq!(quests.len(), 1);
        assert_eq!(quests[0].name, "Fine");
        assert_eq!(problems.len(), 3, "{problems:?}");
    }
}
