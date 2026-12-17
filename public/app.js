const $ = (s) => document.querySelector(s),
  modal = $("dialog");
let d,
  page = 0,
  group = -1,
  filter = "Owned",
  busy = false,
  slide = 0,
  term = "";
const sets = [
    "Shadow Realm",
    "Cricket Elite",
    "Football Rivals",
    "Mythic Wilds",
  ],
  colors = ["#a540ff", "#1683fc", "#ff344d", "#ea842d"],
  rar = ["Common", "Rare", "Epic", "Legendary"],
  tints = ["#cad0ec", "#40caff", "#db61ff", "#ffcc47"],
  names =
    "Raiken|Akari|Ren|Onyx|Arjun Dev|Ishan Rao|Kabir Ali|Raj Sen|Nico West|Leo Costa|Teo Silva|Kai Park|Ember Drake|Frostwing|Elara|Sol King".split(
      "|",
    );
let matches = [],
  version,
  ids = Array.from({ length: 64 }, (_, i) => i),
  title = (i) =>
    (i >= 5000 ? subject(i) : i < 64 ? names[i >> 2] : matchLabel(i)) +
    " · " +
    rar[i % 4],
  ic = (x) => '<i data-lucide="' + x + '"></i>',
  btn = (label, act, c = "") =>
    `<button class="${c}" onclick="${act}">${label}</button>`,
  icons = () => lucide.createIcons();
function error(msg) {
  let el = modal.open ? $("#err") : $("aside");
  el.textContent = msg;
  setTimeout(() => (el.textContent = ""), 4000);
}
async function api(op, data = {}) {
  if (busy) return false;
  busy = true;
  try {
    const native = window.Capacitor?.isNativePlatform();
    if (native && !window.mobileServer)
      throw Error("Set mobileServer in config.js to the HTTPS server URL.");
    const res = native
      ? await window.Capacitor.nativePromise("CapacitorHttp", "request", {
          url: window.mobileServer + "/api",
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: localStorage.sid || "",
          },
          data: { op, version, ...data },
        })
      : await fetch("/api", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: localStorage.sid || "",
          },
          body: JSON.stringify({ op, version, ...data }),
        });
    const r = native ? res.data : await res.json();
    if (res.status !== 200) throw Error(r.error);
    if (r.session) localStorage.sid = r.session;
    if (r.catalog) {
      matches = r.catalog;
      version = r.version;
      ids = Array.from({ length: 64 + matches.length * 4 }, (_, i) => i);
      sets.splice(4);
      colors.splice(4);
      if (matches.length) {
        sets.push("ODI Archives", "Goal Archives");
        colors.push("#00cda3", "#308eff");
      }
      ids.push(...Array.from({ length: 500 }, (_, i) => 5000 + i));
      sets.push(...series.map((v) => v.name));
      colors.push(...series.map((v) => v.color));
    }
    d = r;
    render();
    return true;
  } catch (e) {
    error(e.message);
    return false;
  } finally {
    busy = false;
  }
}
function popup(label, html) {
  modal.classList.remove("wide");
  modal.style.removeProperty("--glow");
  modal.innerHTML = `<div class=line><h2>${label}</h2>${btn(ic("x"), "modal.close()", "bare")}</div><div id=err role=alert></div>${html}`;
  modal.showModal();
  modal.scrollTop = 0;
  icons();
}
function nav(i) {
  modal.close();
  page = i;
  group = -1;
  term = "";
  filter = "Owned";
  render();
  scrollTo(0, 0);
  api("load");
}
function firstSet() {
  return sets.length - series.length;
}
function volume(i) {
  return series.findLast((v) => v.start <= i);
}
function subject(i) {
  const v = volume(i);
  return v.subjects[(i - v.start) >> 2];
}
function cover(i) {
  return i >= firstSet()
    ? "art/" + series[i - firstSet()].art[0]
    : [0, 4, 9, 12, "art/m4", "art/m10"][i];
}
function foil(i) {
  return `<div class="foil wrap-${packEffects(i)}" style="--t:${colors[i]};--img:url('/${cover(i)}.webp')"><small>RipVerse</small><div>${sets[i].replace(" ", "<br>")}</div><small>5 cards</small></div>`;
}
function packs() {
  return (
    "<div class=packs>" +
    sets
      .map(
        (s, i) =>
          `<button class=tile style="order:${i >= firstSet() ? 0 : 1};--t:${colors[i]}" onclick="pack(${i})">${foil(i)}<h3>${s}</h3><span class=coin>◉</span> 500</button>`,
      )
      .join("") +
    "</div>"
  );
}
function collection(i) {
  if (i >= 5000) return firstSet() + series.indexOf(volume(i));
  return i < 64 ? i >> 4 : i < 3720 ? 4 : 5;
}
function match(i) {
  return matches[(i - 64) >> 2];
}
function matchLabel(i) {
  const [day, a, b, x, y, , gender] = match(i);
  return [
    a,
    x + "–" + y,
    b,
    day,
    gender ? (gender === "female" ? "Women" : "Men") : "Football",
  ].join(" ");
}
function credits() {
  popup(
    "Score sources",
    `<p>Contains information from <a href="https://cricsheet.org/">Cricsheet</a> which is made available under the <a href="https://opendatacommons.org/licenses/by/1-0/">Open Data Commons Attribution License 1.0</a>.</p><p>We calculated innings totals from ODI deliveries and selected completed matches through 2024.</p><p>Football scores at 90 minutes come from <a href="https://github.com/openfootball/worldcup.json">OpenFootball</a>, dedicated to the public domain. Extra time and penalties are excluded.</p><p>Original graphics. No affiliation with players, teams or organizers.</p>`,
  );
}
function browse() {
  nav(2);
  filter = "First edition";
  render();
}
function moment(i) {
  const [day, a, b, x, y] = match(i),
    cricket = i < 3720;
  const special = {
    "2022-12-18": [
      "The Final Dance",
      "Two goals apiece after 90 minutes. Extra time brought another goal for each side before Argentina prevailed on penalties.",
    ],
    "2023-11-19": [
      "A Silent Stadium",
      "India set a target of 241. Australia reached it with six wickets in hand, ending India’s unbeaten run in the tournament.",
    ],
    "2014-07-08": [
      "Seven Goal Storm",
      "Germany struck five times before half-time. Brazil scored in the final minute, long after the semi-final had slipped away.",
    ],
  }[day];
  if (special && ["Argentina", "India", "Brazil"].includes(a)) return special;
  if (cricket)
    return y > x
      ? [
          y > 300 ? "Beyond Three Hundred" : "The Pursuit",
          a +
            " set a target of " +
            (x + 1) +
            ". " +
            b +
            " reached it, finishing on " +
            y +
            " runs.",
        ]
      : [
          x - y < 10 ? "On a Knife Edge" : "Hold the Line",
          b +
            " needed " +
            (x + 1) +
            " to win. " +
            a +
            " defended " +
            x +
            " by " +
            (x - y) +
            " runs.",
        ];
  return x === y
    ? [
        x ? "Dead Heat" : "Unbroken",
        a +
          " and " +
          b +
          " were level after 90 minutes with " +
          x +
          " goals each.",
      ]
    : [
        Math.abs(x - y) === 1 ? "One Goal Apart" : "Open Floodgates",
        (x > y ? a : b) +
          " led by " +
          Math.abs(x - y) +
          " at 90 minutes. " +
          (x + y) +
          (x + y === 1
            ? " goal decided regulation time."
            : " goals lit up the scoreboard."),
      ];
}
const finishes = ["Studio", "Silver foil", "Prismatic", "Solar gold"];
function card(i, detail = true) {
  const v = volume(i),
    archive = i >= 64 && !v,
    tier = i % 4;
  const image = v
    ? "art/" + v.art[(i - v.start) >> 2]
    : archive
      ? "art/m" + ((i < 3720 ? 0 : 8) + (((i >> 2) * 5 + tier * 3) % 8))
      : i >> 2;
  const name = v ? subject(i) : archive ? moment(i)[0] : names[i >> 2];
  const desc = archive
    ? match(i)[1] + " • " + match(i)[2] + " • " + match(i)[0].slice(0, 4)
    : finishes[tier];
  return `<button class="card premium ${styling(i)} tier${tier} ${archive ? "score" : ""}" style="--t:${tints[tier]};--img:url('/${image}.webp')" onclick="${detail ? "inspect(" + i + ")" : "this.blur()"}"><small>${rar[tier]} ${d.stars.includes(i) ? "♥" : ""}</small><div><b>${name}</b><span>${desc}</span><small>№ ${String(i + 1).padStart(4, "0")} · ×${d.cards[i] || 0}</small></div></button>`;
}
function flipCard(i) {
  const el = modal.querySelector(".premium");
  const v = volume(i),
    story = v
      ? v.lore
      : i >= 64
        ? moment(i)[1]
        : "An original member of the founding RipVerse collection.";
  const back = el.classList.toggle("reverse");
  if (back) {
    el.dataset.front = el.innerHTML;
    el.innerHTML = `<small>RIPVERSE • ${finishes[i % 4]}</small><article><h3>${v ? subject(i) : i >= 64 ? moment(i)[0] : names[i >> 2]}</h3><p>${story}</p>${!v && i >= 64 ? matchLabel(i) : sets[collection(i)]}</article><small>№ ${i + 1}</small>`;
  } else el.innerHTML = el.dataset.front;
  $("#turn").textContent = back ? "Show artwork" : "Flip for story";
}
const owned = () => ids.filter((i) => d.cards[i]);
function render() {
  $("header").innerHTML =
    `<div><div class=brand>RIPVERSE</div><nav>${["Home", "Packs", "Vault", "Trade", "Arena"].map((s, i) => btn(ic(["house", "package", "layers", "arrow-left-right", "swords"][i]) + s, "nav(" + i + ")", page === i ? "active" : "")).join("")}</nav><div class=wallet>${btn("<span class=coin>◉</span>" + d.coins.toLocaleString() + ic("plus"), "store()")}${btn("<span class=gem>◆</span>" + d.gems + ic("plus"), "store()")}${btn(d.n[0].toUpperCase(), "profile()", "avatar")}</div></div>`;
  $("main").innerHTML = [
    home,
    () => "<h2 class=section>Rip Packs</h2>" + packs(),
    vault,
    trades,
    () =>
      `<div class=hero><span class=tag>Coming soon</span><h1>Arena</h1><p>Build your squad for future card battles.</p>${btn(d.notify ? "Joined waitlist ✓" : "Join waitlist", "api('notify')", "cta")}</div>`,
  ][page]();
  if (matches.length)
    $("main").insertAdjacentHTML(
      "beforeend",
      `<footer>${d.preview ? "Review preview · " : ""}Scores from Cricsheet (ODC-By 1.0) and OpenFootball ${btn("Sources & licenses", "credits()", "bare")}</footer>`,
    );
  if (page === 2) {
    $("main input").value = term;
    grid();
  }
  icons();
}
function highlights() {
  if (!matches.length) return "";
  const picks = ["2022-12-18", "2023-11-19", "2014-07-08"]
    .map((day) => matches.findIndex((row) => row[0] === day))
    .filter((n) => n >= 0);
  return `<div class="line section"><h2>${ic("trophy")} Iconic moments</h2></div><div class="moments">${picks.map((n) => card(67 + n * 4)).join("")}</div>`;
}
function home() {
  return `<section class=hero><div class=tag>${ic("zap")} Volume 01 • New release</div><h1>Shadow<br>Ascension</h1><p>24 guardians • 96 collectible cards</p>${btn("Explore pack " + ic("arrow-right"), "pack(" + firstSet() + ")", "cta")}</section>
<div class="reward line"><div class=row>${ic("gift")}<div><h3>Daily reward</h3><p>${d.day === d.today ? "Resets at midnight UTC" : "Collect 250 free coins today"}</p></div></div>${d.day === d.today ? "✓ Claimed" : btn("Claim +250", "api('daily')", "cta gold")}</div>
${shelf()}<div class="line section"><h2>${ic("sparkles")} First edition</h2>${btn("Browse 500 →", "browse()", "bare")}</div><div class="showcase">${[5003, 5179, 5231, 5323, 5371, 5451].map((i) => card(i)).join("")}</div>
${highlights()}<div class="line section"><h2>${ic("flame")} All packs</h2>${btn("View all " + ic("chevron-right"), "nav(1)", "bare")}</div>${packs()}
<div class="line section"><h2>Latest pulls</h2>${btn("My vault →", "nav(2)", "bare")}</div><div class=grid>${d.last.map((i) => card(i)).join("")}</div>${d.last.length ? "" : "<p>Open your first pack to see your cards here.</p>"}`;
}
function pack(i) {
  popup(
    sets[i],
    foil(i) +
      `<p>5 cards • 1 guaranteed Rare or better</p>${i >= firstSet() ? btn("View binder · " + series[i - firstSet()].art.length + " subjects", "binder(" + (i - firstSet()) + ",0)", "bare binderLink") : ""}<details><summary>View odds</summary><p>First four slots each have 60% Common, 30% Rare, 8% Epic and 2% Legendary. Final slot has 80% Rare, 16% Epic and 4% Legendary. ${i >= firstSet() ? series[i - firstSet()].art.length + " equally likely subjects, each in four finishes." : i < 4 ? "All four characters are equally likely." : "Each of the " + (i === 4 ? 914 : 320) + " matches is equally likely. Scores show " + (i === 4 ? "runs in innings order." : "90 minutes only.")} Duplicates possible.</p></details>${btn("Open pack · ◉ 500", `rip(${i},'coins')`, "cta gold")}${btn("Open with ◆ 40", `rip(${i},'gems')`)}`,
  );
}
async function rip(i, currency) {
  const before = d;
  if (!(await api("rip", { id: i, currency, key: d.packs }))) return;
  fresh = d.last.map((id, j) => !before.cards[id] && d.last.indexOf(id) === j);
  prizes = d.unlocked.filter((id) => !before.unlocked.includes(id));
  popup(
    "Rip your pack",
    foil(i) +
      "<p>Swipe across the wrapper or tap to rip</p>" +
      btn("Rip now", "tear()", "cta") +
      btn("Reveal all", "summary()"),
  );
  let start;
  modal.querySelector(".foil").onpointerdown = (e) => (start = e.clientX);
  modal.querySelector(".foil").onpointermove = (e) => {
    if (e.buttons && Math.abs(e.clientX - start) > 55) tear();
  };
  modal.querySelector(".foil").onclick = tear;
}
function tear() {
  const f = modal.querySelector(".foil");
  if (!f || f.classList.contains("tear")) return;
  const top = f.cloneNode(true);
  top.classList.add("strip");
  f.append(top);
  for (let i = 0; i < 5; i++) {
    const shard = document.createElement("i");
    shard.className = "burst";
    shard.style.setProperty("--n", i - 2);
    f.append(shard);
  }
  f.classList.add("tear");
  setTimeout(() => {
    if (modal.open && f.isConnected) reveal(0);
  }, 520);
}
function reveal(i) {
  if (i === 5) return summary();
  navigator.vibrate?.(30);
  popup(
    "Card " + (i + 1) + " / 5",
    card(d.last[i], false) +
      pullInfo(i) +
      btn(i === 4 ? "Finish" : "Next card", "reveal(" + (i + 1) + ")", "cta") +
      btn("Reveal all", "summary()"),
  );
  modal.style.setProperty("--glow", tints[d.last[i] % 4]);
  $("dialog .card").classList.add("revealed");
  if (d.last[i] % 4 >= 2) {
    const sparks = document.createElement("div");
    sparks.className = "sparks";
    sparks.innerHTML = Array.from(
      { length: 24 },
      (_, k) =>
        `<i style="--angle:${k * 15}deg;--reach:${105 + (k % 5) * 26}px"></i>`,
    ).join("");
    modal.append(sparks);
  }
  $("dialog .card").onclick = () => reveal(i + 1);
}
function summary() {
  popup(
    "Pack collected",
    "<p>Saved to your vault · " +
      fresh.filter(Boolean).length +
      " new cards</p><div class=grid>" +
      d.last.map((i) => card(i)).join("") +
      "</div>" +
      awardList() +
      btn("My vault", "nav(2)", "cta") +
      btn("Another pack", "pack(" + collection(d.last[0]) + ")") +
      btn("Share pulls", "share()"),
  );
}
async function share() {
  let text = "My RipVerse pulls — " + d.last.map(title).join(", ");
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      error("Copied!");
    }
  } catch {
    error(text);
  }
}
function vault() {
  return `<div class="row tools">${btn(ic("book-open") + " Binder", "binder()")}${btn(ic("gem") + " Relics · " + d.unlocked.length + "/12", "gallery()")}</div><div class=line><h2>My Vault</h2><span>${owned().length} / ${ids.length} collected</span></div><progress max=${ids.length} value=${owned().length}></progress><div class="row wrap"><select onchange="group=+this.value;grid()">${["All collections", ...sets].map((s, i) => `<option value=${i - 1} ${group === i - 1 ? "selected" : ""}>${s}</option>`).join("")}</select><select onchange="filter=this.value;grid()">${["Owned", "Duplicates", "Favorites", "Missing", "All", "First edition", ...rar].map((s) => `<option ${s === filter ? "selected" : ""}>${s}</option>`).join("")}</select><input placeholder="Search cards" oninput="term=this.value;grid()"><span>✦ ${d.dust} dust</span></div><div id=cards></div>`;
}
function grid(offset = 0) {
  const hits = ids.filter(
    (i) =>
      (group < 0 || collection(i) === group) &&
      (title(i) + (i >= 64 && i < 5000 ? moment(i)[0] : ""))
        .toLowerCase()
        .includes(term.toLowerCase()) &&
      (filter === "All" ||
        (filter === "First edition" && i >= 5000) ||
        (filter === "Missing"
          ? !d.cards[i]
          : d.cards[i] &&
            (filter === "Owned" ||
              (filter === "Favorites" && d.stars.includes(i)) ||
              (filter === "Duplicates" && d.cards[i] > 1) ||
              rar[i % 4] === filter))),
  );
  if (arguments.length) scrollTo(0, 0);
  $("#cards").innerHTML = hits.length
    ? "<div class=grid>" +
      hits
        .slice(offset, offset + 72)
        .map((i) => card(i))
        .join("") +
      "</div>" +
      (hits.length > 72
        ? `<div class="line section">${offset ? btn("Previous", "grid(" + (offset - 72) + ")") : ""}<span>${offset + 1}–${Math.min(offset + 72, hits.length)} of ${hits.length}</span>${offset + 72 < hits.length ? btn("Next", "grid(" + (offset + 72) + ")") : ""}</div>`
        : "")
    : "<div class=panel><p>No cards here yet.</p>" +
      btn("Explore packs", "nav(1)", "cta") +
      "</div>";
}
function inspect(i) {
  const action = (s, op) => btn(s, `change('${op}',${i})`);
  popup(
    sets[collection(i)],
    card(i, false) +
      `<button id="turn" onclick="flipCard(${i})">Flip for story</button>` +
      (i >= 64 && i < 5000
        ? `<p>${i < 3720 ? "ODI · innings totals · Cricsheet #" + match(i)[5] : "Football · 90 minutes · OpenFootball"}</p>`
        : "") +
      `<p>#${i + 1} · ${title(i)} · ${d.dust} dust</p>` +
      (d.cards[i]
        ? action(
            d.stars.includes(i) ? "♥ Remove favorite" : "♡ Favorite",
            "stars",
          ) +
          action(
            d.locked.includes(i)
              ? "Unlock"
              : "Lock against trades and dismantling",
            "locked",
          ) +
          (d.cards[i] > 1 && !d.locked.includes(i)
            ? action(
                "Dismantle extra copy for " + 5 * 4 ** (i % 4) + " dust",
                "dust",
              )
            : "")
        : "") +
      action("Craft for " + 25 * 4 ** (i % 4) + " dust", "craft"),
  );
  modal.querySelector(".card").onclick = () => flipCard(i);
}
async function change(op, id) {
  if (
    ["dust", "craft"].includes(op) &&
    !confirm(
      "Confirm " +
        (op === "dust" ? "dismantling" : "crafting") +
        " " +
        title(id) +
        "?",
    )
  )
    return;
  if (await api(op, { id })) inspect(id);
}
function store() {
  popup(
    "Wallet",
    `<p>◉ ${d.coins} coins • ◆ ${d.gems} gems</p><div class=panel><h3>Open 3 packs · ${Math.min(3, d.packs - d.mission)}/3</h3>${d.packs - d.mission >= 3 ? btn("Claim 150 coins", "api('mission').then(store)") : "<p>Earn 150 coins</p>"}</div><h3>Gem store · Sandbox</h3><p>Test purchases only. No charges or cash value.</p>${[50, 110, 280].map((n, i) => btn("◆ " + n + " · ₹" + [49, 99, 249][i], `checkout(${n})`)).join("")}<h3 class=section>Test history</h3>${d.history.map((h) => "<p>" + new Date(h.now).toLocaleString() + " · +" + h.id + " gems</p>").join("") || "No purchases"}`,
  );
}
async function checkout(id) {
  if (d.stripe) {
    if (window.Capacitor?.isNativePlatform())
      return error("Store purchases are unavailable in this mobile build.");
    const r = await fetch("/checkout", {
      method: "POST",
      headers: {
        Authorization: localStorage.sid,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id }),
    });
    const data = await r.json();
    if (data.url) location.assign(data.url);
    else error(data.error);
    return;
  }
  if (
    confirm("Simulate purchase of " + id + " gems? No charge.") &&
    (await api("sandbox", { id }))
  )
    store();
}
function profile() {
  popup(
    "Collector profile",
    `<h3 class=section>${d.n}</h3><p>${d.packs} packs opened • ${owned().length} unique cards</p>${d.n.startsWith("guest-") ? `<p>Create an account to keep guest progress and trade. Signing into an existing account replaces this guest session.</p><input id=username placeholder="Username" autocomplete=username><input type=password id=pw placeholder="Password (8+ characters)">${btn("Save guest collection", "auth('register')", "cta")}${btn("Sign in", "auth('login')")}` : btn("Sign out", "api('logout').then(ok=>ok&&location.reload())")}${btn("Wallet & missions", "store()")}`,
  );
}
async function auth(op) {
  if (
    await api(op, {
      name: $("#username").value.toLowerCase(),
      password: $("#pw").value,
    })
  )
    modal.close();
}
function trades() {
  return `<div class=line><h2>Card trading</h2>${btn("Refresh", "nav(3)")}</div><div class=panel><p>Exchange one card with another collector. Locked cards cannot be traded.</p>${d.n.startsWith("guest-") ? btn("Create account or sign in", "profile()", "cta") : '<div class="row wrap"><input id=target placeholder="Collector username">' + btn("Find collector", "findPeer()", "cta") + "</div>"}</div><h3>Pending offers</h3>${d.offers.map((t) => `<div class=panel><p>${t.giver} offers ${title(t.a)} for ${t.taker}’s ${title(t.b)}</p><div class=row>${t.taker === d.n ? btn("Accept", `resolveOffer('accept',${t.id})`, "cta") : ""}${btn(t.giver === d.n ? "Cancel" : "Decline", `resolveOffer('cancel',${t.id})`)}</div></div>`).join("") || "<p>No offers yet.</p>"}`;
}
async function resolveOffer(op, id) {
  if (op === "cancel" || confirm("Confirm this permanent exchange?"))
    await api(op, { id });
}
async function findPeer() {
  const name = $("#target").value.toLowerCase();
  if (!(await api("find", { name }))) return;
  if (
    !owned().some((i) => !d.locked.includes(i)) ||
    !ids.some((i) => d.peer[i])
  )
    return error("Both collectors need an unlocked card to trade.");
  const options = (list) =>
    list.map((i) => `<option value=${i}>${title(i)}</option>`).join("");
  popup(
    "Trade with " + name,
    "<p>You give</p><select id=give>" +
      options(owned().filter((i) => !d.locked.includes(i))) +
      "</select><p>You receive</p><select id=get>" +
      options(ids.filter((i) => d.peer[i])) +
      "</select>" +
      btn("Send offer", `sendOffer('${name}')`, "cta"),
  );
}
async function sendOffer(name) {
  if (
    await api("offer", {
      name,
      a: parseInt($("#give").value),
      b: parseInt($("#get").value),
    })
  )
    modal.close();
}
api("load");
