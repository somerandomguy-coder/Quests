// Movement on or off. Windows can have animations switched off (the owner's PC has), and then
// `prefers-reduced-motion` is always "reduce". So the app starts with what Windows says and offers a button.
// In CSS, put every movement under `[data-motion="on"]`. In JS, ask `motion.on`.

const KEY = "quests-motion";
const system = matchMedia("(prefers-reduced-motion: reduce)");
const saved = () => localStorage.getItem(KEY);

function apply() {
  document.documentElement.dataset.motion = motion.on ? "on" : "off";
  dispatchEvent(new Event("motionchange"));
}

export const motion = {
  get on() {
    return (saved() ?? (system.matches ? "off" : "on")) === "on";
  },
  set on(value) {
    localStorage.setItem(KEY, value ? "on" : "off");
    apply();
  },
};

system.addEventListener("change", apply);
apply();
