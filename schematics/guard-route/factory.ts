import type { Input } from "./schema.generated.ts";
import * as ts from "@pbuilder/sdk/typescript";
import { dirname, relative } from "node:path";

const GUARD_FILE = "src/infrastructure/http/guard";

export default async ({ path, handler }: Input) => {
  const from = relative(dirname(path), GUARD_FILE);
  await ts
    .find(path)
    .addImport("requireUser", from.startsWith(".") ? from : `./${from}`)
    .modify((ast) => {
      const fn = ast.getFunctionOrThrow(handler);
      const param = fn.getParameters()[0]?.getName() ?? "req";
      if (fn.getStatements()[0]?.getText().startsWith("requireUser(")) return;
      fn.insertStatements(0, `requireUser(${param});`);
    });
};
