# @sdxc/liquid

Liquid templates: parse to JSON, evaluate to labeled segments, render as HTML or Remix components.

Any valid Liquid template parses and runs. Evaluation cuts the output into segments labeled
by where they came from: **markup** the template author wrote, and **values** printed from
data. `toHTML` joins them into the string Liquid writes; `toRemix` builds Remix nodes in
which data only ever becomes text, and elements you register render your components.

## Installation

```sh
npm add @sdxc/liquid
```

Results come from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result). The
`./remix` entry renders into [`@remix-run/component`](https://www.npmjs.com/package/@remix-run/component).

## Usage

### Render a template to HTML

```typescript
import { Liquid } from "@sdxc/liquid";
import { toHTML } from "@sdxc/liquid/html";
import { unwrap } from "@sdxc/result";

let template = unwrap(Liquid.parse("Hello {{ user.name | capitalize }}!"));
let segments = unwrap(Liquid.evaluate(template, { variables: { user: { name: "ada" } } }));

toHTML(segments); // "Hello Ada!"
```

A parsed template is plain JSON: parse once, store it, and evaluate it per request. The first
evaluation compiles it and later ones reuse the compiled form. The tree keeps text as written,
comments, and each delimiter's `-` as `trim` markers; compiling applies the whitespace control.

### Partials, filters and tags

```typescript
let segments = Liquid.evaluate(layout, {
	variables: { page, monitors },
	globals: { site }, // seen by every partial, `render` included
	partials: { card: cardTemplate }, // parsed templates, for `render` and `include`
	filters: { money: (input, [currency]) => `${currency} ${Number(input).toFixed(2)}` },
	tags: {
		badge(tag, context) {
			context.write(Liquid.markup(`<span class="badge">`));
			context.renderChildren();
			context.write(Liquid.markup("</span>"));
		},
	},
	limits: { renderScore: 10_000, outputBytes: 512_000 },
});
```

`filters` are added to the standard set. A tag the core does not define parses as a `tag`
node, a block when a matching `end` tag follows it, and runs through the handler of its name.

### Combine plugins

A plugin is `{ filters?, tags?, visitors?, overrides? }`. `Liquid.plugins` merges several in
order into a set that spreads into `evaluate`, composes into one walk, and passes to `check`:

```typescript
let plugins = unwrap(Liquid.plugins(shopify(), { filters: { money }, overrides: ["money"] }));

let walked = unwrap(Liquid.walk(template, Liquid.compose(...plugins.visitors)));
check(walked, plugins);
Liquid.evaluate(walked, { variables, ...plugins });
```

Two plugins defining one filter or tag name fail with a `LiquidPluginError`
(`duplicate-filter` or `duplicate-tag`) unless the later plugin lists the name in `overrides`.

### Render to Remix

```tsx
import { toRemix } from "@sdxc/liquid/remix";

function StatusPage(handle: Handle<{ segments: Liquid.Segment[] }>) {
	return () =>
		unwrap(
			toRemix(handle.props.segments, {
				components: {
					"monitor-card": {
						component: MonitorCard,
						attributes: s.object({ monitor: s.object({ name: s.string() }) }),
					},
				},
			}),
		);
}
```

```liquid
{% for monitor in monitors %}
	<monitor-card monitor={{ monitor }}>
		<p>{{ monitor.name }}</p>
	</monitor-card>
{% endfor %}
```

An element named in `components` renders that component with its children. An attribute
that is exactly one `{{ }}` passes the original value, so `monitor` above is the object; any
other attribute is a string, and a bare one is `true`; one that prints as nothing, like an
empty array, still passes its original value. The optional `attributes` schema validates them
first and its output becomes the props; a rejection fails with a `LiquidRenderError` carrying
the schema's `issues`. Under `toHTML` the same element stays in the output for a custom element
to pick up.

Every other element is plain HTML and gets only safe attributes: names a browser accepts, no
`on*` handlers, no renderer props (`innerHTML`, `mix`, `key`, `children`…), no `srcdoc`, and no
`javascript:` URL in `href`, `src`, `action` or `formaction`. `<script>` elements the template
writes are left out unless you pass `allowScripts: true`, for templates you trust like code.

### Check a template before saving it

```typescript
import { check } from "@sdxc/liquid/plugin/check";

check(template, { partials: ["card"], tags: ["badge"], filters: { money } });
// [{ code: "unknown-filter", details: { name: "monye" }, message: "Unknown filter 'monye'",
//    position: { start: { line: 3, column: 5, … }, … } }]

check(template, {
	components: { "monitor-card": { attributes: s.object({ size: coerce.number() }) } },
});
// [{ code: "invalid-attributes", details: { element: "monitor-card", path: "size", issue: "Expected number" }, … }]
```

`components` takes the same definitions as `toRemix` and validates attributes written as
literal text; one holding Liquid is skipped, and a missing attribute is reported only when no
attribute of that tag holds Liquid.

### Write a template back

```typescript
let template = unwrap(
	Liquid.parse("{%- for item in items -%}\n  {{item.name|upcase}}\n{%- endfor %}"),
);

unwrap(Liquid.stringify(template));
// "{%- for item in items -%}\n  {{ item.name | upcase }}\n{%- endfor %}"
```

Text, comments, `raw` bodies, custom tag markup and every `-` come back as written; tags and
outputs get normalized spacing, so parsing the result gives the same tree. A string Liquid has
no syntax for, such as one holding both quote kinds, fails with a `LiquidStringifyError`.

### Run Shopify themes

`@sdxc/liquid/plugin/shopify` adds Shopify's filters and tags that work without a store:
money (`money`, `money_with_currency`, `money_without_currency`,
`money_without_trailing_zeros`), `handleize`, `camelize`, `pluralize`, the `md5`/`sha*`/`hmac_*`
hashes, `url_escape`, asset, file and image URLs, the HTML helpers (`link_to`, `script_tag`,
`stylesheet_tag`, `img_tag`, `image_tag`, `highlight`, `time_tag`, `default_pagination`), and
the `paginate`, `form`, `section`, `sections`, `style`, `stylesheet`, `javascript` and `schema`
tags. HTML helpers escape the data they place and return markup. `paginate` reads the page from
the `current_page` variable, and `section 'name'` renders the partial `sections/name`.

```typescript
import { shopify } from "@sdxc/liquid/plugin/shopify";

let plugins = unwrap(Liquid.plugins(shopify({ moneyFormat: "€{{amount_with_comma_separator}}" })));
Liquid.evaluate(template, { variables: { products, current_page: 2 }, ...plugins });
```

Its visitor, `withoutSchema()`, drops `{% schema %}` blocks from a template before it is stored.

## API

### `Liquid.parse(source: string): Result<Liquid.Template, LiquidParseError>`

Reads a template. Needs no configuration; malformed syntax fails with its position.

### `Liquid.evaluate(template, options?): Result<Liquid.Segment[], LiquidRenderError>`

Runs a template synchronously. Options:

- `variables`: the template's starting variables.
- `globals`: variables every partial sees.
- `partials`: parsed templates by name.
- `filters`: filters by name, added to the standard set.
- `tags`: handlers for custom tags by name.
- `limits`: `renderScore`, `assignScore`, `outputBytes` and `depth`. Reaching one fails with
  `LiquidLimitError`.
- `strictVariables`, `strictFilters`: fail on an undefined variable or filter instead of
  printing nothing or passing the value through.
- `now`: the moment `date: "now"` reads.
- `onError`: receives each error written inline, with its `code` and `details`.

Other runtime errors, like a filter that throws, are written inline as `Liquid error: …`.

### `Liquid.stringify(template): Result<string, LiquidStringifyError>`

Writes a template back as Liquid that parses to the same tree, keeping the author's text,
comments and trim markers.

### `Liquid.plugins(...plugins): Result<Liquid.PluginSet, LiquidPluginError>`

Merges plugins in order into `{ filters, tags, visitors }`.

### `Liquid.walk(node, visitor)` and `Liquid.compose(...visitors)`

Walks a template, letting handlers keyed by node type replace a node, return several to
splice in, or `null` to remove it. An unchanged template comes back as the same object.

### `Liquid.markup(html: string): Markup`

Labels a string as markup, for a filter or tag whose result is safe HTML.

### `toHTML(segments): string`

Joins segments in order, escaping nothing, as Liquid does.

### `toRemix(segments, options?): Result<RemixNode, LiquidRenderError>`

Builds Remix nodes. Values become text or attribute values; one in a tag or attribute name
fails. `options.components` maps element names to `{ component, attributes? }`, where
`attributes` is a synchronous Standard Schema the element's props must pass; any `Handle`
component registers, whatever its props. `options.allowScripts` keeps `<script>` elements.

### `check(template, options?): Problem[]`

Lists unknown filters, partials and tags, and component attributes their schema rejects,
each with its position.

### Errors

Every error and every `check` problem carries a stable `code` and the `details` its English
`message` interpolates, so an app can translate it. The code unions are exported:
`LiquidParseErrorCode`, `LiquidRenderErrorCode`, `LiquidWalkErrorCode`, `LiquidPluginErrorCode`,
`LiquidStringifyErrorCode` and `LiquidProblemCode`, with a `…Details` map for each. A parse error's `position` says where.

| Code                                                    | Details                    | Raised by                          |
| ------------------------------------------------------- | -------------------------- | ---------------------------------- |
| `unterminated-output`, `unterminated-tag`               |                            | `LiquidParseError`                 |
| `missing-tag-name`, `invalid-assign`, `invalid-capture` |                            | `LiquidParseError`                 |
| `unquoted-partial-name`                                 |                            | `LiquidParseError`                 |
| `unclosed-tag`                                          | `tag`, `end`               | `LiquidParseError`                 |
| `unexpected-tag`, `invalid-loop`, `invalid-counter`     | `tag`                      | `LiquidParseError`                 |
| `invalid-loop-attribute`                                | `name`                     | `LiquidParseError`                 |
| `unexpected-token`                                      | `markup`, `token`          | `LiquidParseError`                 |
| `unexpected-character`                                  | `markup`, `character`      | `LiquidParseError`                 |
| `unterminated-string`, `expected-value`                 | `markup`                   | `LiquidParseError`                 |
| `expected-name`, `expected-property`                    | `markup`                   | `LiquidParseError`                 |
| `expected-range-dots`, `unclosed-range`                 | `markup`                   | `LiquidParseError`                 |
| `unclosed-bracket`, `bare-bracket`, `expected-argument` | `markup`                   | `LiquidParseError`                 |
| `undefined-variable`, `undefined-filter`                | `name`                     | `LiquidRenderError` (strict modes) |
| `limit-exceeded`                                        | `limit`                    | `LiquidLimitError`                 |
| `filter-failed`, `tag-failed`                           | `name`, `reason`           | inline, `onError`                  |
| `unknown-tag`, `missing-partial`                        | `name`                     | inline, `onError`                  |
| `invalid-tag-markup`                                    | `tag`, `markup`, `reason`  | inline, `onError`                  |
| `incomparable`                                          | `left`, `right`            | inline, `onError`                  |
| `invalid-integer`, `include-in-render`                  |                            | inline, `onError`                  |
| `value-in-tag`                                          | `text`                     | `toRemix`                          |
| `invalid-attributes`                                    | `element` (and `issues`)   | `toRemix`                          |
| `async-attribute-schema`                                | `element`                  | `toRemix`, `check`                 |
| `visitor-failed`                                        | `type`, `reason`           | `LiquidWalkError`                  |
| `node-removed`                                          |                            | `LiquidWalkError`                  |
| `duplicate-filter`, `duplicate-tag`                     | `name`                     | `LiquidPluginError`                |
| `unwritable-string`, `unwritable-number`                | `value`                    | `LiquidStringifyError`             |
| `unwritable-name`                                       | `name`                     | `LiquidStringifyError`             |
| `unwritable-condition`, `misplaced-node`                | `type`                     | `LiquidStringifyError`             |
| `unwritable-text`                                       | `text`                     | `LiquidStringifyError`             |
| `unknown-filter`, `unknown-partial`, `unknown-tag`      | `name`                     | `check`                            |
| `invalid-attributes`                                    | `element`, `path`, `issue` | `check`                            |

### Filters

Every standard Liquid filter, plus:

- `raw`: prints a value as markup, the opt-in for HTML that comes from data.
- `json`: serializes a value. Inside an attribute under `toHTML`, follow it with `escape`:
  `data="{{ value | json | escape }}"`.

`escape` and `escape_once` return markup, and `newline_to_br` returns its lines as values and
its `<br />` tags as markup, so `toRemix` never escapes their output twice.

## Compatibility

The target is Liquid 5. Values follow JavaScript, so a few outputs differ from Ruby: numbers
print as JavaScript prints them (`1.0` is `1`), a hash prints as JSON (`{"a":1}`, where Ruby
inspects it as `{"a"=>1}`) unless it has `toLiquid` or its own `toString`, an array joins its
items, and `divided_by` floors when both numbers are integers, so a literal `7.0`, being the
integer 7, divides as one.

The tests run the core suites of Shopify's [liquid-spec](https://github.com/Shopify/liquid-spec),
vendored from commit `84bf25e0edbca5f7e530574788b0f875ab331f50` under its MIT license.

## Compared With LiquidJS and LiquidScript

Mean milliseconds per call on an Apple M-series machine, from `bench/compare.bench.ts`, all
three rendering synchronously with partials from memory (lower is faster):

| Template                   | Step         | @sdxc/liquid | liquidjs | liquidscript |
| -------------------------- | ------------ | -----------: | -------: | -----------: |
| Greeting                   | parse        |       0.0005 |   0.0029 |       0.0013 |
| Greeting                   | render       |       0.0003 |   0.0006 |       0.0005 |
| Greeting                   | parse+render |       0.0011 |   0.0040 |       0.0019 |
| Status page, 50 monitors   | parse        |       0.0070 |   0.0308 |       0.0147 |
| Status page, 50 monitors   | render       |       0.0494 |   0.1868 |       0.0984 |
| Status page, 50 monitors   | parse+render |       0.0609 |   0.2230 |       0.1167 |
| Product grid with partials | parse        |       0.0011 |   0.0032 |       0.0020 |
| Product grid with partials | render       |       0.0663 |   0.1625 |       0.1215 |
| Product grid with partials | parse+render |       0.0644 |   0.1562 |       0.1257 |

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
		"@sdxc/liquid": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
