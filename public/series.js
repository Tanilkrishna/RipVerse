const run = (sheet, start, count) =>
  Array.from({ length: count }, (_, i) => sheet + (i + start));
const volumes = [
  [
    "Shadow Ascension",
    "#ad56ff",
    [...run("a", 0, 4), ...run("s", 0, 16), ...run("g", 12, 4)],
    "Raiken Akari Zephyr Kael Nyra Oren Vespa Noct Sora Zarek Ruki Aris Kira Juno Rei Lyric Fen Onari Mika Vale Niko Dusk Riven Rhea",
    "At the last bell, every shadow in the capital broke free. Only the guardians of the eastern wall remember which ones belonged to them.",
  ],
  [
    "Elemental Dynasty",
    "#ff6932",
    [...run("e", 0, 16), ...run("a", 4, 4)],
    "Sinder Vala Ashen Pyra Neris Mira Sho Marina Bram Ivy Granite Dahlia Altair Aria Gale Cirra Flint Shiver Leaf Typhoon",
    "Four houses share a single crown. Every solstice the river changes course, carrying it to the next ruler. This year the water ran uphill.",
  ],
  [
    "Dragon Sovereigns",
    "#24ddff",
    [...run("c", 0, 4), ...run("d", 0, 8)],
    "Sundiver Frostveil Halo Umbra Pearl Obsidian Blossom Aurora Daybreak Bloodmoon Tide Opal",
    "Each dragon carries a shard of the first sunrise beneath its scales. When the twelve take flight together, the polar night ends.",
  ],
  [
    "Samurai Reborn",
    "#ff4264",
    [...run("d", 8, 8), ...run("a", 8, 4)],
    "Renji Hana Yori Kiku Iori Tsuyu Koji Rin Mako Nao Seiji Ami",
    "A calligrapher painted a hidden road through the mountains. Twelve exiles crossed it before the ink dried. The last one brought back a map.",
  ],
  [
    "Fantasy Cricket",
    "#16d3ab",
    [...run("c", 8, 4), ...run("p", 0, 8)],
    "Blaze Frost Viper Nova Meteor Storm Jet Quartz Comet Volt Surge Orbit",
    "At the floating ground of Oris, gravity changes after every over. The best players can read the shift from the way the bails tremble.",
  ],
  [
    "Fantasy Football",
    "#388aff",
    [...run("c", 12, 4), ...run("p", 8, 8)],
    "Solar Polar Thorn Phantom Dante Aero Cruz Dash Bolt Axel Leo Zenith",
    "A passing storm powers the pitch. Every strike leaves a trail in the air, and every keeper learns to read tomorrow’s shot in yesterday’s lightning.",
  ],
  [
    "Golden Legends",
    "#ffba39",
    [...run("g", 0, 8), ...run("a", 12, 4)],
    "Auron Seris Toran Sela Rune Lux Eira Solon Orin Astra Talos Iris",
    "The city offered its guardians a statue for each battle won. At dawn the statues walked out of the square to defend the gates themselves.",
  ],
  [
    "Celestial Beings",
    "#ec73ff",
    [...run("c", 4, 4), ...run("g", 8, 4)],
    "Helio Lune Eden Eclipse Vega Lyra Solis Aster",
    "The last star went dark three centuries ago. These eight keepers are carrying its light home, one constellation at a time.",
  ],
  [
    "Stadium Stories",
    "#fb904e",
    run("m", 0, 13),
    "Opening_Drive Golden_Arm Full_Stretch Into_the_Sun Night_Shift Thunder_Run Last_Dive Skybound Firestrike Safe_Hands Net_Breaker One_Voice Midnight_Kick",
    "From the fictional Sky League finals. The lights went out just before the opening whistle. Thousands of fans lit the stands with their phones.",
  ],
];
let nextID = 5000;
const series = volumes.map(([name, color, art, labels, lore]) => {
  const start = nextID;
  nextID += art.length * 4;
  const subjects = labels.split(" ").map((x) => x.replaceAll("_", " "));
  if (subjects.length !== art.length) throw Error(name);
  return { name, color, art, subjects, lore, start };
});
if (typeof module !== "undefined") module.exports = series;
