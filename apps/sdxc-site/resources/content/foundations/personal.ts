/**
 * The Foundations of `@sdxc/ui/personal`: what its parts of a personal site are for, the
 * rules they share (objects drawn as themselves, plain props, copy passed in, no script), and
 * the variables they declare.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foundations } from "~/resources/content/foundations";

const PERSONAL: Foundations = {
	module: "personal",
	slug: "personal-foundations",
	title: "Personal foundations",
	summary:
		"What @sdxc/ui/personal is for, the rules its parts share, and every variable it declares.",
	importPath: "@sdxc/ui/personal",
	source: "ui/src/personal/wall.tsx",
	intro: [
		"The parts a personal site and its collections are built from: a wall of pinned and taped pieces, a specimen tray and a ruler, a contact sheet and a film strip, catalogue and recipe cards, a guestbook, a now page, a change log and cross-references between collections.",
		"Each draws the object it stands for, a card, a tray, a sheet of film, so a home on the web reads as someone's own things, and every part is links and forms that work with script off.",
	],
	reachFor: [
		"A home page with a scrapbook wall of one object per collection, or an album hung salon-style.",
		"A collection page that shows its objects at their real relative size, or a roll of film with the pick ringed.",
		"A now page, a guestbook or visitors' book, a log of what changed, and links between objects in different collections.",
	],
	ideas: [
		{
			title: "Objects, drawn as themselves",
			body: "A card is ruled, a tray is felt, a contact sheet is black paper, a note hangs from a pin. Every surface reads a custom property first, so a site keeps the object and changes its paper, ink and type to its own art direction.",
		},
		{
			title: "Pieces, not options",
			body: "Each component is a root and the parts you write inside it (`Wall.Piece`, `RecipeCard.Method`, `Guestbook.Thanks`), so a site arranges, leaves out or reorders pieces. A root that needs its whole list (`ChangeLog`, `CrossRefs`, `Guestbook.Entries`, `RecipeCard.Ingredients`) takes `items` and a render function.",
		},
		{
			title: "Laid out by their own width",
			body: "The wall, the tray, the cards, the guestbook, the now page and the change log are size containers, so they lay their parts out by the column they sit in: one column on a phone, side by side as they widen.",
		},
		{
			title: "Copy passed in",
			body: "Every word a reader sees is a part's children, and the one accessibility string a part needs (the name of a contact sheet's pick) is a prop, so a translated site sets its own words. Dates arrive as `YYYY-MM-DD` and format in UTC for the `locale` you pass.",
		},
		{
			title: "No script needed",
			body: "Signing a guestbook is a form that posts and redirects back with a thank-you, a tilted piece straightens through `:hover` and `:focus-within`, and motion eases only where reduced motion is off.",
		},
	],
	roles:
		"Reads the neutral role for text and rules, brand for labels, tags and focus rings, and the palette's warning, danger and success scales for paper, pencil and felt. Every inner part reads a custom property first, so a site restyles one from the component's root.",
	variables: [
		{
			title: "Walls and tape",
			lead: "Set on a `Wall`; `Tape` reads its own from any ancestor, so one value retapes a whole wall.",
			variables: [
				{
					name: "--ui-wall-row-gap",
					default: "2.5rem",
					controls: "The space between rows of pieces.",
				},
				{
					name: "--ui-wall-column-gap",
					default: "2rem",
					controls:
						"The space between columns; capped at 3% of the wall so twelve tracks fit a phone.",
				},
				{
					name: "--ui-wall-narrow-width",
					default: "100%",
					controls: "A piece's width on a one-column wall; below 100%, pieces alternate sides.",
				},
				{
					name: "--ui-tape-bg",
					default: "translucent warning tint",
					controls: "The tape's colour, translucent so the piece shows through.",
				},
				{
					name: "--ui-tape-length",
					default: "5.5rem",
					controls: "The strip's length.",
				},
				{
					name: "--ui-tape-width",
					default: "1.4rem",
					controls: "The strip's width.",
				},
			],
		},
		{
			title: "Specimen trays and rulers",
			lead: "Set on a `SpecimenTray` or a `Ruler`; a tray's `scale` is drawn against `--ui-specimen-tray-cell`.",
			variables: [
				{
					name: "--ui-specimen-tray-cell",
					default: "15rem",
					controls:
						"One compartment's width, which `scale` is drawn against; a phone narrows it to fit.",
				},
				{
					name: "--ui-specimen-tray-gap",
					default: "1rem",
					controls: "The space between compartments.",
				},
				{
					name: "--ui-specimen-tray-bg",
					default: "dark green felt",
					controls: "The felt the compartments sit in.",
				},
				{
					name: "--ui-specimen-tray-frame",
					default: "warning 800",
					controls: "The wooden frame drawn inside the tray's edge.",
				},
				{
					name: "--ui-specimen-tray-compartment-bg",
					default: "18% black",
					controls: "A compartment's well, darker than the felt.",
				},
				{
					name: "--ui-specimen-tray-compartment-hover-bg",
					default: "6% light",
					controls: "A compartment's well under the pointer.",
				},
				{
					name: "--ui-specimen-tray-fg",
					default: "neutral 50",
					controls: "The text colour inside the tray.",
				},
				{
					name: "--ui-specimen-tray-shadow",
					default: "0 6px 4px 45% black",
					controls: "The shadow a specimen casts on the felt.",
				},
				{
					name: "--ui-ruler-fg",
					default: "emphasis neutral text",
					controls: "The colour of the edge and ticks.",
				},
				{
					name: "--ui-ruler-label-fg",
					default: "muted neutral text",
					controls: "The colour of the numbers.",
				},
				{
					name: "--ui-ruler-font-family",
					default: "`--ui-font-mono`",
					controls: "The numbers' typeface.",
				},
				{
					name: "--ui-ruler-tick-height",
					default: "0.6rem",
					controls: "The height of the longest tick.",
				},
			],
		},
		{
			title: "Contact sheets and film strips",
			lead: "Set on a `ContactSheet` or a `FilmStrip`; both are printed on black in either scheme.",
			variables: [
				{
					name: "--ui-contact-sheet-bg",
					default: "neutral 950",
					controls: "The paper's colour; black by default in either scheme.",
				},
				{
					name: "--ui-contact-sheet-fg",
					default: "neutral 100",
					controls: "The text colour on the paper.",
				},
				{
					name: "--ui-contact-sheet-frame-min",
					default: "6.5rem",
					controls: "The narrowest a frame gets before the sheet drops a column.",
				},
				{
					name: "--ui-contact-sheet-gap",
					default: "0.75rem",
					controls: "The space between frames.",
				},
				{
					name: "--ui-contact-sheet-ratio",
					default: "3 / 4",
					controls: "Every print's aspect ratio, such as `3 / 4` for half-frame.",
				},
				{
					name: "--ui-contact-sheet-number-fg",
					default: "warning 400",
					controls: "The edge numbers' colour.",
				},
				{
					name: "--ui-contact-sheet-number-font-family",
					default: "`--ui-font-mono`",
					controls: "The edge numbers' typeface.",
				},
				{
					name: "--ui-contact-sheet-pick-color",
					default: "danger 500",
					controls: "The grease pencil's colour.",
				},
				{
					name: "--ui-film-strip-bg",
					default: "neutral 950",
					controls: "The film's colour; black by default in either scheme.",
				},
				{
					name: "--ui-film-strip-hole-color",
					default: "neutral 100",
					controls: "The sprocket holes' colour, which shows the surface behind the film.",
				},
				{
					name: "--ui-film-strip-ratio",
					default: "3 / 4",
					controls: "Every frame's aspect ratio.",
				},
			],
		},
		{
			title: "Catalogue and recipe cards",
			lead: "Set on a `CatalogueCard` or a `RecipeCard`; the stock stays pale in either scheme, like the card it draws.",
			variables: [
				{
					name: "--ui-catalogue-card-bg",
					default: "warning 50",
					controls: "The card stock, cream in either scheme.",
				},
				{
					name: "--ui-catalogue-card-fg",
					default: "neutral 900",
					controls: "The typed text's colour.",
				},
				{
					name: "--ui-catalogue-card-line",
					default: "1.6rem",
					controls: "The height of one ruled line; every part sits on the ruling.",
				},
				{
					name: "--ui-catalogue-card-rule-color",
					default: "22% brand 500",
					controls: "The colour of the ruled lines.",
				},
				{
					name: "--ui-catalogue-card-accent",
					default: "danger 600",
					controls: "The colour of the margin line and of the handwritten note.",
				},
				{
					name: "--ui-catalogue-card-font-family",
					default: "`--ui-font-mono`",
					controls: "The typed text's typeface.",
				},
				{
					name: "--ui-catalogue-card-note-font-family",
					default: "`--ui-font-sans`",
					controls: "The note's typeface.",
				},
				{
					name: "--ui-catalogue-card-hole-bg",
					default: "`--ui-bg`",
					controls: "What shows through the punched hole, usually the page behind the card.",
				},
				{
					name: "--ui-recipe-card-bg",
					default: "neutral 50",
					controls: "The card stock, pale in either scheme.",
				},
				{
					name: "--ui-recipe-card-fg",
					default: "neutral 900",
					controls: "The card's text colour.",
				},
				{
					name: "--ui-recipe-card-accent",
					default: "danger 600",
					controls: "The colour of the head rule, the method's numbers and the labels.",
				},
				{
					name: "--ui-recipe-card-rule-color",
					default: "25% brand 500",
					controls: "The colour of the ruled lines.",
				},
				{
					name: "--ui-recipe-card-head",
					default: "3.2rem",
					controls: "The height of the band the title sits in, above the head rule.",
				},
				{
					name: "--ui-recipe-card-line",
					default: "1.6rem",
					controls: "The height of one ruled line.",
				},
				{
					name: "--ui-recipe-card-title-font-family",
					default: "inherit",
					controls: "The title's and section headings' typeface.",
				},
				{
					name: "--ui-recipe-card-amount-width",
					default: "5rem",
					controls: "The width of the amounts' column.",
				},
				{
					name: "--ui-recipe-card-note-bg",
					default: "warning 100",
					controls: "A note's slip of paper.",
				},
				{
					name: "--ui-recipe-card-note-font-family",
					default: "inherit",
					controls: "A note's typeface, such as a handwriting face.",
				},
			],
		},
		{
			title: "Guestbooks",
			lead: "Set on a `Guestbook`; a handwriting face for names goes in `name-font-family`.",
			variables: [
				{
					name: "--ui-guestbook-bg",
					default: "neutral tint",
					controls: "The pages' paper.",
				},
				{
					name: "--ui-guestbook-gutter-color",
					default: "10% black",
					controls: "The shadow in the gutter between two open pages.",
				},
				{
					name: "--ui-guestbook-padding",
					default: "clamp(1.25rem, 5cqi, 3rem)",
					controls: "The space inside each page.",
				},
				{
					name: "--ui-guestbook-rule-color",
					default: "neutral border",
					controls: "The rule under each signature and between stacked pages.",
				},
				{
					name: "--ui-guestbook-rule-style",
					default: "dashed",
					controls: "The rule's style, such as `dashed`.",
				},
				{
					name: "--ui-guestbook-message-font-family",
					default: "inherit",
					controls: "The typeface messages are written in.",
				},
				{
					name: "--ui-guestbook-name-font-family",
					default: "inherit",
					controls: "The typeface names are signed in, such as a handwriting face.",
				},
				{
					name: "--ui-guestbook-name-fg",
					default: "emphasis neutral text",
					controls: "The signed names' colour.",
				},
				{
					name: "--ui-guestbook-thanks-bg",
					default: "brand tint",
					controls: "The thank-you's surface.",
				},
				{
					name: "--ui-guestbook-thanks-edge-color",
					default: "brand solid",
					controls: "The colour of the thank-you's leading edge.",
				},
			],
		},
		{
			title: "Now pages",
			lead: 'Set on a `NowPage`; the `note` values only apply to `variant="note"`.',
			variables: [
				{
					name: "--ui-now-page-rule-color",
					default: "neutral border",
					controls: "The rule between `list` rows and above the first.",
				},
				{
					name: "--ui-now-page-label-width",
					default: "9rem",
					controls: "The width of the label's column in a wide `list`.",
				},
				{
					name: "--ui-now-page-aside-width",
					default: "11rem",
					controls: "The width of the aside's column in a wide `list`.",
				},
				{
					name: "--ui-now-page-label-fg",
					default: "brand text",
					controls: "The label's colour.",
				},
				{
					name: "--ui-now-page-label-font-family",
					default: "inherit",
					controls: "The label's typeface.",
				},
				{
					name: "--ui-now-page-label-font-size",
					default: "0.8125rem",
					controls: "The label's size.",
				},
				{
					name: "--ui-now-page-label-font-weight",
					default: "600",
					controls: "The label's weight.",
				},
				{
					name: "--ui-now-page-label-letter-spacing",
					default: "0.08em",
					controls: "The label's letter spacing.",
				},
				{
					name: "--ui-now-page-label-text-transform",
					default: "uppercase",
					controls: "The label's text transform; `uppercase` by default.",
				},
				{
					name: "--ui-now-page-text-font-family",
					default: "inherit",
					controls: "The text's typeface.",
				},
				{
					name: "--ui-now-page-text-font-size",
					default: "1.125rem",
					controls: "The text's size.",
				},
				{
					name: "--ui-now-page-note-bg",
					default: "14% warning 400 over `--ui-bg`",
					controls: "A `note`'s paper; a warm tint of the page in either scheme.",
				},
				{
					name: "--ui-now-page-note-line-color",
					default: "18% brand 500",
					controls: "The colour of a `note`'s ruled lines.",
				},
				{
					name: "--ui-now-page-pin-color",
					default: "danger 500",
					controls: "The colour of the pin a `note` hangs from.",
				},
				{
					name: "--ui-now-page-note-tilt",
					default: "-0.4deg",
					controls: "How far a `note` leans; `-0.4deg` by default.",
				},
			],
		},
		{
			title: "Change logs",
			lead: "Set on a `ChangeLog`; set `tag-color` on each `ChangeLog.Tag` to key sections by colour.",
			variables: [
				{
					name: "--ui-change-log-rule-color",
					default: "neutral border",
					controls: "The rule's colour under each row.",
				},
				{
					name: "--ui-change-log-rule-style",
					default: "solid",
					controls: "The rule's style, such as `dotted`; `none` drops it.",
				},
				{
					name: "--ui-change-log-date-width",
					default: "5rem",
					controls: "The width of the date's column.",
				},
				{
					name: "--ui-change-log-tag-width",
					default: "9rem",
					controls: "The width of the tag's column in a wide `row`.",
				},
				{
					name: "--ui-change-log-date-fg",
					default: "muted neutral text",
					controls: "The date's colour.",
				},
				{
					name: "--ui-change-log-date-font-family",
					default: "inherit",
					controls: "The date's typeface.",
				},
				{
					name: "--ui-change-log-tag-fg",
					default: "brand text",
					controls: "The tag's text colour.",
				},
				{
					name: "--ui-change-log-tag-color",
					default: "currentColor",
					controls: "The tag's dot; set it per tag to key each section by colour.",
				},
				{
					name: "--ui-change-log-tag-font-family",
					default: "inherit",
					controls: "The tag's typeface.",
				},
				{
					name: "--ui-change-log-text-font-family",
					default: "inherit",
					controls: "The text's typeface.",
				},
				{
					name: "--ui-change-log-text-font-size",
					default: "1.0625rem",
					controls: "The text's size.",
				},
				{
					name: "--ui-change-log-heading-font-family",
					default: "inherit",
					controls: "A group heading's typeface.",
				},
				{
					name: "--ui-change-log-heading-font-size",
					default: "1.25rem",
					controls: "A group heading's size.",
				},
			],
		},
		{
			title: "Cross-references",
			lead: "Set on a `CrossRefs`; set `kind-color` on each `CrossRefs.Kind` to key collections by colour.",
			variables: [
				{
					name: "--ui-cross-refs-min",
					default: "15rem",
					controls: "The narrowest a label gets before the list drops a column.",
				},
				{
					name: "--ui-cross-refs-gap",
					default: "1rem",
					controls: "The space between labels.",
				},
				{
					name: "--ui-cross-refs-item-bg",
					default: "`--ui-surface-raised`",
					controls: "A label's paper.",
				},
				{
					name: "--ui-cross-refs-item-border-color",
					default: "neutral border",
					controls: "A label's border colour, which turns brand under the pointer.",
				},
				{
					name: "--ui-cross-refs-kind-color",
					default: "brand solid",
					controls: "The kind's chip; set it per item to key each collection by colour.",
				},
				{
					name: "--ui-cross-refs-kind-font-family",
					default: "`--ui-font-mono`",
					controls: "The kind's typeface.",
				},
				{
					name: "--ui-cross-refs-title-font-family",
					default: "inherit",
					controls: "The title's typeface.",
				},
				{
					name: "--ui-cross-refs-reason-font-family",
					default: "inherit",
					controls: "The reason's typeface.",
				},
			],
		},
	],
};

export default PERSONAL;
