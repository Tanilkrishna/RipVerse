const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { spawn } = require("node:child_process");
const server = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, PORT: "34327", DB: ":memory:", STRIPE_SECRET_KEY: "" },
});
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const errors = [];
    async function page(width) {
      const p = await browser.newPage({
        viewport: { width, height: 820 },
        permissions: ["clipboard-write", "clipboard-read"],
      });
      p.setDefaultTimeout(8000);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("dialog", (d) => d.accept());
      await p.goto("http://localhost:34327");
      await p.waitForSelector(".hero");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      return p;
    }
    let p = await page(375);
    const click = async (s) => {
      console.log(s);
      await p.locator(s).first().click();
      await p.waitForFunction(() => !busy);
    };
    const text = (s) => click('button:visible:text-is("' + s + '")'),
      close = () => click("dialog .bare"),
      state = () => p.evaluate(() => d);
    const open = async (i, c) => {
      await click(".tile:nth-child(" + i + ")");
      await click("summary");
      await click('dialog button[onclick*="' + c + '"]');
    };
    await click(".reward button");
    assert.equal((await state()).coins, 2700);
    await open(1, "coins");
    await click("dialog .foil");
    await p.waitForSelector("dialog .card");
    for (let i = 0; i < 5; i++) await click("dialog .card");
    await text("Share pulls");
    assert.match(
      await p.evaluate(() => navigator.clipboard.readText()),
      /RipVerse/,
    );
    await close();
    console.log("Daily, odds, tap rip, five reveals, share passed");
    await click("nav button:nth-child(2)");
    await open(2, "gems");
    const box = await p.locator("dialog .foil").boundingBox();
    await p.mouse.move(box.x + 10, box.y + 40);
    await p.mouse.down();
    await p.mouse.move(box.x + 100, box.y + 40, { steps: 4 });
    await p.mouse.up();
    await p.waitForSelector("dialog .card");
    await text("Reveal all");
    await close();
    await open(3, "gems");
    await text("Rip now");
    await p.waitForSelector("dialog .card");
    await close();
    await open(4, "gems");
    await p.waitForSelector("#err:not(:empty)");
    await close();
    await open(4, "coins");
    await text("Reveal all");
    await close();
    assert.equal((await state()).packs, 4);
    await click(".wallet button");
    await text("Claim 150 coins");
    assert.equal((await state()).coins, 1850);
    for (let i of [50, 110, 280])
      await click('button[onclick="checkout(' + i + ')"]');
    assert.equal((await state()).gems, 445);
    await close();
    console.log(
      "Four collections, swipe, skip, insufficient gems, missions and three top-ups passed",
    );
    await click("nav button:nth-child(3)");
    const select = async (i, s) =>
      p.locator("main select").nth(i).selectOption({ label: s });
    await select(1, "All");
    assert.equal(await p.locator("main .card").count(), 64);
    await select(0, "Shadow Realm");
    assert.equal(await p.locator("main .card").count(), 16);
    await p.fill("main input", "Raiken");
    assert.equal(await p.locator("main .card").count(), 4);
    await p.fill("main input", "");
    await select(1, "Owned");
    await click(".card");
    await click("[onclick*=stars]");
    await click("[onclick*=locked]");
    await click("[onclick*=locked]");
    await close();
    await select(1, "Favorites");
    assert.equal(await p.locator("main .card").count(), 1);
    await select(1, "Missing");
    assert((await p.locator("main .card").count()) >= 11);
    await click("nav button:nth-child(5)");
    await click(".hero button");
    assert((await state()).notify);
    await p.reload();
    await p.waitForSelector(".hero");
    assert.equal((await state()).packs, 4);
    console.log(
      "Vault, filters, lock, favorite, Arena waitlist and reload passed",
    );
    async function auth(n, login = false) {
      await click(".avatar");
      await p.fill("#username", n);
      await p.fill("#pw", "testing123");
      await text(login ? "Sign in" : "Save guest collection");
    }
    await auth("alice");
    let alice = p;
    p = await page(1280);
    await auth("bob");
    await open(2, "coins");
    await close();
    let bob = p;
    async function trade() {
      await click("nav button:nth-child(4)");
      await p.fill("#target", "bob");
      await text("Find collector");
      await text("Send offer");
    }
    p = alice;
    await trade();
    await text("Cancel");
    await trade();
    p = bob;
    await click("nav button:nth-child(4)");
    await text("Decline");
    p = alice;
    await trade();
    const t = (await state()).offers[0];
    p = bob;
    await text("Refresh");
    await text("Accept");
    assert.equal((await state()).cards[t.a], 1);
    await click(".avatar");
    await text("Sign out");
    await p.waitForSelector(".hero");
    await auth("alice", true);
    assert.equal((await state()).packs, 4);
    assert.deepEqual(errors, []);
    console.log(
      "Registration, cancel, decline, accept, sign out, cross-device login passed",
    );
  } finally {
    await browser.close();
  }
})().finally(() => server.kill());
