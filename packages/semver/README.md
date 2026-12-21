# @sdxc/semver

SemVer 2.0.0 parsing, precedence ordering and range-free version comparisons.

## Installation

```sh
npm add @sdxc/semver
```

`parse()` answers a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), which installs alongside this package.

## Usage

### Compare two versions

```typescript
import { satisfies } from "@sdxc/semver";

satisfies("2.0.0", ">", "1.99.99"); // true
satisfies("1.9.0", "^", "1.4.2"); // true, same major
satisfies("1.5.0", "~", "1.4.2"); // false, a later minor
satisfies("nightly", ">", "1.0.0"); // false, not a version
```

### Sort a list of versions

```typescript
import { compare } from "@sdxc/semver";

["2026.10.1", "2026.9.4", "2026.9.30"].sort(compare);
// ["2026.9.4", "2026.9.30", "2026.10.1"]

["1.0.0", "1.0.0-rc.1", "1.0.0-beta.11", "1.0.0-beta.2"].sort(compare);
// ["1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0"]
```

### Read a version's elements

```typescript
import { isFailure } from "@sdxc/result";
import { parse } from "@sdxc/semver";

let result = parse("v2.1.0-rc.3+build.9");

if (isFailure(result)) {
	result.error.message; // Invalid version: "..."
} else {
	result.data; // { major: 2, minor: 1, patch: 0, prerelease: ["rc", "3"] }
}
```

## Command line

`sdxc-semver` runs the same checks from a terminal or a script:

```sh
sdxc pkg semver --help
```

`sdxc pkg semver` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/semver -p @sdxc/cli -p @remix-run/data-schema sdxc-semver --help`.

`valid` prints a version without its `v` or build metadata and exits 1 when it is not one; `compare` prints `-1`, `0` or `1`; `sort` reads its arguments, or one version per line on stdin, and prints them oldest first. `--json` prints a machine-readable result, and input that is not a version exits 2.

```sh
sdxc pkg semver valid v1.2.3-rc.1 --json
sdxc pkg semver compare 1.0.0-rc.1 1.0.0
git tag | sdxc pkg semver sort --reverse
```

## API

### `parse(text: string): Result<SemVer, InvalidSemVerError>`

Reads a version into its elements, or fails with an `InvalidSemVerError`. The grammar is SemVer 2.0.0 plus an optional leading `v`; build metadata is dropped, and padded elements such as `01.2.3` are rejected.

### `isSemVer(text: string): boolean`

Whether `text` is a version `parse()` accepts, answered without building its elements or an error, for filtering a listing such as `tags.filter(isSemVer)`.

### `compare(a: string, b: string): number`

Orders two version strings by precedence, ready for [`Array.prototype.sort`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort): negative when `a` comes first, positive when `b` does, `0` when they rank equally. Text that is not a version ranks below every version and ties with other such text, so any list sorts in one call.

### `satisfies(value: string, comparison: SemVerComparison, against: string): boolean`

Whether `value` stands in the named relation to `against`. Either side that is not a version answers `false`. A prerelease takes part by precedence alone, so `1.2.4-rc.1` satisfies `^ 1.2.3`.

| Comparison | Holds when                                                             |
| ---------- | ---------------------------------------------------------------------- |
| `=`        | The two rank equally                                                   |
| `!=`       | The two rank differently                                               |
| `<`        | `value` precedes `against`                                             |
| `<=`       | `value` precedes `against` or ranks equally                            |
| `>`        | `value` follows `against`                                              |
| `>=`       | `value` follows `against` or ranks equally                             |
| `~`        | `value` is at least `against` and shares its major and minor           |
| `^`        | `value` is at least `against` and keeps its left-most non-zero element |

### `InvalidSemVerError`

The error inside a failed `parse()`. `text` holds the rejected input verbatim, `name` is `"InvalidSemVerError"`, and `message` is `Invalid version: "<text>"` with the text JSON-quoted so whitespace and empty strings stay visible.

### Precedence

Major, minor and patch compare as numbers, so `1.10.0` follows `1.9.0`; build metadata never counts. A prerelease precedes its release. Prerelease identifiers compare one by one: numerically when both are numeric, by character otherwise, a numeric identifier below a textual one, and a shorter list first when the other continues (`1.0.0-alpha` precedes `1.0.0-alpha.1`).

### Types

#### `SemVer`

```typescript
interface SemVer {
	major: number;
	minor: number;
	patch: number;
	prerelease: string[];
}
```

A parsed version. `prerelease` holds the dot-separated identifiers after the `-`, empty for a release.

#### `SemVerComparison`

```typescript
type SemVerComparison = "=" | "!=" | "<" | "<=" | ">" | ">=" | "~" | "^";
```

The comparisons `satisfies()` accepts, a closed union that stores and validates as plain data.

## Pattern: Gating A Feature On A Client Version

Keep the rule as data so an operator can change it without a deploy.

```typescript
import type { SemVerComparison } from "@sdxc/semver";

import { satisfies } from "@sdxc/semver";

interface VersionRule {
	comparison: SemVerComparison;
	version: string;
}

function allows(rule: VersionRule, clientVersion: string): boolean {
	return satisfies(clientVersion, rule.comparison, rule.version);
}

allows({ comparison: "^", version: "2.0.0" }, "2.4.1"); // true
allows({ comparison: ">=", version: "3.0.0" }, "2.4.1"); // false
allows({ comparison: ">=", version: "3.0.0" }, "unknown"); // false
```

## Pattern: Picking The Newest Stable Version

Sort with `compare()`, then skip prereleases by reading the parsed elements. Entries that are not versions sort to the front and never win.

```typescript
import { isSuccess } from "@sdxc/result";
import { compare, parse } from "@sdxc/semver";

function newestStable(versions: string[]): string | undefined {
	return [...versions]
		.sort(compare)
		.reverse()
		.find((version) => {
			let result = parse(version);
			return isSuccess(result) && result.data.prerelease.length === 0;
		});
}

newestStable(["latest", "1.4.0", "2.0.0-rc.1", "1.10.0"]); // "1.10.0"
```

## Pattern: Checking Whether An Upgrade Is Compatible

`^` answers "same compatibility line, and not a downgrade", including the `0.x` and `0.0.x` cases.

```typescript
import { satisfies } from "@sdxc/semver";

function isCompatibleUpgrade(from: string, to: string): boolean {
	return satisfies(to, "^", from);
}

isCompatibleUpgrade("1.4.2", "1.9.0"); // true
isCompatibleUpgrade("1.4.2", "2.0.0"); // false
isCompatibleUpgrade("0.2.3", "0.3.0"); // false, below 1.0.0 the minor is the line
```

## Pattern: Reporting Invalid Entries

Validate input once with `parse()` and name each rejection from the error's `text`.

```typescript
import type { SemVer } from "@sdxc/semver";

import { isFailure } from "@sdxc/result";
import { parse } from "@sdxc/semver";

function readVersions(input: string[]): { versions: SemVer[]; rejected: string[] } {
	let versions: SemVer[] = [];
	let rejected: string[] = [];

	for (let text of input) {
		let result = parse(text);
		if (isFailure(result)) rejected.push(result.error.text);
		else versions.push(result.data);
	}

	return { versions, rejected };
}

readVersions(["1.0.0", "v2.1.0", "1.2", " 3.0.0"]);
// two SemVer values, rejected: ["1.2", " 3.0.0"]
```

## Performance

Each row times one call over a batch, with semver and compare-versions doing the same job on a
generated registry listing: release histories with patch trains and alpha, beta, rc, canary
and nightly prereleases, shuffled.

- **validate**: whether each of 20,000 entries is a version, one in twenty a dist-tag name or a
  short, padded or empty-prerelease version, with `isSemVer`, `semver.valid` and
  compare-versions' `validateStrict`.
- **parse**: read 100,000 such entries into their elements, with `parse` and `semver.parse`.
- **sort**: order 5,000 versions oldest first with `compare`, `semver.compare` and
  `compareVersions`.
- **caret**: test 20,000 versions against `^2.3.1`, with `satisfies(version, "^", "2.3.1")`,
  `semver.satisfies(version, "^2.3.1")` and compare-versions' `satisfies`.
- **rules**: evaluate 20,000 stored rules, each a version, a comparison and the version it was
  written against, with `satisfies`, semver's `gte`/`lt`/`eq`… or `satisfies` for `~` and `^`,
  and compare-versions' `compare` or `satisfies`.

The inputs are ones every library answers the same way. semver leaves a prerelease out of a
range unless the range names that same version, where `satisfies` ranks it by precedence, so
semver runs with `includePrerelease: true`. semver trims surrounding whitespace, and
compare-versions reads partial versions (`1.2`) and wildcards in comparisons and lets a
prerelease of the rule's own version through `^` and `~`, so the listing holds no padded text
and rules are written against releases with no prerelease of their own.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                            | @sdxc/semver | semver 7.8.6 | compare-versions 6.1.1 |
| ------------------------------------ | -----------: | -----------: | ---------------------: |
| validate 20,000 published versions   |  0.33 (0.37) |    2.5 (2.7) |            0.36 (0.40) |
| parse 100,000 published versions     |    6.3 (8.3) |  15.0 (16.7) |                        |
| sort 5,000 published versions        |    2.7 (2.8) |  15.1 (15.2) |              7.1 (7.2) |
| test 20,000 versions against ^2.3.1  |  0.61 (0.63) |    7.9 (8.2) |              3.2 (3.3) |
| evaluate 20,000 stored version rules |  0.79 (0.83) |  19.3 (21.7) |              2.7 (2.9) |

| Node 26.15.0                         | @sdxc/semver | semver 7.8.6 | compare-versions 6.1.1 |
| ------------------------------------ | -----------: | -----------: | ---------------------: |
| validate 20,000 published versions   |  0.58 (0.63) |    4.0 (4.3) |              1.2 (1.3) |
| parse 100,000 published versions     |  11.2 (14.1) |  24.5 (32.5) |                        |
| sort 5,000 published versions        |    3.4 (4.1) |  16.9 (18.6) |              9.2 (9.8) |
| test 20,000 versions against ^2.3.1  |  0.89 (0.91) |  10.8 (12.9) |              5.3 (5.7) |
| evaluate 20,000 stored version rules |    1.1 (1.1) |  18.4 (19.9) |              4.5 (5.0) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/semver": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
