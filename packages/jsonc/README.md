# @sdxc/jsonc

JSON with comments and trailing commas, parsed with errors that point at the line and column.

## Installation

```sh
npm add @sdxc/jsonc
```

`parse()` answers a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), which installs alongside this package.

## Usage

### Read a configuration file

```typescript
import * as JSONC from "@sdxc/jsonc";
import { isFailure } from "@sdxc/result";

let text = await readFile("tsconfig.json", "utf8");
let parsed = JSONC.parse(text);
if (isFailure(parsed)) {
	parsed.error.message; // "Expected ':' after a property name at line 4, column 12"
	throw parsed.error;
}
parsed.data; // the value, exactly as JSON.parse would produce it
```

JSONC is the format `tsconfig.json`, VS Code settings and `wrangler.jsonc` use: JSON plus `//` and `/* */` comments and trailing commas in objects and arrays.

```jsonc
{
	// Comments explain a setting
	"port": 8080,
	"hosts": ["example.com", "www.example.com"], // trailing commas are fine
}
```

### Strip and parse it yourself

```typescript
import * as JSONC from "@sdxc/jsonc";

let json = JSONC.strip('{ "a": 1, /* note */ }'); // '{ "a": 1             }'
JSON.parse(json); // { a: 1 }
```

The stripped text has the same length as the input, so any offset into it is an offset into the original.

## API

### `parse(text: string): Result<unknown, JSONCParseError>`

The value `text` holds. Comments, trailing commas and a leading byte-order mark are accepted; everything else follows `JSON.parse` exactly, so JSON5 extensions such as unquoted keys, single quotes and hexadecimal numbers are rejected. A block comment that never closes is a failure.

### `strip(text: string): string`

`text` as JSON of the same length: comments and trailing commas become spaces outside strings, line breaks inside block comments stay, and a leading byte-order mark becomes a space. A comma counts as trailing only after a value, so `[,]` stays invalid.

### `JSONCParseError`

The failure `parse` answers with. `message` reads `<reason> at line <line>, column <column>`; the fields are:

- `reason`: what is wrong, without the position.
- `offset`: index of the offending character in the original text, or its length at end of input.
- `line`, `column`: 1-based, counting `\n`, `\r\n` and a lone `\r` as one line break and columns in UTF-16 code units.

The position is computed by this package rather than read out of the engine's `JSON.parse` message, so the same input reports the same position and wording on Node, Bun, Deno and Cloudflare Workers.

## Patterns

### Pattern: Validate a configuration file after parsing it

Parse first, then validate the shape with a Standard Schema such as [`remix/data-schema`](https://www.npmjs.com/package/remix), reporting both kinds of failure with the file name.

```typescript
import { readFile } from "node:fs/promises";

import * as JSONC from "@sdxc/jsonc";
import { failure, isFailure, success } from "@sdxc/result";
import * as s from "remix/data-schema";

let Config = s.object({ port: s.number(), hosts: s.array(s.string()) });

async function loadConfig(path: string) {
	let parsed = JSONC.parse(await readFile(path, "utf8"));
	if (isFailure(parsed)) return failure(new Error(`${path}: ${parsed.error.message}`));
	let checked = s.parseSafe(Config, parsed.data);
	if (!checked.success) return failure(new Error(`${path}: ${checked.issues[0]?.message}`));
	return success(checked.value);
}
```

## Performance

Each row times the same document read by every library, against the packages people install for reading JSONC: [jsonc-parser](https://www.npmjs.com/package/jsonc-parser), [strip-json-comments](https://www.npmjs.com/package/strip-json-comments) followed by `JSON.parse`, [json5](https://www.npmjs.com/package/json5) and [comment-json](https://www.npmjs.com/package/comment-json).

- **parse**: a `tsconfig.json`, VS Code `settings.json`, a `wrangler.jsonc` and a `devcontainer.json`, each read 100 times per call, and a 455 KB `bun.lock` read 5 times per call. Every library must produce the same value.
- **strip**: the same `wrangler.jsonc` 100 times and the lockfile 5 times, turned into JSON text with comments and trailing commas blanked, against strip-json-comments with `trailingCommas: true`, which writes the same text.

json5 accepts more than JSONC (unquoted keys, single quotes, hexadecimal numbers), and comment-json attaches the comments to the value it returns; on these documents every library answers the same value.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                        | @sdxc/jsonc | jsonc-parser 3.3.1 | strip-json-comments 5.1.0 + JSON.parse | json5 2.2.3 | comment-json 5.0.0 |
| -------------------------------- | ----------: | -----------------: | -------------------------------------: | ----------: | -----------------: |
| parse tsconfig.json ×100         | 0.16 (0.18) |        0.52 (0.71) |                            0.66 (0.80) |   1.7 (1.9) |          2.3 (2.8) |
| parse VS Code settings.json ×100 | 0.29 (0.40) |          1.1 (1.3) |                              1.1 (1.3) |   4.4 (4.4) |          4.4 (4.9) |
| parse wrangler.jsonc ×100        | 0.34 (0.46) |          1.1 (1.3) |                              1.2 (1.4) |   3.7 (3.8) |          4.5 (5.3) |
| parse devcontainer.json ×100     | 0.18 (0.20) |        0.53 (0.74) |                             0.96 (1.1) |   2.1 (2.3) |          2.2 (2.8) |
| parse 455 KB bun.lock ×5         |   3.3 (3.8) |        10.6 (11.2) |                             9.1 (10.2) | 34.2 (35.5) |        40.4 (44.2) |
| strip wrangler.jsonc ×100        | 0.32 (0.34) |                    |                              1.0 (1.2) |             |                    |
| strip 455 KB bun.lock ×5         |   1.2 (1.3) |                    |                              6.0 (6.5) |             |                    |

| Node 26.15.0                     | @sdxc/jsonc | jsonc-parser 3.3.1 | strip-json-comments 5.1.0 + JSON.parse | json5 2.2.3 | comment-json 5.0.0 |
| -------------------------------- | ----------: | -----------------: | -------------------------------------: | ----------: | -----------------: |
| parse tsconfig.json ×100         | 0.27 (0.30) |        0.66 (0.70) |                              1.0 (1.1) |   3.3 (3.3) |          2.1 (2.3) |
| parse VS Code settings.json ×100 | 0.49 (0.53) |          1.3 (1.4) |                              2.3 (2.4) |   7.2 (7.3) |          4.4 (4.5) |
| parse wrangler.jsonc ×100        | 0.62 (0.67) |          1.3 (1.4) |                              1.9 (2.0) |   6.8 (7.0) |          4.6 (4.7) |
| parse devcontainer.json ×100     | 0.33 (0.37) |        0.66 (0.70) |                              1.4 (1.4) |   4.0 (4.2) |          2.0 (2.4) |
| parse 455 KB bun.lock ×5         |   4.9 (5.3) |        10.3 (11.2) |                            10.2 (11.0) | 59.5 (63.2) |        48.2 (58.0) |
| strip wrangler.jsonc ×100        | 0.37 (0.41) |                    |                              1.4 (1.5) |             |                    |
| strip 455 KB bun.lock ×5         |   1.8 (1.9) |                    |                              6.1 (6.5) |             |                    |

<!-- bench:end -->

## Command line

```sh
sdxc pkg jsonc --help
```

`sdxc pkg jsonc` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/jsonc -p @sdxc/cli -p @remix-run/data-schema sdxc-jsonc --help`.

`check` reads a JSONC file (or stdin, when the file is `-` or absent) and prints each parse error as `file:line:column: reason`, exiting 1 on any; `--json` prints `{ valid, errors }` instead.

```sh
sdxc pkg jsonc check tsconfig.json
```

`strip` prints the document as plain JSON with every line and column where it was; `--indent <n>` reformats the value with `n` spaces, or on one line with `0`.

```sh
sdxc pkg jsonc strip wrangler.jsonc --indent 2 > wrangler.json
```

Text that is not JSONC makes `strip` exit 2 with its position.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published,
written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one
release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no
compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/jsonc": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
