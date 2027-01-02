# @sdxc/blueprint

Generate files from `.stub` templates with placeholders, filters and blocks, in code or with `sdxc-blueprint`.

A stub is the text of a file with `{{placeholders}}`, an optional YAML front matter block, and two blocks: `{{#if}}` and `{{#each}}`. Rendering is strict, so a placeholder without a value or a filter nobody defined is an error naming the stub and the line, and a plan reports every file that already exists before anything is written.

## Installation

```sh
npm add @sdxc/blueprint
```

Failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result); filters come from [`@sdxc/strings`](https://www.npmjs.com/package/@sdxc/strings) and front matter is read by [`@sdxc/yaml`](https://www.npmjs.com/package/@sdxc/yaml), all installed alongside. Front matter is checked by any [Standard Schema](https://standardschema.dev); the examples use `remix/data-schema`. `plan` and `write` use `node:fs`, so they run on Node and Bun; `parse` and `render` run anywhere.

## Usage

Import the package as a namespace:

```ts
import * as blueprint from "@sdxc/blueprint";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";

let stub = blueprint.parse(text, {
	schema: s.object({ to: s.string() }),
	source: "flag.stub",
});
if (isFailure(stub)) throw stub.error;

let values = { name: "checkout-v2", beta: true, variants: ["control", "new-flow"] };
let path = blueprint.render(stub.data.frontmatter.to, values);
let content = blueprint.render(stub.data, values);
if (isFailure(path) || isFailure(content)) throw new Error("render failed");

let planned = await blueprint.plan([{ path: path.data, content: content.data }], {
	root: process.cwd(),
});
if (isFailure(planned)) throw planned.error;
if (planned.data.conflicts.length > 0) console.error(planned.data.conflicts);
else await blueprint.write(planned.data);
```

### The stub format

```text
---
to: app/flags/{{name | kebab}}.ts
---
export const {{name | snake | upper}} = flag("{{name | kebab}}");
{{#if beta}}
export const BETA = true;
{{/if}}
{{#each variants}}
export const {{item | snake | upper}} = "{{item}}";
{{/each}}
```

- `{{name}}` writes a value, and `{{name | plural | camel}}` pipes it through filters, left to right.
- `{{#if name}}…{{/if}}` writes its body when the value is `true`, a non-empty string or a non-empty list.
- `{{#each name}}…{{/each}}` writes its body once per item, with `{{item}}` holding the current one. An `each` cannot hold another `each`.
- A block tag alone on its line takes the line with it, so blocks leave no blank lines.
- A multi-line value alone on an indented line takes that indentation on every line.
- A `{{` that forms no tag, such as `values={{}}`, is text; `\{{` writes a literal `{{`.

## API

### `parse(text, options?): Result<Stub, BlueprintError>`

Splits the front matter from the body and compiles the body. `options.schema` validates the front matter and types `stub.frontmatter`; without it the front matter is the YAML as read, and `{}` when there is none. `options.source` names the stub in errors.

### `render(input, values, options?): Result<string, BlueprintError>`

Renders a parsed stub, a compiled template or stub text. `options.filters` adds filters beside the built-in ones.

### `variables(inputs): Result<Variable[], BlueprintError>`

The values a set of stubs reads, in order of first use, each with its `kind` and every place it is used: `text` when a placeholder writes it, `flag` when only `{{#if}}` tests it, `list` when `{{#each}}` walks it. A command line builds its flags and help from this.

### `plan(files, options): Promise<Result<Plan, BlueprintError>>`

Marks each rendered file `create`, `replace` (with `force: true`) or `conflict`, and writes nothing. A path outside `options.root`, or two files with one path, fails.

### `write(plan): Promise<Result<string[], BlueprintError>>`

Writes a plan, creating folders. A plan with conflicts fails before anything is written.

### `compile(body, source, firstLine?)`

Compiles stub text without front matter into a `Template`, which `render` and `variables` accept.

### `FILTERS`

The built-in filters: `camel`, `pascal`, `kebab`, `snake`, `humanize`, `title`, `slug`, `plural`, `singular`, `upper`, `lower`, `upperFirst`, `lowerFirst` and `base` (the last `/` segment). Case filters apply to each `/` segment, so `users/show-page` pascal-cases to `Users/ShowPage`.

### `BlueprintError`

Every failure. `source` and `line` locate the problem when it is inside a stub.

### Types

`Stub`, `Template`, `Node`, `Value` (`string | boolean | readonly string[]`), `Values`, `Filter`, `Variable`, `Use`, `FileToWrite`, `Plan`, `PlannedFile`, `Action`, `ParseOptions`, `RenderOptions`, `PlanOptions`.

## Command line

```sh
sdxc pkg blueprint --help
```

`sdxc pkg blueprint` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/blueprint -p @sdxc/cli -p @remix-run/data-schema sdxc-blueprint --help`.

`sdxc-blueprint` runs the blueprints in `.config/blueprint/`: a folder of stubs, or a single `<name>.stub`. Each stub names the file it writes in its front matter's `to`, and may hold a `description`, which `--list` shows from `index.stub`. Every value is a flag named after its placeholder in kebab case; a value only `{{#if}}` tests is a boolean flag, and one `{{#each}}` walks is repeated.

```sh
sdxc pkg blueprint --list
sdxc pkg blueprint flag --help
sdxc pkg blueprint flag --name checkout-v2 --beta --variants control --variants new-flow
sdxc pkg blueprint flag --name checkout-v2 --dry-run --json
```

A run missing a value prints the blueprint's help, generated from its stubs, and exits 2. A file that exists stops the run with exit 1, naming every one, unless `--force` replaces them; `--dry-run` reports each file as `create`, `replace` or `conflict` and writes nothing.

## Performance

Each row times one call against the generators people install for this job, plop (through its
library, node-plop), hygen and scaffdog (through its template engine), and against Handlebars and
EJS, the engines plop and hygen render with.

- **render**: compile and render stub text on every render, as a generator run does: a one-file
  controller 300 times, and a model looping over 200 fields three times, 40 times.
- **render compiled**: render the same stubs compiled once beforehand. Plop compiles on every
  render, so it has no such row.
- **generate**: read four stubs from disk, render their paths and contents, and write the files
  into a new folder, as one run of the library, leaving out starting a process. Scaffdog's library
  returns the files without writing them, so it has no such row.

Every library writes the same text in every row. Plop, hygen and scaffdog change case with their
own helpers; Handlebars and EJS call this package's filters, so their rows compare the engines.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.5.0 and Node 26.15.1 on 2027-01-02, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.5.0                                    | @sdxc/blueprint | node-plop 0.32.3 | @scaffdog/engine 4.1.0 | handlebars 4.7.10 | ejs 7.0.2 | hygen 6.2.11 |
| -------------------------------------------- | --------------: | ---------------: | ---------------------: | ----------------: | --------: | -----------: |
| render a controller stub ×300                |      0.90 (1.2) |      47.0 (49.8) |        1145.6 (1149.6) |       44.4 (47.1) | 3.6 (3.8) |              |
| render a model stub, 200 fields ×40          |       3.6 (3.9) |      31.9 (35.5) |          118.7 (131.3) |       13.5 (14.7) | 6.0 (7.0) |              |
| render a compiled controller stub ×2,000     |       2.2 (2.3) |                  |            17.9 (18.2) |         3.4 (3.7) | 4.3 (4.4) |              |
| render a compiled model stub, 200 fields ×40 |       3.3 (3.7) |                  |            30.5 (32.1) |         4.5 (4.7) | 5.6 (5.8) |              |
| generate 4 files on disk                     |     0.66 (0.89) |        1.5 (2.0) |                        |                   |           |   0.96 (1.2) |

| Node 26.15.1                                 | @sdxc/blueprint | node-plop 0.32.3 | @scaffdog/engine 4.1.0 | handlebars 4.7.10 | ejs 7.0.2 | hygen 6.2.11 |
| -------------------------------------------- | --------------: | ---------------: | ---------------------: | ----------------: | --------: | -----------: |
| render a controller stub ×300                |       1.2 (1.2) |      55.3 (57.7) |          782.3 (792.8) |       55.8 (58.2) | 4.3 (4.4) |              |
| render a model stub, 200 fields ×40          |       3.4 (3.4) |      21.3 (21.7) |            74.3 (77.9) |       11.9 (12.5) | 6.7 (7.1) |              |
| render a compiled controller stub ×2,000     |       2.4 (2.5) |                  |            15.5 (15.8) |         4.5 (4.7) | 5.3 (5.5) |              |
| render a compiled model stub, 200 fields ×40 |       3.2 (3.3) |                  |            23.1 (27.2) |         3.6 (4.3) | 6.1 (6.5) |              |
| generate 4 files on disk                     |     0.65 (0.71) |        1.5 (1.9) |                        |                   |           |   0.94 (1.2) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/blueprint": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
