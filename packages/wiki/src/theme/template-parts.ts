/**
 * The pieces the package's looks share, in the Liquid a theme is written with. Each look joins them its own
 * way, so a fix to a menu or a list reaches every one. They are text in a module because that is what
 * reaches an app through npm whatever it is bundled with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The wiki's name or logo, linked to its home page. */
export const NAME = `<a class="wiki-name" href="{{ wiki.home }}">
			{%- if wiki.logo -%}
				<img class="wiki-logo" src="{{ wiki.logo }}" alt="{{ wiki.name }}">
			{%- else -%}
				{{ wiki.name }}
			{%- endif -%}
		</a>`;

/**
 * @param query - What the field starts with, in Liquid
 * @returns The search, which is a plain form, so it works before and without any script
 */
export function searchForm(query = ""): string {
	return `<form class="wiki-search" role="search" action="{{ wiki.search }}" method="get">
			<input type="search" name="q" value="${query}" enterkeyhint="search" autocomplete="off"
				aria-label="{{ "search.label" | t }}" placeholder="{{ "search.label" | t }}">
			<button type="submit"><span class="wiki-hidden">{{ "search.submit" | t }}</span></button>
		</form>`;
}

/** The links to every page and to any page. */
const BROWSE = `<li class="wiki-browse"><a href="{{ wiki.index }}"{% if screen == "index" %} aria-current="page"{% endif %}>{{ "list.index" | t }}</a></li>
					<li class="wiki-browse"><a rel="nofollow" href="{{ wiki.random }}">{{ "list.random" | t }}</a></li>`;

/**
 * The ways to a page nobody linked to. On a phone they wait behind one button of the tools; with room,
 * the search stands in the bar and the menu has the other two.
 */
export const FIND = `<div class="wiki-find" id="wiki-find" popover="auto">
			${searchForm()}
			<ul>
					${BROWSE}
			</ul>
		</div>`;

/** The main menu. */
export const MENU = `<nav class="wiki-menu" aria-label="{{ "page.menu" | t }}">
				<ul>
					{% for link in wiki.menu %}
						<li><a href="{{ link.href }}"{% if link.current %} aria-current="page"{% endif %}>{{ link.label }}</a></li>
					{% endfor %}
					${BROWSE}
				</ul>
			</nav>`;

/** What a reader sets: spoilers, how to read, and the language where there is another to choose. */
export const TOOLS = `<div class="wiki-tools">
			<button type="button" class="wiki-find-button" popovertarget="wiki-find"><span>{{ "search.submit" | t }}</span></button>
			<wiki-spoilers />
			<wiki-reading />
			{% if languages.size > 1 %}
				<button type="button" class="wiki-language" popovertarget="wiki-languages">
					<span>{{ "page.languages" | t }}: {% for link in languages %}{% if link.current %}{{ link.label }}{% endif %}{% endfor %}</span>
				</button>
				<ul class="wiki-languages" id="wiki-languages" popover="auto">
					{% for link in languages %}
						<li>
							<a class="wiki-choice" href="{{ link.href }}" lang="{{ link.language }}" hreflang="{{ link.language }}"
								{%- if link.current %} aria-current="true"{% endif %}>{{ link.label }}</a>
						</li>
					{% endfor %}
				</ul>
			{% endif %}
		</div>`;

/** The title in the language of the page's text. */
export const TITLE = `<h1 class="wiki-title" lang="{{ page.language }}">{{ page.title }}</h1>`;

/** The group the page belongs to. */
export const GROUP = `{% if siblings and siblings.title != page.title %}
			<p class="wiki-group">
				{%- if siblings.href %}<a href="{{ siblings.href }}">{{ siblings.title }}</a>{% else %}{{ siblings.title }}{% endif -%}
			</p>
		{% endif %}`;

/** What a reader should know before the text. */
export const NOTICES = `{% if page.untranslated %}
			<p class="wiki-notice">{{ "page.untranslated" | t: language: language_name }}</p>
		{% endif %}
		{% if page.see %}
			<div class="wiki-see" lang="{{ page.language }}"><wiki-see /></div>
		{% endif %}`;

/** The text. */
export const TEXT = `<div class="wiki-content" lang="{{ page.language }}"><wiki-content /></div>`;

/** The license, with its name linked wherever the message of each language puts it. */
export const LICENSE = `{%- assign license = "page.license" | t: license: "%%" | split: "%%" -%}
				<p class="wiki-license">{{ license[0] }}<a rel="license" href="{{ wiki.license.href }}">{{ wiki.license.name }}</a>{{ license[1] }}</p>`;

/** The boxes of related pages. */
export const NAV_BOXES = `{% if page.nav_boxes %}<div class="wiki-nav-boxes"><wiki-nav-boxes /></div>{% endif %}`;

/** What a page ends with: where else to go from it, then its date and its license. */
export const END = `{% if screen == "article" or page.categories.size > 0 or page.updated or wiki.license %}
			<footer class="wiki-footer">
				{% if page.categories.size > 0 %}
					<nav class="wiki-categories" aria-label="{{ "page.categories" | t }}">
						<p>{{ "page.categories" | t }}</p>
						<ul>
							{% for link in page.categories %}
								<li><a href="{{ link.href }}">{{ link.label }}</a></li>
							{% endfor %}
						</ul>
					</nav>
				{% endif %}
				<div class="wiki-about">
					{% if screen == "article" %}<a href="{{ page.links_here }}">{{ "page.linksHere" | t }}</a>{% endif %}
					{% if page.updated %}
						<time datetime="{{ page.updated_at }}">{{ "page.updated" | t: date: page.updated }}</time>
					{% endif %}
				</div>
				{% if wiki.license %}${LICENSE}{% endif %}
			</footer>
		{% endif %}`;

/** The box of facts. */
export const INFOBOX = `{% if page.infobox %}<div class="wiki-infobox"><wiki-infobox /></div>{% endif %}`;

/** The pages of the same group, each with its icon. */
export const SIBLINGS = `{% if siblings %}
			<nav class="wiki-siblings" aria-label="{{ siblings.title }}">
				<p class="wiki-siblings-title">
					{%- if siblings.href %}<a href="{{ siblings.href }}">{{ siblings.title }}</a>{% else %}{{ siblings.title }}{% endif -%}
				</p>
				<ul>
					{% for item in siblings.items %}
						<li>
							<a href="{{ item.href }}"{% if item.current %} aria-current="page"{% endif %}>
								{%- if item.icon %}<img src="{{ item.icon }}" alt="" loading="lazy">{% endif -%}
								<span lang="{{ item.language }}">{{ item.label }}</span></a>
						</li>
					{% endfor %}
				</ul>
			</nav>
		{% endif %}`;

/** The pages before and after this one in its group. */
export const PAGER = `{% if siblings %}{% if siblings.previous or siblings.next %}
			<div class="wiki-pager">
				{% if siblings.previous %}
					<a rel="prev" href="{{ siblings.previous.href }}" aria-label="{{ "page.previous" | t: title: siblings.previous.label }}">
						<span aria-hidden="true">←</span> {{ siblings.previous.label }}</a>
				{% endif %}
				{% if siblings.next %}
					<a rel="next" href="{{ siblings.next.href }}" aria-label="{{ "page.next" | t: title: siblings.next.label }}">
						{{ siblings.next.label }} <span aria-hidden="true">→</span></a>
				{% endif %}
			</div>
		{% endif %}{% endif %}`;

/** The list of sections, which a button opens where the look has no room to show it. */
const SECTIONS = `<button type="button" class="wiki-contents-button" popovertarget="wiki-contents">
			{{- "page.contents" | t -}}
		</button>
		<nav class="wiki-contents" id="wiki-contents" popover="auto" aria-labelledby="wiki-contents-title">
			<p class="wiki-contents-title" id="wiki-contents-title">{{ "page.contents" | t }}</p>
			<ol lang="{{ page.language }}">
				{% for entry in contents %}
					<li>
						<a href="#{{ entry.id }}">{{ entry.text }}</a>
						{% if entry.children.size > 0 %}
							<ol>
								{% for child in entry.children %}
									<li><a href="#{{ child.id }}">{{ child.text }}</a></li>
								{% endfor %}
							</ol>
						{% endif %}
					</li>
				{% endfor %}
			</ol>
		</nav>`;

/**
 * @param sections - How many sections make a list of them worth its place
 * @returns The contents of a page with at least that many
 */
export function contentsFrom(sections: number): string {
	return `{% if contents.size >= ${sections} %}${SECTIONS}{% endif %}`;
}

/** An address with no page, with the languages that do have it. */
export const NOT_FOUND = `<div class="wiki-missing">
	<header class="wiki-header"><h1 class="wiki-title">{{ "missing.title" | t }}</h1></header>
	<div class="wiki-body">
		<p>{{ "missing.text" | t }}</p>
		{% if available.size > 0 %}
			<p>{{ "missing.elsewhere" | t }}</p>
			<ul class="wiki-elsewhere">
				{% for link in available %}
					<li><a href="{{ link.href }}" lang="{{ link.language }}" hreflang="{{ link.language }}">{{ link.label }}</a></li>
				{% endfor %}
			</ul>
		{% endif %}
		<p><a class="wiki-action" href="{{ wiki.home }}">{{ "missing.home" | t }}</a></p>
	</div>
</div>
`;
