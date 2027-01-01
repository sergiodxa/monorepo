# ADR-247: Hosted CI Covers What Changed

## Status

**Accepted** - 2027-01-01

## Background

[ADR-189](./ADR-189-scripted-ci-with-local-signoff.md) gave `sdxc ci` a scope (`--scope`, `--since`)
for local runs. GitHub Actions kept running every workspace on every push: more than 150 test jobs
for a change to one app.

## Decision

A `scope` job in `ci.yml` runs `scripts/ci-scope.ts` once, and every later job works from its answer.

| Changed file                                             | What the run covers                                                                                                                |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| In an app                                                | That app                                                                                                                           |
| In a package                                             | The package and everything that depends on it, indirectly too                                                                      |
| A package's `README.md` or `package.json`                | The above, plus `sdxc-site`, which renders them                                                                                    |
| `docs/adr/<app>/**`                                      | That app, which may test its records                                                                                               |
| Other `docs/**`, root `*.md`, `.agents/**`, `.claude/**` | Nothing of their own                                                                                                               |
| `bun.lock`                                               | The workspaces whose installed packages changed, and their dependents; every one when the root tooling, an override or a patch did |
| Anything else (root config, `docs/vendor/**`)            | Every workspace                                                                                                                    |

- **Stories follow imports instead.** Most apps depend on `@sdxc/ui`, so dependents would compare
  every story for a change to one component. `scripts/ci-stories.ts` follows what each
  `*.stories.tsx` loads, and a covered workspace is compared only when that includes a changed file.
  One whose imports cannot all be followed, such as `sdxc-site` with the files its build writes, is
  compared whenever it is covered.
- **The `root` suites always run.** They check conventions across every workspace.
- **Static checks cover dependents too**, locally as well: a package's change can break the types of
  an app that imports it.
- **Each push to `main` runs to the end.** A run covers only its own push, so cancelling it for a
  newer one would leave its changes unchecked. Pull requests still cancel, since each of their runs
  covers the whole pull request.
- **A run started by hand covers everything.**

## Consequences

- A change to an app runs a handful of jobs.
- A change to a package most others use, such as `@sdxc/result`, still runs nearly everything.
- A green run on `main` speaks for its own push. A workspace an earlier push broke stays red only in
  that push's run, until something touches it or a full run is started by hand.
- A workspace that reads another's files by path, without depending on it, has to be added to
  `workspacesOfFile` in `scripts/ci-scope.ts`.
