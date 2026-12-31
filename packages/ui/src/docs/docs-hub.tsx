/**
 * The docs home: a title, an optional search and topic chips, a larger "Start here" path,
 * the sections as cards with page counts, and popular articles. It routes a newcomer and a
 * returning reader by task, and its grids fill whatever width the docs shell gives them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { flexWrap, grid, hstack, vstack } from "@sdxc/u/layout";
import { media, motionSafe } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import {
	balance,
	font,
	leading,
	pretty,
	text,
	textTransform,
	tracking,
	weight,
} from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import { resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/**
 * Prop types for {@link DocsHub} and its parts.
 */
export namespace DocsHub {
	/**
	 * Which block a set of cards belongs to: `start` draws large tinted cards for the path a
	 * newcomer takes, `sections` smaller cards for each part of the docs, `popular` picture
	 * cards for the most read articles.
	 */
	export type Kind = "start" | "sections" | "popular";

	/** What a block shares with its list and cards. */
	export interface BlockContext {
		kind: Kind;
	}

	/** Native `<div>` attributes, with `.Header` and `.Block`s as children. */
	export interface Props extends TagProps<"div"> {}

	/** Native `<header>` attributes, with `.Intro`, `.Search` and `.Topics` as children. */
	export interface HeaderProps extends TagProps<"header"> {}

	/** Native `<div>` attributes, with `.Eyebrow`, `.Title` and `.Lead` as children. */
	export interface IntroProps extends TagProps<"div"> {}

	/** Native `<p>` attributes, with the small line above the title ("Documentation"). */
	export interface EyebrowProps extends TagProps<"p"> {}

	/** Native heading attributes, with the page title. */
	export interface TitleProps extends TagProps<"h1"> {}

	/** Native `<p>` attributes, with one or two sentences on what the docs cover. */
	export interface LeadProps extends TagProps<"p"> {}

	/** Native `<div>` attributes, with the app's search field ("How can we help?"). */
	export interface SearchProps extends TagProps<"div"> {}

	/** Native `<nav>` attributes; `aria-label` names the chips ("Popular topics"). */
	export interface TopicsProps extends TagProps<"nav"> {}

	/** Native `<a>` attributes, with the topic's name as children. */
	export type TopicProps = TagProps<"a">;

	/** Native `<section>` attributes plus which cards it holds. */
	export interface BlockProps extends TagProps<"section"> {
		kind: Kind;
	}

	/** Native heading attributes, with the block's heading ("Start here"). */
	export interface BlockTitleProps extends TagProps<"h2"> {}

	/** Native `<ul>` attributes, with `.Card` children. */
	export interface ListProps extends TagProps<"ul"> {}

	/** Native `<a>` attributes, with the card's parts as children. */
	export type CardProps = TagProps<"a">;

	/** Native `<span>` attributes, with the card's section or kind ("Quickstart"). */
	export interface CardEyebrowProps extends TagProps<"span"> {}

	/** Native heading attributes, with the destination's title. */
	export interface CardTitleProps extends TagProps<"h3"> {}

	/** Native `<span>` attributes, with one line on what the destination covers. */
	export interface CardDescriptionProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with the call closing a start card ("Read the guide"). */
	export interface CardCtaProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with how many pages a section holds ("12 guides"). */
	export interface CardCountProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with a cropped picture of the UI a popular article covers. */
	export interface CardImageProps extends TagProps<"span"> {}
}

/** Windows wide enough for two start cards side by side, which then share one generous height. */
const START_ROW = "(min-width: 44rem)";

/** Easing for hover and focus changes on the cards: quick to start, settling at the end. */
const EASE_OUT = "cubic-bezier(0, 0, 0.2, 1)";

/**
 * A heading level `steps` below `level`, held at `<h6>` so a deeply scoped hub keeps a
 * valid outline.
 */
function deeper(level: HeadingLevel, steps: number): HeadingLevel {
	return Math.min(level + steps, 6) as HeadingLevel;
}

/**
 * A grid whose columns are at least `min` wide and share the rest of the row. `fit`
 * stretches a short row across the width, so two start cards never leave a dead column;
 * `fill` keeps empty tracks, so one popular picture stays card-sized.
 */
function fillGrid(min: string, repeat: "fit" | "fill" = "fit") {
	return [
		grid(),
		raw({
			gap: "0.75rem",
			gridTemplateColumns: `repeat(auto-${repeat}, minmax(min(100%, ${min}), 1fr))`,
		}),
	];
}

/**
 * Whole-card link chrome: a hairline border that turns brand on hover, a focus ring
 * outside it, and the colour change animated only when motion is welcome.
 */
function cardLink() {
	return [
		vstack({ gap: 2, align: "stretch" }),
		rounded("lg"),
		border({ color: "neutral.border", width: 1, style: "solid" }),
		raw({ textDecoration: "none", minInlineSize: "0" }),
		hover(border("brand.border")),
		when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
		motionSafe(raw({ transition: `border-color 150ms ${EASE_OUT}` })),
	];
}

/**
 * Reads the kind of the block a part sits in, `sections` when it sits in none.
 *
 * @param handle The part's handle.
 * @returns The block's kind.
 */
function readKind<P>(handle: Handle<P>): DocsHub.Kind {
	return (
		(handle.context.get(DocsHub.Block) as DocsHub.BlockContext | undefined)?.kind ?? "sections"
	);
}

/** The list each kind lays its cards in. */
const LIST_SLOT = { start: "start", sections: "section", popular: "popular" } as const;

/**
 * Routes a reader into the docs by task, stacking its parts 3rem apart. Every card is one
 * link, start cards are larger than section cards, and block headings sit one level under
 * the title, so the outline reads h1 → h2 → h3 with no scope around it and follows any
 * `HeadingScope` that wraps it.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the hub's markup.
 * @example
 * <DocsHub>
 * 	<DocsHub.Header><DocsHub.Intro><DocsHub.Title>Documentation</DocsHub.Title></DocsHub.Intro></DocsHub.Header>
 * 	<DocsHub.Block kind="start">
 * 		<DocsHub.BlockTitle>Start here</DocsHub.BlockTitle>
 * 		<DocsHub.List>
 * 			<DocsHub.Card href="/docs/quickstart">
 * 				<DocsHub.CardTitle>Quickstart</DocsHub.CardTitle>
 * 				<DocsHub.CardDescription>Add your first monitor.</DocsHub.CardDescription>
 * 			</DocsHub.Card>
 * 		</DocsHub.List>
 * 	</DocsHub.Block>
 * </DocsHub>
 */
export function DocsHub(handle: Handle<DocsHub.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-hub"
				mix={mergeMix([vstack({ gap: 12, align: "stretch" }), raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
}

/**
 * The hub's opening: the intro, then the search and the topic chips, 1rem apart.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the header.
 */
DocsHub.Header = function DocsHubHeader(handle: Handle<DocsHub.HeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<header
				{...rest}
				data-slot="docs-hub-header"
				mix={mergeMix([vstack({ gap: 4, align: "stretch" })], mix)}
			/>
		);
	};
};

/**
 * The eyebrow, title and lead, 0.75rem apart.
 *
 * @param handle Runtime handle carrying the block's props.
 * @returns The render function producing the block.
 */
DocsHub.Intro = function DocsHubIntro(handle: Handle<DocsHub.IntroProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-hub-intro"
				mix={mergeMix([vstack({ gap: 3, align: "stretch" })], mix)}
			/>
		);
	};
};

/**
 * The small uppercase line above the title, in the brand colour.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the eyebrow.
 */
DocsHub.Eyebrow = function DocsHubEyebrow(handle: Handle<DocsHub.EyebrowProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="docs-hub-eyebrow"
				mix={mergeMix(
					[
						m(0),
						font("mono"),
						text("xs"),
						weight("medium"),
						textTransform("uppercase"),
						tracking("widest"),
						fg("brand"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The page title at the ambient heading level, `<h1>` with no scope around it.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 */
DocsHub.Title = function DocsHubTitle(handle: Handle<DocsHub.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[resolveHeadingLevel(handle)];
		return (
			<Tag
				{...rest}
				data-slot="docs-hub-title"
				mix={mergeMix(
					[
						m(0),
						text("4xl"),
						balance(),
						fg("neutral.emphasis"),
						raw({ fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.1 }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The sentences under the title, at a reading measure.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the lead.
 */
DocsHub.Lead = function DocsHubLead(handle: Handle<DocsHub.LeadProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="docs-hub-lead"
				mix={mergeMix(
					[m(0), text("lg"), pretty(), fg("neutral"), raw({ maxInlineSize: "65ch" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The app's search field, at most 36rem wide.
 *
 * @param handle Runtime handle carrying the box's props.
 * @returns The render function producing the box.
 */
DocsHub.Search = function DocsHubSearch(handle: Handle<DocsHub.SearchProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-hub-search"
				mix={mergeMix([raw({ maxInlineSize: "36rem" })], mix)}
			/>
		);
	};
};

/**
 * The topic chips as a navigation landmark over a wrapping row, kept out of prose rules.
 *
 * @param handle Runtime handle carrying the landmark's props.
 * @returns The render function producing the landmark.
 */
DocsHub.Topics = function DocsHubTopics(handle: Handle<DocsHub.TopicsProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<nav {...rest} data-slot="docs-hub-topics">
				<ul
					data-slot="docs-hub-topic-list"
					data-not-typeset=""
					mix={[hstack({ gap: 2 }), flexWrap("wrap"), m(0), p(0), listStyle("none")]}
				>
					{children}
				</ul>
			</nav>
		);
	};
};

/**
 * One topic as a pill link that prefetches on intent.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the list item and its link.
 */
DocsHub.Topic = function DocsHubTopic(handle: Handle<DocsHub.TopicProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li>
				<a
					data-rmx-prefetch="intent"
					{...rest}
					data-slot="docs-hub-topic"
					mix={mergeMix(
						[
							hstack({ align: "center" }),
							raw({ minBlockSize: "2.25rem", paddingInline: "0.875rem", textDecoration: "none" }),
							rounded("full"),
							border({ color: "neutral.border", width: 1, style: "solid" }),
							bg("neutral.bg-tint"),
							text("sm"),
							fg("neutral.emphasis"),
							hover(border("brand.border")),
							when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
							motionSafe(raw({ transition: `border-color 150ms ${EASE_OUT}` })),
						],
						mix,
					)}
				/>
			</li>
		);
	};
};

/**
 * One block of cards, its heading over its list 1rem apart; `kind` decides how its list
 * and cards are drawn.
 *
 * @param handle Runtime handle carrying the section's props and providing the kind.
 * @returns The render function producing the block.
 */
DocsHub.Block = function DocsHubBlock(handle: Handle<DocsHub.BlockProps, DocsHub.BlockContext>) {
	return () => {
		let { kind, mix, ...rest } = handle.props;
		handle.context.set({ kind });
		return (
			<section
				{...rest}
				data-slot={`docs-hub-${kind}`}
				mix={mergeMix([vstack({ gap: 4, align: "stretch" })], mix)}
			/>
		);
	};
};

/**
 * The block's heading, one level under the title.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 */
DocsHub.BlockTitle = function DocsHubBlockTitle(handle: Handle<DocsHub.BlockTitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[deeper(resolveHeadingLevel(handle), 1)];
		return (
			<Tag
				{...rest}
				data-slot="docs-hub-block-title"
				mix={mergeMix(
					[m(0), text("lg"), weight("semibold"), balance(), fg("neutral.emphasis")],
					mix,
				)}
			/>
		);
	};
};

/**
 * The block's cards in a grid: 20rem columns for start cards and 15rem for the others,
 * a short row of start or section cards stretching across the width while a lone popular
 * picture keeps its card size. Prose rules stay off it inside `Typeset`.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
DocsHub.List = function DocsHubList(handle: Handle<DocsHub.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let kind = readKind(handle);
		return (
			<ul
				{...rest}
				data-slot={`docs-hub-${LIST_SLOT[kind]}-list`}
				data-not-typeset=""
				mix={mergeMix(
					[
						kind === "start"
							? fillGrid("20rem")
							: fillGrid("15rem", kind === "popular" ? "fill" : "fit"),
						m(0),
						p(0),
						listStyle("none"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The padding and fill each kind of card draws: start cards large and tinted, and as tall as
 * their words where they stack, section cards
 * padded, popular cards cropping their picture to the rounded corners.
 *
 * @param kind The block the card sits in.
 * @returns The card's extra mixins.
 */
function cardLook(kind: DocsHub.Kind) {
	if (kind === "start") {
		return [p(6), bg("neutral.bg-tint"), media(START_ROW, raw({ minBlockSize: "11rem" }))];
	}
	if (kind === "popular") return [raw({ overflow: "hidden" })];
	return [p(4)];
}

/**
 * One destination as a whole-card link that prefetches on intent: a large tinted card in a
 * start block, a smaller one in a sections block, a picture card in a popular block.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the list item and its link.
 */
DocsHub.Card = function DocsHubCard(handle: Handle<DocsHub.CardProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let kind = readKind(handle);
		let look = cardLook(kind);
		return (
			<li mix={[grid()]}>
				<a
					data-rmx-prefetch="intent"
					{...rest}
					data-slot={`docs-hub-${LIST_SLOT[kind]}-card`}
					mix={mergeMix([cardLink(), look], mix)}
				/>
			</li>
		);
	};
};

/**
 * The small muted line above a start card's title.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the line.
 */
DocsHub.CardEyebrow = function DocsHubCardEyebrow(handle: Handle<DocsHub.CardEyebrowProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-hub-card-eyebrow"
				mix={mergeMix([text("xs"), font("mono"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * The card's title: a heading two levels under the page title on start and section cards,
 * and the padded caption under the picture on a popular card.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 */
DocsHub.CardTitle = function DocsHubCardTitle(handle: Handle<DocsHub.CardTitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let kind = readKind(handle);
		if (kind === "popular") {
			return (
				<span
					{...(rest as TagProps<"span">)}
					data-slot="docs-hub-popular-title"
					mix={mergeMix(
						[p(4), text("sm"), weight("medium"), pretty(), fg("neutral.emphasis")],
						mix as TagProps<"span">["mix"],
					)}
				/>
			);
		}
		let Tag = TAG_BY_LEVEL[deeper(resolveHeadingLevel(handle), 2)];
		return (
			<Tag
				{...rest}
				data-slot={`docs-hub-${LIST_SLOT[kind]}-title`}
				mix={mergeMix(
					[
						m(0),
						text(kind === "start" ? "xl" : "base"),
						weight("semibold"),
						balance(),
						fg("neutral.emphasis"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The line on what the destination covers, larger on a start card.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the line.
 */
DocsHub.CardDescription = function DocsHubCardDescription(
	handle: Handle<DocsHub.CardDescriptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let start = readKind(handle) === "start";
		return (
			<span
				{...rest}
				data-slot="docs-hub-card-description"
				mix={mergeMix(
					[start ? [text("base"), leading("relaxed")] : text("sm"), pretty(), fg("neutral")],
					mix,
				)}
			/>
		);
	};
};

/**
 * The call closing a start card, pushed to its bottom edge with an arrow.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the call.
 */
DocsHub.CardCta = function DocsHubCardCta(handle: Handle<DocsHub.CardCtaProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-hub-start-cta"
				mix={mergeMix(
					[
						hstack({ gap: 1, align: "center" }),
						raw({ marginBlockStart: "auto", paddingBlockStart: "0.5rem" }),
						text("sm"),
						weight("medium"),
						fg("brand"),
					],
					mix,
				)}
			>
				{children}
				<ArrowRightIcon size={14} aria-hidden="true" mix={[mirrorInRtl()]} />
			</span>
		);
	};
};

/**
 * How many pages a section holds, pushed to the card's bottom edge.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the count.
 */
DocsHub.CardCount = function DocsHubCardCount(handle: Handle<DocsHub.CardCountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-hub-count"
				mix={mergeMix(
					[
						raw({ marginBlockStart: "auto", paddingBlockStart: "0.25rem" }),
						text("xs"),
						font("mono"),
						fg("neutral.muted"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A popular card's picture, cropped to 16:9 above a hairline.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the picture box.
 */
DocsHub.CardImage = function DocsHubCardImage(handle: Handle<DocsHub.CardImageProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-hub-popular-image"
				mix={mergeMix(
					[
						raw({
							display: "block",
							aspectRatio: "16 / 9",
							overflow: "hidden",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
						}),
						bg("neutral.bg-tint"),
					],
					mix,
				)}
			/>
		);
	};
};
