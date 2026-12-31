/**
 * A record collection as it stands on the shelf, spine out: each record a link standing at its
 * format's height in its own colours, its title running up the spine, rising out of the row
 * under the pointer or focus. It browses a collection the way a visitor scans a real shelf.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw, vars } from "@sdxc/u/general";

/** Prop types for {@link RecordShelf} and its parts. */
export namespace RecordShelf {
	/** How tall a spine stands: a full LP, a 7" single, or a cassette lying on its edge. */
	export type Height = "lp" | "single" | "cassette";

	/** How wide a spine is, so a row of records reads as different objects. */
	export type Thickness = "thin" | "medium" | "thick";

	/**
	 * The custom properties the shelf and its spines read, set on the shelf through `mix` or
	 * `style`. Each one falls back to the default look.
	 */
	export interface CustomProperties {
		/** The height of the shelf's row; an LP spine fills it. */
		"--ui-record-shelf-height"?: string;
		/** The colour of the board the spines stand on. */
		"--ui-record-shelf-board-color"?: string;
		/** The board's thickness; 14px by default. */
		"--ui-record-shelf-board-width"?: string;
		/** The gap between spines. */
		"--ui-record-shelf-gap"?: string;
		/** How far a spine rises under the pointer or focus. */
		"--ui-record-shelf-rise"?: string;
		/** The colour of the bookend leaning at the row's end. */
		"--ui-record-shelf-bookend-color"?: string;
		/** The title's typeface. */
		"--ui-record-shelf-title-font-family"?: string;
		/** The title's weight. */
		"--ui-record-shelf-title-font-weight"?: string;
		/** The artist's typeface. */
		"--ui-record-shelf-artist-font-family"?: string;
		/** The focus ring's colour. */
		"--ui-record-shelf-ring-color"?: string;
	}

	/** Every native `<nav>` attribute, plus the records and how to draw each one's spine. */
	export interface Props<T> extends Omit<TagProps<"nav">, "children"> {
		/** The records in shelf order. */
		items: readonly T[];
		/** Draws one record as a {@link RecordShelf.Spine}. */
		children: (item: T, index: number) => RemixNode;
	}

	/** Every native `<a>` attribute, plus the record's format and colours. */
	export type SpineProps = TagProps<"a"> & SpineOptions;

	/** The record's format and the colours its spine is printed in. */
	export interface SpineOptions {
		/** @default "lp" */
		height?: Height;
		/** @default "medium" */
		thickness?: Thickness;
		/** The spine's paper colour. */
		color?: string;
		/** The lettering's colour. */
		ink?: string;
		/** The stripe down the spine's edge. */
		accent?: string;
	}
}

/** How tall each format's spine stands, as a share of the row. */
const HEIGHTS: Record<RecordShelf.Height, string> = {
	lp: "100%",
	single: "58%",
	cassette: "36%",
};

/** How wide each thickness is. */
const THICKNESSES: Record<RecordShelf.Thickness, string> = {
	thin: "2.25rem",
	medium: "2.75rem",
	thick: "3.25rem",
};

/**
 * Renders the shelf as a `<nav>` holding a list of spines, ending in a leaning bookend. The row
 * scrolls sideways once the records outgrow it, so every spine stays reachable on a phone; name
 * the shelf with `aria-label`.
 *
 * @example
 * <RecordShelf items={records} aria-label="The record shelf">
 * 	{(record) => (
 * 		<RecordShelf.Spine key={record.slug} href={record.href} height="single" color="#f4e7c8">
 * 			<RecordShelf.Title>{record.title}</RecordShelf.Title>
 * 			<RecordShelf.Artist>{record.artist}</RecordShelf.Artist>
 * 		</RecordShelf.Spine>
 * 	)}
 * </RecordShelf>
 */
export function RecordShelf<T>(handle: Handle<RecordShelf.Props<T>>) {
	return () => {
		let { children, items, mix, ...rest } = handle.props;
		return (
			<nav data-slot="record-shelf" {...rest} mix={mergeMix([shelfStyles()], mix)}>
				<ul data-slot="record-shelf-row">
					{items.map((item, index) => (
						<li data-slot="record-shelf-item">{children(item, index)}</li>
					))}
					<li aria-hidden="true" data-slot="record-shelf-bookend" />
				</ul>
			</nav>
		);
	};
}

/**
 * One record's spine: a link standing at its format's height, printed in its own colours with
 * a stripe down one edge, holding a {@link RecordShelf.Title} and a {@link RecordShelf.Artist}
 * that read bottom to top, as spines do.
 */
RecordShelf.Spine = function RecordShelfSpine(handle: Handle<RecordShelf.SpineProps>) {
	return () => {
		let { accent, color, height = "lp", ink, mix, thickness = "medium", ...rest } = handle.props;
		let colors: Record<string, string> = {
			"ui-record-shelf-spine-height": HEIGHTS[height],
			"ui-record-shelf-spine-width": THICKNESSES[thickness],
		};
		if (color !== undefined) colors["ui-record-shelf-spine-bg"] = color;
		if (ink !== undefined) colors["ui-record-shelf-spine-fg"] = ink;
		if (accent !== undefined) colors["ui-record-shelf-spine-accent"] = accent;
		return (
			<a
				data-slot="record-shelf-spine"
				{...rest}
				data-height={height}
				data-record-shelf-part="spine"
				mix={mergeMix([vars(colors)], mix)}
			/>
		);
	};
};

/** The record's title, running up the spine. */
RecordShelf.Title = function RecordShelfTitle(handle: Handle<TagProps<"span">>) {
	return () => (
		<span data-slot="record-shelf-title" {...handle.props} data-record-shelf-part="title" />
	);
};

/** The artist, in small capitals at the spine's other end. */
RecordShelf.Artist = function RecordShelfArtist(handle: Handle<TagProps<"span">>) {
	return () => (
		<span data-slot="record-shelf-artist" {...handle.props} data-record-shelf-part="artist" />
	);
};

/** The shelf's look: the board, the row of spines standing on it, the rise, and the bookend. */
function shelfStyles() {
	return raw({
		"& > ul": {
			listStyle: "none",
			margin: "0",
			padding: "1.5rem 1rem 0",
			display: "flex",
			alignItems: "flex-end",
			gap: "var(--ui-record-shelf-gap, 3px)",
			blockSize: "var(--ui-record-shelf-height, clamp(14rem, 34vw, 22rem))",
			borderBlockEnd:
				"var(--ui-record-shelf-board-width, 14px) solid var(--ui-record-shelf-board-color, var(--ui-neutral-fg-emphasis))",
			overflowX: "auto",
			overflowY: "hidden",
			scrollbarWidth: "thin",
		},
		"& [data-slot=record-shelf-item]": {
			display: "flex",
			alignItems: "flex-end",
			flex: "none",
			blockSize: "100%",
		},
		"& [data-record-shelf-part=spine]": {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "0.75rem",
			boxSizing: "border-box",
			height: "var(--ui-record-shelf-spine-height, 100%)",
			width: "var(--ui-record-shelf-spine-width, 2.75rem)",
			writingMode: "vertical-rl",
			rotate: "180deg",
			padding: "0.75rem 0",
			overflow: "hidden",
			color: "var(--ui-record-shelf-spine-fg, var(--ui-neutral-fg-emphasis))",
			backgroundColor: "var(--ui-record-shelf-spine-bg, var(--ui-neutral-bg-tint))",
			borderInline: "1px solid rgb(0 0 0 / 0.25)",
			boxShadow:
				"inset 0 0 0 1px rgb(255 255 255 / 0.2), inset -5px 0 0 var(--ui-record-shelf-spine-accent, var(--ui-brand-bg-solid))",
			textDecoration: "none",
		},
		"& [data-record-shelf-part=spine]:is(:hover, :focus-visible)": {
			translate: "0 calc(-1 * var(--ui-record-shelf-rise, 0.75rem))",
		},
		"& [data-record-shelf-part=spine]:focus-visible": {
			outline: "3px solid var(--ui-record-shelf-ring-color, var(--ui-brand-ring))",
			outlineOffset: "-3px",
		},
		"@media (prefers-reduced-motion: no-preference)": {
			"& [data-record-shelf-part=spine]": {
				transition: "translate 220ms cubic-bezier(0.3, 0.7, 0.4, 1)",
			},
		},
		"& [data-record-shelf-part=title]": {
			flex: "0 1 auto",
			minInlineSize: "0",
			overflow: "hidden",
			textOverflow: "ellipsis",
			whiteSpace: "nowrap",
			fontFamily: "var(--ui-record-shelf-title-font-family, inherit)",
			fontWeight: "var(--ui-record-shelf-title-font-weight, 800)",
			fontSize: "0.875rem",
			letterSpacing: "-0.01em",
		},
		"& [data-record-shelf-part=artist]": {
			flex: "0 1000 auto",
			minInlineSize: "0",
			overflow: "hidden",
			textOverflow: "ellipsis",
			whiteSpace: "nowrap",
			fontFamily: "var(--ui-record-shelf-artist-font-family, var(--ui-font-mono, monospace))",
			fontSize: "0.5625rem",
			letterSpacing: "0.06em",
			textTransform: "uppercase",
		},
		"& [data-slot=record-shelf-bookend]": {
			flex: "none",
			blockSize: "64%",
			inlineSize: "1.5rem",
			/** How far the top leans at 9 degrees over 64% of the shelf, so it rests on the last spine. */
			marginInlineStart:
				"calc(var(--ui-record-shelf-height, clamp(14rem, 34vw, 22rem)) * 0.64 * 0.1564)",
			rotate: "-9deg",
			transformOrigin: "bottom left",
			"&:dir(rtl)": { rotate: "9deg", transformOrigin: "bottom right" },
			backgroundColor: "var(--ui-record-shelf-bookend-color, var(--ui-neutral-fg-emphasis))",
		},
	});
}
