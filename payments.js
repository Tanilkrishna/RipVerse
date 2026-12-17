const express = require("express");
module.exports = function (app, db) {
  const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, PUBLIC_URL } = process.env;
  if (!STRIPE_SECRET_KEY) return;
  if (!STRIPE_WEBHOOK_SECRET || !PUBLIC_URL?.startsWith("https://"))
    throw Error("Stripe requires webhook secret and HTTPS PUBLIC_URL");
  if (!STRIPE_SECRET_KEY.startsWith("sk_test_"))
    throw Error("Only Stripe test mode is enabled for this build");
  const stripe = require("stripe")(STRIPE_SECRET_KEY);
  const prices = { 50: 4900, 110: 9900, 280: 24900 };
  db.exec(
    "CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY,name TEXT,gems INTEGER)",
  );
  app.post("/checkout", express.json(), async (req, res) => {
    const row = db
      .prepare(
        "SELECT users.name FROM users JOIN sessions ON users.name=sessions.name WHERE token=? AND expires>? AND pass!=?",
      )
      .get(req.headers.authorization || "", Date.now(), "");
    const id = req.body?.id;
    if (!row || !Number.isInteger(id) || !prices[id])
      return res.status(400).json({ error: "Sign into a saved account first" });
    try {
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        metadata: { name: row.name, gems: String(id) },
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "inr",
              unit_amount: prices[id],
              product_data: { name: id + " RipVerse gems" },
            },
          },
        ],
        success_url: PUBLIC_URL + "/?payment=return",
        cancel_url: PUBLIC_URL + "/",
      });
      res.json({ url: session.url });
    } catch {
      res.status(502).json({ error: "Checkout unavailable" });
    }
  });
  app.post(
    "/webhook",
    express.raw({ type: "application/json" }),
    (req, res) => {
      try {
        const e = stripe.webhooks.constructEvent(
          req.body,
          req.headers["stripe-signature"],
          STRIPE_WEBHOOK_SECRET,
        );
        if (e.type !== "checkout.session.completed") return res.sendStatus(200);
        const s = e.data.object,
          name = s.metadata.name,
          id = Number(s.metadata.gems);
        if (
          s.payment_status !== "paid" ||
          s.currency !== "inr" ||
          !prices[id] ||
          s.amount_total !== prices[id]
        )
          return res.sendStatus(400);
        db.exec("BEGIN IMMEDIATE");
        if (
          db
            .prepare("INSERT OR IGNORE INTO receipts VALUES(?,?,?)")
            .run(s.id, name, id).changes
        ) {
          const d = JSON.parse(
            db.prepare("SELECT data FROM users WHERE name=?").get(name).data,
          );
          d.gems += id;
          d.history.unshift({ id, now: Date.now() });
          db.prepare("UPDATE users SET data=? WHERE name=?").run(
            JSON.stringify(d),
            name,
          );
        }
        db.exec("COMMIT");
        res.sendStatus(200);
      } catch {
        if (db.isTransaction) db.exec("ROLLBACK");
        res.sendStatus(400);
      }
    },
  );
};
