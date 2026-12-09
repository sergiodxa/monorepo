---
title: Run Shopify-style themes
description: Run store themes written for Shopify with its money, URL and HTML filters and its paginate, form and section tags, combined with your own filters into one plugin set that checks and evaluates alike.
section:
    title: Liquid
    order: 8.3
order: 5
lastUpdated: 2026-12-08
outcomes:
    - "How to configure the `shopify()` plugin for a store's money format and URLs"
    - "How to combine plugins with `Liquid.plugins` and run their visitors"
    - "How to paginate a collection and render sections as partials"
---

Store themes are the largest body of Liquid people already write, and they lean on Shopify's
own filters and tags: `{{ product.price | money }}`, `{% paginate %}`, `{% section 'header' %}`.
The [`@sdxc/liquid`](/pkg/liquid) Shopify plugin brings the ones that need no store behind them,
so a theme written for Shopify runs against your own catalog. This guide configures it, combines
it with filters of your own, and renders a paginated product grid.

```bash
npm add @sdxc/liquid @sdxc/result
```

## Configure the plugin for a store

`shopify()` builds the plugin from the store's settings. Money filters read amounts in cents and
write them through the store's format, so a theme prints prices the way the store does:

```typescript {% title="app/initializers/theme-plugins.ts" %}
import { Liquid } from "@sdxc/liquid";
import { shopify } from "@sdxc/liquid/plugin/shopify";
import { unwrap } from "@sdxc/result";

const STORE = shopify({
	moneyFormat: "€{{amount_with_comma_separator}}",
	moneyWithCurrencyFormat: "€{{amount_with_comma_separator}} EUR",
	assetBaseUrl: "https://cdn.example.com/themes/default",
	pageUrl: (page) => `/products?page=${page}`,
});

const OWN: Liquid.Plugin = {
	filters: { initials: (input) => String(input).replace(/\b(\w)\w*\s*/g, "$1") },
};

export const THEME_PLUGINS = unwrap(Liquid.plugins(STORE, OWN));
```

With that format, `{{ 2000 | money }}` prints `€20,00` and `{{ 2000 | money_with_currency }}`
prints `€20,00 EUR`. The plugin also brings `handle`, `pluralize`, `asset_url`, `img_url`,
`link_to`, `default_pagination` and the rest of Shopify's filters that need no store, and the
`paginate`, `form`, `section`, `sections`, `style`, `stylesheet`, `javascript` and `schema` tags.

`Liquid.plugins` merges plugins in order into one set of `filters`, `tags` and `visitors`. Two
plugins that define the same filter or tag fail with a `LiquidPluginError` naming it, so one
never replaces another's by accident; the later plugin lists the name in `overrides` when it
means to.

## Run the plugins' visitors before storing

A plugin's visitors change the template before it runs. The Shopify plugin's drops the
`{% schema %}` blocks that only Shopify's theme editor reads, so the stored tree holds no JSON
the page never uses:

```typescript {% title="app/services/themes/prepare.ts" %}
import { Liquid } from "@sdxc/liquid";
import { check } from "@sdxc/liquid/plugin/check";

import { THEME_PLUGINS } from "~/app/initializers/theme-plugins";

export function checkTheme(template: Liquid.Template, partials: string[]) {
	return check(template, { ...THEME_PLUGINS, partials });
}

export function prepareTheme(template: Liquid.Template) {
	return Liquid.walk(template, Liquid.compose(...THEME_PLUGINS.visitors));
}
```

`check` accepts the set as it is, so the check and the evaluation see the same filters and tags.
[Check a template before saving it](/pkg/liquid/guides/check-templates) turns the problems into
messages for the theme's author.

## Paginate a collection

`{% paginate %}` reads the page from the `current_page` variable, shows the collection's items
for that page inside its body, and sets `paginate` with the page count and the links:

```html {% title="resources/themes/default/collection.liquid" %}
{% paginate collection.products by 12 %}
<ul>
	{% for product in collection.products %}
	<li>
		<a href="/products/{{ product.title | handle }}">{{ product.title }}</a> {{
		product.price | money }}
	</li>
	{% endfor %}
</ul>
{{ paginate | default_pagination }} {% endpaginate %}
```

The page number comes from the request; spread the plugin set into `Liquid.evaluate` beside the
variables:

```typescript {% title="app/services/themes/render.ts" %}
import { Liquid } from "@sdxc/liquid";
import { toHTML } from "@sdxc/liquid/html";
import { isFailure, success } from "@sdxc/result";

import { THEME_PLUGINS } from "~/app/initializers/theme-plugins";

export interface Product {
	title: string;
	price: number;
}

export function renderCollection(
	template: Liquid.Template,
	products: Product[],
	page: number,
) {
	let segments = Liquid.evaluate(template, {
		...THEME_PLUGINS,
		variables: { collection: { products }, current_page: page },
	});
	if (isFailure(segments)) return segments;
	return success(toHTML(segments.data));
}
```

`default_pagination` writes Shopify's links, built with the plugin's `pageUrl`: on page 2 of 3
it links `« Previous` to `/products?page=1` and `Next »` to `/products?page=3`.

## Render sections as partials

`{% section 'header' %}` renders the partial named `sections/header` inside Shopify's
`<div id="shopify-section-header" class="shopify-section">`, with `section.id` and
`section.settings` set. The settings come from the plugin's `sectionSettings`, and the partials
from `Liquid.evaluate`'s `partials`, keyed with the `sections/` prefix:

```typescript {% title="app/services/themes/render-layout.ts" %}
import { Liquid } from "@sdxc/liquid";
import { shopify } from "@sdxc/liquid/plugin/shopify";

const STORE = shopify({ sectionSettings: { header: { heading: "Spring sale" } } });

export function renderLayout(layout: Liquid.Template, header: Liquid.Template) {
	return Liquid.evaluate(layout, {
		...STORE,
		partials: { "sections/header": header },
	});
}
```

A header partial reads `{{ section.settings.heading }}`, and it sees only `section` and the
globals, as a partial run with `render` does.

> [!NOTE]
> Values in Shopify's filters follow JavaScript rather than Ruby. A float written with no
> fraction, such as `7.0`, is the integer `7`, so `{{ 7.0 | divided_by: 2 }}` prints `3`, where
> Shopify prints `3.5`.

## Test it

Test the grid with three products and two to a page, so page 2 holds one product and links back:

```typescript {% title="app/services/themes/render.test.ts" %}
import { Liquid } from "@sdxc/liquid";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { renderCollection } from "~/app/services/themes/render";

test("shows the current page's products in the store's money format", () => {
	let template = unwrap(
		Liquid.parse(
			"{% paginate collection.products by 2 %}{% for p in collection.products %}{{ p.title }} {{ p.price | money }}{% endfor %}|{{ paginate.previous.url }}{% endpaginate %}",
		),
	);
	let products = [
		{ title: "Mug", price: 1250 },
		{ title: "Tea", price: 500 },
		{ title: "Teapot", price: 2000 },
	];

	let html = unwrap(renderCollection(template, products, 2));

	expect(html).toBe("Teapot €20,00|/products?page=1");
});
```

## Where to go next

- [Check a template before saving it](/pkg/liquid/guides/check-templates) — report a theme's
  problems at their lines, in the author's language.
- [Render templates with Remix components](/pkg/liquid/guides/remix-components) — place your own
  components in a theme, with data kept as text.
- [`@sdxc/liquid`](/pkg/liquid) — every filter and tag the Shopify plugin provides.
