import type { Input, Result } from "./schema.generated.ts";
import * as ts from "@pbuilder/sdk/typescript";
import { astLibrary } from "@pbuilder/sdk/typescript";
import { find, ReadTooLargeError } from "@pbuilder/sdk/commons";
import { readFileSync } from "node:fs";
import { ROOT, tsFiles } from "../../schematics/_lib/files.ts";
import { join } from "node:path";

export default async (input: Input): Promise<Result> => {
  const files = tsFiles("src/domain");
  const ms: Record<string, number> = {};
  const time = async (label: string, fn: () => unknown) => {
    const t = performance.now();
    await fn();
    ms[label] = Math.round(performance.now() - t);
  };
  const skipped = new Map<string, { size: number; limit: number }>();
  const guard = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (error) {
      if (!input.catch || !(error instanceof ReadTooLargeError)) throw error;
      skipped.set(error.path, { size: error.size, limit: error.limit });
    }
  };
  let texts: string[] = [];
  await time("fsRead", () => (texts = files.map((p) => readFileSync(join(ROOT, p), "utf8"))));
  await time("parseOnly", () => {
    const project = new astLibrary.Project({ useInMemoryFileSystem: true });
    texts.forEach((t, i) => project.createSourceFile(`f${i}.ts`, t).getImportDeclarations());
  });
  if (input.replica) await time("parsePerFileProgram", () => {
    texts.forEach((t, i) => {
      const project = new astLibrary.Project({ useInMemoryFileSystem: true });
      const sf = project.createSourceFile(`f${i}.ts`, t);
      project.getProgram().getSyntacticDiagnostics(sf);
      sf.getFullText();
      sf.getFullText();
    });
  });
  await time("parseSharedProgram", () => {
    const project = new astLibrary.Project({ useInMemoryFileSystem: true });
    const sfs = texts.map((t, i) => project.createSourceFile(`f${i}.ts`, t));
    const program = project.getProgram();
    sfs.forEach((sf) => program.getSyntacticDiagnostics(sf));
  });
  await time("parseDiagnosticsNoProgram", () => {
    const project = new astLibrary.Project({ useInMemoryFileSystem: true });
    texts.forEach((t, i) => (project.createSourceFile(`f${i}.ts`, t).compilerNode as unknown as { parseDiagnostics: unknown[] }).parseDiagnostics.length);
  });
  await time("sessionRead", async () => { for (const p of files) await guard(() => find(p).read()); });
  await time("findInspect", async () => { for (const p of files) await guard(() => ts.find(p).inspect((a) => a.getImportDeclarations().length)); });
  await time("globInspect", async () => { for (const f of await ts.glob("src/domain/**/*.ts")) await guard(() => f.inspect((a) => a.getImportDeclarations().length)); });
  return { items: [{ rule: "read-cost", severity: "warning", message: JSON.stringify({ files: files.length, ...ms, skipped: Object.fromEntries(skipped) }) }] };
};
