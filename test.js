const { spawn } = require("node:child_process"),
  assert = require("node:assert/strict");
const port = 32149,
  server = spawn(process.execPath, ["server.js"], {
    env: { ...process.env, DB: ":memory:", PORT: port },
  });
function client() {
  let token = "";
  return async (op, fields = {}, status = 200) => {
    const res = await fetch("http://localhost:" + port + "/api", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: token },
      body: JSON.stringify({ op, ...fields }),
    });
    const data = await res.json();
    assert.equal(res.status, status, JSON.stringify(data));
    token = data.session || token;
    return data;
  };
}
async function test() {
  await new Promise((r) => setTimeout(r, 800));
  const x = client(),
    y = client(),
    pass = { password: "test-key-123" };
  await x("load");
  await y("load");
  await x("register", { name: "alice", ...pass });
  await y("register", { name: "bob", ...pass });
  await x("daily");
  await x("daily", {}, 400);
  const buy = { id: 0, key: 0, currency: "coins" },
    p = await x("rip", buy),
    r = await y("rip", { ...buy, id: 1 });
  assert.equal(p.last.length, 5);
  assert.equal(p.coins, 2200);
  assert(p.last[4] % 4);
  await x("rip", buy, 400);
  const a = p.last[0],
    b = r.last[0];
  await y("locked", { id: b });
  assert.equal((await x("find", { name: "bob" })).peer[b], undefined);
  await x("offer", { name: "bob", a, b }, 400);
  await y("locked", { id: b });
  const { offers } = await x("offer", { a, b, name: "bob" }),
    id = offers[0].id;
  await x("locked", { id: a });
  await y("accept", { id }, 400);
  await x("locked", { id: a });
  await y("accept", { id });
  await y("accept", { id }, 400);
  const sync = client();
  assert.equal((await sync("login", { name: "alice", ...pass })).cards[b], 1);
  assert.equal((await y("load")).cards[a], 1);
  assert.equal((await x("sandbox", { id: 50 })).gems, 135);
  const z = client();
  await z("load");
  await z("mission", {}, 400);
  await z("craft", { id: 0 }, 400);
  await z("sandbox", { id: 99 }, 400);
  await z("sandbox", { id: 280 });
  let state;
  for (let key = 0; key < 9; key++)
    state = await z("rip", { id: 0, key, currency: "gems" });
  await z("rip", { id: 1, key: 9, currency: "gems" }, 400);
  for (const [k, count] of Object.entries(state.cards)) {
    const id = Number(k);
    for (let i = 1; i < count; i++) state = await z("dust", { id });
    await z("dust", { id }, 400);
  }
  const result = await z("craft", { id: 16 });
  assert.equal(result.cards[16], 1);
  assert.equal(result.dust, state.dust - 25);
  for (let i = 0; i < 3; i++) await z("mission");
  await z("mission", {}, 400);
  await x("logout");
  await x("daily", {}, 400);
  await x("login", { name: "alice", password: "incorrect" }, 400);
  console.log(
    "Crafting, duplicate limits, mission limits, logout and invalid inputs passed",
  );
  console.log("Account, pack, rewards, wallet and trade checks passed");
}
test().finally(() => server.kill());
