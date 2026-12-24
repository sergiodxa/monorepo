/**
 * The screens that list pages: a category, every page, a search and what links to a page. Every look draws
 * them with these templates and its own styles, and so does a theme that has none for them, so a theme
 * written before a screen existed still shows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LICENSE, searchForm } from "./template-parts.js";

/** How many letters make a row of links to them worth its place. */
const LETTERS = 6;

/** The largest group kept whole in one column; a longer one continues in the next. */
const WHOLE = 8;

/** How many pages the screen shows, in `shown`. */
const COUNT = `{% assign shown = 0 %}
{% for group in list.groups %}{% assign shown = shown | plus: group.entries.size %}{% endfor %}`;

/** The name of the language a page is listed in when the reader's has none, and why it is there. */
const UNTRANSLATED = `{% if entry.untranslated %}
	<span class="wiki-entry-language">
		{%- assign name = entry.language | upcase -%}
		{%- for link in languages %}{% if link.language == entry.language %}{% assign name = link.label %}{% endif %}{% endfor -%}
		<span aria-hidden="true" title="{{ "list.untranslated" | t: language: language_name }}">{{ name }}</span>
		<span class="wiki-hidden">({{ "list.untranslated" | t: language: language_name }})</span>
	</span>
{% endif %}`;

/** The pages, each with its icon, in as many columns as fit. */
const PAGES = `<div class="wiki-pages">
	{% for group in list.groups %}
		<div class="wiki-page-group{% if group.title and group.entries.size <= ${WHOLE} %} wiki-whole{% endif %}">
		{% if group.title %}<h3 class="wiki-letter" id="wiki-letter-{{ forloop.index }}">{{ group.title }}</h3>{% endif %}
		<ul class="wiki-entries">
			{% for entry in group.entries %}
				<li>
					<a class="wiki-entry" href="{{ entry.href }}">
						<span class="wiki-entry-icon">{% if entry.icon %}<img src="{{ entry.icon }}" alt="" loading="lazy">{% endif %}</span>
						<span><span class="wiki-entry-title" lang="{{ entry.language }}">{{ entry.label }}</span> ${UNTRANSLATED}</span>
					</a>
				</li>
			{% endfor %}
		</ul>
		</div>
	{% endfor %}
</div>`;

/** What a search found, with the text around it. */
const RESULTS = `<ol class="wiki-results">
	{% for group in list.groups %}
		{% for entry in group.entries %}
			<li class="wiki-result">
				<span class="wiki-entry-icon">{% if entry.icon %}<img src="{{ entry.icon }}" alt="" loading="lazy">{% endif %}</span>
				<div>
					<h2 class="wiki-result-title">
						<a href="{{ entry.href }}" lang="{{ entry.language }}">{{ entry.label }}</a> ${UNTRANSLATED}
					</h2>
					{% if entry.excerpt %}<p lang="{{ entry.language }}">{{ entry.excerpt }}</p>{% endif %}
				</div>
			</li>
		{% endfor %}
	{% endfor %}
</ol>`;

/** The link to the rest of a long list. */
const NEXT = `{% if list.next %}
	<p class="wiki-next"><a class="wiki-more" rel="next" href="{{ list.next }}">{{ "list.more" | t }} <span aria-hidden="true">→</span></a></p>
{% endif %}`;

/** Where to go from a list with nothing in it. */
const ELSEWHERE = `<ul class="wiki-ways">
	{% if screen != "index" %}<li><a class="wiki-more" href="{{ wiki.index }}">{{ "list.index" | t }}</a></li>{% endif %}
	<li><a class="wiki-more" rel="nofollow" href="{{ wiki.random }}">{{ "list.random" | t }}</a></li>
</ul>`;

/** Says why a list is empty, in the interface's words. */
function empty(message: string): string {
	return `<div class="wiki-empty"><p>${message}</p>${ELSEWHERE}</div>`;
}

/** The title, under the page the list is about. */
function header(above = ""): string {
	return `<header class="wiki-header">${above}<h1 class="wiki-title" lang="{{ list.language }}">{{ list.title }}</h1></header>`;
}

/** The text somebody wrote about a category, then its pages. */
const CATEGORY = `${COUNT}
<article class="wiki-listing wiki-listing-category">
	${header(`<p class="wiki-group"><a href="{{ wiki.index }}#wiki-categories">{{ "page.categories" | t }}</a></p>`)}
	<div class="wiki-body">
		{% if list.described %}
			<div class="wiki-content" lang="{{ list.language }}"><wiki-content /></div>
		{% endif %}
		{% if shown > 0 %}
			<h2 class="{% if list.described %}wiki-list-title{% else %}wiki-hidden{% endif %}">{{ "list.pages" | t }}</h2>
			${PAGES}
			${NEXT}
		{% else %}
			${empty(`{{ "list.emptyCategory" | t }}`)}
		{% endif %}
		{% if list.described and wiki.license %}<footer class="wiki-footer">${LICENSE}</footer>{% endif %}
	</div>
</article>
`;

/** The categories, which lead a reader who has no page in mind, then every page by its letter. */
const INDEX = `${COUNT}
<div class="wiki-listing wiki-listing-index">
	${header()}
	<div class="wiki-body">
		{% if list.categories.size > 0 %}
			<h2 class="wiki-list-title" id="wiki-categories">{{ "page.categories" | t }}</h2>
			<ul class="wiki-tally">
				{% for category in list.categories %}
					<li><a href="{{ category.href }}"><span>{{ category.label }}</span> <span class="wiki-count">{{ category.count }}</span></a></li>
				{% endfor %}
			</ul>
		{% endif %}
		{% if shown > 0 %}
			<h2 class="{% if list.categories.size > 0 %}wiki-list-title{% else %}wiki-hidden{% endif %}" id="wiki-pages">{{ "list.pages" | t }}</h2>
			{% if list.groups.size >= ${LETTERS} %}
				<nav class="wiki-letters" aria-labelledby="wiki-pages">
					<ul>
						{% for group in list.groups %}
							{% if group.title %}<li><a href="#wiki-letter-{{ forloop.index }}">{{ group.title }}</a></li>{% endif %}
						{% endfor %}
					</ul>
				</nav>
			{% endif %}
			${PAGES}
			${NEXT}
		{% endif %}
	</div>
</div>
`;

/** A field large enough to start from, then what it found. */
const SEARCH = `${COUNT}
<div class="wiki-listing wiki-listing-search">
	${header()}
	<div class="wiki-body">
		${searchForm("{{ list.query }}")}
		{% if shown > 0 %}
			${RESULTS}
			${NEXT}
		{% elsif list.query != "" %}
			${empty(`{{ "search.empty" | t: query: list.query }}`)}
		{% else %}
			${empty(`{{ "search.prompt" | t }}`)}
		{% endif %}
	</div>
</div>
`;

/** The pages that link to one, under a link back to it. */
const LINKS = `${COUNT}
<div class="wiki-listing wiki-listing-links">
	${header(`{% if list.subject %}<p class="wiki-group"><a href="{{ list.subject.href }}"><span aria-hidden="true">←</span> {{ list.subject.label }}</a></p>{% endif %}`)}
	<div class="wiki-body">
		{% if shown > 0 %}
			${PAGES}
			${NEXT}
		{% else %}
			${empty(`{% if list.subject %}{{ "list.noLinks" | t: title: list.subject.label }}{% endif %}`)}
		{% endif %}
	</div>
</div>
`;

/** Liquid text by file name, for the screens a theme may leave to the package. */
export const LIST_TEMPLATES: Record<string, string> = {
	"category.liquid": CATEGORY,
	"index.liquid": INDEX,
	"search.liquid": SEARCH,
	"links.liquid": LINKS,
};
