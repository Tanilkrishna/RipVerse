const fs = require("node:fs"),
  crypto = require("node:crypto");
const path = require("node:path");
const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");
const digest = (s) => crypto.createHash("sha256").update(s).digest("hex");
function verified() {
  const raw = read("pending.json"),
    meta = JSON.parse(read("pending.sources.json"));
  if (digest(raw) !== meta.digest) throw Error("Batch checksum mismatch");
  const rows = JSON.parse(raw);
  if (
    rows.length !== 1234 ||
    rows.some(
      (row, i) =>
        row.length !== (i < 914 ? 7 : 6) ||
        ![row[3], row[4]].every(Number.isInteger) ||
        ![row[1], row[2]].every(
          (x) => typeof x === "string" && /^[\p{L}\p{M} .’'()-]+$/u.test(x),
        ) ||
        !/^\d{4}-\d\d-\d\d$/.test(row[0]) ||
        !/^\d+$/.test(row[5]) ||
        (i < 914 && !["male", "female"].includes(row[6])),
    )
  )
    throw Error("Unexpected match schema");
  return { rows, version: meta.digest };
}
if (require.main === module) {
  const { version } = verified();
  if (process.argv[2] !== version)
    throw Error(
      "Review pending.json and pending.sources.json and supply the reviewed digest",
    );
  const release = path.join(__dirname, "approved.json");
  fs.writeFileSync(
    release,
    JSON.stringify({
      version,
      approvedAt: new Date().toISOString(),
      batch: read("pending.json"),
      sources: JSON.parse(read("pending.sources.json")),
    }),
    { flag: "wx" },
  );
  console.log("Approved immutable release", version);
}
module.exports = function () {
  const preview = process.env.CATALOG_PREVIEW === "1";
  let rows = [],
    version = "base";
  if (preview) ({ rows, version } = verified());
  else if (fs.existsSync(path.join(__dirname, "approved.json"))) {
    const release = JSON.parse(read("approved.json"));
    if (digest(release.batch) !== release.version)
      throw Error("Release checksum mismatch");
    rows = JSON.parse(release.batch);
    version = release.version;
  }
  const pools = [
    [0, 4],
    [16, 4],
    [32, 4],
    [48, 4],
  ];
  if (rows.length) pools.push([64, 914], [3720, 320]);
  return { rows, version, preview, pools, count: 64 + rows.length * 4 };
};
