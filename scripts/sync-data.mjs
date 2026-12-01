import { existsSync, mkdirSync, copyFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.resolve(root, "../data/atlas.json");
const target = path.join(root, "src/data/atlas.json");
mkdirSync(path.dirname(target), { recursive: true });
if (existsSync(source)) {
  copyFileSync(source, target);
  const d = JSON.parse(readFileSync(source, "utf8"));
  mkdirSync(path.join(root, "public/sources"), { recursive: true });
  for (const s of d.sources) {
    const f = s.files[0];
    copyFileSync(
      path.resolve(root, "../data", f.path),
      path.join(root, "public/sources", path.basename(f.path)),
    );
  }
} else if (!existsSync(target)) {
  throw new Error("Missing source dataset and tracked snapshot");
}
