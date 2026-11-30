import type { Input, Result } from "./schema.generated.ts";
import * as ts from "@pbuilder/sdk/typescript";
import { tsFiles } from "../_lib/files.ts";

const GUARD_FILE = "src/infrastructure/http/guard.ts";
const GUARD = "requireUser";

export default async (_input: Input): Promise<Result> => {
  const guardExported = await ts.find(GUARD_FILE).inspect((ast) => ast.getExportedDeclarations().has(GUARD));
  if (!guardExported) {
    return { items: [{ rule: "guard-missing", severity: "error", message: `${GUARD_FILE} must export ${GUARD}`, path: GUARD_FILE }] };
  }

  const items: Result["items"] = [];
  for (const path of tsFiles("src/infrastructure/http/routes")) {
    const handlers = await ts.find(path).inspect((ast) =>
      ast.getFunctions().filter((f) => f.isExported()).map((f) => {
        const first = f.getBody()?.getChildSyntaxList()?.getChildren()[0]?.getText() ?? "";
        return { name: f.getName() ?? "default", line: f.getStartLineNumber(), guarded: first.startsWith(`${GUARD}(`) };
      }),
    );
    for (const h of handlers.filter((h) => !h.guarded)) {
      items.push({
        rule: "route-without-guard",
        severity: "error",
        message: `${h.name} does not call ${GUARD}() as its first statement`,
        path,
        range: { start: { line: h.line, column: 1 } },
        fix: { schematic: "default:guard-route", inputs: { path, handler: h.name } },
      });
    }
  }
  return { items };
};
