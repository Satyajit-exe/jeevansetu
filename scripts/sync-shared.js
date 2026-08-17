// Copies the canonical /shared source into server/src/shared and client/src/shared.
// Run automatically before dev/build (see root package.json). Edit files under /shared
// only — the copies inside server/src and client/src are generated and gitignored.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const source = path.join(root, "shared");
const targets = [path.join(root, "server", "src", "shared"), path.join(root, "client", "src", "shared")];

function copyRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

for (const target of targets) {
  fs.rmSync(target, { recursive: true, force: true });
  copyRecursive(source, target);
  console.log(`Synced shared/ -> ${path.relative(root, target)}`);
}
