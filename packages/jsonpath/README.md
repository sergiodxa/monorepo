# @sdxc/jsonpath

RFC 9535 JSONPath queries over JSON values, with normalized paths and every function extension.

[JSONPath](https://www.rfc-editor.org/rfc/rfc9535) selects nodes from a JSON value with
expressions like `$.store.book[?@.price < 10].title`. This package implements the whole standard:
name, wildcard, index, slice and filter selectors; child and descendant segments; comparisons and
logical operators; and the `length`, `count`, `match`, `search` and `value` functions, with
`match` and `search` reading [I-Regexp](https://www.rfc-editor.org/rfc/rfc9485) patterns. It passes
the official JSONPath compliance test suite.

## Installation

```sh
npm add @sdxc/jsonpath
```

Fallible calls return [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result) values.

## Usage

### Run a query once

```typescript
import { query } from "@sdxc/jsonpath";

query({ users: [{ name: "Ada", admin: true }, { name: "Alan" }] }, "$.users[?@.admin].name");
// success([{ value: "Ada", location: ["users", 0, "name"], path: "$['users'][0]['name']" }])
```

### Parse once, select many times

```typescript
import { JSONPath } from "@sdxc/jsonpath";
import { unwrap } from "@sdxc/result";

let cheap = unwrap(JSONPath.parse("$..book[?@.price < 10].title"));

cheap.values(store); // ["Sayings of the Century", "Moby Dick"]
cheap.values(otherStore);
```

### Functions

```typescript
import { JSONPath } from "@sdxc/jsonpath";
import { unwrap } from "@sdxc/result";

unwrap(JSONPath.parse("$.books[?length(@.title) > 15]"));
unwrap(JSONPath.parse("$.books[?count(@.authors[*]) >= 2]"));
unwrap(JSONPath.parse("$.users[?match(@.email, '[a-z]+@example\\.com')]"));
unwrap(JSONPath.parse("$.books[?search(@.title, 'Rings')]"));
unwrap(JSONPath.parse("$.groups[?value(@..id) == 7]"));
```

In `match` and `search` patterns, `.` matches anything but a line break, and `^` and `$` anchor as
the compliance suite expects. A pattern that is not an I-Regexp makes the function false.

## Command line

```sh
sdxc pkg jsonpath query '$.store.book[?@.price < 10].title' store.json
```

`sdxc pkg jsonpath` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/jsonpath -p @sdxc/cli -p @remix-run/data-schema sdxc-jsonpath --help`.

`query` prints the matched values as a JSON array, reading the document from a file or from
stdin. `--paths` prints normalized paths instead, `--first` prints the first match alone, and
`--fail-empty` exits 1 when nothing matches. An invalid expression exits 2 and points at the
offset where it fails. `sdxc pkg jsonpath --help` lists every flag.

```sh
cat package.json | sdxc pkg jsonpath query '$.name' --first
```

## API

### `JSONPath.parse(source: string): Result<JSONPath, JsonPathSyntaxError>`

Parses a query, refusing everything RFC 9535 refuses: invalid syntax, whitespace before or after
the query, an index outside ±(2^53 − 1), an unknown function, and a function argument of the wrong
type, such as `length(@.*)` or comparing a query that can select several nodes.

### `jsonPath.select(document: JSONValue): JsonPathNode[]`

The selected nodes, in the order RFC 9535 defines. Object members are visited in the order the
object holds them.

### `jsonPath.values(document: JSONValue): JSONValue[]`

The selected values alone.

### `jsonPath.source`

The query text.

### `query(document: JSONValue, source: string): Result<JsonPathNode[], JsonPathSyntaxError>`

`JSONPath.parse` and `select` in one call.

### `normalizedPath(location: readonly (string | number)[]): string`

The normalized path of a location, the canonical query for one node: `["a", 0]` becomes
`$['a'][0]`, with `'`, `\` and control characters escaped.

### `JsonPathSyntaxError`

The parse failure; `offset` is where in the query the problem was found.

### Types

#### `JsonPathNode`

`{ value, location, path }`: the selected value, its member names and indexes from the root, and
its normalized path.

#### `JSONValue`

The JSON values a query reads.

## Pattern: Patch Every Matching Node

`location` is the node's path as segments, which
[`@sdxc/json-pointer`](https://www.npmjs.com/package/@sdxc/json-pointer) turns into the pointers
[`@sdxc/json-patch`](https://www.npmjs.com/package/@sdxc/json-patch) operations aim at.

```typescript
import { apply } from "@sdxc/json-patch";
import { stringify } from "@sdxc/json-pointer";
import { JSONPath } from "@sdxc/jsonpath";
import { unwrap } from "@sdxc/result";

let overdue = unwrap(JSONPath.parse("$.invoices[?@.due < '2026-01-01' && !@.paid].status"));

let patch = overdue.select(ledger).map((node) => ({
	op: "replace" as const,
	path: stringify(node.location),
	value: "overdue",
}));

let next = apply(ledger, patch);
```

## Pattern: Let Clients Filter A Collection

A query string carries a JSONPath filter; the handler parses it once and answers `400` with the
offset when it is invalid.

```typescript
import { JSONPath } from "@sdxc/jsonpath";
import { isFailure } from "@sdxc/result";

async function listOrders(request: Request) {
	let filter = new URL(request.url).searchParams.get("filter") ?? "$[*]";
	let parsed = JSONPath.parse(filter);
	if (isFailure(parsed)) {
		return Response.json(
			{ error: parsed.error.message, offset: parsed.error.offset },
			{ status: 400 },
		);
	}
	return Response.json(parsed.data.values(await orders.all()));
}
```

## Performance

Each row times one call, with [jsonpath-plus](https://www.npmjs.com/package/jsonpath-plus),
[jsonpath](https://www.npmjs.com/package/jsonpath), [json-p3](https://www.npmjs.com/package/json-p3)
and [jsonpath-rfc9535](https://www.npmjs.com/package/jsonpath-rfc9535) doing the same job. The
catalog rows query a generated store of 10,000 products with nested stock, tags and ratings; the
OpenAPI rows a generated description of 1,000 paths.

- **Compiled rows** (wildcard through OpenAPI): the query is parsed once with `JSONPath.parse` and
  json-p3's `compile`, and each call selects its values with `values`. jsonpath-rfc9535, jsonpath-plus
  and jsonpath take query text on every call, which is how they are used.
- **normalized paths**: every normalized path `$..price` selects, with `select`.
- **one-shot queries**: ten queries over RFC 9535's bookstore, each parsed and run once, a
  hundred times over per call.

A row marked ×N runs its query N times in one call, so a call lasts long enough that garbage
collection lands in every call alike.

jsonpath-plus and jsonpath read filters in their own JavaScript-like syntax (`?(@.price < 10)`),
so their rows run the equivalent query, and they have no rows for the RFC 9535 functions. jsonpath
returns no normalized paths. jsonpath-rfc9535 lists a descendant segment's nodes in another order
RFC 9535 allows (a node's members before its members' descendants), and its rows are compared as
sets of nodes.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-15, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                   | @sdxc/jsonpath | json-p3 3.1.0 | jsonpath-rfc9535 1.3.0 | jsonpath-plus 11.3.0 | jsonpath 1.3.0 |
| --------------------------- | -------------: | ------------: | ---------------------: | -------------------: | -------------: |
| wildcard ×10                |      1.0 (1.2) |     6.8 (7.7) |              3.0 (4.5) |            8.0 (9.2) |  157.4 (166.1) |
| deep scan                   |      1.4 (1.5) |     8.1 (8.8) |             3.4 (12.3) |            6.6 (7.2) |      8.4 (8.9) |
| slice ×20                   |    0.60 (0.76) |     4.7 (5.3) |              1.4 (1.7) |          11.7 (12.4) |    39.3 (40.3) |
| filter: comparison ×5       |    0.44 (0.47) |     6.8 (7.5) |              5.9 (6.3) |            5.7 (5.9) |      5.2 (5.7) |
| filter: nested member ×5    |    0.84 (0.86) |   10.5 (11.5) |              7.4 (8.1) |            7.2 (7.4) |     9.5 (10.1) |
| filter: length and count ×5 |      1.4 (1.5) |   12.4 (13.8) |            10.6 (11.9) |                      |                |
| filter: match and search ×5 |      1.0 (1.0) |     9.4 (9.9) |            11.4 (12.0) |                      |                |
| filter: value               |      1.7 (1.8) |     7.9 (8.6) |              4.3 (5.2) |                      |                |
| OpenAPI: every $ref         |      1.5 (1.9) |     6.7 (8.2) |              2.0 (3.0) |            5.6 (6.5) |      4.8 (5.3) |
| OpenAPI: operation ids ×10  |    0.69 (0.72) |     3.4 (4.2) |             0.89 (1.3) |            3.3 (4.0) |    22.7 (26.0) |
| normalized paths ×3         |      6.6 (7.7) |   28.8 (31.7) |            39.3 (60.7) |          23.8 (28.6) |                |
| one-shot queries            |    0.49 (0.72) |     1.5 (1.9) |              2.0 (2.3) |            1.4 (1.6) |      3.9 (4.1) |

| Node 26.15.0                | @sdxc/jsonpath | json-p3 3.1.0 | jsonpath-rfc9535 1.3.0 | jsonpath-plus 11.3.0 | jsonpath 1.3.0 |
| --------------------------- | -------------: | ------------: | ---------------------: | -------------------: | -------------: |
| wildcard ×10                |      2.1 (2.1) |   19.8 (22.3) |              3.4 (3.6) |          13.8 (16.0) |  180.8 (188.9) |
| deep scan                   |      1.7 (1.8) |    9.3 (10.1) |              3.2 (6.0) |            5.2 (5.5) |    16.8 (17.7) |
| slice ×20                   |      1.3 (1.4) |   11.8 (13.0) |              2.1 (2.3) |          13.2 (16.0) |    50.5 (53.6) |
| filter: comparison ×5       |    0.86 (0.90) |     7.8 (8.3) |            10.7 (12.4) |          10.7 (11.1) |      6.8 (6.9) |
| filter: nested member ×5    |      1.6 (1.6) |   14.1 (15.1) |            11.7 (12.2) |          11.9 (12.1) |    12.3 (12.6) |
| filter: length and count ×5 |      1.5 (1.7) |   15.2 (15.3) |            14.3 (15.2) |                      |                |
| filter: match and search ×5 |      1.4 (1.5) |   12.5 (14.1) |            14.2 (14.5) |                      |                |
| filter: value               |      2.1 (2.2) |     7.0 (7.0) |              4.5 (5.0) |                      |                |
| OpenAPI: every $ref         |      1.4 (1.5) |    9.9 (11.5) |              2.1 (2.7) |            4.7 (4.9) |      8.6 (9.6) |
| OpenAPI: operation ids ×10  |      1.1 (1.2) |     6.5 (6.7) |              1.6 (1.7) |            3.9 (4.0) |    28.6 (30.9) |
| normalized paths ×3         |    11.2 (13.3) |   35.2 (38.9) |            54.0 (61.6) |          34.5 (37.5) |                |
| one-shot queries            |    0.58 (0.61) |     1.8 (1.8) |              1.6 (1.7) |            1.4 (1.4) |      5.7 (5.9) |

<!-- bench:end -->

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
		"@sdxc/jsonpath": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
