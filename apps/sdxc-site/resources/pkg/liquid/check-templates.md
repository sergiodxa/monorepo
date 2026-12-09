---
title: Check a template before saving it
description: Validate a Liquid template when its author saves it, against the filters, partials, tags and components it will run with, report each problem at its line in the author's language, and store the parsed tree.
section:
    title: Liquid
    order: 8.3
order: 3
lastUpdated: 2026-12-08
outcomes:
    - "How to check a template against what it will run with, using `check`"
    - "How to point at each problem's line and translate it from its code"
    - "How to store the parsed tree and evaluate it per request without parsing"
---

An author who saves a template with a typo in a filter name finds out when a visitor sees the
page, unless the save catches it. This guide validates a template when it is saved, with
[`@sdxc/liquid`](/pkg/liquid)'s parser and its `check` plugin, answers each problem with the
line to fix, and stores the template parsed, so every request skips the parse.

```bash
npm add @sdxc/liquid @sdxc/result remix
```

## Check the template against what it runs with

`check` walks a parsed template and lists everything it uses that its evaluation will not have:
an unknown filter, a partial that is not in the set, a custom tag with no handler, and a
component attribute written as literal text that the component's schema rejects.

Give it the same filters, partials, tags and components the evaluation gets:

```typescript {% title="app/services/pages/validate.ts" %}
import type { LiquidParseErrorCode } from "@sdxc/liquid";
import type { Problem } from "@sdxc/liquid/plugin/check";
import type { Result } from "@sdxc/result";

import { Liquid } from "@sdxc/liquid";
import { check } from "@sdxc/liquid/plugin/check";
import { failure, isFailure, success } from "@sdxc/result";

import { SERVICE_CARD_ATTRIBUTES } from "~/resources/components/service-card";

export const PARTIALS = ["service", "footer"];

export interface TemplateIssue {
	code: Problem["code"] | LiquidParseErrorCode;
	message: string;
	line: number;
	column: number;
}

export class InvalidTemplate extends Error {
	issues: TemplateIssue[];

	constructor(issues: TemplateIssue[]) {
		super("The template has problems to fix");
		this.issues = issues;
	}
}

export function validateTemplate(
	source: string,
): Result<Liquid.Template, InvalidTemplate> {
	let parsed = Liquid.parse(source);
	if (isFailure(parsed)) {
		let { code, message, position } = parsed.error;
		let { line, column } = position.start;
		return failure(new InvalidTemplate([{ code, message, line, column }]));
	}

	let problems = check(parsed.data, {
		partials: PARTIALS,
		tags: [],
		components: { "service-card": { attributes: SERVICE_CARD_ATTRIBUTES } },
	});
	if (problems.length > 0) {
		let issues = problems.map((problem) => ({
			code: problem.code,
			message: translate(problem),
			line: problem.position.start.line,
			column: problem.position.start.column,
		}));
		return failure(new InvalidTemplate(issues));
	}

	return success(parsed.data);
}
```

A check skips what you leave out: with no `partials` it accepts any partial name, and with no
`tags` any custom tag, which is why `tags: []` is passed when the app defines none. A component
attribute that holds Liquid, such as `service={{ service }}`, is left for the render, since its
value only exists then.

> [!WARNING]
> Pass `check` the filters and tags you pass `Liquid.evaluate`. With different sets, the check
> accepts a filter the evaluation does not have, and the author learns of it from the page.

## Point at the line to fix

Each problem carries a `position` whose `start` holds the 1-based `line` and `column` and the
0-based `offset` into the source, and `check` returns them in source order. A parse error carries
the same `position`, so a syntax error and a check problem reach the editor in one shape. For a
component, the position covers its whole opening tag.

## Translate the messages

`message` is English. Every problem also carries a `code` and the `details` its message is built
from, both stable across releases, so the editor can say the same thing in the author's language:

```typescript {% title="app/services/pages/validate.ts" %}
function translate(problem: Problem): string {
	switch (problem.code) {
		case "unknown-filter":
			return `El filtro «${problem.details.name}» no existe`;
		case "unknown-partial":
			return `No hay un fragmento llamado «${problem.details.name}»`;
		case "unknown-tag":
			return `La etiqueta «${problem.details.name}» no existe`;
		case "invalid-attributes":
			return `<${problem.details.element}>: ${problem.details.path} no es válido`;
		case "async-attribute-schema":
			return problem.message;
	}
}
```

Parse errors carry `code` and `details` the same way (`unclosed-tag` names the `tag` and the
`end` it was waiting for), and the [package reference](/pkg/liquid) lists every code.

## Store the tree and evaluate it per request

A parsed template is JSON, so the save stores it beside the source: the source for the editor to
open again, the tree for every request to run:

```typescript {% title="app/http/controllers/pages/update.ts" %}
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { validateTemplate } from "~/app/services/pages/validate";
import routes from "~/routes/web";

export default createAction(routes.pages.update, async (ctx) => {
	let { slug } = s.parse(s.object({ slug: s.string() }), ctx.params);
	let template = String((await ctx.request.formData()).get("template") ?? "");

	let validated = validateTemplate(template);
	if (isFailure(validated))
		return Response.json({ issues: validated.error.issues }, { status: 422 });

	await ctx.db.pages.update(slug, {
		template,
		tree: JSON.stringify(validated.data),
	});
	return new Response(null, { status: 204 });
});
```

A request reads the tree back with `JSON.parse` and hands it to `Liquid.evaluate`, which needs
nothing the parse added:

```typescript {% title="app/services/pages/render.ts" %}
import type { Liquid } from "@sdxc/liquid";

export function readTree(stored: string): Liquid.Template {
	return JSON.parse(stored) as Liquid.Template;
}
```

> [!NOTE]
> `Liquid.evaluate` compiles a template on its first run and caches it on that object. A tree
> read from storage on each request compiles on each request; keep the parsed object for the
> life of the isolate when one page is served many times.

## Test it

Test the validation with a template that parses and checks clean, one with a typo in a filter,
and one with a syntax error:

```typescript {% title="app/services/pages/validate.test.ts" %}
import { isFailure, isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { validateTemplate } from "~/app/services/pages/validate";

test("accepts a template that uses only what it runs with", () => {
	let result = validateTemplate('{{ page.title | upcase }}{% render "footer" %}');

	expect(isSuccess(result)).toBe(true);
});

test("reports an unknown filter at its line", () => {
	let result = validateTemplate(
		"<h1>{{ page.title }}</h1>\n<p>{{ page.intro | upcsae }}</p>",
	);

	expect(isFailure(result) && result.error.issues).toEqual([
		{
			code: "unknown-filter",
			message: "El filtro «upcsae» no existe",
			line: 2,
			column: 4,
		},
	]);
});

test("reports a block that never closes", () => {
	let result = validateTemplate("{% if page.title %}\n<h1>{{ page.title }}</h1>");

	expect(isFailure(result) && result.error.issues[0]?.code).toBe("unclosed-tag");
});
```

## Where to go next

- [Render templates with Remix components](/pkg/liquid/guides/remix-components) — the
  components whose attribute schemas the check runs.
- [Rewrite templates with visitors](/pkg/liquid/guides/rewrite-templates) — update every stored
  template when a filter or variable it uses changes name.
- [Run Shopify-style themes](/pkg/liquid/guides/shopify-themes) — check a theme against a whole
  plugin set in one call.
