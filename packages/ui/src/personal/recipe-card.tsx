/**
 * A recipe written on a ruled index card: the title on the red head rule, the facts under it,
 * what to get out beside what to do, and the notes kept on the back of the card. The card
 * lays its parts out by its own width, so it reads in a column or across a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";

import type { HeadingLevel } from "../components/heading-scope.js";

import {
	readAmbientLevel,
	resolveHeadingLevel,
	TAG_BY_LEVEL,
} from "../components/heading-scope.js";

/** The container the card's parts lay themselves out against. */
const CONTAINER_NAME = "ui-recipe-card";

/** Card width from which ingredients and method sit side by side. */
const TWO_COLUMNS = "40rem";

/** Card width from which the notes take a column of their own. */
const THREE_COLUMNS = "60rem";

/** The height of the band above the head rule, which the title sits in. */
const HEAD = "var(--ui-recipe-card-head, 3.2rem)";

/** The height of one ruled line, which the lists are set to. */
const LINE = "var(--ui-recipe-card-line, 1.6rem)";

/** The accent that draws the head rule, the method's numbers and the labels. */
const ACCENT = "var(--ui-recipe-card-accent, var(--ui-color-danger-600, oklch(0.55 0.19 27)))";

/** The nested rules {@link partsLayout} hands to `raw`. */
type Styles = Parameters<typeof raw>[0];

/** Selects the card's ingredient list among its children, by the part marker the kit owns. */
const INGREDIENTS = "[data-recipe-card-part='ingredients']";

/** Selects the card's method among its children. */
const METHOD = "[data-recipe-card-part='method']";

/** Selects the card's notes among its children. */
const MARGIN = "[data-recipe-card-part='margin']";

/**
 * Prop types for {@link RecipeCard} and its compound parts.
 */
export namespace RecipeCard {
	/**
	 * The custom properties the card reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The card stock, pale in either scheme. */
		"--ui-recipe-card-bg"?: string;
		/** The card's text colour. */
		"--ui-recipe-card-fg"?: string;
		/** The colour of the head rule, the method's numbers and the labels. */
		"--ui-recipe-card-accent"?: string;
		/** The colour of the ruled lines. */
		"--ui-recipe-card-rule-color"?: string;
		/** The height of the band the title sits in, above the head rule. */
		"--ui-recipe-card-head"?: string;
		/** The height of one ruled line. */
		"--ui-recipe-card-line"?: string;
		/** The title's and section headings' typeface. */
		"--ui-recipe-card-title-font-family"?: string;
		/** The width of the amounts' column. */
		"--ui-recipe-card-amount-width"?: string;
		/** A note's slip of paper. */
		"--ui-recipe-card-note-bg"?: string;
		/** A note's typeface, such as a handwriting face. */
		"--ui-recipe-card-note-font-family"?: string;
	}

	/** Every native `<article>` attribute. */
	export interface Props extends TagProps<"article"> {}

	/** Every native heading attribute. */
	export interface TitleProps extends TagProps<"h1"> {}

	/** Every native `<dl>` attribute; each child `<div>` holds one `<dt>` and its `<dd>`. */
	export interface MetaProps extends TagProps<"dl"> {}

	/** Every native heading attribute. */
	export interface HeadingProps extends TagProps<"h2"> {}

	/** Every native `<ul>` attribute, plus the ingredients and how each is drawn. */
	export interface IngredientsProps<T> extends Omit<TagProps<"ul">, "children"> {
		items: readonly T[];
		/** Draws one ingredient as a {@link RecipeCard.Ingredient}, in order. */
		children: (item: T, index: number) => RemixNode;
	}

	/** Every native `<li>` attribute; a {@link RecipeCard.Amount} first, then the ingredient. */
	export interface IngredientProps extends TagProps<"li"> {}

	/** Every native `<span>` attribute. */
	export interface AmountProps extends TagProps<"span"> {}

	/** Every native `<ol>` attribute; each `<li>` is one step. */
	export interface MethodProps extends TagProps<"ol"> {}

	/** Every native `<aside>` attribute. */
	export interface MarginProps extends TagProps<"aside"> {}

	/** Every native `<div>` attribute. */
	export interface NoteProps extends TagProps<"div"> {}
}

/**
 * Renders the card as an `<article>` of ruled stock with a red head rule, and a size
 * container. Its parts flow in one column, then from 40rem the ingredients and method sit side
 * by side, each under the heading written just before it, and from 60rem the notes take a
 * third column.
 *
 * @param handle Runtime handle carrying the host `<article>`'s props.
 * @returns The render function producing the card.
 * @example
 * <RecipeCard>
 * 	<RecipeCard.Title>Leek and potato soup</RecipeCard.Title>
 * 	<RecipeCard.Heading>Get out</RecipeCard.Heading>
 * 	<RecipeCard.Ingredients items={ingredients}>
 * 		{(ingredient) => (
 * 			<RecipeCard.Ingredient>
 * 				<RecipeCard.Amount>{ingredient.amount}</RecipeCard.Amount> {ingredient.item}
 * 			</RecipeCard.Ingredient>
 * 		)}
 * 	</RecipeCard.Ingredients>
 * 	<RecipeCard.Heading>Then</RecipeCard.Heading>
 * 	<RecipeCard.Method><li>Sweat the leeks.</li></RecipeCard.Method>
 * </RecipeCard>
 */
export function RecipeCard(handle: Handle<RecipeCard.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let rule =
			"var(--ui-recipe-card-rule-color, color-mix(in oklch, var(--ui-color-brand-500, oklch(0.64 0.15 275)) 25%, transparent))";
		return (
			<article
				data-slot="recipe-card"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME),
						raw({ boxSizing: "border-box", inlineSize: "100%" }),
						raw({
							boxSizing: "border-box",
							padding: "0 clamp(1rem, 4%, 2.5rem) 1.5rem",
							backgroundColor:
								"var(--ui-recipe-card-bg, var(--ui-color-neutral-50, oklch(0.97 0.0 0)))",
							backgroundImage: `linear-gradient(to bottom, transparent calc(${HEAD} - 0.1rem), color-mix(in oklch, ${ACCENT} 70%, transparent) calc(${HEAD} - 0.1rem) ${HEAD}, transparent ${HEAD}), repeating-linear-gradient(to bottom, transparent 0 calc(${LINE} - 1px), ${rule} calc(${LINE} - 1px) ${LINE})`,
							backgroundPosition: `0 0, 0 ${HEAD}`,
							color: "var(--ui-recipe-card-fg, var(--ui-color-neutral-900, oklch(0.28 0 0)))",
							boxShadow:
								"0 1px 0 color-mix(in oklch, black 15%, transparent), 0 10px 22px -14px color-mix(in oklch, black 50%, transparent)",
						}),
					],
					mix,
				)}
			>
				<div data-slot="recipe-card-parts" mix={[partsLayout()]}>
					{children}
				</div>
			</article>
		);
	};
}

/**
 * The card's grid: one column, then ingredients and method in two columns, each with the
 * heading written just before it, then a third column the notes run down.
 */
function partsLayout() {
	let before = (part: string) => `& > :has(+ ${part})[data-recipe-card-part='heading']`;
	let twoColumns: Styles = {
		gridTemplateColumns: "minmax(0, 15rem) minmax(0, 1fr)",
		rowGap: "0.5rem",
	};
	twoColumns[`& > ${INGREDIENTS}, ${before(INGREDIENTS)}`] = { gridColumn: "1" };
	twoColumns[`& > ${METHOD}, ${before(METHOD)}`] = { gridColumn: "2" };
	twoColumns[`& > ${MARGIN}`] = { gridColumn: "1 / -1", marginBlockStart: "1.5rem" };
	return raw({
		display: "grid",
		gridAutoFlow: "row dense",
		gap: "1.25rem 2.5rem",
		alignContent: "start",
		"& > [data-recipe-card-part='title'], & > [data-recipe-card-part='meta']": {
			gridColumn: "1 / -1",
		},
		[`@container ${CONTAINER_NAME} (min-width: ${TWO_COLUMNS})`]: twoColumns,
		[`@container ${CONTAINER_NAME} (min-width: ${THREE_COLUMNS})`]: {
			gridTemplateColumns: "minmax(0, 14rem) minmax(0, 1fr) minmax(0, 16rem)",
			[`& > ${MARGIN}`]: { gridColumn: "3", gridRow: "span 2", marginBlockStart: "0" },
		},
	});
}

/**
 * The recipe's name, in the heading element matching the nearest ambient heading level, set
 * on the head rule across the card's full width.
 *
 * @param handle Runtime handle carrying the host heading element's props.
 * @returns The render function producing the title.
 * @example <RecipeCard.Title>Leek and potato soup</RecipeCard.Title>
 */
RecipeCard.Title = function RecipeCardTitle(handle: Handle<RecipeCard.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let level = resolveHeadingLevel(handle);
		let Tag = TAG_BY_LEVEL[level];
		return (
			<Tag
				data-slot="recipe-card-title"
				{...rest}
				data-recipe-card-part="title"
				data-heading-level={level}
				mix={mergeMix(
					[
						raw({
							boxSizing: "border-box",
							display: "flex",
							alignItems: "end",
							minBlockSize: HEAD,
							margin: 0,
							paddingBlockEnd: "0.45rem",
							fontFamily: "var(--ui-recipe-card-title-font-family, inherit)",
							fontSize: "1.375rem",
							lineHeight: 1.1,
							textWrap: "balance",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The facts a cook checks first (serves, hands-on time, total time) as a wrapping row of
 * `<dt>` labels in small capitals over their values.
 *
 * @param handle Runtime handle carrying the host `<dl>`'s props.
 * @returns The render function producing the facts.
 * @example
 * <RecipeCard.Meta>
 * 	<div><dt>Serves</dt><dd>4</dd></div>
 * 	<div><dt>Hands-on</dt><dd>20 min</dd></div>
 * </RecipeCard.Meta>
 */
RecipeCard.Meta = function RecipeCardMeta(handle: Handle<RecipeCard.MetaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dl
				data-slot="recipe-card-meta"
				{...rest}
				data-recipe-card-part="meta"
				mix={mergeMix(
					[
						raw({
							margin: 0,
							paddingBlockStart: "0.5rem",
							display: "flex",
							flexWrap: "wrap",
							gap: "0.5rem 2rem",
							lineHeight: LINE,
							"& dt": {
								fontSize: "0.6875rem",
								fontWeight: 600,
								letterSpacing: "0.14em",
								textTransform: "uppercase",
								lineHeight: 1.4,
								color: ACCENT,
							},
							"& dd": { margin: 0 },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A section's heading, such as "Get out" or "Then", one level below the title. Written just
 * before {@link RecipeCard.Ingredients} or {@link RecipeCard.Method}, it heads that column.
 *
 * @param handle Runtime handle carrying the host heading element's props.
 * @returns The render function producing the heading.
 * @example <RecipeCard.Heading>Get out</RecipeCard.Heading>
 */
RecipeCard.Heading = function RecipeCardHeading(handle: Handle<RecipeCard.HeadingProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let level = resolveHeadingLevel(
			handle,
			Math.min((readAmbientLevel(handle) ?? 1) + 1, 6) as HeadingLevel,
		);
		let Tag = TAG_BY_LEVEL[level];
		return (
			<Tag
				data-slot="recipe-card-heading"
				{...rest}
				data-recipe-card-part="heading"
				data-heading-level={level}
				mix={mergeMix(
					[
						raw({
							margin: 0,
							fontFamily: "var(--ui-recipe-card-title-font-family, inherit)",
							fontSize: "1.125rem",
							lineHeight: LINE,
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The ingredients as a `<ul>` on the ruling, each drawn by `children` as a
 * {@link RecipeCard.Ingredient}.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list.
 * @example
 * <RecipeCard.Ingredients items={ingredients}>
 * 	{(i) => <RecipeCard.Ingredient><RecipeCard.Amount>{i.amount}</RecipeCard.Amount> {i.item}</RecipeCard.Ingredient>}
 * </RecipeCard.Ingredients>
 */
RecipeCard.Ingredients = function RecipeCardIngredients<T>(
	handle: Handle<RecipeCard.IngredientsProps<T>>,
) {
	return () => {
		let { children, items, mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="recipe-card-ingredients"
				{...rest}
				data-recipe-card-part="ingredients"
				mix={mergeMix([raw({ listStyle: "none", margin: 0, padding: 0, lineHeight: LINE })], mix)}
			>
				{items.map((item, index) => children(item, index))}
			</ul>
		);
	};
};

/**
 * One ingredient as an `<li>`: its {@link RecipeCard.Amount} in a column of its own, the
 * ingredient beside it, so amounts line up down the card.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the ingredient.
 * @example <RecipeCard.Ingredient><RecipeCard.Amount>2</RecipeCard.Amount> leeks</RecipeCard.Ingredient>
 */
RecipeCard.Ingredient = function RecipeCardIngredient(handle: Handle<RecipeCard.IngredientProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="recipe-card-ingredient"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "var(--ui-recipe-card-amount-width, 5rem) minmax(0, 1fr)",
							columnGap: "0.75rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * How much of an ingredient, in bold tabular figures.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the amount.
 * @example <RecipeCard.Amount>200 g</RecipeCard.Amount>
 */
RecipeCard.Amount = function RecipeCardAmount(handle: Handle<RecipeCard.AmountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="recipe-card-amount"
				{...rest}
				mix={mergeMix([raw({ fontWeight: 600, fontVariantNumeric: "tabular-nums" })], mix)}
			/>
		);
	};
};

/**
 * The method as an `<ol>` on the ruling, each step numbered in the accent.
 *
 * @param handle Runtime handle carrying the host `<ol>`'s props.
 * @returns The render function producing the steps.
 * @example <RecipeCard.Method><li>Sweat the leeks in butter.</li></RecipeCard.Method>
 */
RecipeCard.Method = function RecipeCardMethod(handle: Handle<RecipeCard.MethodProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="recipe-card-method"
				{...rest}
				data-recipe-card-part="method"
				mix={mergeMix(
					[
						raw({
							margin: 0,
							paddingInlineStart: "1.4rem",
							listStyleType: "decimal",
							lineHeight: LINE,
							"& > li": { paddingInlineStart: "0.25rem" },
							"& > li::marker": { fontWeight: 700, color: ACCENT },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The notes kept on the back of the card, as an `<aside>`: below the method on a narrow card,
 * down a column of their own on a wide one. It holds a heading and {@link RecipeCard.Note}s.
 *
 * @param handle Runtime handle carrying the host `<aside>`'s props.
 * @returns The render function producing the notes.
 * @example
 * <RecipeCard.Margin aria-label="On the back of the card">
 * 	<RecipeCard.Note><time datetime="2025-12-02">2 Dec</time> More pepper.</RecipeCard.Note>
 * </RecipeCard.Margin>
 */
RecipeCard.Margin = function RecipeCardMargin(handle: Handle<RecipeCard.MarginProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<aside
				data-slot="recipe-card-margin"
				{...rest}
				data-recipe-card-part="margin"
				mix={mergeMix(
					[raw({ display: "flex", flexDirection: "column", alignItems: "stretch", gap: "1rem" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * One note as a slip of paper tucked against the card, every other one leaning the other way;
 * a `<time>` inside sits above the text in small capitals.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the note.
 * @example <RecipeCard.Note><time datetime="2025-12-02">2 Dec 2025</time><p>More pepper.</p></RecipeCard.Note>
 */
RecipeCard.Note = function RecipeCardNote(handle: Handle<RecipeCard.NoteProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="recipe-card-note"
				{...rest}
				mix={mergeMix(
					[
						raw({
							padding: "0.875rem 1rem",
							backgroundColor:
								"var(--ui-recipe-card-note-bg, var(--ui-color-warning-100, oklch(0.94 0.042 80)))",
							fontFamily: "var(--ui-recipe-card-note-font-family, inherit)",
							lineHeight: 1.4,
							rotate: "0.6deg",
							"&:nth-child(even of [data-slot='recipe-card-note'])": { rotate: "-0.8deg" },
							"& p": { margin: "0.3rem 0 0" },
							"& time": {
								display: "block",
								fontFamily: "var(--ui-font-sans, inherit)",
								fontSize: "0.625rem",
								fontWeight: 600,
								letterSpacing: "0.14em",
								textTransform: "uppercase",
								color: ACCENT,
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};
