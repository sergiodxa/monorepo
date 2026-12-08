/**
 * The notes that link to the one being read, listed under it, so a reader can walk a garden
 * of notes backwards as well as forwards. The list owns its items, so it says it is empty in
 * the caller's words when nothing links here yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { focusVisible, hover } from "@sdxc/u/state";

import type { HeadingLevel } from "../components/heading-scope.js";

import { readAmbientLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

/** Heading level {@link Backlinks.Title} takes where no `HeadingScope` sets one. */
const DEFAULT_LEVEL: HeadingLevel = 2;

/** What a part reads when it renders outside a {@link Backlinks}, as in a test or a story. */
const DEFAULT_CONTEXT: Backlinks.Context = { count: 0, titleId: undefined };

/**
 * Prop types for {@link Backlinks} and its compound parts.
 */
export namespace Backlinks {
	/** What the list shares with its parts. */
	export interface Context {
		/** How many notes link here, which decides whether {@link Backlinks.Empty} shows. */
		count: number;
		/** The title's id, which names the section. */
		titleId: string | undefined;
	}

	/**
	 * The custom properties the list's parts read, set on the root through `mix` or `style`.
	 * Each one falls back to the default look, so a caller sets only what it changes.
	 */
	export interface CustomProperties {
		/** The title's text colour. */
		"--ui-backlinks-title-fg"?: string;
		/** The title's typeface. */
		"--ui-backlinks-title-font-family"?: string;
		/** The title's size. */
		"--ui-backlinks-title-font-size"?: string;
		/** The title's letter spacing. */
		"--ui-backlinks-title-letter-spacing"?: string;
		/** The title's text transform; `uppercase` by default. */
		"--ui-backlinks-title-text-transform"?: string;
		/** Space between the items. */
		"--ui-backlinks-gap"?: string;
		/** A link's text colour. */
		"--ui-backlinks-link-fg"?: string;
		/** A link's typeface. */
		"--ui-backlinks-link-font-family"?: string;
		/** A link's underline colour; the link's text colour at a third by default. */
		"--ui-backlinks-link-decoration-color"?: string;
		/** The excerpt's text colour. */
		"--ui-backlinks-excerpt-fg"?: string;
		/** The excerpt's size. */
		"--ui-backlinks-excerpt-font-size"?: string;
		/** The empty line's text colour. */
		"--ui-backlinks-empty-fg"?: string;
	}

	/**
	 * Every native `<section>` attribute, plus the linking notes and how to draw one. Its
	 * children are the {@link Backlinks.Title} and the {@link Backlinks.Empty} line.
	 *
	 * @template T The caller's note record.
	 */
	export interface Props<T> extends TagProps<"section"> {
		items: readonly T[];
		/** Draws one linking note as a {@link Backlinks.Item}, setting its `key`. */
		renderItem: (item: T, index: number) => RemixNode;
	}

	/** Every native heading attribute, plus its level. */
	export interface TitleProps extends TagProps<"h2"> {
		/** Defaults to the ambient `HeadingScope`, or 2 without one. */
		level?: HeadingLevel;
	}

	/** Every native `<li>` attribute; holds a {@link Backlinks.Link} and its excerpt. */
	export interface ItemProps extends TagProps<"li"> {}

	/** Every native `<a>` attribute, with the linking note's address. */
	export type LinkProps = TagProps<"a"> & { href: string };

	/** Every native `<p>` attribute; holds the sentence the link sits in. */
	export interface ExcerptProps extends TagProps<"p"> {}

	/** Every native `<p>` attribute; holds what the list says when nothing links here. */
	export interface EmptyProps extends TagProps<"p"> {}
}

/**
 * Renders a `<section>` named by its {@link Backlinks.Title}, then a list of every note in
 * `items`, each drawn by `renderItem`. With no items it draws no list, and its
 * {@link Backlinks.Empty} line shows instead.
 *
 * @template T The caller's note record.
 * @param handle Runtime handle carrying the section's props.
 * @returns The render function producing the section.
 * @example
 * <Backlinks
 * 	items={incoming}
 * 	renderItem={(note) => (
 * 		<Backlinks.Item key={note.slug}>
 * 			<Backlinks.Link href={`/garden/${note.slug}`}>{note.title}</Backlinks.Link>
 * 		</Backlinks.Item>
 * 	)}
 * >
 * 	<Backlinks.Title>Linked from</Backlinks.Title>
 * 	<Backlinks.Empty>Nothing links here yet.</Backlinks.Empty>
 * </Backlinks>
 */
export function Backlinks<T>(handle: Handle<Backlinks.Props<T>, Backlinks.Context>) {
	let titleId = `${handle.id}-title`;
	return () => {
		let { children, items, mix, renderItem, ...rest } = handle.props;
		handle.context.set({ count: items.length, titleId });
		return (
			<section
				aria-labelledby={rest["aria-label"] ? undefined : titleId}
				data-slot="backlinks"
				{...rest}
				mix={mergeMix(
					[raw({ display: "flex", flexDirection: "column", gap: "0.625rem", minInlineSize: "0" })],
					mix,
				)}
			>
				{children}
				{items.length === 0 ? null : (
					<ul
						data-slot="backlinks-list"
						mix={[
							raw({
								display: "flex",
								flexDirection: "column",
								gap: "var(--ui-backlinks-gap, 0.75rem)",
								listStyle: "none",
								margin: "0",
								padding: "0",
							}),
						]}
					>
						{items.map((item, index) => renderItem(item, index))}
					</ul>
				)}
			</section>
		);
	};
}

/** The list's shared values, or the defaults when a part renders alone. */
function readContext(handle: Handle<unknown, any>): Backlinks.Context {
	return (handle.context.get(Backlinks) as Backlinks.Context | undefined) ?? DEFAULT_CONTEXT;
}

/**
 * The section's heading, a small upper-case label at the ambient heading level, which names
 * the section for assistive technology.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <Backlinks.Title>Linked from</Backlinks.Title>
 */
Backlinks.Title = function BacklinksTitle(handle: Handle<Backlinks.TitleProps>) {
	return () => {
		let { level, mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[level ?? readAmbientLevel(handle) ?? DEFAULT_LEVEL];
		return (
			<Tag
				id={readContext(handle).titleId}
				data-slot="backlinks-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontFamily: "var(--ui-backlinks-title-font-family, inherit)",
							fontSize: "var(--ui-backlinks-title-font-size, 0.75rem)",
							fontWeight: "600",
							lineHeight: "1.4",
							letterSpacing: "var(--ui-backlinks-title-letter-spacing, 0.06em)",
							textTransform: "var(--ui-backlinks-title-text-transform, uppercase)",
							color: "var(--ui-backlinks-title-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One linking note: its link on the first line and an optional excerpt under it. Anything
 * written before the link, such as a `GrowthStage` glyph, leads the line.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the item.
 * @example
 * <Backlinks.Item>
 * 	<Backlinks.Link href="/garden/index-cards">Index cards</Backlinks.Link>
 * 	<Backlinks.Excerpt>…kept on index cards, one idea each…</Backlinks.Excerpt>
 * </Backlinks.Item>
 */
Backlinks.Item = function BacklinksItem(handle: Handle<Backlinks.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="backlinks-item"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "baseline",
							columnGap: "0.5rem",
							rowGap: "0.25rem",
							minInlineSize: "0",
							"& > [data-slot='growth-stage']": { alignSelf: "center" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The linking note's title as a link, underlined softly at rest so it reads as a path to
 * follow, and fully under the pointer.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the link.
 * @example <Backlinks.Link href="/garden/index-cards">Index cards</Backlinks.Link>
 */
Backlinks.Link = function BacklinksLink(handle: Handle<Backlinks.LinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="backlinks-link"
				{...rest}
				mix={mergeMix(
					[
						raw({
							flex: "1 1 0",
							minInlineSize: "0",
							fontFamily: "var(--ui-backlinks-link-font-family, inherit)",
							lineHeight: "1.4",
							color: "var(--ui-backlinks-link-fg, var(--ui-neutral-fg-emphasis))",
							textDecorationLine: "underline",
							textDecorationColor:
								"var(--ui-backlinks-link-decoration-color, color-mix(in oklch, currentColor 35%, transparent))",
							textUnderlineOffset: "0.2em",
							borderRadius: "2px",
						}),
						hover(raw({ textDecorationColor: "currentColor" })),
						focusVisible(
							raw({
								outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
								outlineOffset: "2px",
							}),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The sentence the link to this note sits in, muted under the link, so a reader sees why the
 * other note points here before following it.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the excerpt.
 * @example <Backlinks.Excerpt>…kept on index cards, one idea each…</Backlinks.Excerpt>
 */
Backlinks.Excerpt = function BacklinksExcerpt(handle: Handle<Backlinks.ExcerptProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="backlinks-excerpt"
				{...rest}
				mix={mergeMix(
					[
						raw({
							flexBasis: "100%",
							margin: "0",
							fontSize: "var(--ui-backlinks-excerpt-font-size, 0.875rem)",
							lineHeight: "1.5",
							color: "var(--ui-backlinks-excerpt-fg, var(--ui-neutral-fg-muted))",
							textWrap: "pretty",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What the section says while nothing links to the note, shown only when `items` is empty.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the line, or nothing while notes link here.
 * @example <Backlinks.Empty>Nothing links here yet. It is a quiet corner.</Backlinks.Empty>
 */
Backlinks.Empty = function BacklinksEmpty(handle: Handle<Backlinks.EmptyProps>) {
	return () => {
		if (readContext(handle).count > 0) return null;
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="backlinks-empty"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontStyle: "italic",
							lineHeight: "1.5",
							color: "var(--ui-backlinks-empty-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
