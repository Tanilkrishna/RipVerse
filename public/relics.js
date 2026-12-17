const relicRules = [
  [
    "First Light",
    "Holographic foil",
    -1,
    1,
    "The first glint of a new collection.",
  ],
  [
    "Riftbreaker",
    "Breakout",
    0,
    4,
    "Only the hilt remained inside the mirror.",
  ],
  [
    "Winterheart",
    "Crystal",
    1,
    4,
    "One drop of the old ocean still moves inside the ice.",
  ],
  [
    "Dawn King",
    "Sun tablet",
    6,
    4,
    "The gates open when sunlight touches the crown.",
  ],
  [
    "Last Panel",
    "Manga",
    3,
    3,
    "The duel ended in the space between two panels.",
  ],
  ["Sky Sovereign", "Die-cut", 2, 4, "Each scale holds a different sunrise."],
  [
    "Frostfire",
    "Glass",
    -2,
    15,
    "The phoenix left a single feather in the glacier.",
  ],
  [
    "Royal Volley",
    "Shield",
    5,
    4,
    "The strike that tore the crest from the stadium gate.",
  ],
  [
    "Night Session",
    "Ticket",
    4,
    4,
    "One seat above the boundary. One catch in the crowd.",
  ],
  [
    "Silent Road",
    "Scroll",
    3,
    7,
    "The path appears only while the petals are falling.",
  ],
  [
    "Event Horizon",
    "Portal",
    7,
    4,
    "The last keeper opened the door between stars.",
  ],
  [
    "Founders’ Mark",
    "Dragon coin",
    -3,
    9,
    "Nine worlds, struck into a single piece of gold.",
  ],
];
function milestones(data, sets) {
  const seen = new Set(data.discovered || []);
  for (const [key, count] of Object.entries(data.cards))
    if (count > 0) seen.add(+key >> 2);
  const counts = sets.map(
    (v) => v.art.filter((_, i) => seen.has((v.start >> 2) + i)).length,
  );
  const progress = relicRules.map(([, , s, goal]) =>
    Math.min(
      goal,
      s === -1
        ? data.packs
        : s === -2
          ? seen.size
          : s === -3
            ? counts.filter(Boolean).length
            : counts[s],
    ),
  );
  return {
    complete: counts.flatMap((c, i) => (c === sets[i].art.length ? [i] : [])),
    discovered: [...seen],
    progress,
    unlocked: progress.flatMap((p, i) => (p === relicRules[i][3] ? [i] : [])),
  };
}
if (typeof module !== "undefined") module.exports = milestones;
