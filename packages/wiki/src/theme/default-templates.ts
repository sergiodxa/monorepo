/**
 * The templates of every screen a theme does not replace, written in the same Liquid a theme is, so any
 * of them can be copied into a theme and changed. They are text in a module because that is what
 * reaches an app through npm whatever it is bundled with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What surrounds every screen: the wiki's name, linked to its home page. */
const LAYOUT = `<div class="wiki">
	<header class="wiki-bar">
		<a class="wiki-name" href="{{ wiki.home }}">
			{%- if wiki.logo -%}
				<img class="wiki-logo" src="{{ wiki.logo }}" alt="{{ wiki.name }}">
			{%- else -%}
				{{ wiki.name }}
			{%- endif -%}
		</a>
	</header>
	<main class="wiki-main"><wiki-screen /></main>
</div>
`;

/** The menu of languages, shown when there is another to choose. */
const LANGUAGES = `{% if languages.size > 1 %}
			<button type="button" class="wiki-language" popovertarget="wiki-languages">
				<span class="wiki-hidden">{{ "page.languages" | t }}: </span>
				{%- for link in languages %}{% if link.current %}{{ link.label }}{% endif %}{% endfor -%}
			</button>
			<ul class="wiki-languages" id="wiki-languages" popover="auto">
				{% for link in languages %}
					<li>
						<a class="wiki-choice" href="{{ link.href }}" lang="{{ link.language }}" hreflang="{{ link.language }}"
							{%- if link.current %} aria-current="true"{% endif %}>{{ link.label }}</a>
					</li>
				{% endfor %}
			</ul>
		{% endif %}`;

/** The page's title, its languages, and what a reader should know before the text. */
const HEADER = `<header class="wiki-header">
		<div class="wiki-heading">
			<h1 class="wiki-title" lang="{{ page.language }}">{{ page.title }}</h1>
			${LANGUAGES}
		</div>
		{% if page.untranslated %}
			<p class="wiki-notice">{{ "page.untranslated" | t: language: language_name }}</p>
		{% endif %}
		{% if page.see %}
			<div class="wiki-see" lang="{{ page.language }}"><wiki-see /></div>
		{% endif %}
	</header>`;

/** The infobox and the text, which sit side by side where there is room. */
const TEXT = `{% if page.infobox %}
		<div class="wiki-infobox"><wiki-infobox /></div>
	{% endif %}
	<div class="wiki-text">
		<div class="wiki-content" lang="{{ page.language }}"><wiki-content /></div>
		{% if page.updated %}
			<footer class="wiki-footer">
				<time datetime="{{ page.updated_at }}">{{ "page.updated" | t: date: page.updated }}</time>
			</footer>
		{% endif %}
	</div>`;

/** The page a wiki opens with. */
const HOME = `<article class="wiki-article wiki-home">
	${HEADER}
	${TEXT}
</article>
`;

/** A page, with its contents beside the text on wide screens and behind a button on others. */
const ARTICLE = `<article class="wiki-article">
	${HEADER}
	{% if contents.size > 1 %}
		<button type="button" class="wiki-contents-button" popovertarget="wiki-contents">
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
		</nav>
	{% endif %}
	${TEXT}
</article>
`;

/** An address with no page, with the languages that do have it. */
const NOT_FOUND = `<div class="wiki-missing">
	<h1 class="wiki-title">{{ "missing.title" | t }}</h1>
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
`;

/** The package's templates by the file name a theme replaces them with. */
export const DEFAULT_TEMPLATES: Record<string, string> = {
	"layout.liquid": LAYOUT,
	"home.liquid": HOME,
	"article.liquid": ARTICLE,
	"not-found.liquid": NOT_FOUND,
};
