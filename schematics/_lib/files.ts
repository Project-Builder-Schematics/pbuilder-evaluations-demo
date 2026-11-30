import { readdirSync } from "node:fs";
import { join } from "node:path";

// The SDK glob handles carry no path, so findings could not point at a file without this.
export function tsFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".ts"))
    .map((e) => join(e.parentPath, e.name))
    .sort();
}
