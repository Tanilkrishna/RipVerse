const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "catalog-"));
try {
  for (const file of ["pending.json", "pending.sources.json", "index.js"])
    fs.copyFileSync(path.join(__dirname, file), path.join(dir, file));
  delete process.env.CATALOG_PREVIEW;
  const catalog = require(dir);
  assert.equal(catalog().count, 64);
  const approve = (hash) =>
    spawnSync(process.execPath, [path.join(dir, "index.js"), hash]);
  assert.notEqual(approve("wrong").status, 0);
  const { digest } = require(path.join(dir, "pending.sources.json"));
  assert.equal(approve(digest).status, 0);
  assert.equal(catalog().count, 5000);
  assert.notEqual(approve(digest).status, 0);
  fs.appendFileSync(path.join(dir, "pending.json"), " ");
  assert.equal(catalog().version, digest);
  process.env.CATALOG_PREVIEW = "1";
  assert.throws(catalog, /checksum/);
  console.log(
    "Staging, approval, immutable release and tampering checks passed",
  );
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
