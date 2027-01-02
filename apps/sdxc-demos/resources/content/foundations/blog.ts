/**
 * The Foundations of `@sdxc/ui/blog`: what its parts of a blog are for, the rules they share
 * (plain props, dates as calendar days, copy passed in, no script), and the variables they declare.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foundations } from "~/resources/content/foundations";

const BLOG: Foundations = {
	module: "blog",
	slug: "blog-foundations",
	title: "Blog foundations",
	summary: "What @sdxc/ui/blog is for, the rules its parts share, and every variable it declares.",
	importPath: "@sdxc/ui/blog",
	source: "ui/src/blog/post-entry.tsx",
	intro: [
		"The parts a blog is built from: entries in a stream, a byline, tags and a tag cloud, a series, an archive, sidebar widgets, an author card, a sign-up form, a comment thread and the page a post reads in.",
		"They take plain values, so posts can come from Markdown, a database or a CMS, and they draw on the server as links and forms that work with script off.",
	],
	reachFor: [
		"A home page that lists essays, notes and links in one feed, as cards, a log or a dense index.",
		"An article page with a byline, an outline beside the body and the post's series and tags.",
		"An archive by year, a tag page, and a sidebar of recent posts and a sign-up.",
	],
	ideas: [
		{
			title: "Pieces, not options",
			body: "Each component is a root and the parts you write inside it (`PostByline.Author`, `ArticleLayout.Rail`), so a blog arranges, leaves out or reorders pieces instead of setting props that move them. The root shares only data its parts need, such as a locale or an outline, and lays out whichever parts it gets.",
		},
		{
			title: "Plain props",
			body: "Hrefs, dates and counts are values you pass and titles are children, so the parts read no post record and fit any content source.",
		},
		{
			title: "Dates are calendar days",
			body: "A date arrives as a `YYYY-MM-DD` string, renders as `<time datetime>` and formats in UTC for the `locale` you pass, so a post dated the 12th reads the 12th everywhere.",
		},
		{
			title: "Copy passed in",
			body: 'Every word a reader sees is a part\'s children; where a part has a default ("min read", "Updated", "On this page"), it is English and your children replace it, so a translated blog sets its own words.',
		},
		{
			title: "No script needed",
			body: "Every part is links and forms: the sign-up form posts, section headings and the outline rail stick through CSS, and a collapsible series is a `<details>`.",
		},
	],
	roles:
		"Reads the neutral role for text and hairlines, and brand for kinds, links, featured entries, widget rules and focus rings. Every inner part reads a custom property first, so a blog restyles one from the component's root.",
	variables: [
		{
			title: "Post entries",
			lead: "Set on a `PostEntry` through `mix` or `style`; `gutter` and `title-size` are declared by the entry per `layout`, so an inline `style` overrides them.",
			variables: [
				{
					name: "--ui-post-entry-gap",
					default: "0.5rem (row: 0.25rem)",
					controls: "The space between the entry's parts.",
				},
				{
					name: "--ui-post-entry-gutter",
					default: "6.5rem (row: 4.5rem)",
					controls: "The width of the margin column the kind sits in.",
				},
				{
					name: "--ui-post-entry-title-size",
					default: "1.375rem (row: 1.0625rem)",
					controls: "The size of the entry's title; a featured entry sets a larger one.",
				},
				{
					name: "--ui-post-entry-title-font-family",
					default: "inherit",
					controls: "The title's typeface.",
				},
				{
					name: "--ui-post-entry-title-font-weight",
					default: "600",
					controls: "The title's weight.",
				},
				{
					name: "--ui-post-entry-title-fg",
					default: "emphasis neutral text",
					controls: "The title's colour, for a selected row.",
				},
				{
					name: "--ui-post-entry-lead-fg",
					default: "neutral text",
					controls: "The lead's colour.",
				},
				{ name: "--ui-post-entry-kind-fg", default: "brand text", controls: "The kind's colour." },
				{
					name: "--ui-post-entry-kind-font-family",
					default: "inherit",
					controls: "The kind's typeface.",
				},
				{
					name: "--ui-post-entry-kind-font-size",
					default: "`--ui-text-xs`",
					controls: "The kind's size.",
				},
				{
					name: "--ui-post-entry-kind-font-weight",
					default: "600",
					controls: "The kind's weight.",
				},
				{
					name: "--ui-post-entry-kind-letter-spacing",
					default: "`--ui-tracking-wider`",
					controls: "The kind's letter spacing.",
				},
				{
					name: "--ui-post-entry-kind-text-transform",
					default: "uppercase",
					controls: "The kind's case.",
				},
				{
					name: "--ui-post-entry-meta-fg",
					default: "muted neutral text",
					controls: "The meta row's text and middots.",
				},
				{
					name: "--ui-post-entry-meta-font-family",
					default: "inherit",
					controls: "The meta row's typeface.",
				},
				{
					name: "--ui-post-entry-meta-font-size",
					default: "`--ui-text-sm`",
					controls: "The meta row's size.",
				},
				{
					name: "--ui-post-entry-date-fg",
					default: "muted neutral text",
					controls: "The colour of `PostEntry.Date`.",
				},
				{
					name: "--ui-post-entry-date-font-family",
					default: "inherit",
					controls: "The date's typeface.",
				},
				{
					name: "--ui-post-entry-date-font-size",
					default: "`--ui-text-sm`",
					controls: "The date's size.",
				},
				{
					name: "--ui-post-entry-date-width",
					default: "6.5rem",
					controls: "The width of the date's column in a wide `row`.",
				},
				{
					name: "--ui-post-entry-featured-bg",
					default: "brand tint",
					controls: "A featured entry's surface.",
				},
				{
					name: "--ui-post-entry-featured-border-color",
					default: "brand border",
					controls: "A featured entry's border.",
				},
				{
					name: "--ui-post-entry-featured-edge-color",
					default: "brand solid",
					controls: "A featured entry's thick leading edge.",
				},
				{
					name: "--ui-post-entry-featured-edge-width",
					default: "4px",
					controls: "The width of a featured entry's leading edge.",
				},
				{
					name: "--ui-post-entry-title-hover-fg",
					default: "brand text",
					controls: "The title link's colour under the pointer.",
				},
				{
					name: "--ui-post-entry-title-hover-decoration-color",
					default: "currentColor",
					controls: "The title link's underline under the pointer.",
				},
			],
		},
		{
			title: "Streams",
			lead: "Set on a `PostStream` (or one section); a page with a sticky bar of its own sets the offset to that bar's height.",
			variables: [
				{
					name: "--ui-post-stream-gap",
					default: "2.5rem (rows: 1.5rem)",
					controls: "The space between entries, with the hairline drawn halfway.",
				},
				{
					name: "--ui-post-stream-offset",
					default: "0px",
					controls: "How far below the viewport's top a section heading sticks.",
				},
				{
					name: "--ui-post-stream-section-gap",
					default: "3rem",
					controls: "The space between sections.",
				},
				{
					name: "--ui-post-stream-entries-padding",
					default: "1.25rem",
					controls: "The space between a section's heading and its first entry.",
				},
				{
					name: "--ui-post-stream-rule-color",
					default: "neutral border",
					controls: "The hairline's colour.",
				},
				{
					name: "--ui-post-stream-rule-style",
					default: "solid",
					controls: "The hairline's style.",
				},
				{
					name: "--ui-post-stream-rule-width",
					default: "1px",
					controls: "The hairline's width; `0` drops it.",
				},
				{
					name: "--ui-post-stream-heading-font-family",
					default: "inherit",
					controls: "A section heading's typeface.",
				},
				{
					name: "--ui-post-stream-heading-font-size",
					default: "`--ui-text-xs`",
					controls: "A section heading's size.",
				},
				{
					name: "--ui-post-stream-heading-font-weight",
					default: "600",
					controls: "A section heading's weight.",
				},
				{
					name: "--ui-post-stream-heading-letter-spacing",
					default: "`--ui-tracking-widest`",
					controls: "A section heading's letter spacing.",
				},
				{
					name: "--ui-post-stream-heading-text-transform",
					default: "uppercase",
					controls: "A section heading's case.",
				},
				{
					name: "--ui-post-stream-heading-fg",
					default: "muted neutral text",
					controls: "A section heading's colour.",
				},
				{
					name: "--ui-post-stream-heading-bg",
					default: "`--ui-bg`",
					controls: "The surface entries scroll under.",
				},
				{
					name: "--ui-post-stream-heading-border-color",
					default: "neutral border",
					controls: "The rule under a section heading.",
				},
			],
		},
		{
			title: "Tags",
			lead: "Set on a `TagList` or `TagCloud`. A chip is a `TagList` given a border, padding or background.",
			variables: [
				{
					name: "--ui-tag-list-gap",
					default: "0.75em",
					controls: "The space between tags, and around a separator.",
				},
				{
					name: "--ui-tag-list-link-fg",
					default: "muted neutral text",
					controls: "A tag's colour.",
				},
				{
					name: "--ui-tag-list-link-hover-fg",
					default: "brand text",
					controls: "A tag's colour under the pointer.",
				},
				{
					name: "--ui-tag-list-link-font-family",
					default: "inherit",
					controls: "A tag's typeface.",
				},
				{ name: "--ui-tag-list-link-font-size", default: "inherit", controls: "A tag's size." },
				{ name: "--ui-tag-list-link-font-weight", default: "inherit", controls: "A tag's weight." },
				{
					name: "--ui-tag-list-link-text-transform",
					default: "inherit",
					controls: "A tag's case.",
				},
				{
					name: "--ui-tag-list-link-border",
					default: "none",
					controls: "A tag's border, as a shorthand.",
				},
				{
					name: "--ui-tag-list-link-radius",
					default: "`--ui-radius-sm`",
					controls: "A tag's corners.",
				},
				{ name: "--ui-tag-list-link-padding", default: "0", controls: "A tag's padding." },
				{ name: "--ui-tag-list-link-bg", default: "transparent", controls: "A tag's background." },
				{
					name: "--ui-tag-list-separator",
					default: "none",
					controls:
						'A quoted string set after every tag but the last, such as `","`, so it ends a line at a wrap.',
				},
				{
					name: "--ui-tag-list-separator-fg",
					default: "muted neutral text",
					controls: "The separator's colour.",
				},
				{
					name: "--ui-tag-cloud-link-fg",
					default: "emphasis neutral text",
					controls: "A cloud tag's colour.",
				},
				{
					name: "--ui-tag-cloud-link-hover-fg",
					default: "brand text",
					controls: "A cloud tag's colour under the pointer.",
				},
				{
					name: "--ui-tag-cloud-link-font-family",
					default: "inherit",
					controls: "A cloud tag's typeface.",
				},
				{
					name: "--ui-tag-cloud-link-border",
					default: "none",
					controls: "A cloud tag's chip border, as a shorthand.",
				},
				{
					name: "--ui-tag-cloud-link-radius",
					default: "0",
					controls: "A cloud tag's corners.",
				},
				{
					name: "--ui-tag-cloud-link-padding",
					default: "0",
					controls: "A cloud tag's padding, which turns it into a chip.",
				},
				{
					name: "--ui-tag-cloud-link-bg",
					default: "transparent",
					controls: "A cloud tag's background.",
				},
				{
					name: "--ui-tag-cloud-count-fg",
					default: "muted neutral text",
					controls: "The count beside each cloud tag.",
				},
			],
		},
		{
			title: "Bylines and author cards",
			lead: "Set on a `PostByline` or an `AuthorCard`; the byline's separator falls between the parts inside `PostByline.Facts`.",
			variables: [
				{
					name: "--ui-post-byline-separator",
					default: '"·"',
					controls: 'A quoted string drawn between two facts; `""` draws none.',
				},
				{
					name: "--ui-post-byline-gap",
					default: "0.5em",
					controls: "The space on each side of that separator.",
				},
				{
					name: "--ui-author-card-name-font-family",
					default: "inherit",
					controls: "The name's typeface.",
				},
				{
					name: "--ui-author-card-name-font-size",
					default: "inherit",
					controls: "The name's size.",
				},
				{
					name: "--ui-author-card-name-font-weight",
					default: "600",
					controls: "The name's weight.",
				},
				{
					name: "--ui-author-card-rule-color",
					default: "neutral border",
					controls: "The rule a `plain` card opens on.",
				},
				{
					name: "--ui-author-card-rule-width",
					default: "1px",
					controls: "That rule's width; `0` drops it.",
				},
			],
		},
		{
			title: "Series and archives",
			lead: "Set on a `SeriesNav` or an `ArchiveList`; an archive under a sticky header sets its scroll margin to the header's height.",
			variables: [
				{
					name: "--ui-series-nav-bg",
					default: "neutral tint",
					controls: "The series box's surface.",
				},
				{
					name: "--ui-series-nav-border",
					default: "1px solid neutral border",
					controls: "The series box's border, as a shorthand.",
				},
				{
					name: "--ui-series-nav-radius",
					default: "`--ui-radius-lg`",
					controls: "The series box's corners.",
				},
				{
					name: "--ui-series-nav-label-fg",
					default: "brand text",
					controls: "The eyebrow's colour.",
				},
				{
					name: "--ui-series-nav-label-font-family",
					default: "inherit",
					controls: "The eyebrow's typeface.",
				},
				{
					name: "--ui-series-nav-label-text-transform",
					default: "uppercase",
					controls: "The eyebrow's case.",
				},
				{
					name: "--ui-series-nav-label-letter-spacing",
					default: "`--ui-tracking-wide`",
					controls: "The eyebrow's letter spacing.",
				},
				{
					name: "--ui-series-nav-title-font-family",
					default: "inherit",
					controls: "The series name's typeface.",
				},
				{
					name: "--ui-series-nav-title-font-size",
					default: "`--ui-text-lg`",
					controls: "The series name's size.",
				},
				{
					name: "--ui-series-nav-title-font-weight",
					default: "700",
					controls: "The series name's weight.",
				},
				{
					name: "--ui-series-nav-number-font-family",
					default: "inherit",
					controls: "The typeface of each part's number.",
				},
				{
					name: "--ui-series-nav-current-fg",
					default: "emphasis neutral text",
					controls: "The current part's title.",
				},
				{
					name: "--ui-series-nav-current-marker-fg",
					default: "brand text",
					controls: "The current part's number.",
				},
				{
					name: "--ui-archive-list-day-fg",
					default: "muted neutral text",
					controls: "Each entry's day.",
				},
				{
					name: "--ui-archive-list-day-font-family",
					default: "inherit",
					controls: "The day's typeface.",
				},
				{
					name: "--ui-archive-list-day-width",
					default: "4.5rem",
					controls: "The width of the day's column.",
				},
				{
					name: "--ui-archive-list-kind-fg",
					default: "muted neutral text",
					controls: "Each entry's kind.",
				},
				{
					name: "--ui-archive-list-kind-font-family",
					default: "inherit",
					controls: "The kind's typeface.",
				},
				{
					name: "--ui-archive-list-kind-font-size",
					default: "`--ui-text-xs`",
					controls: "The kind's size.",
				},
				{
					name: "--ui-archive-list-kind-letter-spacing",
					default: "`--ui-tracking-wide`",
					controls: "The kind's letter spacing.",
				},
				{
					name: "--ui-archive-list-title-font-family",
					default: "inherit",
					controls: "Each entry's title typeface.",
				},
				{
					name: "--ui-archive-list-title-font-size",
					default: "inherit",
					controls: "Each entry's title size.",
				},
				{
					name: "--ui-archive-list-heading-font-family",
					default: "inherit",
					controls: "A group heading's typeface.",
				},
				{
					name: "--ui-archive-list-heading-font-size",
					default: "`--ui-text-xl`",
					controls: "A group heading's size.",
				},
				{
					name: "--ui-archive-list-heading-font-weight",
					default: "700",
					controls: "A group heading's weight.",
				},
				{
					name: "--ui-archive-list-heading-fg",
					default: "emphasis neutral text",
					controls: "A group heading's colour.",
				},
				{
					name: "--ui-archive-list-heading-text-transform",
					default: "none",
					controls: "A group heading's case.",
				},
				{
					name: "--ui-archive-list-heading-letter-spacing",
					default: "`--ui-tracking-tight`",
					controls: "A group heading's letter spacing.",
				},
				{
					name: "--ui-archive-list-heading-border-color",
					default: "strong neutral border",
					controls: "The rule under a group heading; `transparent` hides it.",
				},
				{
					name: "--ui-archive-list-rule-color",
					default: "neutral border",
					controls: "The rule under each entry.",
				},
				{
					name: "--ui-archive-list-rule-style",
					default: "solid",
					controls: "That rule's style; `none` drops it.",
				},
				{
					name: "--ui-archive-list-scroll-margin",
					default: "1rem",
					controls: "How far a jumped-to group heading clears the top.",
				},
			],
		},
		{
			title: "Comments",
			lead: "Set on a `CommentThread`; every list of replies inside it reads the same values.",
			variables: [
				{
					name: "--ui-comment-thread-gap",
					default: "2.25rem",
					controls: "The space between two comments in one list.",
				},
				{
					name: "--ui-comment-thread-comment-gap",
					default: "0.75rem",
					controls: "The space between a comment's parts.",
				},
				{
					name: "--ui-comment-thread-rule-color",
					default: "neutral border",
					controls: "The rule down the start of every list of replies.",
				},
				{
					name: "--ui-comment-thread-replies-gap",
					default: "1.5rem",
					controls: "The space above a list of replies, on top of the comment's own gap.",
				},
				{
					name: "--ui-comment-thread-indent",
					default: "1rem",
					controls: "How far a list of replies sits past its rule.",
				},
				{
					name: "--ui-comment-thread-author-bg",
					default: "brand tint",
					controls: "The surface of a comment by the post's author.",
				},
				{
					name: "--ui-comment-thread-author-radius",
					default: "large radius",
					controls: "The corner radius of the author's comment.",
				},
				{
					name: "--ui-comment-thread-author-padding",
					default: "1rem 1.25rem",
					controls: "The padding of the author's comment.",
				},
				{
					name: "--ui-comment-thread-body-font-family",
					default: "inherit",
					controls: "The typeface comment bodies are set in.",
				},
			],
		},
		{
			title: "Widgets and articles",
			lead: "Set on a `Widget` or the sidebar around several; `ArticleLayout` sets its sticky offset from `stickyTop`, which its `.Bar`, `.Rail` and jumped-to headings clear.",
			variables: [
				{
					name: "--ui-widget-heading-font-family",
					default: "inherit",
					controls: "A widget heading's typeface.",
				},
				{
					name: "--ui-widget-heading-font-size",
					default: "`--ui-text-xs`",
					controls: "A widget heading's size.",
				},
				{
					name: "--ui-widget-heading-font-weight",
					default: "700",
					controls: "A widget heading's weight.",
				},
				{
					name: "--ui-widget-heading-letter-spacing",
					default: "0.08em",
					controls: "A widget heading's letter spacing.",
				},
				{
					name: "--ui-widget-heading-text-transform",
					default: "uppercase",
					controls: "A widget heading's case.",
				},
				{
					name: "--ui-widget-heading-fg",
					default: "emphasis neutral text",
					controls: "A widget heading's colour.",
				},
				{
					name: "--ui-widget-rule-color",
					default: "brand solid",
					controls: "The rule above a widget heading.",
				},
				{
					name: "--ui-widget-rule-width",
					default: "3px",
					controls: "That rule's width; `0` drops it.",
				},
				{
					name: "--ui-article-sticky-top",
					default: "`stickyTop` (0px)",
					controls: "Where the outline bar and rail of `ArticleLayout` stick.",
				},
			],
		},
	],
};

export default BLOG;
