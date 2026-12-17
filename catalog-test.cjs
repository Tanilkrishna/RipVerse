const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { spawn } = require("node:child_process");
const server = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PORT: "34561",
    DB: ":memory:",
    CATALOG_PREVIEW: "1",
    STRIPE_SECRET_KEY: "",
  },
});
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 845 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(8000);
    await page.goto("http://localhost:34561");
    await page.waitForSelector(".hero");
    await page.locator(".hero button").click();
    await page.locator("dialog .gold").click();
    await page.getByText("Reveal all").click();
    assert(
      await page.evaluate(() => d.last.every((i) => i >= 5000 && i < 5096)),
    );
    await page.locator("dialog .bare").click();
    await page.getByText("Browse 500", { exact: false }).click();
    await page.waitForFunction(() => !busy);
    assert.match(await page.locator("#cards").innerText(), /of 500/);
    await page.locator("nav button").first().click();
    await page.waitForFunction(() => !busy);
    await page.locator(".moments button").first().click();
    await page.locator("#turn").click();
    assert.match(await page.locator("article").innerText(), /penalties/);
    await page.locator("dialog .bare").click();
    for (const pack of [4, 5]) {
      await page.locator(".tile").nth(pack).click();
      await page.locator("dialog .gold").click();
      await page.getByText("Reveal all").click();
      assert.equal(await page.locator("dialog .score").count(), 5);
      const cards = await page.evaluate(() => d.last);
      assert(
        cards.every((i) =>
          pack === 4 ? i >= 64 && i < 3720 : i >= 3720 && i < 5000,
        ),
      );
      assert(cards[4] % 4);
      await page.locator("dialog .bare").click();
    }
    await page.locator("nav button").nth(2).click();
    await page.waitForFunction(() => !busy);
    await page.locator("main select").nth(1).selectOption("All");
    assert.equal(await page.locator("main .card").count(), 72);
    await page.locator("main input").fill("Argentina 2–2 France");
    assert.equal(await page.locator("main .card").count(), 4);
    await page.locator("main .card").first().click();
    assert.match(await page.locator("dialog").innerText(), /90 minutes/);
    await page.locator("dialog .bare").click();
    await page.locator("footer button").click();
    assert.equal(await page.locator("dialog a").count(), 3);
    assert.deepEqual(errors, []);
    console.log(
      "Preview packs, rarity guarantee, vault pagination, search, source credits passed",
    );
  } finally {
    await browser.close();
  }
})().finally(() => server.kill());
