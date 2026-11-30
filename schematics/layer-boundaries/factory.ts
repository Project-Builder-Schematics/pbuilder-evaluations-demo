import type { Input, Result } from "./schema.generated.ts";
import * as ts from "@pbuilder/sdk/typescript";
import { tsFiles } from "../_lib/files.ts";

const OUTER = /\/(application|infrastructure)\//;

export default async (_input: Input): Promise<Result> => {
  const items: Result["items"] = [];
  for (const path of tsFiles("src/domain")) {
    const imports = await ts.find(path).inspect((ast) =>
      ast.getImportDeclarations().map((d) => ({ from: d.getModuleSpecifierValue(), line: d.getStartLineNumber() })),
    );
    for (const imp of imports) {
      if (!OUTER.test(`/${imp.from}/`)) continue;
      items.push({
        rule: "domain-imports-outer-layer",
        severity: "error",
        message: `domain imports "${imp.from}"; the domain must not depend on outer layers`,
        path,
        range: { start: { line: imp.line, column: 1 } },
      });
    }
  }
  return { items };
};
