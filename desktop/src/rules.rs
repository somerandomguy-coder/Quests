//! Which quest comes first, and what finishing it is worth.
//! Carried over from the Python version (`src/engine.py`), with two changes:
//! no streak bonus, and quests due today come before everything else.

use crate::store::{Choice, Quest};

/// How many easy, medium and hard quests fit on the mission board.
const MISSION_ROOM: [usize; 3] = [5, 3, 1];
const EASY_QUESTS_AT_FULL_PAY: i64 = 5;

/// A level costs more each time, but never more than about three good days of quests.
const MOST_XP_FOR_A_LEVEL: i64 = 600;

pub fn xp_for_level(level: i64) -> i64 {
    (100 + (level.max(1) - 1) * 25).min(MOST_XP_FOR_A_LEVEL)
}

/// Harder quests pay more than their base. After five quests in a day, easy ones pay less.
pub fn reward(base: i64, difficulty: i64, finished_today: i64) -> i64 {
    let mut factor: f64 = match difficulty {
        3 => 1.45,
        2 => 1.2,
        _ => 1.0,
    };
    if difficulty == 1 && finished_today > EASY_QUESTS_AT_FULL_PAY {
        factor -= (finished_today - EASY_QUESTS_AT_FULL_PAY) as f64 * 0.08;
    }
    ((base.max(1) as f64 * factor.max(0.65)).round() as i64).max(1)
}

pub fn add_xp(mut level: i64, mut xp: i64, gain: i64) -> (i64, i64) {
    level = level.max(1);
    xp += gain.max(0);
    while xp >= xp_for_level(level) {
        xp -= xp_for_level(level);
        level += 1;
    }
    (level, xp)
}

/// The exact reverse of `add_xp`, for undo.
pub fn remove_xp(mut level: i64, mut xp: i64, loss: i64) -> (i64, i64) {
    xp -= loss.max(0);
    while xp < 0 && level > 1 {
        level -= 1;
        xp += xp_for_level(level);
    }
    (level, xp.max(0))
}

/// 0 without a deadline, 100 when it's due or past, and in between over three weeks.
pub fn urgency(days_left: Option<i64>) -> i64 {
    match days_left {
        None => 0,
        Some(d) if d <= 0 => 100,
        Some(d) if d >= 21 => 1,
        Some(d) => 100 - (d as f64 / 21.0 * 90.0) as i64,
    }
}

pub fn sort(quests: &mut [Quest]) {
    quests.sort_by(|a, b| {
        let key = |q: &Quest| (q.days_left.is_some_and(|d| d <= 0), q.importance, q.urgency, q.difficulty);
        key(b).cmp(&key(a)).then_with(|| b.created_at.cmp(&a.created_at))
    });
}

/// Splits sorted quests into the mission and everything that didn't fit.
/// What was picked by hand for today comes on top of the usual number, and what was sent back waits until tomorrow.
pub fn mission(quests: Vec<Quest>) -> (Vec<Quest>, Vec<Quest>) {
    let mut room = MISSION_ROOM;
    quests.into_iter().partition(|q| {
        if let Some(choice) = q.today {
            return choice == Choice::In;
        }
        let left = &mut room[(q.difficulty.clamp(1, 3) - 1) as usize];
        let fits = *left > 0;
        *left -= usize::from(fits);
        fits
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn quest(name: &str, difficulty: i64, importance: i64, days_left: Option<i64>) -> Quest {
        Quest { name: name.into(), difficulty, importance, days_left, urgency: urgency(days_left), ..Default::default() }
    }

    #[test]
    fn matches_the_python_numbers() {
        assert_eq!([1, 2, 9, 21, 22, 150].map(xp_for_level), [100, 125, 300, 600, 600, 600]);
        assert_eq!([reward(10, 1, 0), reward(50, 2, 0), reward(100, 3, 0)], [10, 60, 145]);
        assert_eq!([reward(100, 1, 5), reward(100, 1, 7), reward(100, 1, 40)], [100, 84, 65]);
        assert_eq!([None, Some(-3), Some(0), Some(1), Some(7), Some(20), Some(21)].map(urgency), [0, 100, 100, 96, 70, 15, 1]);
    }

    #[test]
    fn undo_gives_back_exactly_what_finishing_gave() {
        for gain in [1, 60, 145, 128, 700] {
            let (level, xp) = add_xp(9, 172, gain);
            assert_eq!(remove_xp(level, xp, gain), (9, 172), "gain {gain}");
        }
    }

    #[test]
    fn due_today_comes_first_and_the_board_has_limits() {
        let mut all = vec![
            quest("important, next week", 2, 95, Some(5)),
            quest("small, today", 1, 40, Some(0)),
            quest("hard A", 3, 80, None),
            quest("hard B", 3, 70, None),
        ];
        sort(&mut all);
        let (now, later) = mission(all);
        let names = |v: &[Quest]| v.iter().map(|q| q.name.clone()).collect::<Vec<_>>();
        assert_eq!(names(&now), ["small, today", "important, next week", "hard A"]);
        assert_eq!(names(&later), ["hard B"]);
    }

    #[test]
    fn what_you_pick_for_today_wins() {
        let mut all = vec![quest("hard A", 3, 80, None), quest("hard B", 3, 70, None), quest("hard C", 3, 60, None)];
        (all[0].today, all[2].today) = (Some(Choice::Out), Some(Choice::In));
        let (now, later) = mission(all);
        let names = |v: &[Quest]| v.iter().map(|q| q.name.clone()).collect::<Vec<_>>();
        assert_eq!((names(&now), names(&later)), (vec!["hard B".into(), "hard C".into()], vec!["hard A".to_string()]));
    }
}
