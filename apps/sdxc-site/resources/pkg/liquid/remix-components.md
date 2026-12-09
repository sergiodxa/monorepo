---
title: Render templates with Remix components
description: Turn a Liquid template's output into Remix nodes where printed data only ever becomes text, and let templates place your own components as elements, their attributes checked by a schema.
section:
    title: Liquid
    order: 8.3
order: 2
lastUpdated: 2026-12-08
outcomes:
    - "How to render a template's output as Remix nodes with `toRemix`"
    - "How to register a component for an element, with a schema for its attributes"
    - "What a template can and cannot do to the page under `toRemix`"
---

A template a customer writes is code you did not review, and under plain Liquid a value it
prints can carry any HTML. `toRemix` from [`@sdxc/liquid`](/pkg/liquid) reads the same output as
Remix nodes instead: what the author wrote becomes elements, what the data printed becomes text,
and an element whose name you registered renders your component. This guide renders a status
page whose template places a `<service-card>` for each service.

```bash
npm add @sdxc/liquid @sdxc/result remix
```

The template is parsed and evaluated as in
[Render Liquid templates as HTML](/pkg/liquid/guides/render-html); only the last step changes.

## Render the output as nodes

`toRemix` takes the segments `Liquid.evaluate` returned and answers a `Result` holding one Remix
node:

```tsx {% title="app/services/pages/render.tsx" %}
import type { Liquid } from "@sdxc/liquid";

import { toRemix } from "@sdxc/liquid/remix";

export function renderSegments(segments: Liquid.Segment[]) {
	return toRemix(segments);
}
```

A value never becomes markup, so with `page.title` set to `<b>Hi</b>`, `<h1>{{ page.title }}</h1>`
renders a heading whose text is `<b>Hi</b>`. A template written for plain Liquid keeps working:
the output of `| escape` is decoded once, so it shows the same text instead of escaping it twice.

The markup the author wrote is held to what is safe in your page. A plain element loses `on*`
handlers, renderer props such as `innerHTML` and `mix`, and any `javascript:` URL, and the
template's `<script>` elements are left out. Pass `allowScripts: true` only for templates you
trust as much as your own code.

## Register a component for an element

The template writes the component as an element, the way HTML writes a custom element:

```html {% title="resources/themes/default/page.liquid" %}
<h1>{{ page.title }}</h1>
{% for service in services %}
<service-card service="{{" service }} size="2">
	{% if service.note %}
	<p>{{ service.note }}</p>
	{% endif %}
</service-card>
{% endfor %}
```

Register the element's name with a `Handle` component and a schema for its attributes. The
schema's output becomes the props, so it can coerce the text an author typed:

```tsx {% title="resources/components/service-card.tsx" %}
import type { Handle, RemixNode } from "remix/component";

import * as s from "remix/data-schema";
import * as coerce from "remix/data-schema/coerce";

export const SERVICE_CARD_ATTRIBUTES = s.object({
	service: s.object({ name: s.string(), up: s.boolean() }),
	size: coerce.number(),
});

interface ServiceCardProps {
	service: { name: string; up: boolean };
	size: number;
	children?: RemixNode;
}

export function ServiceCard(handle: Handle<ServiceCardProps>) {
	return () => (
		<section data-size={handle.props.size}>
			<h2>{handle.props.service.name}</h2>
			{handle.props.service.up ? "Operational" : "Down"}
			{handle.props.children}
		</section>
	);
}
```

```tsx {% title="app/services/pages/render.tsx" %}
import type { Liquid } from "@sdxc/liquid";

import { toRemix } from "@sdxc/liquid/remix";

import {
	SERVICE_CARD_ATTRIBUTES,
	ServiceCard,
} from "~/resources/components/service-card";

const COMPONENTS = {
	"service-card": { component: ServiceCard, attributes: SERVICE_CARD_ATTRIBUTES },
};

export function renderSegments(segments: Liquid.Segment[]) {
	return toRemix(segments, { components: COMPONENTS });
}
```

How an attribute reaches the component depends on how the author wrote it:

- `service={{ service }}`, exactly one output, passes the original value, so the component gets
  the object.
- `href="/services/{{ service.id }}"`, text mixed with output, passes a string.
- `compact`, with no value, passes `true`.

What the element holds, loops and conditions included, arrives as `children`. An element with no
registered component stays the plain HTML the author wrote.

> [!NOTE]
> The schema must answer synchronously, since the whole tree is built in one pass. A schema that
> returns a Promise fails the render with `async-attribute-schema`.

## Handle a render that fails

`toRemix` fails with a `LiquidRenderError` in two cases. When a schema rejects an element's
attributes, the code is `invalid-attributes` and `issues` lists what the schema reported:
`<service-card service="API">` gives the message
`Invalid attributes for <service-card>: service: Expected object`.

When a value lands where markup structure belongs, as in `<div {{ attributes }}>`, the code is
`value-in-tag`, since data written there could add an `onclick`. A template that means it labels
the value as markup with the `raw` filter: `<div {{ attributes | raw }}>`.

The controller answers either one as a page that could not render:

```tsx {% title="app/http/controllers/status-page.tsx" %}
import { Liquid } from "@sdxc/liquid";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { renderSegments } from "~/app/services/pages/render";
import routes from "~/routes/web";

export default createAction(routes.statusPage, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);
	let page = await ctx.db.pages.bySlug(slug);
	if (page === null) return new Response("Not found", { status: 404 });

	let segments = Liquid.evaluate(page.template, {
		variables: {
			page: { title: page.title },
			services: await ctx.db.services.of(page),
		},
	});
	if (isFailure(segments)) return new Response(null, { status: 500 });

	let node = renderSegments(segments.data);
	if (isFailure(node)) {
		ctx.log.fail(node.error, { code: node.error.code });
		return new Response("This page could not be rendered", { status: 500 });
	}

	return ctx.render(<main>{node.data}</main>);
});
```

[Check a template before saving it](/pkg/liquid/guides/check-templates) catches a literal
attribute the schema rejects when the author saves, so a render failure is left for values that
only exist at request time.

## Hydrate a component in the browser

A registered component can be a client entry like any other, so a template can place an island
that updates in the browser. Register it under its element name the same way:

```tsx {% title="resources/components/history-bars.tsx" %}
import type { Handle } from "remix/component";

import { clientEntry, on } from "remix/component";

export const HistoryBars = clientEntry(
	"/resources/components/history-bars.tsx#HistoryBars",
	function HistoryBars(handle: Handle<{ days: number[] }>) {
		let recent = true;
		let toggle = on<HTMLButtonElement>("click", () => {
			recent = !recent;
			handle.update();
		});

		return () => (
			<figure>
				<button type="button" mix={[toggle]}>
					{recent ? "Show 90 days" : "Show 30 days"}
				</button>
				<ol>
					{(recent ? handle.props.days.slice(-30) : handle.props.days).map(
						(up) => (
							<li>{up}%</li>
						),
					)}
				</ol>
			</figure>
		);
	},
);
```

A template writes `<history-bars days={{ service.daily }}></history-bars>`, and the page
hydrates the island with the props the server rendered it with, so the values it receives must
survive serialization: numbers, strings, arrays and plain objects.

## Test it

Render the nodes to a string and check that data stayed text and the component rendered:

```tsx {% title="app/services/pages/render.test.tsx" %}
import { Liquid } from "@sdxc/liquid";
import { isFailure, unwrap } from "@sdxc/result";
import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { renderSegments } from "~/app/services/pages/render";

function evaluate(source: string, variables: Record<string, unknown>) {
	return unwrap(Liquid.evaluate(unwrap(Liquid.parse(source)), { variables }));
}

test("prints data as text and renders the registered component", async () => {
	let segments = evaluate(
		"<h1>{{ title }}</h1>{% for s in services %}<service-card service={{ s }} size=2></service-card>{% endfor %}",
		{ title: "<b>Hi</b>", services: [{ name: "API", up: true }] },
	);

	let html = await renderToString(unwrap(renderSegments(segments)));

	expect(html).toBe(
		'<h1>&lt;b&gt;Hi&lt;/b&gt;</h1><section data-size="2"><h2>API</h2>Operational</section>',
	);
});

test("refuses attributes the schema rejects", () => {
	let node = renderSegments(
		evaluate('<service-card service="API" size="2"></service-card>', {}),
	);

	expect(isFailure(node) && node.error.code).toBe("invalid-attributes");
});
```

## Where to go next

- [Check a template before saving it](/pkg/liquid/guides/check-templates) — validate the
  component attributes an author typed when they save, with the line to fix.
- [Render Liquid templates as HTML](/pkg/liquid/guides/render-html) — partials, limits and error
  modes, which work the same under `toRemix`.
- [`@sdxc/liquid`](/pkg/liquid) — every rule `toRemix` applies to elements and attributes.
