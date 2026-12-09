/**
 * Templates and data the benchmarks render: a one-line greeting, a status page with
 * loops, conditions and filters over fifty monitors, and a product grid with partials,
 * so each library is measured on the shapes real pages take.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A single substitution with one filter. */
export const GREETING =
	"Hello {{ user.name | capitalize }}, you have {{ user.messages | size }} new messages.";

/** A status page: assignments, a loop with conditions and several filters per item. */
export const STATUS_PAGE = `<!doctype html>
<html>
<head><title>{{ page.title | escape }}</title></head>
<body>
{%- assign up = monitors | where: "status", "up" | size -%}
{%- assign total = monitors | size %}
<header>
  <h1>{{ page.title }}</h1>
  {% if up == total %}
    <p class="ok">All systems operational</p>
  {% elsif up == 0 %}
    <p class="down">Major outage</p>
  {% else %}
    <p class="partial">{{ total | minus: up }} of {{ total }} systems degraded</p>
  {% endif %}
</header>
<ul>
{% for monitor in monitors %}
  <li class="monitor {{ monitor.status }}{% if forloop.first %} first{% endif %}">
    <h2>{{ monitor.name | upcase }}</h2>
    <span class="uptime">{{ monitor.uptime | times: 100 | round: 2 }}%</span>
    <span class="latency">{{ monitor.latency | default: "n/a" }}ms</span>
    {% case monitor.status %}
      {% when "up" %}<span class="badge">Operational</span>
      {% when "degraded" %}<span class="badge warn">Degraded</span>
      {% else %}<span class="badge error">Down</span>
    {% endcase %}
    {% unless monitor.tags == empty %}
      <small>{{ monitor.tags | join: ", " | truncate: 40 }}</small>
    {% endunless %}
  </li>
{% endfor %}
</ul>
<footer>Updated {{ page.updated | date: "%Y-%m-%d %H:%M" }}</footer>
</body>
</html>`;

/** A product grid that renders each card through a partial. */
export const PRODUCT_GRID = `<section class="grid">
{% for product in products %}
  {% render 'card', product: product, currency: shop.currency %}
{% endfor %}
</section>`;

/** The partial `PRODUCT_GRID` renders for each product. */
export const PRODUCT_CARD = `<article class="card">
  <h3>{{ product.title | escape }}</h3>
  <p>{{ product.description | strip_html | truncatewords: 12 }}</p>
  <span class="price">{{ product.price | times: 0.01 | round: 2 }} {{ currency }}</span>
  {% if product.available %}<button>Add to cart</button>{% else %}<em>Sold out</em>{% endif %}
</article>`;

/** Every tenth monitor is down and every seventh degraded; the rest are up. */
function statusOf(index: number): string {
	if (index % 10 === 0) return "down";
	if (index % 7 === 0) return "degraded";
	return "up";
}

/** Fifty monitors with a mix of statuses and tags. */
const MONITORS = Array.from({ length: 50 }, (_, index) => ({
	name: `service-${index}`,
	status: statusOf(index),
	uptime: 0.99 + (index % 9) / 1000,
	latency: index % 5 === 0 ? null : 40 + index,
	tags: index % 3 === 0 ? [] : ["api", "eu-west", `tier-${index % 4}`],
}));

/** Forty products with HTML descriptions. */
const PRODUCTS = Array.from({ length: 40 }, (_, index) => ({
	title: `Product <${index}>`,
	description: `<p>A <strong>fine</strong> product number ${index}, built to last and priced to move, with care.</p>`,
	price: 1999 + index * 100,
	available: index % 4 !== 0,
}));

/** Variables for each template. */
export const DATA = {
	greeting: { user: { name: "ada", messages: [1, 2, 3] } },
	status: {
		page: { title: "Acme Status", updated: "2026-12-08T10:00:00Z" },
		monitors: MONITORS,
	},
	grid: { shop: { currency: "USD" }, products: PRODUCTS },
};
