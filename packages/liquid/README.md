# @sdxc/liquid

Liquid templates in TypeScript: parse to JSON, evaluate to labeled segments, and render as HTML or Remix components.

## Installation

```sh
npm add @sdxc/liquid
```

Results come from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), which installs with this package. The `./remix` entry renders with [`@remix-run/component`](https://www.npmjs.com/package/@remix-run/component), a peer you install yourself.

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

A parsed template is plain JSON, so it can be stored and evaluated later. The first `evaluate` compiles it, and later calls with the same object reuse that work.

### Render to Remix components

```tsx
import type { Handle } from "@remix-run/component";

import * as s from "@remix-run/data-schema";
import { Liquid } from "@sdxc/liquid";
import { toRemix } from "@sdxc/liquid/remix";
import { unwrap } from "@sdxc/result";

function ProductCard(handle: Handle<{ product: { title: string } }>) {
	return () => <article>{handle.props.product.title}</article>;
}

let template = unwrap(
	Liquid.parse(`
		{% for product in products %}
			<product-card product={{ product }} />
		{% endfor %}
	`),
);
let segments = unwrap(Liquid.evaluate(template, { variables: { products } }));

let node = unwrap(
	toRemix(segments, {
		components: {
			"product-card": {
				component: ProductCard,
				attributes: s.object({ product: s.object({ title: s.string() }) }),
			},
		},
	}),
);
```

`toRemix` places data only as text or attribute values, so a value can never become markup. An attribute written as exactly one `{{ }}` passes the original value to the component. A custom element, or any element registered in `components`, may close itself with `/>`; a template also rendered with `toHTML` closes it with an end tag, since browsers ignore the `/` and keep the element open.

### Check a template before saving it

```typescript
import { check } from "@sdxc/liquid/plugin/check";

let problems = check(template, { partials: ["card"], filters: { money } });
// [{ code: "unknown-filter", details: { name: "monye" }, message: "Unknown filter 'monye'", position }]
```

### Write a template back

```typescript
let template = unwrap(
	Liquid.parse("{%- for item in items -%}\n  {{item.name|upcase}}\n{%- endfor %}"),
);

unwrap(Liquid.stringify(template));
// "{%- for item in items -%}\n  {{ item.name | upcase }}\n{%- endfor %}"
```

### Run a Shopify theme

```typescript
import { shopify } from "@sdxc/liquid/plugin/shopify";

let plugins = unwrap(Liquid.plugins(shopify({ moneyFormat: "€{{amount_with_comma_separator}}" })));
let segments = Liquid.evaluate(template, { variables: { products, current_page: 2 }, ...plugins });
```

## API

### `Liquid.parse(source: string): Result<Liquid.Template, LiquidParseError>`

Reads a template with no configuration: a tag followed by a matching `end` tag is a block, any other unknown tag stands alone, and a filter parses whether or not anything defines it. Text, comments and each delimiter's `-` are kept as written. Malformed syntax fails with its position.

### `Liquid.evaluate(template: Liquid.Template, options?: Liquid.EvaluateOptions): Result<Liquid.Segment[], LiquidRenderError>`

Runs a template synchronously and returns its output cut into segments.

- `variables`: the template's starting variables. Objects with getters work as Liquid drops.
- `globals`: variables every partial sees, `render` included.
- `partials`: parsed templates by name, for `render` and `include`.
- `filters`: filters by name, on top of the standard set.
- `tags`: handlers for custom tags by name.
- `limits`: `renderScore`, `assignScore`, `outputBytes` and `depth`, on by default (1,000,000, 1,000,000, 10,000,000 and 100). Reaching one fails with `LiquidLimitError`.
- `strictVariables`, `strictFilters`: fail on an undefined variable or filter, where the default prints nothing or passes the value through.
- `now`: the moment `date: "now"` reads.
- `onError`: receives each error a lax run writes inline as `Liquid error: …`.

### `Liquid.walk(node, visitor: Liquid.Visitor): Result<node, LiquidWalkError>`

Walks a template depth first. A handler keyed by node type returns a node to replace it, an array to splice in, `null` to remove it, or nothing to keep it. A template no handler changed comes back as the same object.

### `Liquid.compose(...visitors: Liquid.Visitor[]): Liquid.Visitor`

Merges visitors into one walk; handlers for one node type run in the order given.

### `Liquid.stringify(template: Liquid.Template): Result<string, LiquidStringifyError>`

Writes a template back as Liquid that parses to the same tree. Text, comments, `raw` bodies, custom tag markup and every `-` come back as written, and tags and outputs get one space inside their delimiters.

### `Liquid.plugins(...plugins: Liquid.Plugin[]): Result<Liquid.PluginSet, LiquidPluginError>`

Merges plugins in order into `{ filters, tags, visitors }`, which spreads into `evaluate` and passes to `check`. A filter or tag name two plugins define fails, unless the later plugin lists it in `overrides`.

### `Liquid.markup(html: string): Markup`

Labels a string as markup, for a filter or tag whose result is HTML it built safely.

### `Markup`

The class `Liquid.markup` returns. A filter returning one writes a markup segment, and `html` holds the string.

### `STANDARD_FILTERS`

Every standard Liquid filter by name, plus `raw`, which prints a value as markup, and `json`, which serializes it. `escape` and `escape_once` return markup, so `toRemix` never escapes their output twice.

### `toHTML(segments: Liquid.Segment[]): string`

From `@sdxc/liquid/html`. Joins the segments in order and escapes nothing, as Liquid does; escaping is the template's job, with `| escape`.

### `toRemix(segments: Liquid.Segment[], options?: RemixOptions): Result<RemixNode, LiquidRenderError>`

From `@sdxc/liquid/remix`. Reads the segments as HTML and builds Remix nodes. A value where a tag or attribute name belongs fails with `value-in-tag`.

- `components`: element names mapped to `{ component, attributes? }`. The element renders the component with its children; `attributes` is a synchronous [Standard Schema](https://standardschema.dev) its props must pass, and its output becomes the props.
- `allowScripts`: keeps the `<script>` elements a template writes. Every other plain element always drops `on*` handlers, renderer props such as `innerHTML`, and `javascript:` URLs.

An attribute written as exactly one `{{ }}` passes the original value, an attribute mixing text passes a string, and a bare attribute passes `true`.

### `check(template: Liquid.Template, options?: CheckOptions): Problem[]`

From `@sdxc/liquid/plugin/check`. Lists unknown filters, partials and tags, and component attributes written as literal text that their schema rejects, each with its position. Pass the same filters, tags and component definitions the template will run with; leave `partials` or `tags` out to skip that check.

### `shopify(options?: ShopifyOptions): ShopifyPlugin`

From `@sdxc/liquid/plugin/shopify`. Shopify's filters and tags that need no store:

- Money: `money`, `money_with_currency`, `money_without_currency` and `money_without_trailing_zeros`, formatted by `moneyFormat` and `moneyWithCurrencyFormat`.
- Text: `handleize`, `camelize`, `pluralize`, `weight_with_unit`, and the `md5`, `sha1`, `sha256`, `hmac_sha1` and `hmac_sha256` hashes.
- URLs: asset, file and image URLs under `assetBaseUrl` and `fileBaseUrl`, plus `url_escape` and `url_param_escape`.
- HTML helpers that escape what they place and return markup: `link_to`, `script_tag`, `stylesheet_tag`, `img_tag`, `image_tag`, `highlight`, `time_tag` and `default_pagination`.
- Tags: `paginate` (the page comes from `current_page`, links from `pageUrl`), `form`, `section` and `sections` (the partial `sections/<name>`), `style`, `stylesheet`, `javascript` and `schema`.

Its `visitors` hold `withoutSchema()`. `filters` and `tags` are also exported with the default options.

### `withoutSchema(): Liquid.Visitor`

From `@sdxc/liquid/plugin/shopify`. Removes `{% schema %}` blocks, so a stored theme keeps only what renders.

### Errors

Every error and every `check` problem carries a stable `code`, the `details` its English `message` names, and a `position` when it has one, so an app can translate it.

- `LiquidParseError`: from `parse`.
- `LiquidRenderError`: from `evaluate` in the strict modes, and from `toRemix`; a schema rejection also carries the schema's `issues`.
- `LiquidLimitError`: a `LiquidRenderError` with the `limit` reached.
- `LiquidWalkError`: a visitor that threw.
- `LiquidStringifyError`: a tree no template could produce, such as a string holding both quote kinds.
- `LiquidPluginError`: two plugins defining one name.

| Code                                                    | Details                    | Raised by              |
| ------------------------------------------------------- | -------------------------- | ---------------------- |
| `unterminated-output`, `unterminated-tag`               |                            | `LiquidParseError`     |
| `missing-tag-name`, `invalid-assign`, `invalid-capture` |                            | `LiquidParseError`     |
| `unquoted-partial-name`                                 |                            | `LiquidParseError`     |
| `unclosed-tag`                                          | `tag`, `end`               | `LiquidParseError`     |
| `unexpected-tag`, `invalid-loop`, `invalid-counter`     | `tag`                      | `LiquidParseError`     |
| `invalid-loop-attribute`                                | `name`                     | `LiquidParseError`     |
| `unexpected-token`                                      | `markup`, `token`          | `LiquidParseError`     |
| `unexpected-character`                                  | `markup`, `character`      | `LiquidParseError`     |
| `unterminated-string`, `expected-value`                 | `markup`                   | `LiquidParseError`     |
| `expected-name`, `expected-property`                    | `markup`                   | `LiquidParseError`     |
| `expected-range-dots`, `unclosed-range`                 | `markup`                   | `LiquidParseError`     |
| `unclosed-bracket`, `bare-bracket`, `expected-argument` | `markup`                   | `LiquidParseError`     |
| `undefined-variable`, `undefined-filter`                | `name`                     | `LiquidRenderError`    |
| `limit-exceeded`                                        | `limit`                    | `LiquidLimitError`     |
| `filter-failed`, `tag-failed`                           | `name`, `reason`           | `onError`              |
| `unknown-tag`, `missing-partial`                        | `name`                     | `onError`              |
| `invalid-tag-markup`                                    | `tag`, `markup`, `reason`  | `onError`              |
| `incomparable`                                          | `left`, `right`            | `onError`              |
| `invalid-integer`, `include-in-render`                  |                            | `onError`              |
| `value-in-tag`                                          | `text`                     | `toRemix`              |
| `invalid-attributes`                                    | `element`                  | `toRemix`              |
| `async-attribute-schema`                                | `element`                  | `toRemix`, `check`     |
| `visitor-failed`                                        | `type`, `reason`           | `LiquidWalkError`      |
| `node-removed`                                          |                            | `LiquidWalkError`      |
| `duplicate-filter`, `duplicate-tag`                     | `name`                     | `LiquidPluginError`    |
| `unwritable-string`, `unwritable-number`                | `value`                    | `LiquidStringifyError` |
| `unwritable-name`                                       | `name`                     | `LiquidStringifyError` |
| `unwritable-condition`, `misplaced-node`                | `type`                     | `LiquidStringifyError` |
| `unwritable-text`                                       | `text`                     | `LiquidStringifyError` |
| `unknown-filter`, `unknown-partial`, `unknown-tag`      | `name`                     | `check`                |
| `invalid-attributes`                                    | `element`, `path`, `issue` | `check`                |

### Types

#### `Liquid.Template` and `Liquid.Node`

The parsed tree: `text`, `output`, `if`, `case`, `for`, `tablerow`, `assign`, `capture`, `cycle`, `increment`/`decrement`, `break`/`continue`, `render`, `include`, `liquid`, `comment`, and `tag` for any tag the core does not define. Every node has a `position`.

#### `Liquid.Segment`

`{ type: "markup", text }` for what the template wrote, or `{ type: "value", text, value }` for what it printed from data, keeping the original value.

#### `Liquid.Filter` and `Liquid.TagHandler`

A filter receives `(input, args, keywords)` and returns the new value. A tag handler receives `(tag, context)`, where `context` can `evaluate` markup, `get` a variable, `write` a value or `Markup`, `renderChildren` with extra variables, and `render` a partial.

#### `Liquid.Plugin` and `Liquid.PluginSet`

A plugin is `{ filters?, tags?, visitors?, overrides? }`; a set is the merged `{ filters, tags, visitors }`.

#### `Liquid.Visitor`, `Liquid.Limits`, `Liquid.EvaluateOptions`, `RemixOptions`, `CheckOptions`, `Problem`, `ShopifyOptions`

The shapes the functions above take and return. The code unions `LiquidParseErrorCode`, `LiquidRenderErrorCode`, `LiquidWalkErrorCode`, `LiquidStringifyErrorCode`, `LiquidPluginErrorCode` and `LiquidProblemCode` each have a `…Details` map from code to details.

## Pattern: Render a Customer's Template on Every Request

Parse and check a template when it is saved, store the tree, and evaluate it with tight limits when a page is served.

```typescript
import { Liquid } from "@sdxc/liquid";
import { toHTML } from "@sdxc/liquid/html";
import { check } from "@sdxc/liquid/plugin/check";
import { isFailure } from "@sdxc/result";

let LIMITS = { renderScore: 50_000, assignScore: 100_000, outputBytes: 512_000, depth: 25 };

function save(source: string) {
	let parsed = Liquid.parse(source);
	if (isFailure(parsed)) return { problems: [parsed.error] };
	let problems = check(parsed.data, { partials: [], tags: [] });
	if (problems.length > 0) return { problems };
	return { template: JSON.stringify(parsed.data) };
}

function render(stored: string, variables: Record<string, unknown>, fallback: string) {
	let segments = Liquid.evaluate(JSON.parse(stored), { variables, limits: LIMITS });
	if (isFailure(segments)) return fallback;
	return toHTML(segments.data);
}
```

Keep the parsed object in memory between requests where you can: `evaluate` compiles a template once per object.

## Pattern: Translate Template Errors

Build the message from `code` and `details` instead of showing the English `message`.

```typescript
import type { Problem } from "@sdxc/liquid/plugin/check";

let MESSAGES: Record<Problem["code"], (details: Record<string, string>) => string> = {
	"unknown-filter": ({ name }) => `El filtro «${name}» no existe`,
	"unknown-partial": ({ name }) => `No hay ningún parcial llamado «${name}»`,
	"unknown-tag": ({ name }) => `La etiqueta «${name}» no existe`,
	"invalid-attributes": ({ element, path, issue }) => `<${element}> ${path}: ${issue}`,
	"async-attribute-schema": ({ element }) => `El esquema de <${element}> es asíncrono`,
};

function describe(problem: Problem) {
	let { line, column } = problem.position.start;
	return `${line}:${column} ${MESSAGES[problem.code](problem.details as Record<string, string>)}`;
}
```

## Pattern: Rename a Filter in Saved Templates

A visitor changes the tree, and `stringify` writes it back with the author's layout and comments.

```typescript
import { Liquid } from "@sdxc/liquid";
import { unwrap } from "@sdxc/result";

let renameFilter = (from: string, to: string): Liquid.Visitor => ({
	output: (node) => ({
		...node,
		value: {
			...node.value,
			filters: node.value.filters.map((call) =>
				call.name === from ? { ...call, name: to } : call,
			),
		},
	}),
});

let template = unwrap(Liquid.parse("{{ price | money_format }}"));
let renamed = unwrap(Liquid.walk(template, renameFilter("money_format", "money")));

unwrap(Liquid.stringify(renamed)); // "{{ price | money }}"
```

## Pattern: Write a Custom Block Tag

A tag the core does not define parses as a `tag` node, and the handler of its name runs it.

```typescript
import { Liquid } from "@sdxc/liquid";
import { toHTML } from "@sdxc/liquid/html";
import { unwrap } from "@sdxc/result";

let tags: Record<string, Liquid.TagHandler> = {
	callout(tag, context) {
		let tone = String(context.evaluate(tag.markup) ?? "info");
		context.write(Liquid.markup(`<aside class="callout ${tone}">`));
		context.renderChildren();
		context.write(Liquid.markup("</aside>"));
	},
};

let template = unwrap(Liquid.parse(`{% callout "warning" %}Read this{% endcallout %}`));
toHTML(unwrap(Liquid.evaluate(template, { tags }))); // '<aside class="callout warning">Read this</aside>'
```

A handler writes markup only through `Liquid.markup`, so a value it writes stays data under `toRemix`.

## Pattern: Hand Data to a Web Component

Under `toHTML`, elements stay in the output for custom elements to upgrade; `json` serializes a value and `escape` makes it safe inside an attribute.

```typescript
let template = unwrap(
	Liquid.parse(`<price-chart data="{{ history | json | escape }}"></price-chart>`),
);
toHTML(unwrap(Liquid.evaluate(template, { variables: { history: [{ day: 1, price: 9 }] } })));
// '<price-chart data="[{&quot;day&quot;:1,&quot;price&quot;:9}]"></price-chart>'
```

Under `toRemix`, register `price-chart` as a component and write `data={{ history }}` instead: the component receives the array itself.

## Compatibility

Every valid Liquid 5 template parses and runs. Values follow JavaScript, so a few outputs differ from Ruby: numbers print as JavaScript prints them (`1.0` is `1`), a hash prints as JSON (`{"a":1}`, where Ruby prints `{"a"=>1}`) unless it has `toLiquid` or its own `toString`, an array joins its items, and `divided_by` floors when both numbers are integers, so a literal `7.0`, being the integer 7, divides as one.

The tests run the core suites of Shopify's [liquid-spec](https://github.com/Shopify/liquid-spec), from commit `84bf25e0edbca5f7e530574788b0f875ab331f50` under its MIT license.

## Performance

Each row times one call against LiquidJS, the Liquid engine most installed from npm, and
LiquidScript, each rendering synchronously to a string, with `render` partials read from
memory and kept parsed by all three. This package's rows parse with `Liquid.parse`, render
with `Liquid.evaluate` and join with `toHTML`.

- **parse**: read a set of five templates (a greeting, a status page, a product grid, its card
  partial and a comment thread) 100 times; LiquidJS runs with its parse cache off.
- **render**: render one parsed template 10 times: a status page looping over 300 monitors
  with `assign`, `if`/`elsif`, `case`, `unless`, whitespace control and chains of `where`,
  `times`, `round`, `default`, `join` and `truncate`; a product grid rendering a card partial
  for each of 300 products through `strip_html`, `truncatewords` and `escape`; and a thread of
  300 comments printing every user-written value through `escape` and `newline_to_br`.
- **greeting**: render a one-line template with one filter 10,000 times.
- **parse and render**: parse the status page and render it, 10 times, as a template rendered
  once or never cached is.

Every library writes the same HTML for every row, compared after two differences in spelling
only: this package escapes `"` as `&quot;`, as Ruby's Liquid does, where both other libraries
write `&#34;`, and LiquidScript prints a whole float as `99.0` where the others print `99`.
LiquidJS formats a date written with a `Z` in the machine's time zone, and this package in
the zone it was written in, so the status page's date has none.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-15, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                                              | @sdxc/liquid | liquidjs 10.31.0 | liquidscript 2.0.2 |
| ------------------------------------------------------ | -----------: | ---------------: | -----------------: |
| parse 5 templates ×100                                 |    2.0 (2.4) |        5.1 (6.0) |          3.3 (3.8) |
| render a status page, 300 monitors ×10                 |    1.7 (1.9) |        8.5 (9.4) |          4.6 (4.9) |
| render a product grid, 300 cards through a partial ×10 |    2.5 (2.9) |        9.2 (9.9) |          7.0 (7.8) |
| render 300 comments, every value escaped ×10           |    1.9 (2.2) |        8.2 (8.7) |          3.2 (3.6) |
| render a greeting ×10,000                              |    1.6 (1.8) |        4.8 (5.1) |          5.2 (5.4) |
| parse and render a status page, 300 monitors ×10       |    1.9 (2.2) |       8.6 (10.1) |          5.2 (5.7) |

| Node 26.15.0                                           | @sdxc/liquid | liquidjs 10.31.0 | liquidscript 2.0.2 |
| ------------------------------------------------------ | -----------: | ---------------: | -----------------: |
| parse 5 templates ×100                                 |    1.6 (1.7) |        6.6 (6.9) |          3.5 (3.8) |
| render a status page, 300 monitors ×10                 |    2.6 (2.8) |      12.5 (14.0) |          6.3 (6.7) |
| render a product grid, 300 cards through a partial ×10 |    3.7 (4.2) |      13.0 (13.8) |        10.5 (11.7) |
| render 300 comments, every value escaped ×10           |    2.9 (3.1) |      11.7 (13.0) |          4.8 (5.1) |
| render a greeting ×10,000                              |    2.5 (2.6) |        5.7 (5.9) |          5.6 (5.7) |
| parse and render a status page, 300 monitors ×10       |    2.8 (2.9) |      12.7 (13.0) |          6.8 (8.2) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/liquid": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
