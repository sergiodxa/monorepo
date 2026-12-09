---
title: Rewrite templates with visitors
description: Change saved Liquid templates in code, such as renaming a filter or a variable your app no longer provides, and write them back as Liquid with their author's layout and comments.
section:
    title: Liquid
    order: 8.3
order: 4
lastUpdated: 2026-12-08
outcomes:
    - "How to change a parsed template with a visitor in `Liquid.walk`"
    - "How to write the changed tree back as Liquid with `Liquid.stringify`"
    - "What `Liquid.stringify` keeps from the source and what it normalizes"
---

Templates your customers saved name the filters and variables your app provides. When one of
those changes name, every saved template has to follow, and the author should open a template
that still reads like the one they wrote. This guide renames a filter and a variable with
[`@sdxc/liquid`](/pkg/liquid)'s visitors and writes each template back as Liquid.

```bash
npm add @sdxc/liquid @sdxc/result
```

## Write a visitor

A visitor is an object of handlers keyed by node type. `Liquid.walk` visits every node depth
first, inside loops and branches too, and a handler returns the node to put in its place:
a node, an array of nodes to splice in, `null` to remove it, or nothing to keep it.

Filters are called from two places, outputs and `assign`, so the visitor that renames one
handles both:

```typescript {% title="app/services/themes/rename-filter.ts" %}
import { Liquid } from "@sdxc/liquid";

function renameIn(value: Liquid.Filtered, from: string, to: string): Liquid.Filtered {
	let filters = value.filters.map((call) =>
		call.name === from ? { ...call, name: to } : call,
	);
	return { ...value, filters };
}

export function renameFilter(from: string, to: string): Liquid.Visitor {
	return {
		output: (node) => ({ ...node, value: renameIn(node.value, from, to) }),
		assign: (node) => ({ ...node, value: renameIn(node.value, from, to) }),
	};
}
```

A variable is read in more places: outputs, `assign`, conditions, a loop's collection. This
visitor renames the root of a lookup in outputs and in `if` conditions, which is where a page
template reads its data:

```typescript {% title="app/services/themes/rename-variable.ts" %}
import { Liquid } from "@sdxc/liquid";

function renameRoot(expression: Liquid.Expression, from: string, to: string) {
	if (expression.type !== "variable" || expression.path[0] !== from)
		return expression;
	return { ...expression, path: [to, ...expression.path.slice(1)] };
}

export function renameVariable(from: string, to: string): Liquid.Visitor {
	return {
		output(node) {
			let expression = renameRoot(node.value.expression, from, to);
			return { ...node, value: { ...node.value, expression } };
		},
		if(node) {
			let branches = node.branches.map((branch) => ({
				...branch,
				condition:
					branch.condition.type === "variable"
						? renameRoot(branch.condition, from, to)
						: branch.condition,
			}));
			return { ...node, branches };
		},
	};
}
```

A walk copies only the nodes on the path to a change, so a template the visitor leaves alone
comes back as the same object.

> [!NOTE]
> A custom tag keeps its arguments as the text the author wrote, in `markup`. A visitor that
> renames something inside `{% paginate products by 12 %}` edits that string.

## Run the visitors in one walk

`Liquid.compose` merges visitors, running handlers for the same node type in the order given:

```typescript {% title="app/services/themes/migrate.ts" %}
import type { LiquidStringifyError, LiquidWalkError } from "@sdxc/liquid";
import type { Result } from "@sdxc/result";

import { Liquid } from "@sdxc/liquid";
import { isFailure, success } from "@sdxc/result";

import { renameFilter } from "~/app/services/themes/rename-filter";
import { renameVariable } from "~/app/services/themes/rename-variable";

const MIGRATION = Liquid.compose(
	renameFilter("money_format", "money"),
	renameVariable("product", "item"),
);

export function migrateTemplate(
	template: Liquid.Template,
): Result<string, LiquidWalkError | LiquidStringifyError> {
	let walked = Liquid.walk(template, MIGRATION);
	if (isFailure(walked)) return walked;
	return Liquid.stringify(walked.data);
}
```

A handler that throws fails the walk with a `LiquidWalkError` whose code is `visitor-failed`,
with the node's `position`, so a migration can stop on the template it could not change.

## Write the template back

`Liquid.stringify` writes the tree as Liquid that parses back to the same tree. Text, comments,
`raw` bodies and every whitespace-control `-` come back as the author wrote them; inside each
`{{ }}` and `{% %}` the spacing is normalized to one space and strings take double quotes. A template saved as:

```html {% title="resources/themes/default/product.liquid" %}
{% comment %} The product card {% endcomment %}
<div class="card">
	<h2>{{product.title|upcase}}</h2>
	{%- if product.sale -%}
	<s>{{ product.compare_at | money_format }}</s>
	{%- endif %} {{ product.price | money_format }}
</div>
```

comes back from `migrateTemplate` as:

```html {% title="resources/themes/default/product.liquid" %}
{% comment %} The product card {% endcomment %}
<div class="card">
	<h2>{{ item.title | upcase }}</h2>
	{%- if item.sale -%}
	<s>{{ item.compare_at | money }}</s>
	{%- endif %} {{ item.price | money }}
</div>
```

`Liquid.stringify` fails with a `LiquidStringifyError` when a tree holds something Liquid has no
syntax for, such as a string a visitor built holding both kinds of quote, or text holding a `{{`.
Its `code` names the case and `position` the node.

## Migrate every saved template

A stored page keeps its source and its parsed tree, as
[Check a template before saving it](/pkg/liquid/guides/check-templates) saves them. The
migration runs on the tree and parses the new source again, so the stored tree is exactly what
the author's source reads as:

```typescript {% title="app/services/themes/migrate.ts" %}
export function migrateStored(tree: string) {
	let source = migrateTemplate(JSON.parse(tree) as Liquid.Template);
	if (isFailure(source)) return source;

	let parsed = Liquid.parse(source.data);
	if (isFailure(parsed)) return parsed;

	return success({ template: source.data, tree: JSON.stringify(parsed.data) });
}
```

A command runs it over every page and saves each result, logging the pages whose `code` says
they need a person to look at them.

## Test it

Test the migration on a template that uses both old names, and check that it leaves the layout
and the comment in place:

```typescript {% title="app/services/themes/migrate.test.ts" %}
import { Liquid } from "@sdxc/liquid";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { migrateTemplate } from "~/app/services/themes/migrate";

test("renames the filter and the variable and keeps the rest as written", () => {
	let template = unwrap(
		Liquid.parse(
			"{% # price %}\n{% if product.sale %}{{product.price|money_format}}{% endif %}",
		),
	);

	expect(unwrap(migrateTemplate(template))).toBe(
		"{% # price %}\n{% if item.sale %}{{ item.price | money }}{% endif %}",
	);
});
```

## Where to go next

- [Check a template before saving it](/pkg/liquid/guides/check-templates) — store the source and
  the tree together, which is what this migration rewrites.
- [Run Shopify-style themes](/pkg/liquid/guides/shopify-themes) — a plugin's visitors run in the
  same walk as your own.
- [`@sdxc/liquid`](/pkg/liquid) — every node type a visitor can handle.
