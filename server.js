const app = require("express")(),
  { randomBytes, randomInt, scryptSync } = require("crypto");
const db = new (require("node:sqlite").DatabaseSync)(
  process.env.DB || "vault.db",
);
db.exec(
  "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,pass TEXT,data TEXT); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,name TEXT,expires INTEGER); CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY, giver TEXT,taker TEXT,a INTEGER,b INTEGER); CREATE TABLE IF NOT EXISTS events(name TEXT,action TEXT,time INTEGER,details TEXT)",
);
const q = (s) => db.prepare(s),
  user = (n) => q("SELECT * FROM users WHERE name=?").get(n),
  save = (n, d) =>
    q("UPDATE users SET data=? WHERE name=?").run(JSON.stringify(d), n);
function check(ok, msg = "Invalid request") {
  if (!ok) throw Error(msg);
}
const token = () => randomBytes(24).toString("hex");
const blank = () => ({
  coins: 2450,
  gems: 85,
  dust: 0,
  packs: 0,
  cards: {},
  stars: [],
  locked: [],
  history: [],
  day: "",
  last: [],
  mission: 0,
});
const milestones = require("./public/relics");
const catalog = require("./catalog")();
const series = require("./public/series");
catalog.pools.push(...series.map((s) => [s.start, s.art.length]));
if (catalog.preview && process.env.STRIPE_SECRET_KEY)
  throw Error("Catalog preview requires simulated payments");
db.exec("CREATE TABLE IF NOT EXISTS catalog_version(version TEXT PRIMARY KEY)");
const previous = q("SELECT version FROM catalog_version").get();
if (previous && previous.version !== catalog.version)
  throw Error(
    "Catalog changed. Migrate saved IDs or select a separate database.",
  );
if (catalog.rows.length)
  q("INSERT OR IGNORE INTO catalog_version VALUES(?)").run(catalog.version);
const limits = new Map();
require("./payments")(app, db);
app.use(require("express").json({ limit: "4kb" }));
app.post("/api", (req, res) => {
  try {
    check(req.is("application/json"));
    let { op, name, password, id, a, b, key, currency } = req.body;
    const now = Date.now(),
      today = new Date().toISOString().slice(0, 10),
      sid = req.headers.authorization || "";
    db.exec("BEGIN IMMEDIATE");
    let n = q("SELECT name FROM sessions WHERE token=? AND expires>?").get(
        sid,
        now,
      )?.name,
      row = n && user(n),
      d = row && JSON.parse(row.data),
      session,
      peer;
    if (!n && op === "load") {
      n = "guest-" + token().slice(0, 10);
      d = blank();
      q("INSERT INTO users VALUES(?,?,?)").run(n, "", JSON.stringify(d));
      session = token();
    } else if (["register", "login"].includes(op)) {
      const ip = req.ip,
        l = limits.get(ip) || [];
      const recent = l.filter((x) => now - x < 60000);
      check(recent.length < 15, "Try again in one minute");
      limits.set(ip, [...recent, now]);
      check(
        typeof name === "string" &&
          /^[a-z0-9_]{3,20}$/.test(name) &&
          typeof password === "string" &&
          password.length >= 8,
        "Use 3–20 letters, numbers or underscores and 8+ password characters",
      );
      const hash = scryptSync(password, name, 64).toString("hex");
      if (op === "register") {
        check(row && !row.pass && !user(name), "Name unavailable");
        q("UPDATE users SET name=?,pass=? WHERE name=?").run(name, hash, n);
      } else {
        const target = user(name);
        check(target?.pass === hash, "Incorrect credentials");
        d = JSON.parse(target.data);
      }
      q("DELETE FROM sessions WHERE token=?").run(sid);
      session = token();
      n = name;
    } else {
      check(row, "Session expired. Reload to sign in.");
      const valid = (x) =>
        Number.isInteger(x) &&
        x >= 0 &&
        (x < catalog.count || (x >= 5000 && x < 5500));
      const free = (data, i) => data.cards[i] > 0 && !data.locked.includes(i);
      const add = (data, i) => (data.cards[i] = (data.cards[i] || 0) + 1);
      switch (op) {
        case "load":
          break;
        case "logout":
          q("DELETE FROM sessions WHERE token=?").run(sid);
          break;
        case "daily":
          check(d.day !== today, "Already claimed");
          d.day = today;
          d.coins += 250;
          break;
        case "binderReward":
          d.claimedSets ??= [];
          check(
            Number.isInteger(id) &&
              milestones(d, series).complete.includes(id) &&
              !d.claimedSets.includes(id),
            "Set incomplete or reward already claimed",
          );
          d.coins += 500;
          d.claimedSets.push(id);
          break;
        case "mission":
          check(d.packs >= d.mission + 3);
          d.mission += 3;
          d.coins += 150;
          break;
        case "rip":
          check(
            Number.isInteger(id) &&
              id >= 0 &&
              id < catalog.pools.length &&
              ["coins", "gems"].includes(currency),
          );
          check(key === d.packs, "Pack already opened. Refresh to sync.");
          const price = currency === "coins" ? 500 : 40;
          check(d[currency] >= price, "Insufficient " + currency);
          d[currency] -= price;
          d.packs++;
          d.last = Array.from({ length: 5 }, (_, i) => {
            const roll = randomInt(100),
              tier =
                i === 4
                  ? roll < 80
                    ? 1
                    : roll < 96
                      ? 2
                      : 3
                  : roll < 60
                    ? 0
                    : roll < 90
                      ? 1
                      : roll < 98
                        ? 2
                        : 3;
            const [start, size] = catalog.pools[id];
            const card = start + randomInt(size) * 4 + tier;
            add(d, card);
            return card;
          });
          break;
        case "sandbox":
          check(!process.env.STRIPE_SECRET_KEY);
          check([50, 110, 280].includes(id));
          d.gems += id;
          d.history.unshift({ id, now });
          break;
        case "stars":
        case "locked":
          check(valid(id) && d.cards[id]);
          d[op] = d[op].includes(id)
            ? d[op].filter((x) => x !== id)
            : [...d[op], id];
          break;
        case "dust":
          check(valid(id) && free(d, id) && d.cards[id] > 1);
          d.cards[id]--;
          d.dust += 5 * 4 ** (id % 4);
          break;
        case "craft":
          check(valid(id) && d.dust >= 25 * 4 ** (id % 4));
          d.dust -= 25 * 4 ** (id % 4);
          add(d, id);
          break;
        case "find":
        case "offer":
          check(
            row.pass &&
              typeof name === "string" &&
              name !== n &&
              user(name)?.pass,
            "Sign in and enter another collector’s username",
          );
          const targetData = JSON.parse(user(name).data);
          peer = { ...targetData.cards };
          for (const locked of targetData.locked) delete peer[locked];
          if (op === "offer") {
            check(
              valid(a) && valid(b) && a !== b && free(d, a) && peer[b] > 0,
              "Choose two different available cards",
            );
            q("INSERT INTO offers(giver,taker,a,b) VALUES(?,?,?,?)").run(
              n,
              name,
              a,
              b,
            );
          }
          break;
        case "cancel":
        case "accept": {
          const t = q("SELECT * FROM offers WHERE id=?").get(id);
          check(t && [t.giver, t.taker].includes(n), "Offer unavailable");
          if (op === "accept") {
            const other = JSON.parse(user(t.giver).data);
            check(
              n === t.taker && free(other, t.a) && free(d, t.b),
              "Card locked or unavailable",
            );
            other.cards[t.a]--;
            d.cards[t.b]--;
            add(other, t.b);
            add(d, t.a);
            Object.assign(other, milestones(other, series));
            save(t.giver, other);
          }
          q("DELETE FROM offers WHERE id=?").run(id);
          break;
        }
        case "notify":
          d.notify = !d.notify;
          break;
        default:
          check(false);
      }
    }
    if (session)
      q("INSERT INTO sessions VALUES(?,?,?)").run(session, n, now + 2592000000);
    Object.assign(d, milestones(d, series));
    save(n, d);
    if (!["load", "find"].includes(op))
      q("INSERT INTO events VALUES(?,?,?,?)").run(
        n,
        op,
        now,
        JSON.stringify({
          id,
          a,
          b,
          currency,
          draw: op === "rip" ? d.last : null,
        }),
      );
    let offers = q("SELECT * FROM offers WHERE giver=? OR taker=?").all(n, n);
    db.exec("COMMIT");
    res.json({
      ...d,
      n,
      session,
      peer,
      offers,
      today,
      catalog: req.body.version === catalog.version ? undefined : catalog.rows,
      version: catalog.version,
      preview: catalog.preview,
      stripe: !!process.env.STRIPE_SECRET_KEY,
    });
  } catch (e) {
    if (db.isTransaction) db.exec("ROLLBACK");
    res.status(400).json({ error: e.message });
  }
});
app.use(require("express").static("public"));
app.listen(process.env.PORT || 3000);
