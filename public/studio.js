function relicGoal(i) {
  const [, , s, goal] = relicRules[i];
  return s === -1
    ? "Open your first pack"
    : s === -2
      ? "Discover 15 different subjects across all packs"
      : s === -3
        ? "Discover a subject in each of the nine First Edition sets"
        : "Discover " + goal + " different subjects in " + series[s].name;
}
function piece(i) {
  const [name, type, , goal] = relicRules[i],
    won = d.unlocked.includes(i);
  return `<button onclick="exhibit(${i})" class="piece ${won ? "won" : ""}"><img alt="" src="/relics/${i}.webp"><strong>${name}</strong><span>${type}</span><em>${won ? "✓ Earned" : d.progress[i] + " / " + goal}</em></button>`;
}
function shelf() {
  return `<div class="line section"><h2>${ic("gem")} Relics</h2>${btn("View all · " + d.unlocked.length + "/12 →", "gallery()", "bare")}</div><div class="shelf">${[1, 5, 8, 3, 10, 11].map(piece).join("")}</div>`;
}
function gallery() {
  popup(
    "Relic gallery",
    `<p>${d.unlocked.length} of 12 earned · Permanent, non-tradable rewards</p><div class="museum">${relicRules.map((_, i) => piece(i)).join("")}</div>`,
  );
  modal.classList.add("wide");
}
function exhibit(i) {
  const [name, type, s, goal, story] = relicRules[i],
    won = d.unlocked.includes(i);
  popup(
    name,
    `<div class="artifact"><img src="/relics/${i}.webp" alt="${type}"></div><small>${type} · ${won ? "Earned" : "Preview"}</small><p>${story}</p><progress value="${d.progress[i]}" max="${goal}"></progress><p>${relicGoal(i)} · ${d.progress[i]}/${goal}</p>${s >= 0 ? btn("Open " + series[s].name, "pack(" + (firstSet() + s) + ")", "cta") : btn("Browse packs", "nav(1)", "cta")}${btn("All relics", "gallery()")}`,
  );
}
let binderSet = 0,
  binderPage = 0;
function binder(s = binderSet, p = binderPage) {
  binderSet = s;
  binderPage = p;
  const v = series[s],
    pages = Math.ceil(v.art.length / 9),
    found = v.art.filter((_, i) =>
      d.discovered.includes((v.start >> 2) + i),
    ).length;
  const slots = v.art
    .slice(p * 9, p * 9 + 9)
    .map((art, k) => {
      const n = p * 9 + k,
        start = v.start + 4 * n,
        seen = d.discovered.includes(start >> 2);
      const best = [3, 2, 1, 0].find((r) => d.cards[start + r]);
      return `<button class="slot ${seen ? "seen" : ""}" onclick="inspect(${start + (best ?? 0)})"><img src="/art/${art}.webp" alt=""><span>${seen ? "✓ " : ""}${v.subjects[n]}</span></button>`;
    })
    .join("");
  popup(
    "First Edition binder",
    `<select aria-label="Series" onchange="binder(+this.value,0)">${series.map((x, j) => `<option value="${j}" ${s === j ? "selected" : ""}>${x.name}</option>`).join("")}</select><p>${found} / ${v.art.length} subjects discovered · Any finish counts</p>${d.claimedSets?.includes(s) ? "<small>✓ 500 coins collected</small>" : found === v.art.length ? btn("Claim 500 coins", "claimBinder(" + s + ")", "gold") : "<small>Complete this set for 500 coins</small>"}<div class="album">${slots}</div><div class="line pager">${btn("←", "binder(" + s + "," + ((p + pages - 1) % pages) + ")")}<small>Page ${p + 1} / ${pages}</small>${btn("→", "binder(" + s + "," + ((p + 1) % pages) + ")")}</div>${btn("Explore pack", "pack(" + (firstSet() + s) + ")", "cta")}`,
  );
  modal.querySelectorAll(".slot").forEach((el) =>
    el.addEventListener("click", () => {
      modal.insertAdjacentHTML("beforeend", btn("Back to binder", "binder()"));
    }),
  );
}
function styling(i) {
  const tier = i % 4,
    v = volume(i);
  const theme = v
    ? [
        "rift",
        "crystal",
        "wing",
        "scroll",
        "ticket",
        "shield",
        "tablet",
        "portal",
        "ticket",
      ][series.indexOf(v)]
    : i >= 64
      ? i < 3720
        ? "ticket"
        : "shield"
      : ["rift", "ticket", "shield", "wing"][i >> 4];
  return tier === 0 ? "classic" : tier === 1 ? "silver" : theme;
}
function packEffects(i) {
  const s = i - firstSet();
  return s < 0
    ? ""
    : [
        "rift",
        "crystal",
        "wing",
        "scroll",
        "ticket",
        "shield",
        "tablet",
        "portal",
        "ticket",
      ][s];
}
let fresh = [],
  prizes = [];
function pullInfo(j) {
  const id = d.last[j];
  return `<div class="pullmeta">${fresh[j] ? "✦ New card" : "Duplicate"} · ${rar[id % 4]} · ${sets[collection(id)]}</div>`;
}
function awardList() {
  return prizes.length
    ? `<h3>Relics earned</h3><div class="museum prizes">${prizes.map(piece).join("")}</div>`
    : "";
}
document.addEventListener("pointermove", (e) => {
  const item = e.target.closest(
    "dialog .artifact, dialog .premium,dialog .foil",
  );
  if (!item || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = item.getBoundingClientRect(),
    x = (e.clientX - r.left) / r.width,
    y = (e.clientY - r.top) / r.height;
  item.style.rotate = [
    0.5 - y,
    x - 0.5,
    0,
    Math.hypot(0.5 - y, x - 0.5) * 24 + "deg",
  ].join(" ");
  item.style.setProperty("--shine", Math.round(x * 100) + "%");
  item.onpointerleave = () => (item.style.rotate = "none");
});

async function claimBinder(id) {
  if (await api("binderReward", { id })) binder(id, binderPage);
}
