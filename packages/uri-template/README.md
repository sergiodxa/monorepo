# @sdxc/uri-template

Expand, parse and match RFC 6570 URI Templates at all four levels.

A [URI Template](https://www.rfc-editor.org/rfc/rfc6570) describes a family of URIs, such as
`/users/{id}{?fields*}`. This package expands every operator (`{var}`, `{+var}`, `{#var}`,
`{.var}`, `{/var}`, `{;var}`, `{?var}` and `{&var}`) with the `:N` prefix and `*` explode
modifiers, exposes a template's parts, and matches a URI back to the variables that produced it.
It passes the uritemplate-test suite.

## Installation

```sh
npm add @sdxc/uri-template
```

Fallible calls return [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result) values.

## Usage

### Expand a template

```typescript
import { expand } from "@sdxc/uri-template";

expand("/search{?q,page}", { q: "uri templates" });
// success("/search?q=uri%20templates")

expand("{/path*}{?filters*}", { path: ["docs", "api"], filters: { state: "open" } });
// success("/docs/api?state=open")
```

### Parse once, expand many times

```typescript
import { unwrap } from "@sdxc/result";
import { UriTemplate } from "@sdxc/uri-template";

let user = unwrap(UriTemplate.parse("/users/{id}{?fields}"));

user.variableNames; // ["id", "fields"]
user.expand({ id: 42, fields: ["name", "email"] }); // success("/users/42?fields=name,email")
```

### Match a URI

```typescript
import { unwrap } from "@sdxc/result";
import { UriTemplate } from "@sdxc/uri-template";

let file = unwrap(UriTemplate.parse("file:///{+path}"));

file.match("file:///docs/a%20b.txt"); // success({ path: "docs/a b.txt" })
file.match("https://example.com"); // success(null)
```

## API

### `UriTemplate.parse(source: string): Result<UriTemplate, UriTemplateError>`

Parses a template, refusing unclosed or empty expressions, the reserved operators `=`, `,`, `!`,
`@` and `|`, invalid variable names, prefix lengths outside 1–9999, and literal characters a URI
cannot hold, such as spaces, `"`, `<` and `>`.

### `template.expand(variables: Variables): Result<string, UriTemplateError>`

The expanded URI reference. `undefined`, `null`, `[]` and `{}` are undefined and disappear along
with their operator's prefix and name; numbers and booleans are written as text. It fails only when
a `:N` prefix meets a list or object.

### `template.match(uri: string): Result<Record<string, MatchedValue> | null, UriTemplateError>`

The variables `uri` was expanded from, or `null` when the template cannot produce it:

- A value holding a raw `,` comes back as a list, and exploded `key=value` items as an object.
- Several variables in one expression take one piece each, in order.
- Named items (`{?a,b}`) match in any order, and a `{&…}` after `{?…}` reads as more of the same
  query.
- A `{+…}` or `{#…}` value keeps the percent-encoded octets of reserved characters and `%`, which
  that expansion passes through as written.

It fails for a template whose adjacent expressions have no boundary between them, such as `{a}{b}`.

### `template.parts`

The literal text (percent-encoded as expansion writes it) and expressions, in order. Each
`Expression` has its `operator`, `variables` (`{ name, prefix, explode }`) and `offset`.

### `template.variableNames`

Every variable name, once each, in order of first use.

### `template.source` / `toString()` / `toJSON()`

The template text, so a template interpolates and serializes as itself.

### `expand(template: string, variables: Variables): Result<string, UriTemplateError>`

`UriTemplate.parse` and `expand` in one call.

### `UriTemplateError`

The failure, with `offset` into the template.

### Types

#### `VariableValue`

A string, number or boolean; a list of them; an object; or `[key, value]` pairs, which keep their
order. `Variables` maps names to values.

#### `MatchedValue`

`string | string[] | Record<string, string>`.

#### `TemplatePart` / `Expression` / `VariableSpec` / `Operator`

The parsed template.

## Pattern: Route Requests By Published Templates

A server publishes resource templates and reads requests back with the same objects, so the
advertised shape and the routing cannot drift apart.

```typescript
import { isFailure, unwrap } from "@sdxc/result";
import { UriTemplate } from "@sdxc/uri-template";

let resources = [
	{ template: unwrap(UriTemplate.parse("users://{id}/profile")), read: readProfile },
	{ template: unwrap(UriTemplate.parse("file:///{+path}")), read: readFile },
];

function listTemplates() {
	return resources.map(({ template }) => ({ uriTemplate: template.source }));
}

async function read(uri: string) {
	for (let { template, read } of resources) {
		let matched = template.match(uri);
		if (isFailure(matched) || matched.data === null) continue;
		return read(matched.data);
	}
	return null;
}
```

## Pattern: Follow A Templated Link

APIs that publish templated links (HAL, JSON:API, a health check's `affectedEndpoints`, a JMAP
session's `downloadUrl`) expand them with the values the client has.

```typescript
import { unwrap } from "@sdxc/result";
import { expand } from "@sdxc/uri-template";

let session = await (await fetch("https://mail.example.com/.well-known/jmap")).json();
let url = unwrap(
	expand(session.downloadUrl, {
		accountId: "a1",
		blobId: "b7",
		name: "report.pdf",
		type: "application/pdf",
	}),
);
```

## Performance

Expanding and matching templates against the packages people install for RFC 6570: url-template's
`parseTemplate(template).expand(values)`, uri-templates' `uriTemplates(template).fill(values)` and
uri-template's `parse(template).expand(values)`.

- **API link**: `https://api.example.com/repos/{owner}/{repo}/issues{?state,labels,sort,direction,per_page,page}`
  parsed once and expanded with 10,000 sets of values, some undefined, a list among them.
- **Parse and expand**: the same template parsed again for each of the 10,000 sets, as a client
  follows a link it reads once.
- **Every operator**: 31 templates covering all eight operators with strings, lists, associative
  arrays, `:N` prefixes and `*` explodes, from RFC 6570's examples, expanded 1,000 times.
- **Explode**: `/catalog{/path*}{?ids*}{&filter*}` with a 50-segment path, 100 ids and a 20-key map.
- **Non-ASCII**: `/search{?q,lang}` with a phrase in Latin, Greek, Japanese and emoji, percent-encoded
  as UTF-8.
- **Match**: the API link's 10,000 URIs read back into variables, against uri-templates'
  `fromUri(uri, { strict: true })`, the only rival that matches.

Every library writes the same string on every row. They differ from the RFC elsewhere, so the
inputs avoid those cases:

- url-template encodes the `%` of a percent-encoded variable name (`{?Stra%C3%9Fe}`), writes
  `?list=` for an empty list or object, which RFC 6570 counts as undefined, and passes the `%` of
  `%foo` through `{+…}` unencoded, as if one hex digit started an octet.
- uri-templates and uri-template encode the `%` of an existing octet in a `{+…}` or `{#…}` value
  (`admin%2F` becomes `admin%252F`), and copy non-ASCII literal text without encoding it.
- url-template and uri-templates throw on a `:N` prefix that cuts an emoji in half, and
  uri-template writes half of it; this package counts characters, so the emoji stays whole.
- uri-templates leaves a `{+…}` value percent-encoded when matching, where this package decodes
  everything but the reserved characters that expansion passes through as written.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                                         | @sdxc/uri-template | url-template 3.1.1 | uri-templates 0.2.0 | uri-template 2.0.0 |
| ------------------------------------------------- | -----------------: | -----------------: | ------------------: | -----------------: |
| expand an API link 10,000 times                   |          3.4 (4.2) |        21.9 (23.0) |           6.2 (7.3) |          4.9 (5.4) |
| parse and expand 10,000 links                     |          7.9 (9.0) |        22.2 (23.5) |         17.3 (18.7) |        21.2 (22.4) |
| expand 31 templates of every operator 1,000 times |          5.3 (6.6) |        18.8 (20.1) |           8.0 (9.0) |         9.6 (10.5) |
| explode 170 list and map items 1,000 times        |          7.0 (8.3) |        17.6 (19.4) |         18.3 (21.1) |          8.9 (9.8) |
| percent-encode 10,000 non-ASCII queries           |          3.5 (4.2) |         9.9 (10.8) |           3.8 (4.7) |        40.8 (42.8) |
| match 10,000 URIs                                 |        10.9 (12.3) |                    |         19.3 (21.0) |                    |

| Node 26.15.0                                      | @sdxc/uri-template | url-template 3.1.1 | uri-templates 0.2.0 | uri-template 2.0.0 |
| ------------------------------------------------- | -----------------: | -----------------: | ------------------: | -----------------: |
| expand an API link 10,000 times                   |          3.6 (4.3) |        27.7 (28.4) |           7.0 (8.3) |          7.4 (7.8) |
| parse and expand 10,000 links                     |          9.0 (9.7) |        27.4 (28.0) |         21.5 (25.8) |        27.2 (28.2) |
| expand 31 templates of every operator 1,000 times |          4.5 (5.6) |        23.4 (26.0) |          9.6 (10.4) |        11.0 (12.2) |
| explode 170 list and map items 1,000 times        |          8.4 (9.2) |        24.8 (25.7) |         20.5 (22.4) |        11.7 (12.3) |
| percent-encode 10,000 non-ASCII queries           |          4.2 (4.8) |        11.0 (11.7) |           4.4 (5.3) |        34.3 (35.2) |
| match 10,000 URIs                                 |        11.0 (12.3) |                    |         21.2 (23.7) |                    |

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
		"@sdxc/uri-template": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
