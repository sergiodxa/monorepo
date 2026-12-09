---
title: Render Liquid templates as HTML
description: Parse a Liquid template once, run it per request with variables, globals and partials under limits, and join the output into the HTML Liquid writes.
section:
    title: Liquid
    order: 8.3
order: 1
lastUpdated: 2026-12-08
outcomes:
    - "How to parse a template and evaluate it with variables, globals and partials"
    - "How to cap what a template may cost with limits"
    - "When to run in lax mode and when to fail on a missing variable or filter"
---

Liquid lets the people who use your app change a page without changing your code: the layout of
a status page, a store theme, the body of a notification email. This guide runs those templates
on the server with [`@sdxc/liquid`](/pkg/liquid) and returns the HTML a Liquid author expects,
with each run capped so a template written by a customer cannot take over the request.

```bash
npm add @sdxc/liquid @sdxc/logger @sdxc/result remix
```

## Parse the template

`Liquid.parse` needs no configuration: it reads any tag and any filter name, and checks only the
syntax. It returns a `Result` whose template is a plain JSON tree:

```typescript {% title="app/services/pages/parse.ts" %}
import { Liquid } from "@sdxc/liquid";
import { isFailure } from "@sdxc/result";

export function parsePage(source: string) {
	let parsed = Liquid.parse(source);
	if (isFailure(parsed)) {
		let { code, position } = parsed.error;
		return `${code} at ${position.start.line}:${position.start.column}`;
	}
	return parsed.data;
}
```

`parsePage("<h1>{{ page.title }}</h1>\n<p>{{ page.intro }</p>")` answers
`unterminated-output at 2:4`, where the output that never closes starts. The error's `code` and
`details` stay the same across releases, and its `message` is the English text. [Check a template before saving it](/pkg/liquid/guides/check-templates)
turns them into messages in an editor.

## Evaluate it with variables and partials

A theme here is a page template and the partials it renders, all parsed. `Liquid.evaluate` runs
synchronously, so everything the template reads is loaded before it runs:

```html {% title="resources/themes/default/page.liquid" %}
<h1>{{ page.title | escape }}</h1>
<ul>
	{% for service in services %} {% render "service", service: service %} {% endfor
	%}
</ul>
```

```html {% title="resources/themes/default/service.liquid" %}
<li class="{{ service.status }}">{{ service.name | escape }} · {{ site.name }}</li>
```

```typescript {% title="app/services/pages/render.ts" %}
import type { LiquidRenderError } from "@sdxc/liquid";
import type { Result } from "@sdxc/result";

import { Liquid } from "@sdxc/liquid";
import { toHTML } from "@sdxc/liquid/html";
import { currentLog } from "@sdxc/logger";
import { isFailure, success } from "@sdxc/result";

export interface Theme {
	page: Liquid.Template;
	partials: Record<string, Liquid.Template>;
}

export function renderPage(
	theme: Theme,
	variables: Record<string, unknown>,
): Result<string, LiquidRenderError> {
	let segments = Liquid.evaluate(theme.page, {
		variables,
		globals: { site: { name: "Acme" } },
		partials: theme.partials,
		limits: { renderScore: 20_000, outputBytes: 500_000, depth: 20 },
		onError(error) {
			currentLog()?.warn("liquid.render_error", {
				code: error.code,
				line: error.position?.start.line ?? null,
			});
		},
	});
	if (isFailure(segments)) return segments;
	return success(toHTML(segments.data));
}
```

`render` runs a partial in its own scope: it sees the arguments it was given and `globals`,
never the caller's variables. `include` shares the caller's scope, and its name may be computed,
as in `{% include section.type %}`. Both look the name up in `partials`.

`Liquid.evaluate` compiles a template on its first run and caches the result on that object, so
keep one parsed template and pass it to every run.

## Join the output into HTML

`Liquid.evaluate` returns segments, each labeled with where its text came from: `markup` for
what the author wrote, `value` for what a variable printed, with the value it printed beside its
text. `<b>{{ n }}</b>` with `n` set to `5` evaluates to:

```json
[
	{ "type": "markup", "text": "<b>" },
	{ "type": "value", "text": "5", "value": 5 },
	{ "type": "markup", "text": "</b>" }
]
```

`toHTML` joins them in order into `<b>5</b>`, the string Ruby's Liquid writes.

> [!WARNING]
> `toHTML` escapes nothing, as Liquid does: `{{ page.title }}` writes whatever HTML the title
> holds. A template rendered this way escapes data with `| escape`. To render printed data as
> text whatever the template says, render it with
> [Remix components](/pkg/liquid/guides/remix-components) instead.

## Cap what a template costs

Every run has limits, on by default and generous enough for any real page; `limits` lowers the
ones you set and keeps the rest:

| Limit         | Counts                                 | Default      |
| ------------- | -------------------------------------- | ------------ |
| `renderScore` | Nodes run, each loop iteration counted | `1_000_000`  |
| `assignScore` | Characters assigned or captured        | `1_000_000`  |
| `outputBytes` | Characters of output                   | `10_000_000` |
| `depth`       | Nesting of blocks and partials         | `100`        |

Reaching one stops the run with a `LiquidLimitError`, whose `limit` names it. A `for` over
`(1..100000000)` stops at the render score, and a partial that renders itself stops at the depth.

> [!NOTE]
> A limit stops the run in every error mode, so a page whose template runs away answers with
> your error page rather than holding the request.

## Choose lax or strict errors

A run is lax by default, as Liquid is: an undefined variable prints nothing, an undefined filter
passes its input through, and a filter that fails writes its error into the page as
`Liquid error: divided by 0`. `onError` receives each of those with its `code`, `details` and
`position`, which is where the service above logs them.

A preview for the template's author wants the opposite, so a typo fails instead of rendering
blank. `strictVariables` and `strictFilters` turn those misses into failures:

```typescript {% title="app/services/pages/preview.ts" %}
import { Liquid } from "@sdxc/liquid";

import type { Theme } from "~/app/services/pages/render";

export function previewPage(theme: Theme, variables: Record<string, unknown>) {
	return Liquid.evaluate(theme.page, {
		variables,
		partials: theme.partials,
		strictVariables: true,
		strictFilters: true,
	});
}
```

A failure's `code` is `undefined-variable` or `undefined-filter`, with the name in `details`.

## Serve it from a route

The controller loads the theme and the data, renders, and answers with the HTML:

```typescript {% title="app/http/controllers/status-page.ts" %}
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { renderPage } from "~/app/services/pages/render";
import routes from "~/routes/web";

export default createAction(routes.statusPage, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);
	let page = await ctx.db.pages.bySlug(slug);
	if (page === null) return new Response("Not found", { status: 404 });

	let html = renderPage(page.theme, {
		page: { title: page.title },
		services: await ctx.db.services.of(page),
	});
	if (isFailure(html)) {
		ctx.log.fail(html.error, { code: html.error.code });
		return new Response("This page could not be rendered", { status: 500 });
	}

	return new Response(html.data, {
		headers: { "Content-Type": "text/html; charset=utf-8" },
	});
});
```

## Test it

Test the service with templates parsed in the test, one for a page and one for a template that
runs away:

```typescript {% title="app/services/pages/render.test.ts" %}
import { Liquid, LiquidLimitError } from "@sdxc/liquid";
import { isFailure, unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { renderPage } from "~/app/services/pages/render";

let parse = (source: string) => unwrap(Liquid.parse(source));

test("renders the page with its partials and escapes the data", () => {
	let theme = {
		page: parse(
			'{% for s in services %}{% render "service", service: s %}{% endfor %}',
		),
		partials: {
			service: parse("<li>{{ service.name | escape }} · {{ site.name }}</li>"),
		},
	};

	let html = renderPage(theme, { services: [{ name: "Fish & Chips" }] });

	expect(unwrap(html)).toBe("<li>Fish &amp; Chips · Acme</li>");
});

test("stops a template that loops past its render score", () => {
	let theme = {
		page: parse("{% for i in (1..100000000) %}x{% endfor %}"),
		partials: {},
	};

	let html = renderPage(theme, {});

	expect(isFailure(html) && html.error).toBeInstanceOf(LiquidLimitError);
});
```

## Where to go next

- [Render templates with Remix components](/pkg/liquid/guides/remix-components) — the same
  templates with data kept as text and your components placed as elements.
- [Check a template before saving it](/pkg/liquid/guides/check-templates) — catch an unknown
  filter or partial when the author saves, with the line to fix.
- [`@sdxc/liquid`](/pkg/liquid) — every option of `Liquid.evaluate` and every error code.
