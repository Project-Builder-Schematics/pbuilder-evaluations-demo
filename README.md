# pbuilder-evaluations-demo

A small TypeScript app whose architecture is checked on every pull request by [Project Builder](https://schematics.pbuilder.dev) evaluation schematics.

Linters, unit, integration and E2E tests stay where they are. This repo covers the step they leave open: does the code still follow the architecture you decided on, after an agent wrote or edited it?

## What gets checked

| Evaluation | Rule | Reads |
|---|---|---|
| `default:layer-boundaries` | `src/domain` never imports from `application` or `infrastructure` | every file under `src/domain` |
| `default:route-guard` | every exported route handler calls `requireUser()` first | `guard.ts` and every route file |

An evaluation schematic reads the code through the same dialects and ASTs a generator uses to write it. It returns findings, each with a rule, a severity, a path, a line and, when one exists, the schematic that fixes it.

`default:guard-route` is that fix: a generator that adds the guard to a handler. `route-guard` points to it, so the finding carries the command that closes the gap.

## Run it

```sh
npm ci
builder validate                 # every evaluation in project-builder.json
builder validate default:route-guard
```

Exit code `0`: no `error` finding (warnings are allowed). Exit code `6`: at least one. Nothing is written to disk.

Fix a finding with the command it names:

```sh
builder execute default:guard-route --path=src/infrastructure/http/routes/invoices.route.ts --handler=postInvoice
```

Run against a generator, `validate` is a drift check: an empty plan means the code is aligned.

## CI

[`.github/workflows/validate.yml`](.github/workflows/validate.yml) installs `builder` from the public release, runs `builder validate --output=json`, and turns each finding into an annotation on the line it points at, fix command included.

## Limits

- Each file is parsed on its own: rules see syntax, not types resolved across files. Type-level rules belong in the type checker.
- A file over 8 MiB cannot be read: the SDK throws `ReadTooLargeError`. Catch it to skip the file; uncaught, `builder` 0.24.1 reports a generic runner error.
- A drift check needs an idempotent generator; `guard-route` skips handlers that already start with the guard.

## Versions

`builder` 0.24.1, `@pbuilder/sdk` 0.26.0, Node 25.
