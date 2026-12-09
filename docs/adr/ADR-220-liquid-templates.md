# ADR-220: `@sdxc/liquid`, Liquid templates rendered as HTML or Remix components

## Status

Accepted — 2026-12-08

## Background

Liquid is the template language people already write: Shopify themes, Jekyll sites, email
builders and many CMSs use it to let someone who is not a developer change a page without running
code. Someone in the community asked for Liquid that works with `remix/component`, and Uptime has
a use for it: status pages whose customers rewrite the layout instead of picking from a few
settings.

The JavaScript engines that exist (LiquidJS is the reference one) render to a string. A Remix app
that takes that string has two choices, both bad: insert it as raw HTML, so nothing inside can be
a component or hydrate, or parse it back into nodes, after which a value that came from data is
indistinguishable from markup the template author wrote.

## Context

### What full compatibility requires

The goal is that every valid Liquid template parses and runs here. Liquid works on text, not on
HTML, so valid templates do things a structural template language forbids:

```liquid
<div {% if wide %}class="wide"{% endif %}>
<div {{ block.shopify_attributes }}>
{% capture title %}<b>{{ page.title }}</b>{% endcapture %}
```

A tag can open an element in one branch and close it in another, a value can land where an
attribute name belongs, and `capture` turns rendered markup into a variable. A design that parses
HTML and Liquid together into one tree, rejecting the first two lines, was considered and dropped
for this reason.

Liquid also prints values unescaped by default: `{{ product.description }}` writes its HTML as is.
Templates written for that default escape by hand with `| escape`, so a renderer that escapes on
its own escapes those values twice.

### What the repository already does

`@sdxc/markdown` parses to a JSON tree with positions, changes it with visitors through
`Markdown.walk` and `Markdown.compose`, and renders it with `toHTML` and `toRemix(node,
{ components })`. Registered tags are written as elements (`<callout type="warning">`) and checked
against a schema. Liquid follows the same shape so the two read alike.

`@sdxc/expression` evaluates conditions, but it cannot express Liquid's: its left side is always a
`ctx.` path and its right side a JSON literal, while Liquid allows `1 == x`, looks keys up at
runtime with `a[b]`, has `.size`, `.first` and `.last`, treats only `nil` and `false` as false, and
groups `and` and `or` from right to left without parentheses. Bending it to fit would change its
contract for every caller, so Liquid evaluates its own conditions.

## Decision

Add `@sdxc/liquid`, a Liquid 5 engine in TypeScript, organised as three steps over plain data and
two renderers.

| Entry point                  | Contents                                                                               |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `@sdxc/liquid`               | `Liquid.parse`, `Liquid.walk`, `Liquid.compose`, `Liquid.evaluate`, `Liquid.stringify` |
| `@sdxc/liquid/html`          | `toHTML(segments)`                                                                     |
| `@sdxc/liquid/remix`         | `toRemix(segments, { components })`                                                    |
| `@sdxc/liquid/plugin/<name>` | filter sets, tags and visitors, starting with `plugin/shopify`                         |

### 1. Parse with no configuration

```ts
let template = Liquid.parse(source); // Result<Liquid.Template, LiquidParseError>
```

The template is a JSON tree with positions: text, `{{ }}` output with its filters, and tags. The
parser needs no list of tags or filters. A tag with a matching `{% end<name> %}` at the same depth
is a block, any other tag stands alone, and a filter parses as `{ name, args }` whether or not
anything defines it. `raw` and `comment` are the built-in tags whose body is not Liquid; a plugin
tag that needs the same treatment reads its body from the source kept on the node.

Text stays as written and each delimiter's `-` is kept as a `trim` marker, applied when the
template compiles; comments are nodes that render nothing. `Liquid.stringify` writes a tree back
as Liquid with its author's layout and comments, normalizing only the spacing inside delimiters.

Parsing is always strict: malformed syntax fails with a line and column.

### 2. Change and check the template with visitors

```ts
let checked = Liquid.walk(
	template,
	Liquid.compose(check({ partials: ["card", "row"], filters: shopify.filters, components })),
);
```

Visitors are compile-time transforms, as in `@sdxc/markdown`. `check` reports unknown filters,
filter arguments that fail their schema, partials missing from the set, and component attributes
that fail their schema, each with its position. A walked template is still JSON, so an app parses
and checks a template once, when it is saved, and stores the result.

### 3. Evaluate with variables

```ts
let segments = Liquid.evaluate(checked.data, {
	variables: { page, monitors },
	partials: { card: cardTemplate, row: rowTemplate },
	filters: shopify.filters,
	tags: shopify.tags,
	limits: { renderScore: 10_000, outputBytes: 512_000, depth: 50 },
});
// Result<Liquid.Segment[], LiquidError>
```

`evaluate` runs the template synchronously, so anything a variable needs is loaded first.
Variables may be objects with getters, which play the part of Ruby's drops.

- **Partials** are passed already parsed, each cached on its own. `render` and `include` look
  their name up in `partials`, literal or computed (`{% include section.type %}`), so a change to
  one partial never requires recompiling the templates that use it. `render` keeps its isolated
  scope and `include` shares the caller's, as in Liquid.
- **Filters and tags** are functions, so they are passed here and never stored in a template. A
  tag that depends on data, like Shopify's `paginate` or `form`, is evaluated through `tags`; a
  visitor handles only what can be decided before there is data. A plugin exports `filters`,
  `tags` and its visitors.
- **Limits** are on by default, because a template written by a customer runs on the server's
  CPU budget: a render score, an assign score, bytes of output and nesting depth (which also
  stops a partial that renders itself forever). Reaching one fails with `LiquidLimitError`.
- **Errors while evaluating** follow Liquid's modes. Lax, the default, renders an undefined
  variable as nothing and writes `Liquid error: …` into the output as markup, as Ruby does.
  `strictVariables` and `strictFilters` turn those into failures.

### Segments

`evaluate` returns the rendered text cut into segments, each labeled with where it came from:

- **markup**: text the template author wrote, trusted.
- **value**: text that came from a variable or a filter, untrusted. A value keeps the original
  value it printed, not only its text.

A filter can label its result as markup. `escape` and `escape_once` do, since their output is safe
HTML; `newline_to_br` escapes its input and then does; and the new `raw` filter does with no
escaping, for a template that needs HTML from data on purpose. A `capture` keeps the segments it
captured, so `{{ title }}` emits them unchanged; once a filter changes the captured string
(`| upcase`) it becomes a plain value.

### Rendering to HTML

```ts
import { toHTML } from "@sdxc/liquid/html";

toHTML(segments); // the same string Ruby's Liquid writes
```

`toHTML` joins segments in order and escapes nothing, matching Liquid's default. Joining instead
of building a tree and writing it out again keeps the author's markup exactly as written.

Components stay as the elements the author wrote. HTML's own component model is the custom
element, so a page that defines `monitor-card` as a web component renders it, and an element the
page never defines falls back to whatever the browser does with an unknown tag. Rendering a web
component on the server, with declarative shadow DOM or otherwise, is the app's choice; `toHTML`
writes HTML and stops there. With `toHTML` alone, partials are the way templates share code.

### Rendering to Remix

```tsx
import { toRemix } from "@sdxc/liquid/remix";

function StatusPage(handle: Handle<{ segments: Liquid.Segment[] }>) {
	return () => toRemix(handle.props.segments, { components: { "monitor-card": MonitorCard } });
}
```

`toRemix` reads the segments as HTML and builds Remix nodes from them:

- Markup segments are parsed as markup, and a plain element keeps only safe attributes: no
  `on*` handlers, no renderer props such as `innerHTML` or `mix`, no `javascript:` URLs. Its
  `<script>` elements are dropped unless the caller passes `allowScripts: true` for a template
  trusted like code, since a crashed render or script the CSP allows is worse than a refusal.
- A value segment becomes a text node or part of an attribute value, never markup, so data
  cannot inject HTML. A value where a tag or attribute name belongs fails unless a filter labeled
  it markup, which is how the Shopify plugin keeps `{{ block.shopify_attributes }}` working.
- An element whose name is in `components` renders that component, with its children as
  `children`, Liquid loops and conditions inside them included. A `clientEntry` island hydrates
  like any other. Any other element stays plain HTML. Names follow no rule of the package's own;
  a template meant for both renderers uses names that are valid custom elements.
- An attribute that is exactly one `{{ }}` passes the original value, so
  `<monitor-card monitor={{ monitor }}>` hands the component an object. Mixed text arrives as a
  string and a bare attribute as `true`. Attributes are checked against the component's schema.

`toRemix` is a renderer, like `renderToString`, so it is a function rather than a component; the
components it places, and the one that calls it, are `Handle` components. Rendering its result to
a string on the server is how an email gets components without hydration.

### Filters added to core

- `raw`: returns a value labeled markup, the opt-in for HTML from data.
- `json`: serializes a value, so a template hands structured data to a web component through an
  attribute. Inside an attribute under `toHTML` it is written `data="{{ value | json | escape }}"`,
  since JSON does not escape quotes; the filter's documentation shows that form.

### Compatibility

The target is core Liquid 5: `{{ }}` with filters and whitespace control, `if`, `elsif`,
`unless`, `case`, `for` with `limit`, `offset`, `reversed`, ranges, `forloop`, `break`, `continue`
and `else`, `tablerow`, `cycle`, `increment`, `decrement`, `assign`, `capture`, `comment`, inline
`#` comments, `raw`, `liquid`, `echo`, `render` and `include`, and every standard filter.
Shopify's objects, filters and tags live in `@sdxc/liquid/plugin/shopify`.

Shopify's `liquid-spec` suite is the conformance test. Values follow JavaScript, not Ruby, so the
few cases where the two disagree (number formatting, `date` formats) are listed as known
differences and every other failing case is a bug.

### Markdown content

Templates render `@sdxc/markdown` documents, such as a post body in a CMS, without anything in
this package knowing about Markdown. Under `toRemix`, the theme passes the parsed document to a
component, which renders it with Markdown's own `toRemix` and the components a post may use:

```liquid
<article><post-content document={{ post.content }}></post-content></article>
```

```tsx
function PostContent(handle: Handle<{ document: Markdown.Document }>) {
	return () => markdownToRemix(handle.props.document, { components: { callout: Callout } });
}
```

Under `toHTML`, an attribute holds text, so the document is rendered to HTML first with
Markdown's `toHTML` and printed with `raw`. `toHTML` escapes nothing, so `raw` changes nothing
there, and it keeps the post as markup if the same template is later rendered with `toRemix`:

```ts
let html = markdownToHTML(document);
let segments = Liquid.evaluate(postTemplate, { variables: { post: { title, html } } });
```

```liquid
<article>{{ post.html | raw }}</article>
```

**Known limitation:** under `toHTML`, a post's components are whatever Markdown's `toHTML` writes
for them, and Liquid filters do not apply to a document's content, so an excerpt is its own field
computed when the post is saved. The package README documents both forms as a pattern.

## Consequences

### Positive

- An existing Liquid template runs unchanged, and `toHTML` gives the output its authors expect.
- Under `toRemix`, data can only ever become text, so a template written by a customer cannot be
  used to inject markup through the values it prints.
- Templates place real Remix components, hydrated islands included, using syntax Liquid already
  accepts.
- Parsed and checked templates are JSON: an app validates a template once, when it is saved, and
  each request does one read and one synchronous render.
- It reads like `@sdxc/markdown`: parse, walk, render, with plugins as visitors.

### Negative

- Matching Liquid's semantics without Ruby's leaves a short list of outputs that differ from
  Ruby's, which has to be maintained against `liquid-spec`.
- Filter and tag functions are passed to `evaluate` and, for checking, to `check`; giving the two
  different sets makes the check miss what evaluation then reports.
- Under `toHTML`, escaping is the author's job, as it is in Liquid.
- Under `toHTML`, Markdown content arrives pre-rendered through `raw`, so its components are
  limited to what Markdown's `toHTML` writes (see Markdown content).

### Neutral

- Components and partials are two mechanisms: partials are Liquid and work everywhere, components
  are elements whose meaning depends on the renderer.

## Implementation Plan

1. Parser, template types and `walk`/`compose`, tested against `liquid-spec`'s parse cases.
2. `evaluate` with every core tag and filter, limits and error modes; `toHTML`; the conformance
   run with its list of known differences.
3. `toRemix`: reading segments as HTML, value placement, components with schemas and hydration.
4. `check` and `plugin/shopify`.
5. Uptime status page themes as the first consumer: a theme is a map of parsed templates stored
   with the status page, checked when saved, evaluated per request and rendered with `toRemix`.

## Alternatives Considered

- **Render to a string, then parse it.** Values lose where they came from, so the Remix output
  is either unsafe or escapes everything twice.
- **Parse Liquid and HTML into one tree.** Escaping comes from the structure, but templates that
  split an element across a tag stop working, which breaks compatibility.
- **A configured instance (`new Liquid({ plugins })`).** It keeps configuration in one place, but
  parsing needs none, and passing filters and partials to the step that runs them matches
  `@sdxc/markdown`.
- **Copying partials into the template when it is compiled.** A change to one partial would
  force recompiling every template that uses it, and dynamic `include` would still need lookups
  while evaluating.
- **Components through `render`, a name prefix or a custom block tag.** `render` would have to
  choose between a partial and a component, a prefix is a rule customers must learn, and neither
  gives a component children; elements do all of that with HTML's own syntax.
- **Emulating Ruby.** Exact output in every edge case, at the cost of reimplementing Ruby's
  number and date behavior.
- **Reusing `@sdxc/expression` for conditions.** See Context.

## References

- [Liquid documentation](https://shopify.github.io/liquid/)
- [Shopify/liquid-spec](https://github.com/Shopify/liquid-spec)
- [Custom elements in the HTML standard](https://html.spec.whatwg.org/multipage/custom-elements.html)

## Notes

- Settled: `divided_by` floors when both operands are integers, as liquid-spec expects
  (`{{ 7 | divided_by: 2 }}` is `3`). A float literal with no fraction, such as `7.0`, is the
  integer 7 in JavaScript and divides as one; those cases are listed as known differences.
