/**
 * The Foundations of `@sdxc/ui/reading`: what its parts of long-form and serial reading are
 * for, the rules they share (book typography, two honest orders, no script), and the variables
 * they declare.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foundations } from "~/resources/content/foundations";

const READING: Foundations = {
	module: "reading",
	slug: "reading-foundations",
	title: "Reading foundations",
	summary:
		"What @sdxc/ui/reading is for, the rules its parts share, and every variable it declares.",
	importPath: "@sdxc/ui/reading",
	source: "ui/src/reading/serial-contents.tsx",
	intro: [
		"The parts of a site people read at length: a serial's contents, a reader's place in a story, a progress rule, reading settings, a text set as a book page, covers, shelves and a commonplace book's dated entries.",
		"They are set the way a printed book is, in small capitals, old-style figures and asterisms, and they draw on the server as links and forms that work with script off.",
	],
	reachFor: [
		"A serial fiction site with chapters in parts, an interlude read out of order, and a chapter still to come.",
		"A chapter page with a progress rule, the reader's place among the chapters, and a settings form for size, line length and paper.",
		"A reading log or author's library of covers and spines, and a commonplace book of dated notes.",
	],
	ideas: [
		{
			title: "Pieces, not options",
			body: "Each component is a root and the parts you write inside it (`SerialContents.Entry`, `MarginEntry.Margin`), so a site arranges or leaves out pieces instead of setting props that move them. Every word a reader sees is a part's children.",
		},
		{
			title: "Two honest orders",
			body: '`SerialContents` takes its `items` in reading order and lists them grouped into parts, or sorted by `publishedOf` with `order="published"`, so an interlude that came out late shows both where it reads and when it appeared. `.OrderSwitch` links the two.',
		},
		{
			title: "Book typography",
			body: "Labels are small capitals, numbers are old-style figures, a chapter opens on a drop cap, and a section break is an asterism. Render Markdown into `BookProse` without its own styles (`toRemix(document, { unstyled: true })`) so the page sets every heading and break.",
		},
		{
			title: "No script needed",
			body: "`ReadingProgress` runs on the scroll timeline, `ProgressTrack` fills the steps behind the current one from CSS, and `ReaderSettings` is a form that posts, so the page keeps the reader's choice in a cookie or anywhere else it likes.",
		},
	],
	roles:
		"Reads the neutral role for text and hairlines, and brand for marks, drop caps, breaks, the chosen setting and focus rings. Every inner part reads a custom property first, so a site restyles one from the component's root.",
	variables: [
		{
			title: "Serial contents",
			lead: "Set on a `SerialContents` (or on an `.OrderSwitch` for the mark colour) through `mix` or `style`.",
			variables: [
				{
					name: "--ui-serial-contents-rule-color",
					default: "neutral border",
					controls: "The hairline over and between entries.",
				},
				{
					name: "--ui-serial-contents-caps",
					default: "all-small-caps",
					controls: "The caps every label is set in.",
				},
				{
					name: "--ui-serial-contents-part-label-fg",
					default: "brand fg",
					controls: "A part's label, such as Part One.",
				},
				{
					name: "--ui-serial-contents-part-title-font-family",
					default: "inherit",
					controls: "A part title's typeface.",
				},
				{
					name: "--ui-serial-contents-part-title-font-size",
					default: "1.375rem",
					controls: "A part title's size.",
				},
				{
					name: "--ui-serial-contents-label-fg",
					default: "neutral muted",
					controls: "An entry's label, such as Chapter One.",
				},
				{
					name: "--ui-serial-contents-title-font-family",
					default: "inherit",
					controls: "An entry title's typeface.",
				},
				{
					name: "--ui-serial-contents-title-font-size",
					default: "1.1875rem",
					controls: "An entry title's size.",
				},
				{
					name: "--ui-serial-contents-meta-fg",
					default: "neutral muted",
					controls: "The meta at the line's end.",
				},
				{
					name: "--ui-serial-contents-note-fg",
					default: "neutral muted",
					controls: "A note under an entry.",
				},
				{
					name: "--ui-serial-contents-mark-color",
					default: "brand solid",
					controls: "The bar beside a marked entry and the current order's underline.",
				},
				{
					name: "--ui-serial-contents-aside-indent",
					default: "1.25rem",
					controls: "How far an aside entry is set in.",
				},
				{
					name: "--ui-serial-contents-forthcoming-opacity",
					default: "0.72",
					controls: "How quiet a forthcoming entry is.",
				},
			],
		},
		{
			title: "Progress",
			lead: "Set on a `ProgressTrack` or a `ReadingProgress` through `mix` or `style`.",
			variables: [
				{
					name: "--ui-progress-track-read",
					default: "brand border strong",
					controls: "A step behind the reader.",
				},
				{
					name: "--ui-progress-track-current",
					default: "neutral emphasis",
					controls: "The step being read.",
				},
				{
					name: "--ui-progress-track-ahead",
					default: "neutral border",
					controls: "A step ahead of the reader.",
				},
				{
					name: "--ui-progress-track-hover",
					default: "brand fg",
					controls: "A linked step under the pointer.",
				},
				{
					name: "--ui-progress-track-thickness",
					default: "2px",
					controls: "A step's bar.",
				},
				{
					name: "--ui-progress-track-current-thickness",
					default: "4px",
					controls: "The current step's bar.",
				},
				{ name: "--ui-progress-track-gap", default: "3px", controls: "The space between steps." },
				{
					name: "--ui-progress-track-caption-fg",
					default: "neutral muted",
					controls: "The caption over the track.",
				},
				{
					name: "--ui-reading-progress-color",
					default: "brand solid",
					controls: "The progress rule.",
				},
				{
					name: "--ui-reading-progress-size",
					default: "3px",
					controls: "The rule's thickness.",
				},
				{
					name: "--ui-reading-progress-top",
					default: "0",
					controls: "How far from the top it sits, such as under a sticky header.",
				},
				{
					name: "--ui-reading-progress-z-index",
					default: "20",
					controls: "Its stacking order over the page.",
				},
			],
		},
		{
			title: "Reader settings",
			lead: "Set on a `ReaderSettings` through `mix` or `style`; an option's own `style` sets its sample look.",
			variables: [
				{
					name: "--ui-reader-settings-legend-fg",
					default: "neutral muted",
					controls: "A choice's legend.",
				},
				{
					name: "--ui-reader-settings-legend-caps",
					default: "all-small-caps",
					controls: "The caps legends are set in.",
				},
				{
					name: "--ui-reader-settings-option-border",
					default: "neutral border",
					controls: "An option's border.",
				},
				{
					name: "--ui-reader-settings-option-checked",
					default: "brand fg",
					controls: "The chosen option's border and inner ring.",
				},
				{
					name: "--ui-reader-settings-option-radius",
					default: "4px",
					controls: "An option's corners.",
				},
				{
					name: "--ui-reader-settings-option-min-width",
					default: "3rem",
					controls: "An option's smallest width.",
				},
			],
		},
		{
			title: "Books",
			lead: "Set on a `BookCover`, `Bookshelf` or `BookProse` through `mix` or `style`.",
			variables: [
				{
					name: "--ui-book-cover-bg",
					default: "neutral tint",
					controls: "The ground behind a cover's art.",
				},
				{
					name: "--ui-book-cover-shadow",
					default: "a soft drop shadow",
					controls: "The cover's shadow.",
				},
				{
					name: "--ui-book-cover-radius",
					default: "3px",
					controls: "The fore edge's corners.",
				},
				{
					name: "--ui-book-cover-spine-width",
					default: "3%",
					controls: "The spine shade's width.",
				},
				{
					name: "--ui-book-cover-spine-color",
					default: "black at 16%",
					controls: "The spine shade's colour.",
				},
				{
					name: "--ui-book-cover-aspect-ratio",
					default: "2 / 3",
					controls: "The jacket's proportions.",
				},
				{
					name: "--ui-bookshelf-row",
					default: "14.25rem",
					controls: "A row's height, ledge included, taller than any spine.",
				},
				{ name: "--ui-bookshelf-ledge", default: "0.5625rem", controls: "The ledge's thickness." },
				{
					name: "--ui-bookshelf-ledge-color",
					default: "a warm wood",
					controls: "The ledge's face.",
				},
				{
					name: "--ui-bookshelf-ledge-edge",
					default: "a darker wood",
					controls: "The ledge's lower lip.",
				},
				{ name: "--ui-bookshelf-gap", default: "3px", controls: "The space between spines." },
				{
					name: "--ui-bookshelf-ink",
					default: "from the cloth",
					controls: "A spine's text colour, light on a dark cloth and dark on a light one.",
				},
				{
					name: "--ui-book-prose-font-family",
					default: "inherit",
					controls: "The page's typeface.",
				},
				{ name: "--ui-book-prose-font-size", default: "inherit", controls: "The page's size." },
				{ name: "--ui-book-prose-leading", default: "1.7", controls: "The page's line height." },
				{
					name: "--ui-book-prose-measure",
					default: "36em",
					controls: "The widest a line runs.",
				},
				{
					name: "--ui-book-prose-indent",
					default: "1.5em",
					controls: "A following paragraph's indent.",
				},
				{
					name: "--ui-book-prose-drop-cap-color",
					default: "brand fg",
					controls: "The drop cap's colour.",
				},
				{
					name: "--ui-book-prose-drop-cap-font-family",
					default: "inherit",
					controls: "The drop cap's typeface.",
				},
				{
					name: "--ui-book-prose-drop-cap-size",
					default: "3.35em",
					controls: "The drop cap's size, which sets how many lines it sinks.",
				},
				{
					name: "--ui-book-prose-break",
					default: '"⁂"',
					controls: "The section break's mark, as a quoted string.",
				},
				{
					name: "--ui-book-prose-break-color",
					default: "brand fg",
					controls: "The section break's colour.",
				},
				{
					name: "--ui-book-prose-quote-rule",
					default: "neutral border",
					controls: "The rule beside a quotation.",
				},
			],
		},
		{
			title: "Margin entries",
			lead: "Set on a `MarginEntry` through `mix` or `style`.",
			variables: [
				{
					name: "--ui-margin-entry-margin-width",
					default: "8.5rem",
					controls: "The margin's width beside the body.",
				},
				{
					name: "--ui-margin-entry-gap",
					default: "2rem",
					controls: "The space between the margin and the body.",
				},
				{
					name: "--ui-margin-entry-rule-color",
					default: "neutral border",
					controls: "The rule under each entry.",
				},
				{
					name: "--ui-margin-entry-label-fg",
					default: "brand fg",
					controls: "The label's colour.",
				},
				{
					name: "--ui-margin-entry-label-caps",
					default: "all-small-caps",
					controls: "The caps the label is set in.",
				},
				{
					name: "--ui-margin-entry-date-fg",
					default: "neutral muted",
					controls: "The date's colour.",
				},
			],
		},
	],
};

export default READING;
