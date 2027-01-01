// SPOILERS. Nam, please close this file: everything that waits for you on the hero page is in here.
//
// Levels, gear, titles, scenes and the tale as plain data, and what follows from them. Nothing here draws.
// How it all looks: SPOILERS-do-not-open/design.md
//
// What Nam owns is never saved. It's worked out from the level and the finished quests, every time.
// Only choices are saved, with invoke("keep", { key, value }):
//   wear.<slot>   id of the piece worn there, or "none". Without it: the newest
//   title         id of the title worn. Without it: the role, as before
//   title.seen    ids of the seals turned over, with commas
//   gear.seen     the highest level whose piece was turned over
//   scene.<id>    "seen"
import { group, ROLES, TIERS } from "../../shared/quests.js";

// ---------- Stages ----------

/** `hidden` stages are never counted, named or hinted at before they're reached. `wear` puts pieces aside (null) or back on when the stage starts. */
export const STAGES = [
  { id: "road", from: 1, name: "Wayfarer", metal: "ink", mood: "setting out, quiet" },
  { id: "lantern", from: 5, name: "Lantern Courier", metal: "bronze", mood: "an evening road, warm" },
  { id: "drum", from: 10, name: "Bronze Warden", metal: "bronze", mood: "noon, drums, solid" },
  { id: "plume", from: 20, name: "Knight of the Long Pen", metal: "silver", mood: "a cold morning, proud", wear: { back: null, light: null } },
  { id: "hart", from: 28, name: "Knight of the White Hart", metal: "silver", mood: "snow, silence", hidden: true },
  { id: "horns", from: 35, name: "Dragon Hunter", later: { from: 40, name: "Dragonslayer" }, metal: "iron", mood: "fire, danger", wear: { cloak: "cloak" } },
  { id: "flood", from: 48, name: "Captain of the Flood", metal: "silver", mood: "rain, speed", hidden: true, wear: { back: null } },
  { id: "dragon", from: 55, name: "Dragonfriend", metal: "gold", mood: "thunder, then sun" },
  { id: "heaven", from: 70, name: "Soldier of Heaven", metal: "gold", mood: "wind, bells, lightness", hidden: true },
  { id: "stars", from: 85, name: "Marshal of the Stars", metal: "star", mood: "deep, silent, huge", hidden: true, wear: { light: null } },
  { id: "morning", from: 100, name: "Daybringer", metal: "daylight", tint: "daylight", mood: "the sun comes up", hidden: true },
  { id: "home", from: 101, name: "Wayfarer of Every Sky", metal: "star", mood: "home, smiling", hidden: true, wear: { head: "hood", scarf: "red-scarf", body: "coat", limbs: "good-boots", back: "board", companion: "blot", light: null } },
];

/** The lines of the height chart. Letters are always there. The signs above S only once they're reached: then the sheet has grown. */
export const CHART = [[1, "E"], [5, "D"], [10, "C"], [20, "B"], [35, "A"], [55, "S"], [70, "cloud"], [85, "star"], [100, "sun"]];
export const chartAt = (level) => CHART.filter(([from, mark]) => mark.length === 1 || level >= from);

const level1 = (level) => Math.max(1, Math.floor(level) || 1);
/** The stage at a level, with the name it has there, and `number` from 1 to 12. */
export function stageAt(level) {
  const at = level1(level), i = STAGES.findLastIndex((s) => at >= s.from), s = STAGES[i];
  return { ...s, name: s.later && at >= s.later.from ? s.later.name : s.name, number: i + 1, until: STAGES[i + 1] ? STAGES[i + 1].from - 1 : Infinity };
}

// ---------- Gear ----------

export const SLOTS = ["head", "scarf", "cloak", "body", "limbs", "pen", "back", "companion", "light", "card"];
const HINTS = {
  head: "something for your head", scarf: "something for your neck", cloak: "something for your shoulders", body: "something to put on", limbs: "something for your hands and feet",
  pen: "something for your pen", back: "something to carry", companion: "news about somebody small", light: "a light", card: "a new picture behind you",
};

// level, slot, id, name, line, metal. Then: secret = nobody says it's coming. shape = a richer version of an earlier piece.
const piece = (level, slot, id, name, line, metal, more) => ({ level, slot, id, name, line, metal, ...more });
const SECRET = { secret: true };

export const GEAR = [
  // Level 1 is the drawing that was there from the start.
  piece(1, "head", "hood", "Road Hood", "It has seen some rain.", "ink"),
  piece(1, "scarf", "scarf", "Long Scarf", "Long enough for two.", "ink"),
  piece(1, "cloak", "cloak", "Ink Cloak", "Black, so spills don't show.", "ink"),
  piece(1, "body", "coat", "Quilted Coat", "Warm, and nearly clean.", "ink"),
  piece(1, "limbs", "boots", "Road Boots", "They know the first mile by heart.", "ink"),
  piece(1, "pen", "pen", "The Long Pen", "Taller than you. You'll get used to it.", "ink"),
  piece(1, "back", "board", "Sketch Board", "For hills, rivers, and anything that holds still.", "ink"),
  piece(1, "card", "sun", "The First Sun", "It was there before the map.", "gold"),

  piece(2, "limbs", "good-boots", "Good Boots", "These will outlast the road.", "bronze"),
  piece(3, "companion", "blot", "Blot", "One drop of ink, with opinions.", "ink", { hint: "somebody to walk with" }),
  piece(4, "scarf", "red-scarf", "Red Scarf", "Easy to find in fog.", "ink"),
  piece(5, "head", "courier-hat", "Courier's Hat", "Keeps off rain, sun and small talk.", "bronze"),
  piece(6, "pen", "lantern-pen", "Lantern Pen", "For roads that nobody has drawn yet.", "bronze"),
  piece(7, "back", "letter-bag", "Letter Bag", "Three maps, one apple, eleven letters.", "bronze"),
  piece(8, "card", "evening-road", "Evening Road", "Behind every lit window, somebody waits for post.", "gold"),
  piece(9, "light", "lantern-light", "Lantern Light", "It doesn't shine far. Far enough.", "bronze"),

  piece(10, "head", "sunrise-helmet", "Sunrise Helmet", "Also good for soup.", "bronze"),
  piece(11, "body", "watch-bronze", "Watchman's Bronze", "Older than the town it guards.", "bronze"),
  piece(12, "cloak", "ring-cloak", "Ring Cloak", "The letters on the hem fly west.", "bronze"),
  piece(13, "pen", "leaf-nib", "Bronze Leaf Nib", "It writes a little louder now.", "bronze"),
  piece(14, "limbs", "bronze-greaves", "Bronze Greaves", "Each knee has its own sunrise.", "bronze"),
  piece(15, "back", "drum-shield", "Drum Shield", "It hums when it rains.", "bronze"),
  piece(16, "card", "the-drum", "The Drum", "Fourteen rays, so no direction is left out.", "bronze"),
  piece(18, "companion", "blot-fish", "Blot Learns to Swim", "It forgot that swimming needs water.", "ink"),

  piece(20, "head", "plumed-helmet", "Plumed Helmet", "Doorways are a problem now.", "silver"),
  piece(21, "body", "silver-plate", "Silver Plate", "Cold at dawn, fine by noon.", "silver"),
  piece(22, "cloak", "long-mantle", "Long Mantle", "It arrives a moment after you do.", "silver"),
  piece(23, "pen", "pennon-pen", "Pennon Pen", "So that friends can find you in a crowd.", "silver"),
  piece(24, "scarf", "two-tailed-scarf", "Two-Tailed Scarf", "It has bells. Forget about sneaking.", "silver"),
  piece(25, "limbs", "silver-greaves", "Silver Greaves", "Small wings, no promises.", "silver", { shape: "bronze-greaves" }),
  piece(26, "card", "tower-moon", "Moon over the Tower", "Look closely at the bridge.", "silver"),

  piece(28, "head", "antlers", "Antlers of the White Hart", "Lent, not taken.", "silver", SECRET),
  piece(29, "cloak", "winter-mantle", "Winter Mantle", "The tracks on it weren't there yesterday.", "silver"),
  piece(31, "card", "silent-wood", "The Silent Wood", "Somebody is standing between the trees.", "silver"),

  piece(35, "head", "hunter-horns", "Hunter's Horns", "They make you look angry. It helps.", "iron"),
  piece(36, "card", "the-eye", "The Open Eye", "That isn't the sun.", "gold", { later: { from: 40, name: "The Closed Eye", line: "It stays closed." } }),
  piece(37, "body", "black-plate", "Black Iron Plate", "It glows where a light comes near.", "iron"),
  piece(38, "pen", "great-nib", "The Great Nib", "This one isn't for writing.", "iron"),
  piece(39, "limbs", "iron-claws", "Iron Claws", "Good luck with your shoelaces.", "iron"),
  piece(40, "cloak", "scale-cloak", "Cloak of Scales", "It let go of everything, even these.", "iron", SECRET),
  piece(45, "back", "wing-bones", "Wing Bones", "They still know how to catch the wind.", "iron"),
  piece(46, "companion", "golden-carp", "The Golden Carp", "It would like you to notice the gold.", "gold", { shape: "blot-fish" }),

  piece(48, "head", "water-moon", "Moon on the Water", "The tide takes orders from it. Mostly.", "gold", SECRET),
  piece(49, "body", "fish-coat", "Fish-Scale Coat", "Dry inside, whatever happens.", "silver"),
  piece(51, "card", "the-falls", "The Falls", "There's a gate at the top. Blot has seen it too.", "silver"),

  piece(55, "companion", "blot-dragon", "Blot the Dragon", "Still thinks it fits on your shoulder.", "gold", SECRET),
  piece(55, "head", "dragon-brow", "Dragon-Brow Helmet", "Something is missing on the brow.", "gold", { ...SECRET, later: { from: 63, name: "Pearl-Brow Helmet", line: "Nothing is missing any more." } }),
  piece(57, "body", "thousand-leaves", "Coat of a Thousand Leaves", "One of the pages is your first hill.", "gold"),
  piece(60, "pen", "dragon-pen", "Dragon-Wound Pen", "It holds the nib in its teeth, gently.", "gold"),
  piece(63, "card", "the-pearl", "The Pearl", "Nobody knows where Blot got it.", "gold"),
  piece(66, "limbs", "golden-claws", "Golden Claws", "Shoelaces are possible again.", "gold", { shape: "iron-claws" }),

  piece(70, "head", "heaven-helmet", "Helmet of the Heaven Guard", "Light as a good idea.", "gold", SECRET),
  piece(70, "scarf", "flying-scarf", "The Scarf That Flies", "It has stopped caring about the ground.", "gold", SECRET),
  piece(72, "body", "mountain-armour", "Mountain Armour", "The lions on it are smiling.", "gold"),
  piece(73, "cloak", "cloud-mantle", "Cloud Mantle", "Made of weather.", "silver", { shape: "winter-mantle" }),
  piece(75, "limbs", "cloud-steps", "Cloud Steps", "Best not to mention it.", "gold"),
  piece(78, "light", "flame-ring", "Ring of Flame", "Twenty-eight flames, and none of them hot.", "gold"),
  piece(81, "card", "cloud-gate", "The Gate of Clouds", "The door was never locked.", "gold"),
  piece(83, "companion", "great-dragon", "The Great Dragon", "Its tail arrives an hour later.", "gold", { shape: "blot-dragon" }),

  piece(85, "head", "seven-lights", "Crown of Seven Lights", "They hold themselves up.", "star", SECRET),
  piece(87, "back", "pen-wings", "Wings of a Thousand Pens", "Every pen that was ever put down.", "star"),
  piece(89, "cloak", "night-mantle", "Night Mantle", "Please don't lean on it.", "star"),
  piece(91, "pen", "star-pen", "Pen of Stars", "It writes on the dark.", "star"),
  piece(95, "card", "star-wheel", "The Star Wheel", "Two places are still empty.", "star"),

  piece(100, "head", "morning-crown", "Morning Crown", "No helmet today.", "daylight", SECRET),
  piece(100, "card", "sunrise", "Sunrise", "Everything you came past is in it.", "daylight", SECRET),
  piece(101, "cloak", "every-sky", "Cloak of Every Sky", "From outside it's just a cloak.", "star", SECRET),
  piece(101, "card", "first-card", "The First Card", "Look again.", "gold", SECRET),
];
const BY_ID = new Map(GEAR.map((g) => [g.id, g]));
const named = (g, level) => (g.later && level >= g.later.from ? { ...g, name: g.later.name, line: g.later.line } : g);

/** Every level from 1 on: what's new at exactly this level, everything owned, and what the hero wears if Nam chooses nothing: { slot: piece or null }. */
export function gearAt(level) {
  const at = level1(level), owned = GEAR.filter((g) => g.level <= at).map((g) => named(g, at)), since = {}, worn = Object.fromEntries(SLOTS.map((s) => [s, null]));
  for (const g of owned) { worn[g.slot] = g; since[g.slot] = g.level; }
  // A stage can put something aside. Pieces won later, or in the same moment, win over that.
  for (const s of STAGES) if (s.wear && s.from <= at) for (const [slot, id] of Object.entries(s.wear)) if (!(since[slot] >= s.from)) { worn[slot] = id ? named(BY_ID.get(id), at) : null; since[slot] = s.from - 0.5; }
  return { fresh: owned.filter((g) => g.level === at), owned, worn };
}

/** Slots that can be empty. All others always have at least the piece from level 1. */
export const CAN_BE_EMPTY = ["back", "companion", "light"];

/** The same with Nam's own choices from `board.kept`. What isn't owned (any more) falls back to the newest. */
export function wornAt(level, kept = {}) {
  const { owned, worn } = gearAt(level);
  for (const slot of SLOTS) {
    const id = kept[`wear.${slot}`];
    if (id === "none" && CAN_BE_EMPTY.includes(slot)) worn[slot] = null;
    else if (id) worn[slot] = owned.find((g) => g.id === id && g.slot === slot) ?? worn[slot];
  }
  return worn;
}

/** "As you were": for every stage reached, what the hero wore at the end of it (or wears now). Newest stage first. */
export function outfitsAt(level) {
  const at = level1(level);
  return STAGES.filter((s) => s.from <= at).map((s) => { const last = Math.min(at, stageAt(s.from).until), { number, name } = stageAt(last); return { id: s.id, number, name, worn: gearAt(last).worn }; }).reverse();
}

/** What the page may say about the next piece, and nothing more. Secrets are left out. null: this page ends here. */
export function nextHint(level) {
  const at = level1(level), next = GEAR.find((g) => g.level > at && !g.secret);
  return next ? { level: next.level, slot: next.slot, text: `Level ${next.level}: ${next.hint ?? HINTS[next.slot]}.` } : null;
}

// ---------- Scenes ----------

/** Big moments, at most 8 seconds. They wait until Nam turns the card over. `where`: on the card, or on the character sheet. */
export const SCENES = [
  { id: "drum", level: 10, seconds: 7.7, where: "card", title: "The Drum at the Gate", line: "The whole valley heard it." },
  { id: "knight", level: 20, seconds: 7.9, where: "card", title: "With Your Own Pen", line: "Nobody else could have lifted it." },
  { id: "hart", level: 28, seconds: 7, where: "card", title: "White", line: "It looked at you and wasn't afraid." },
  { id: "almost", level: 40, seconds: 8, where: "card", title: "Almost", line: "Almost is gone. Things have endings again." },
  { id: "gate", level: 55, seconds: 8, where: "card", title: "The Gate in the Falls", line: "You thought it was a fish." },
  { id: "sky", level: 70, seconds: 8, where: "sheet", title: "Above the Top Line", line: "It was only the top of the paper." },
  { id: "stars", level: 85, seconds: 7, where: "card", title: "The Unfinished Sky", line: "They light up in the order you call them." },
  { id: "morning", level: 100, seconds: 8, where: "card", title: "The Last Drop", line: "Good morning." },
].map((s) => ({ ...s, name: stageAt(s.level).name })); // the large word at the end

/** Scenes reached but not seen yet, oldest first. One for each turn of the card. */
export const scenesWaiting = (level, kept = {}) => SCENES.filter((s) => s.level <= level && !kept[`scene.${s.id}`]);

// ---------- The tale ----------

/** One line for every level from 1 to 101. Show only lines up to the level reached. */
export const TALE = [
  "The road starts at your door. So does the map, and both are empty.",
  "You draw a hill. In the morning it's really there.",
  "A drop of ink jumps off your pen and follows you. You call it Blot.",
  "You draw a well for a weaver. The water is good, and the red scarf is your pay.",
  "A courier with sore feet gives you their hat, and all their letters.",
  "It gets dark early in the hills. You hang a lantern on the pen.",
  "Every letter has an address. Half of the places aren't on any map yet.",
  "Blot reads the postcards. You pretend not to notice.",
  "The last letter is for the Bronze Gate. Nobody has opened it in years.",
  "You knock with the pen. The gate is a drum, and the whole valley hears it.",
  "The watch gives you a bronze coat. It's older than the town.",
  "They tell you what lies on the mountain. They call it Almost.",
  "Almost doesn't eat people. It eats the ends of things.",
  "The bridge in the valley stops halfway. People say it was always like that.",
  "You carry the old drum on your back now. It hums when it rains.",
  "A child asks how the story ends. Nobody in town remembers.",
  "You draw the missing half of a staircase. By evening somebody lives upstairs.",
  "Blot falls into a well and comes out swimming. It doesn't stop when the water does.",
  "A rider brings word from the tower: come, and bring your own pen.",
  "They don't use a sword for it. They use your pen, because nobody else could lift it.",
  "Silver is cold in the morning. By noon it's fine.",
  "The cloak reaches the ground. You learn to walk all over again.",
  "You put a flag on the pen, so that friends can find you in a crowd.",
  "There are bells on your scarf now. You'll never surprise anybody again.",
  "The long bridge at the tower isn't finished either. You write that down.",
  "From the tower you see it for the first time: smoke on the mountain, and no fire.",
  "You leave the road to save a day. It starts to snow.",
  "A white hart stands between the trees. It looks at you and isn't afraid.",
  "Snow keeps no map. You draw the same path again every morning.",
  "Blot freezes into a small black marble, and complains about it until noon.",
  "In the silent wood you can hear a pencil from a mile away.",
  "An old woman by a stove sings you a song. It stops in the middle of a word.",
  "You follow the tracks of the hart. They lead out of the snow, and up.",
  "The trees end here. The stones are warm.",
  "The hart goes no further. At the last hut, hunters leave you a helmet with horns.",
  "You feel that somebody is looking at you. When you turn around, there's only the sun.",
  "The armour up here is black, because everything up here is.",
  "The smith takes the widest nib there is and says: this one isn't for writing.",
  "You pass a bell without a clapper, a ladder without a top, a book without an end.",
  "Almost is gone. Down in the valley, every song gets its last line back.",
  "The bridge is finished. Nobody can say who did it.",
  "The way down takes three days, because everybody wants to show you something finished.",
  "The old woman sings you the whole song. It's shorter than you thought, and better.",
  "It's warm under the scales. You sleep until noon.",
  "You take the bones of its wings along. They still know how to catch the wind.",
  "Blot has grown scales. Gold ones. It's unbearable about it.",
  "With Almost gone, the river that it had stopped comes back.",
  "It comes all at once. Somebody has to steer, and you're the nearest.",
  "A coat of fish scales keeps the rain out. Nobody asks the fish.",
  "Halfway, says the signpost. Then the water takes the signpost.",
  "All the water comes from one place: the great falls, and there's a gate on top of them.",
  "Fish have tried to jump it for as long as there have been fish.",
  "Blot is quiet today. Blot is never quiet.",
  "You tie the boat to a rock and wait with Blot until morning.",
  "You thought it was a fish.",
  "Blot is longer than a boat now, and still tries to sit on your shoulder.",
  "Your new coat is made of small gold pages. On one of them you find your first hill.",
  "Farmers wave when you fly over. Then it rains, exactly enough.",
  "Blot learns to breathe clouds. The first three come out square.",
  "A small dragon has wound itself around your pen. Blot says it isn't jealous.",
  "The gate with the drum has new doors, with you carved on them. The nose is wrong.",
  "You find a letter at the bottom of the old bag. You deliver it. They had waited, and they're glad.",
  "Blot has found a pearl, and won't say where.",
  "You draw an island, because a gull looked tired.",
  "Your map is nearly full. Only the top edge is still white.",
  "Nobody has ever asked what's above the top edge. You ask.",
  "The higher you go, the quieter it gets.",
  "The last mountain ends in a cloud. There's a step cut into the cloud.",
  "The line at the top of the map isn't a line. It's a fold.",
  "It was only the top of the paper.",
  "The guards at the gate are as tall as towers. One of them holds the door for you.",
  "They measure you for armour. The smith says: smile. The lions on it do, too.",
  "Cloaks up here are made of weather.",
  "You stand guard for a week. Nothing happens. It's wonderful.",
  "You notice that your feet don't touch the ground, and decide not to mention it.",
  "Blot meets other dragons. They've never seen one that used to be a drop.",
  "Heaven has a drum as well. You know how to knock.",
  "They light a ring of flames behind you. It hums, on the same note as the old drum.",
  "One guard has stood here for a thousand years and asks what rain feels like. Blot shows them.",
  "From here the land looks like what it is: something that somebody drew.",
  "Behind the gate there are stairs, and at the top of the stairs it's dark.",
  "Half of the stars are only pencil marks. Nobody ever went over them in ink.",
  "Blot has grown so long that its tail arrives an hour later.",
  "The captain points at the dark and says: we've been waiting for somebody with a pen.",
  "You light the first one. It says thank you. Stars are very well brought up.",
  "Every star wants to know what it belongs to. You draw lines until it does.",
  "All the pens that were ever put down come flying. A thousand of them make good wings.",
  "You draw a hat, a drum and a lantern into the sky, for everybody who's on the road.",
  "Your cloak is a window now. Best not to lean on it.",
  "You draw the hart. Far below, something white lifts its head.",
  "Your nib has turned to light and doesn't need ink any more. So you save the last drop.",
  "You and Blot lie on your backs and look down.",
  "You draw the old woman's song. It takes eleven stars.",
  "Somebody down there has counted the stars for years. They laugh, and start again.",
  "The wheel of the sky has a place for everything. Two places are still empty.",
  "Every star is lit. It's beautiful, and it's still dark.",
  "Blot asks what comes after the night. Nobody up here has heard of anything.",
  "You look into the pen. One drop is left.",
  "You've never drawn anything this large. You begin with a straight line.",
  "Good morning.",
  "You hang the armour on a nail and walk home. There's still a white corner on the map.",
];

/** After 100 every level is a star inside the cloak, and every tenth joins ten of them: levels 110, 120 and so on. */
export const CONSTELLATIONS = [
  { id: "hat", name: "The Hat", line: "Ten stars make a hat. Couriers use it to find north." },
  { id: "drum", name: "The Drum", line: "When it's very quiet, it hums." },
  { id: "plume", name: "The Plume", line: "It's too tall for its part of the sky, as it should be." },
  { id: "hart", name: "The Hart", line: "It looks at whoever looks at it." },
  { id: "eye", name: "The Closed Eye", line: "It stays closed." },
  { id: "carp", name: "The Carp", line: "Blot says the real one was bigger." },
  { id: "gate", name: "The Gate", line: "It's open, in case anybody asks." },
  { id: "ribbon", name: "The Ribbon", line: "It never points the same way twice." },
  { id: "wings", name: "The Wings", line: "Folded. They're resting too." },
  { id: "morning", name: "The Morning", line: "The last one to fade when the sun comes up." },
  { id: "drop", name: "The Drop", line: "It's small, and it has two round eyes." },
  { id: "open-road", name: "The Open Road", line: "It runs off the edge of the sky, and so can you." },
];
/** How many stars are in the cloak, and which constellations are joined. */
export const skyAt = (level) => ({ stars: Math.max(0, level1(level) - 100), joined: CONSTELLATIONS.slice(0, Math.max(0, Math.floor((level1(level) - 100) / 10))) });

/** The newest line of the tale, for any level. */
export function taleAt(level) {
  const at = level1(level), star = at - 100;
  if (at <= TALE.length) return TALE[at - 1];
  const joined = star % 10 === 0 && CONSTELLATIONS[star / 10 - 1];
  return joined ? `${joined.name}. ${joined.line}` : `Star ${star} is up.`;
}

// ---------- Titles ----------

// `have` reads the count kept while walking through the finished quests (see `walk`). Titles with `level` only need the level.
const open = (id, name, how, need, metal, sign, line, have) => ({ id, name, how, need, metal, sign, line, hidden: false, ...(have ? { have } : { level: need }) });
const secret = (id, name, need, metal, sign, line, have) => ({ id, name, how: null, need, metal, sign, line, hidden: true, ...(have ? { have } : { level: need }) });
const inGroup = (g) => (s) => s.groups[g] ?? 0;

/** In the order they're shown. `how` says what to do. Hidden ones have none, and must not be named or counted on the page before they're won. */
export const TITLES = [
  open("first-ink", "First Ink", "Finish your first quest.", 1, "bronze", "drop", "The map isn't empty any more.", (s) => s.all),
  open("three-ways", "Three Ways Out of Town", "Finish quests in 3 different groups.", 3, "bronze", "signpost", "You've tried more than one road.", (s) => s.ways),
  open("gold-in-the-hand", "Gold in the Hand", "Finish a hard quest.", 1, "gold", "coin", "The first hard one. They all weigh this much.", (s) => s.hard),
  open("letter-carrier", "Letter Carrier", "Reach level 5.", 5, "bronze", "hat", "People have started to give you their letters."),
  open("warden", "Warden of the Gate", "Reach level 10.", 10, "bronze", "drum", "You knocked, and it opened."),
  open("long-pen", "Knight of the Long Pen", "Reach level 20.", 20, "silver", "plume", "Knighted with a pen. It's heavier than a sword."),
  open("steady-hand", "Steady Hand", "Finish 25 quests.", 25, "bronze", "XXV", "Twenty-five finished, each in its own time.", (s) => s.all),
  open("bronze-hand", "Bronze Hand", "Finish 12 easy quests.", 12, "bronze", "easy", "Small things, done properly.", (s) => s.easy),
  open("silver-hand", "Silver Hand", "Finish 15 medium quests.", 15, "silver", "medium", "Most of the road is made of these.", (s) => s.medium),
  open("gold-hand", "Gold Hand", "Finish 10 hard quests.", 10, "gold", "hard", "Ten that nobody would call easy.", (s) => s.hard),
  open("three-metals", "Three Metals in a Day", "Finish an easy, a medium and a hard quest on one day.", 1, "silver", "rings", "Bronze, silver and gold before dinner.", (s) => s.metalDays),
  open("keeper-of-the-day", "Keeper of the Day", "Finish 10 quests by their day.", 10, "silver", "sundial", "You said a day, and that was the day.", (s) => s.onTime),
  open("ahead-of-the-bell", "Ahead of the Bell", "Finish 8 quests at least two days before their day.", 8, "silver", "bell", "Done, while the bell was still asleep.", (s) => s.early),
  open("first-things", "First Things First", "Finish 10 quests from tier S.", 10, "gold", "S", "You did what mattered most.", (s) => s.top),
  open("locks", "Opener of Locks", "Finish 12 coding puzzles.", 12, "silver", "leetcode", "Every lock was made by somebody. So was every key.", inGroup("leetcode")),
  open("strange-minds", "Tamer of Strange Minds", "Finish 12 quests about AI.", 12, "silver", "ai", "They do what you said. That's the hard part.", inGroup("ai")),
  open("old-stones", "Reader of Old Stones", "Finish 12 quests about reading code.", 12, "silver", "read-code", "Somebody left a message, and you read it.", inGroup("read-code")),
  open("two-languages", "Guest of Two Languages", "Finish 12 quests about Chinese.", 12, "silver", "chinese", "There's a second chair at the table now.", inGroup("chinese")),
  open("high-gates", "Knocker on High Gates", "Finish 12 quests for the job search.", 12, "silver", "job", "Knocking is the part you can do. You did it.", inGroup("job")),
  open("roofs", "Raiser of Roofs", "Finish 12 quests about building.", 12, "silver", "build", "There's something standing where nothing was.", inGroup("build")),
  open("side-roads", "Friend of Side Roads", "Finish 10 quests in any one other group, such as Home.", 10, "silver", "home", "Not every road leads to a castle. Good.", (s) => s.side),
  open("every-road", "At Home on Every Road", "Finish 5 quests in each of 5 groups.", 5, "gold", "crossroads", "Five roads, and they know you on all of them.", (s) => s.five),
  open("hundred-doors", "Hundred Doors", "Finish 100 quests.", 100, "silver", "C", "A hundred doors, and you closed each one behind you.", (s) => s.all),
  open("maker-of-maps", "Maker of Maps", "Finish 250 quests.", 250, "gold", "CCL", "Other people could find their way with this.", (s) => s.all),
  open("thousandfold", "Thousandfold", "Finish 1,000 quests.", 1000, "gold", "M", "One thousand. Each one was finished once.", (s) => s.all),

  secret("drop-of-ink", "Friend of a Drop of Ink", 3, "bronze", "blot", "It followed you, so it's yours."),
  secret("white-hart", "Friend of the White Hart", 28, "silver", "antlers", "It looked at you and wasn't afraid."),
  secret("dragonslayer", "Dragonslayer", 40, "iron", "eye", "Almost is gone. Things have endings again."),
  secret("dragonfriend", "Dragonfriend", 55, "gold", "dragon", "You fought one and raised another."),
  secret("soldier-of-heaven", "Soldier of Heaven", 70, "gold", "cloud", "The chart ended. You didn't."),
  secret("marshal-of-stars", "Marshal of the Stars", 85, "star", "star", "They light up in the order you call them."),
  secret("daybringer", "Daybringer", 100, "daylight", "sun", "The last drop was the sun."),
  secret("came-home", "The One Who Came Home", 101, "gold", "hood", "You could have stayed up there."),
  secret("three-tongues", "Three Tongues", 9, "silver", "speech", "One map, written in three hands.", (s) => Math.min(3, s.english) + Math.min(3, s.vietnamese) + Math.min(3, s.chinese)),
  secret("friend-of-the-moon", "Friend of the Moon", 3, "silver", "moon", "She has noticed you three times.", (s) => s.moons),
  secret("fire-was-kept", "The Fire Was Kept", 1, "gold", "campfire", "Nobody let it go out while you were away.", (s) => s.returns),
  secret("sharpens-twice", "Who Sharpens Twice", 5, "silver", "whetstone", "The second time is where it gets sharp.", (s) => s.again),
  secret("few-words", "Few Words", 3, "iron", "closed-book", "Short name, long fight.", (s) => s.fewWords),
  secret("said-and-done", "Said and Done", 3, "bronze", "leaf", "The ink was still wet.", (s) => s.sameDay),
  secret("small-things", "Friend of Small Things", 10, "bronze", "mouse", "Somebody has to water the plants.", (s) => s.small),
  secret("whole-deck", "Holder of a Whole Deck", 22, "gold", "cards", "Twenty-two cards, and not one missing.", (s) => s.deck),
  secret("hundred-and-eight", "One Hundred and Eight", 108, "gold", "beads", "As many as the beads on a monk's string.", (s) => s.all),
  secret("year-and-a-day", "A Year and a Day", 366, "gold", "key-and-sun", "In the old towns, this is when you became free.", (s) => s.sinceFirst),
  secret("patient-seed", "Patient Seed", 1, "bronze", "sprout", "Some things take a season.", (s) => s.patient),
  secret("four-seasons", "Four Seasons", 4, "silver", "four-leaves", "Snow, blossom, sun, leaves.", (s) => s.seasons),
];

/** XP to go from this level to the next. The same rule as `xp_for_level` in rules.rs and `xpForLevel` in backend.js. */
export const levelCost = (level) => Math.min(600, 100 + (level - 1) * 25);
/** All the XP it takes to arrive at a level. */
export function xpToReach(level) { let sum = 0; for (let l = 1; l < level; l++) sum += levelCost(l); return sum; }

const DAY = 864e5, MOON = 29.530588853, FULL = 10977.36; // the average full moon of 21 January 2000, in days since 1970
const dayNumber = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY;
const two = (n) => String(n).padStart(2, "0");
/** Times with a Z are in world time, all others are already Nam's. */
function localDay(stamp) {
  if (!stamp?.endsWith("Z")) return stamp?.slice(0, 10) ?? "";
  const d = new Date(stamp);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
const PLAIN = /^[\x20-\x7e]*$/, HAN = /\p{Script=Han}/u, VIETNAMESE = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i, LATIN = /[a-z]/i;
/** What a name tells: its language, and its words without signs and capitals, so that "Two Sum!" and "two sum" are the same. */
function readName(name) {
  const plain = PLAIN.test(name), text = plain ? name : name.normalize("NFC"), han = !plain && HAN.test(text);
  const words = text.toLowerCase().replace(plain ? /[^a-z0-9]+/g : /[^\p{L}\p{N}]+/gu, " ").trim().split(" ");
  if (words.length > 1 && words[words.length - 1] === "again") words.pop();
  return { words, whole: words.join(" "), language: han ? "chinese" : !plain && VIETNAMESE.test(text) ? "vietnamese" : LATIN.test(text) ? "english" : null };
}

/** Oldest first. Quests from before times were saved only have the day, and some very old ones not even that. */
const when = (q) => q.finished_at ?? q.finished_on ?? "", written = (q) => q.created_at ?? "";
const order = (a, b) => { const x = when(a), y = when(b); return x < y ? -1 : x > y ? 1 : written(a) < written(b) ? -1 : written(a) > written(b) ? 1 : 0; };
const inOrder = (done) => done.toReversed().sort(order); // the board gives the newest first

/** Goes through the finished quests once, in order, and keeps every count a title needs. Calls `after(quest, counts, index)` for each. */
function walk(list, after) {
  const s = {
    all: 0, easy: 0, medium: 0, hard: 0, top: 0, small: 0, groups: Object.create(null), ways: 0, five: 0, deck: 0, side: 0, metalDays: 0, onTime: 0, early: 0,
    english: 0, vietnamese: 0, chinese: 0, moons: 0, returns: 0, again: 0, fewWords: 0, sameDay: 0, patient: 0, sinceFirst: 0, seasons: 0,
  };
  const names = new Map(), lengths = new Map(); // a name -> the day it was first finished, and its first two words -> how many words such names have
  let today = "", lastDay = "", sizes = 0, last = null, first = null, moon = null, quarters = 0;
  list.forEach((q, i) => {
    const on = q.finished_on ?? "", size = q.difficulty, { words, whole, language } = readName(q.name);
    s.all++;
    if (size === 1) s.easy++; else if (size === 2) s.medium++; else s.hard++;
    if (q.importance >= TIERS.S.from) s.top++; else if (q.importance < TIERS.C.from) s.small++;

    if (q.tags.length) { // without a tag it isn't in a group
      const g = group(q), n = (s.groups[g] = (s.groups[g] ?? 0) + 1);
      if (n === 1) s.ways++;
      if (n === 5) s.five++;
      if (n > s.deck) s.deck = n;
      if (!ROLES[g] && n > s.side) s.side = n;
    }

    if (language) s[language]++;
    if (size === 3 && language && language !== "chinese" && words.length <= 3) s.fewWords++;

    if (on) {
      // "Two Sum, from memory" repeats "Two Sum", if that was finished on an earlier day.
      const pair = words.length > 1 ? `${words[0]} ${words[1]}` : null, known = lengths.get(pair);
      let back = names.get(whole) < on;
      if (known && !back) for (const n of known) if (n < words.length && names.get(words.slice(0, n).join(" ")) < on) { back = true; break; }
      if (back) s.again++;
      if (!names.has(whole)) { names.set(whole, on); if (known) known.add(words.length); else if (pair) lengths.set(pair, new Set([words.length])); }

      if (on !== today) { today = on; sizes = 0; }
      const before = sizes; sizes |= 1 << size;
      if (sizes === 14 && before !== 14) s.metalDays++;

      const day = on === lastDay ? last : dayNumber(on), start = localDay(q.created_at), due = q.deadline?.slice(0, 10);
      if (due && on <= due) { s.onTime++; if (dayNumber(due) - day >= 2) s.early++; }
      if (start) { if (start === on) s.sameDay++; if (s.patient < 1 && (!due || on <= due) && day - dayNumber(start) >= 60) s.patient++; }
      if (last !== null && day - last >= 14) s.returns++;
      last = day; lastDay = on; first ??= day; s.sinceFirst = day - first;
      if (size === 3) { const n = Math.round((day + 0.5 - FULL) / MOON); if (n !== moon && Math.abs(day + 0.5 - FULL - n * MOON) <= 1) { moon = n; s.moons++; } }
      const quarter = 1 << (Math.floor((+on.slice(5, 7) % 12) / 3)); // December to February, March to May, and so on
      if (!(quarters & quarter)) { quarters |= quarter; s.seasons++; }
    }
    after?.(q, s, i);
  });
  return s;
}

/**
 * The titles won, in the order they were won: [{ ...title, day, quest }].
 * `day` is when ("2027-01-03"), and `quest` the id of the quest that did it. Both are null if it was before the first finished quest we know.
 */
export function titlesFor({ player, done }) {
  const list = inOrder(done ?? []), won = [], level = player?.level ?? 0;
  const win = (t, q, at) => won.push({ t: { ...t, day: q?.finished_on ?? null, quest: q?.id ?? null }, at });

  // Levels: go back from the XP of today to see after which quest each one was reached.
  const levels = TITLES.filter((t) => t.level && level >= t.level);
  if (levels.length) {
    let xp = xpToReach(level) + (player.xp ?? 0), i = list.length - 1; // XP right after quest i
    for (const t of levels.toSorted((a, b) => b.level - a.level)) {
      const needed = xpToReach(t.level);
      while (i >= 0 && xp - list[i].reward_xp >= needed) xp -= list[i--].reward_xp;
      win(t, list[i], i);
    }
  }

  let left = TITLES.filter((t) => t.have);
  walk(list, (q, counts, i) => {
    let some = false;
    for (const t of left) if (t.have(counts) >= t.need) { win(t, q, i); some = true; }
    if (some) left = left.filter((t) => t.have(counts) < t.need);
  });
  const place = new Map(TITLES.map((t, i) => [t.id, i]));
  return won.sort((a, b) => a.at - b.at || place.get(a.t.id) - place.get(b.t.id)).map((w) => w.t);
}

/** For the open titles that aren't won yet: [{ ...title, have, need }], the closest one first. Hidden titles are never in here. */
export function titlesAhead({ player, done }) {
  const counts = walk(inOrder(done ?? [])), level = player?.level ?? 0;
  return TITLES.filter((t) => !t.hidden).map((t) => ({ ...t, have: t.level ? level : t.have(counts) })).filter((t) => t.have < t.need).sort((a, b) => b.have / b.need - a.have / a.need);
}

/** How many closed seals to draw after the opened ones: the rest of that row and one more. So it never tells how many there are. */
export function closedSeals(wonHidden, inARow = 5) {
  const left = TITLES.filter((t) => t.hidden).length - wonHidden;
  return Math.max(0, Math.min(left, inARow + ((inARow - (wonHidden % inARow)) % inARow)));
}
