import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";

// The runner does not start in the workspace, so paths are resolved from this module (schematics/_lib).
export const ROOT = fileURLToPath(new URL("../../", import.meta.url));

// The SDK glob handles carry no path, so findings could not point at a file without this.
export function tsFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".ts"))
    .map((e) => relative(ROOT, join(e.parentPath, e.name)))
    .sort();
}
