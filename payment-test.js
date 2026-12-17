const assert = require("node:assert/strict");
const secret = "whsec_example";
process.env.STRIPE_SECRET_KEY = "sk_test_example";
process.env.PUBLIC_URL = "https://example.org";
process.env.STRIPE_WEBHOOK_SECRET = secret;
const app = require("express")(),
  db = new (require("node:sqlite").DatabaseSync)(":memory:");
db.exec(
  `CREATE TABLE users(name TEXT PRIMARY KEY,data TEXT); INSERT INTO users VALUES('test','{"gems":0,"history":[]}')`,
);
require("./payments")(app, db);
const server = app.listen(0, async () => {
  try {
    const payload = JSON.stringify({
      type: "checkout.session.completed",
      data: {
        object: {
          payment_status: "paid",
          currency: "inr",
          amount_total: 4900,
          id: "session1",
          metadata: { name: "test", gems: "50" },
        },
      },
    });
    const sig = require("stripe")(
      process.env.STRIPE_SECRET_KEY,
    ).webhooks.generateTestHeaderString({ payload, secret });
    for (const v of ["invalid", sig, sig]) {
      const res = await fetch(
        "http://localhost:" + server.address().port + "/webhook",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "stripe-signature": v,
          },
          body: payload,
        },
      );
      assert.equal(res.status, v === "invalid" ? 400 : 200);
    }
    assert.equal(
      JSON.parse(db.prepare("SELECT data FROM users").get().data).gems,
      50,
    );
    console.log("Webhook signature and replay tests passed");
  } finally {
    server.close();
  }
});
