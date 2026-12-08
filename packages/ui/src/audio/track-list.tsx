/**
 * The track table of an album, a playlist or an artist's top songs: a number that turns into a
 * play button under the pointer, the title with its artists, the album, when it was added, its
 * length and a margin note. Sides group the rows with their totals; the playing row shows an
 * {@link Equalizer}.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ClockIcon, PlayIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";

import { Equalizer } from "./equalizer.js";
import { formatTrackTime } from "./utils/track-time.js";

/** The container the table's columns respond to, so it fits a side panel as well as a page. */
const CONTAINER = "ui-track-list";

/**
 * The table width under which a table with notes sets each row as a grid, so every note moves
 * from its margin column to a line of its own under the track.
 */
const NOTE_WIDTH = "44rem";

/** Selects a row of a table with notes once the notes leave their column. */
const NOTE_ROW =
	"&[data-note] tr:is([data-track-list-part=row], [data-track-list-part=side-header])";

/** Prop types for {@link TrackList} and its parts. */
export namespace TrackList {
	/**
	 * Which optional columns the table shows; a playlist shows the album and date, an album
	 * neither, and an annotated record its notes, in a margin column after the trailing cell.
	 */
	export interface Columns {
		album?: boolean;
		added?: boolean;
		note?: boolean;
	}

	/** The columns a heading can name, matching the row's cell parts. */
	export type Cell = "index" | "title" | "album" | "added" | "duration" | "trailing" | "note";

	/**
	 * The custom properties the table's notes and sides read, set on the table through `mix`
	 * or `style`. Each one falls back to the default look.
	 */
	export interface CustomProperties {
		/** The note column's width while it fits beside the tracks; 40% by default. */
		"--ui-track-list-note-width"?: string;
		/** The note's text colour. */
		"--ui-track-list-note-fg"?: string;
		/** The note's typeface. */
		"--ui-track-list-note-font-family"?: string;
		/** The note's style; `italic` by default. */
		"--ui-track-list-note-font-style"?: string;
		/** The note's size. */
		"--ui-track-list-note-font-size"?: string;
		/** The colour of the rule down the note's leading edge. */
		"--ui-track-list-note-rule-color"?: string;
		/** The side heading's typeface. */
		"--ui-track-list-side-font-family"?: string;
		/** The side heading's size. */
		"--ui-track-list-side-font-size"?: string;
		/** The side heading's weight. */
		"--ui-track-list-side-font-weight"?: string;
		/** The side heading's text colour. */
		"--ui-track-list-side-fg"?: string;
		/** The colour of the rule under a side's heading. */
		"--ui-track-list-side-rule-color"?: string;
		/** The width of the rule under a side's heading; 2px by default. */
		"--ui-track-list-side-rule-width"?: string;
	}

	/** Every native `<table>` attribute, plus its optional columns and the playing mark's name. */
	export interface Props extends TagProps<"table"> {
		/** @default { album: false, added: false } */
		columns?: Columns;
		/** What a screen reader hears on the playing row's mark, such as "Now playing". */
		playingLabel?: string;
		/** A {@link TrackList.Header} and a {@link TrackList.Body}. */
		children?: RemixNode;
	}

	/** What a table shares with its rows. */
	export interface Context {
		playingLabel?: string;
		columns: Columns;
	}

	/** Every native `<tbody>` attribute, plus the side's name its rows' numbers carry. */
	export interface SideProps extends TagProps<"tbody"> {
		/** Prefixes each row's number, so the first track of side B reads `B1`. */
		side?: string;
	}

	/** What a side shares with its rows. */
	export interface SideContext {
		side?: string;
	}

	/** Every native `<tr>` attribute, plus the side's running time. */
	export interface SideHeaderProps extends TagProps<"tr"> {
		/** The side's length in seconds, shown in the duration column; left out, the cell stays empty. */
		seconds?: number;
		/** The side's name as it reads, such as "Side A". */
		children?: RemixNode;
	}

	/** Every native `<td>` attribute; holds the note's text. */
	export interface NoteProps extends TagProps<"td"> {}

	/** Every native `<th>` attribute, plus the column it heads. */
	export interface HeadingProps extends TagProps<"th"> {
		cell: Cell;
	}

	/** Every native `<td>` attribute, plus the track's place in the list. */
	export interface IndexProps extends TagProps<"td"> {
		/** The number shown in the cell until the pointer or focus reaches the row. */
		index: number;
	}

	/** Every native `<td>` attribute but `children`, plus the track's length. */
	export interface DurationProps extends Omit<TagProps<"td">, "children"> {
		/** Length in seconds. */
		seconds: number;
	}

	/** Every native `<tr>` attribute, plus whether this is the track playing. */
	export interface RowProps extends TagProps<"tr"> {
		/** Whether this row is the one playing, as the server knows it; a player keeps it current after. */
		current?: boolean;
	}

	/** Every native `<button>` attribute; `aria-label` names the track it plays. */
	export interface PlayButtonProps extends TagProps<"button"> {
		"aria-label": string;
	}
}

/**
 * Renders the table: a {@link TrackList.Header} of {@link TrackList.Heading} cells and a
 * {@link TrackList.Body} of {@link TrackList.Row}s. Its cells drop to number, title and length on
 * a narrow container, and the whole row plays its track when pressed outside its own links and controls.
 *
 * @example
 * <TrackList columns={{ album: true }} playingLabel="Now playing">
 * 	<TrackList.Header>
 * 		<TrackList.Heading cell="index">#</TrackList.Heading>
 * 		<TrackList.Heading cell="title">Title</TrackList.Heading>
 * 		<TrackList.Heading cell="album">Album</TrackList.Heading>
 * 		<TrackList.Heading cell="duration">Duration</TrackList.Heading>
 * 		<TrackList.Heading cell="trailing">Actions</TrackList.Heading>
 * 	</TrackList.Header>
 * 	<TrackList.Body>{rows}</TrackList.Body>
 * </TrackList>
 */
export function TrackList(handle: Handle<TrackList.Props, TrackList.Context>) {
	return () => {
		let { children, columns = {}, mix, playingLabel, ...rest } = handle.props;
		handle.context.set({ playingLabel, columns });
		return (
			<div
				data-slot="track-list-frame"
				mix={[raw({ containerType: "inline-size", containerName: CONTAINER, minInlineSize: "0" })]}
			>
				<table
					data-slot="track-list"
					{...rest}
					data-album={columns.album ? "" : undefined}
					data-added={columns.added ? "" : undefined}
					data-note={columns.note ? "" : undefined}
					mix={mergeMix([tableStyles()], mix)}
				>
					<colgroup>
						<col data-col="index" />
						<col data-col="title" />
						{columns.album ? <col data-col="album" /> : null}
						{columns.added ? <col data-col="added" /> : null}
						<col data-col="duration" />
						<col data-col="trailing" />
						{columns.note ? <col data-col="note" /> : null}
					</colgroup>
					{children}
				</table>
			</div>
		);
	};
}

/** The heading row; leave it out for a short list such as an artist's top five. */
TrackList.Header = function TrackListHeader(handle: Handle<TagProps<"tr">>) {
	return () => (
		<thead data-slot="track-list-header">
			<tr {...handle.props} />
		</thead>
	);
};

/**
 * One column heading. The duration heading shows a clock and the trailing one shows nothing,
 * each keeping its words for screen readers.
 */
TrackList.Heading = function TrackListHeading(handle: Handle<TrackList.HeadingProps>) {
	return () => {
		let { cell, children, ...rest } = handle.props;
		let hidden = cell === "duration" || cell === "trailing";
		return (
			<th scope="col" data-slot="track-list-heading-cell" {...rest} data-cell={cell}>
				{cell === "duration" ? <ClockIcon aria-hidden="true" size={16} /> : null}
				{hidden ? <span mix={[visuallyHidden()]}>{children}</span> : children}
			</th>
		);
	};
};

/** The rows in playing order. */
TrackList.Body = function TrackListBody(handle: Handle<TagProps<"tbody">>) {
	return () => <tbody data-slot="track-list-body" {...handle.props} />;
};

/**
 * One side of a record, in place of a {@link TrackList.Body}: a {@link TrackList.SideHeader}
 * then its rows, numbered from 1 again with the side's name before each number.
 *
 * @example
 * <TrackList.Side side="A">
 * 	<TrackList.SideHeader seconds={1214}>Side A</TrackList.SideHeader>
 * 	{rows}
 * </TrackList.Side>
 */
TrackList.Side = function TrackListSide(
	handle: Handle<TrackList.SideProps, TrackList.SideContext>,
) {
	return () => {
		let { side, ...rest } = handle.props;
		handle.context.set({ side });
		return <tbody data-slot="track-list-side" {...rest} data-track-list-part="side" />;
	};
};

/**
 * The heading row a side opens with: its name across the number and title columns, and its
 * running time in the duration column, so the totals line up with the tracks' lengths.
 */
TrackList.SideHeader = function TrackListSideHeader(handle: Handle<TrackList.SideHeaderProps>) {
	return () => {
		let { children, seconds, ...rest } = handle.props;
		let table = handle.context.get(TrackList) as TrackList.Context | undefined;
		let columns = table?.columns ?? {};
		let span = 2 + (columns.album ? 1 : 0) + (columns.added ? 1 : 0);
		return (
			<tr data-slot="track-list-side-header" {...rest} data-track-list-part="side-header">
				<th scope="rowgroup" colSpan={span} data-cell="side">
					{children}
				</th>
				<td data-cell="duration">{seconds === undefined ? null : formatTrackTime(seconds)}</td>
				<td data-cell="trailing" colSpan={columns.note ? 2 : 1} />
			</tr>
		);
	};
};

/**
 * One track: a {@link TrackList.Index}, a {@link TrackList.Main}, then the album, added,
 * duration and trailing cells, written to match the table's `columns`.
 */
TrackList.Row = function TrackListRow(handle: Handle<TrackList.RowProps>) {
	return () => {
		let { current, ...rest } = handle.props;
		return (
			<tr
				data-slot="track-list-row"
				{...rest}
				data-track-list-part="row"
				aria-current={current ? "true" : undefined}
			/>
		);
	};
};

/**
 * The number cell: the track's place, the playing mark on the current row, and the play
 * control written inside it, usually a {@link TrackList.PlayButton}, in a form when it posts.
 */
TrackList.Index = function TrackListIndex(handle: Handle<TrackList.IndexProps>) {
	return () => {
		let { children, index, ...rest } = handle.props;
		let table = handle.context.get(TrackList) as TrackList.Context | undefined;
		let side = handle.context.get(TrackList.Side) as TrackList.SideContext | undefined;
		return (
			<td {...rest} data-cell="index">
				<span data-slot="track-list-marker">
					<span data-slot="track-list-index">
						{side?.side}
						{index}
					</span>
					<span data-slot="track-list-playing">
						<Equalizer label={table?.playingLabel} />
					</span>
					{children}
				</span>
			</td>
		);
	};
};

/**
 * The title cell: a {@link TrackList.Art} beside a {@link TrackList.Title} and
 * {@link TrackList.Artists}, each in its place whichever order it is written in.
 */
TrackList.Main = function TrackListMain(handle: Handle<TagProps<"td">>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<td {...rest} data-cell="title">
				<span data-slot="track-list-heading">{children}</span>
			</td>
		);
	};
};

/** A small square cover beside the title, for a list that mixes albums. */
TrackList.Art = function TrackListArt(handle: Handle<TagProps<"span">>) {
	return () => <span data-slot="track-list-art" {...handle.props} data-track-list-part="art" />;
};

/** The track's name, in the brand color on the row playing. */
TrackList.Title = function TrackListTitle(handle: Handle<TagProps<"span">>) {
	return () => <span data-slot="track-list-title" {...handle.props} data-track-list-part="title" />;
};

/** The artists, usually links to their pages joined with commas, after an optional explicit badge. */
TrackList.Artists = function TrackListArtists(handle: Handle<TagProps<"span">>) {
	return () => (
		<span data-slot="track-list-artists" {...handle.props} data-track-list-part="artists" />
	);
};

/** The "E" badge an explicit track shows before its artists, written inside its artists line. */
TrackList.Explicit = function TrackListExplicit(handle: Handle<TagProps<"abbr">>) {
	return () => {
		let { children, title = "Explicit", ...rest } = handle.props;
		return (
			<abbr data-slot="track-list-explicit" title={title} {...rest} data-track-list-part="explicit">
				{children ?? "E"}
			</abbr>
		);
	};
};

/** The album cell, usually a link; written when the table's `columns.album` is on. */
TrackList.Album = function TrackListAlbum(handle: Handle<TagProps<"td">>) {
	return () => <td {...handle.props} data-cell="album" />;
};

/** When the track was added, such as "3 days ago"; written when `columns.added` is on. */
TrackList.Added = function TrackListAdded(handle: Handle<TagProps<"td">>) {
	return () => <td {...handle.props} data-cell="added" />;
};

/** The track's length as minutes and seconds. */
TrackList.Duration = function TrackListDuration(handle: Handle<TrackList.DurationProps>) {
	return () => {
		let { seconds, ...rest } = handle.props;
		return (
			<td {...rest} data-cell="duration">
				{formatTrackTime(seconds)}
			</td>
		);
	};
};

/** Controls at the row's end, such as a like button or a menu, kept pressable over the row. */
TrackList.Trailing = function TrackListTrailing(handle: Handle<TagProps<"td">>) {
	return () => <td {...handle.props} data-cell="trailing" />;
};

/**
 * A margin note on the track, written last in its row when the table's `columns.note` is on.
 * It sits in a column of its own while the table is wide, and on a line under the track,
 * from the title's edge to the row's end, once the table narrows.
 */
TrackList.Note = function TrackListNote(handle: Handle<TrackList.NoteProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<td data-slot="track-list-note" {...rest} data-cell="note">
				<div data-track-list-part="note">{children}</div>
			</td>
		);
	};
};

/**
 * The play control in a row's number cell. It shows under the pointer and on keyboard focus,
 * and its hit area covers the whole row, so a press anywhere on the row plays the track.
 */
TrackList.PlayButton = function TrackListPlayButton(handle: Handle<TrackList.PlayButtonProps>) {
	return () => {
		let { children, type = "submit", ...rest } = handle.props;
		return (
			<button data-slot="track-list-play" {...rest} type={type} data-track-list-part="play">
				{children ?? <PlayIcon aria-hidden="true" size={16} fill="currentColor" />}
			</button>
		);
	};
};

/** Selects a row with a play control, whose number gives way to the control under the pointer. */
const HAS_PLAY = "tr:has([data-track-list-part=play])";

/** The table's look: quiet rows, a hover wash, the number cell's three states and the narrow form. */
function tableStyles() {
	return raw({
		inlineSize: "100%",
		tableLayout: "fixed",
		borderCollapse: "separate",
		borderSpacing: "0",
		fontSize: "0.875rem",
		lineHeight: "1.25rem",
		color: "var(--ui-neutral-fg-muted)",
		fontVariantNumeric: "tabular-nums",
		"& col[data-col=index]": { inlineSize: "3rem" },
		"& col[data-col=album]": { inlineSize: "30%" },
		"& col[data-col=added]": { inlineSize: "8.5rem" },
		"& col[data-col=duration]": { inlineSize: "4.5rem" },
		"& col[data-col=trailing]": { inlineSize: "3rem" },
		"& th": {
			paddingBlock: "0.5rem",
			paddingInline: "0.5rem",
			textAlign: "start",
			fontSize: "0.75rem",
			fontWeight: "500",
			letterSpacing: "0.04em",
			textTransform: "uppercase",
			borderBlockEnd: "1px solid var(--ui-neutral-border)",
		},
		"& th[data-cell=index], & td[data-cell=index]": { textAlign: "center" },
		"& th[data-cell=duration], & td[data-cell=duration]": { textAlign: "end" },
		"& th[data-cell=duration] svg": { verticalAlign: "middle" },
		"& tbody::before": { content: "''", display: "block", blockSize: "0.5rem" },
		"& tr[data-track-list-part=row]": { position: "relative" },
		"& td": {
			paddingInline: "0.5rem",
			blockSize: "3.5rem",
			overflow: "hidden",
			textOverflow: "ellipsis",
			whiteSpace: "nowrap",
		},
		"& td:first-child": {
			borderStartStartRadius: "var(--ui-radius-md, 0.375rem)",
			borderEndStartRadius: "var(--ui-radius-md, 0.375rem)",
		},
		"& td:last-child": {
			borderStartEndRadius: "var(--ui-radius-md, 0.375rem)",
			borderEndEndRadius: "var(--ui-radius-md, 0.375rem)",
		},
		"& tr[data-track-list-part=row]:hover td, & tr[data-track-list-part=row]:focus-within td": {
			backgroundColor: "var(--ui-neutral-bg-tint-hover)",
		},
		"& td[data-cell=index]": {
			display: "table-cell",
			overflow: "visible",
			fontSize: "0.9375rem",
		},
		"& [data-slot=track-list-marker]": {
			display: "inline-grid",
			placeItems: "center",
			verticalAlign: "middle",
			inlineSize: "1.75rem",
			blockSize: "1.75rem",
		},
		"& [data-slot=track-list-marker] > *, & [data-track-list-part=play]": { gridArea: "1 / 1" },
		"& [data-slot=track-list-playing]": {
			display: "none",
			color: "var(--ui-brand-fg)",
			fontSize: "0.875rem",
		},
		"& [data-track-list-part=play]": {
			display: "inline-grid",
			placeItems: "center",
			inlineSize: "1.75rem",
			blockSize: "1.75rem",
			padding: "0",
			border: "0",
			borderRadius: "999px",
			color: "var(--ui-neutral-fg-emphasis)",
			backgroundColor: "transparent",
			cursor: "pointer",
			opacity: "0",
		},
		"& [data-track-list-part=play]::after": {
			content: "''",
			position: "absolute",
			inset: "0",
		},
		"& [data-track-list-part=play]:focus-visible": {
			opacity: "1",
			outline: "2px solid var(--ui-brand-ring)",
			outlineOffset: "1px",
		},
		"& tr:hover [data-track-list-part=play], & tr:focus-within [data-track-list-part=play]": {
			opacity: "1",
		},
		[`& ${HAS_PLAY}:is(:hover, :focus-within) :is([data-slot=track-list-index], [data-slot=track-list-playing])`]:
			{ visibility: "hidden" },
		"& tr[aria-current=true] [data-slot=track-list-index]": { display: "none" },
		"& tr[aria-current=true] [data-slot=track-list-playing]": { display: "inline-flex" },
		"& [data-slot=track-list-playing] > *": { fontSize: "0.875rem" },
		"& tr[aria-current=true] [data-track-list-part=title]": { color: "var(--ui-brand-fg)" },
		"& [data-slot=track-list-heading]": {
			display: "grid",
			gridTemplateColumns: "auto minmax(0, 1fr)",
			alignItems: "center",
			minInlineSize: "0",
		},
		"& [data-slot=track-list-heading] > [data-track-list-part=art]": {
			gridColumn: "1",
			gridRow: "1 / span 2",
			marginInlineEnd: "0.75rem",
		},
		"& [data-slot=track-list-heading] > :not([data-track-list-part=art])": { gridColumn: "2" },
		"& [data-slot=track-list-heading] > [data-track-list-part=title]": { gridRow: "1" },
		"& [data-slot=track-list-heading] > [data-track-list-part=artists]": { gridRow: "2" },
		"& [data-slot=track-list-heading]:not(:has(> [data-track-list-part=artists])) > [data-track-list-part=title]":
			{ gridRow: "1 / span 2" },
		"& [data-track-list-part=art]": {
			flex: "none",
			display: "block",
			inlineSize: "2.5rem",
			blockSize: "2.5rem",
			overflow: "clip",
			borderRadius: "var(--ui-radius-sm, 0.25rem)",
			backgroundColor: "var(--ui-neutral-bg-tint)",
		},
		"& [data-track-list-part=art] > *": {
			display: "block",
			inlineSize: "100%",
			blockSize: "100%",
			objectFit: "cover",
		},
		"& [data-track-list-part=title]": {
			overflow: "hidden",
			textOverflow: "ellipsis",
			fontSize: "0.9375rem",
			lineHeight: "1.375rem",
			fontWeight: "500",
			color: "var(--ui-neutral-fg-emphasis)",
		},
		"& [data-track-list-part=artists]": {
			overflow: "hidden",
			textOverflow: "ellipsis",
			fontSize: "0.8125rem",
		},
		"& [data-track-list-part=explicit]": {
			display: "inline-grid",
			placeItems: "center",
			marginInlineEnd: "0.375rem",
			inlineSize: "1rem",
			blockSize: "1rem",
			borderRadius: "0.1875rem",
			fontSize: "0.625rem",
			fontWeight: "700",
			lineHeight: "1",
			textDecoration: "none",
			verticalAlign: "0.0625rem",
			color: "var(--ui-neutral-bg-solid, Canvas)",
			backgroundColor: "var(--ui-neutral-fg-muted)",
		},
		"& td a": {
			position: "relative",
			zIndex: "1",
			color: "inherit",
			textDecoration: "none",
		},
		"& td a:hover": { color: "var(--ui-neutral-fg-emphasis)", textDecoration: "underline" },
		"& td a:focus-visible": {
			outline: "2px solid var(--ui-brand-ring)",
			outlineOffset: "2px",
			borderRadius: "2px",
		},
		"& td[data-cell=trailing]": { textAlign: "end" },
		"& col[data-col=note]": { inlineSize: "var(--ui-track-list-note-width, 40%)" },
		"& td[data-cell=note]": {
			blockSize: "auto",
			paddingBlock: "0.5rem",
			whiteSpace: "normal",
			overflow: "visible",
		},
		"& [data-track-list-part=note]": {
			paddingInlineStart: "0.75rem",
			borderInlineStart:
				"2px solid var(--ui-track-list-note-rule-color, var(--ui-brand-border-strong, var(--ui-brand-fg)))",
			fontFamily: "var(--ui-track-list-note-font-family, var(--ui-font-serif, inherit))",
			fontStyle: "var(--ui-track-list-note-font-style, italic)",
			fontSize: "var(--ui-track-list-note-font-size, 0.9375rem)",
			lineHeight: "1.4",
			color: "var(--ui-track-list-note-fg, var(--ui-neutral-fg))",
			textWrap: "pretty",
		},
		"& [data-track-list-part=side] + [data-track-list-part=side]::before": { blockSize: "1.5rem" },
		"& tr[data-track-list-part=side-header] > *": {
			blockSize: "auto",
			borderRadius: "0",
			paddingBlock: "0.25rem 0.5rem",
			verticalAlign: "baseline",
			borderBlockEnd:
				"var(--ui-track-list-side-rule-width, 2px) solid var(--ui-track-list-side-rule-color, var(--ui-neutral-fg-emphasis))",
		},
		"& th[data-cell=side]": {
			textAlign: "start",
			textTransform: "none",
			letterSpacing: "normal",
			fontFamily: "var(--ui-track-list-side-font-family, inherit)",
			fontSize: "var(--ui-track-list-side-font-size, 1.25rem)",
			fontWeight: "var(--ui-track-list-side-font-weight, 650)",
			lineHeight: "1.2",
			color: "var(--ui-track-list-side-fg, var(--ui-neutral-fg-emphasis))",
		},
		"& td[data-cell=trailing] :is(a, button, input, select)": { position: "relative", zIndex: "1" },
		[`@container ${CONTAINER} (max-width: 52rem)`]: {
			"& col[data-col=added], & [data-cell=added]": { display: "none" },
		},
		[`@container ${CONTAINER} (max-width: 36rem)`]: {
			"& thead": { display: "none" },
			"& col[data-col=album], & [data-cell=album]": { display: "none" },
			"& col[data-col=index]": { inlineSize: "2.25rem" },
			"& col[data-col=duration]": { inlineSize: "3.25rem" },
			"& col[data-col=trailing]": { inlineSize: "2.75rem" },
			"& td": { paddingInline: "0.25rem" },
			[`& ${HAS_PLAY}:is(:hover, :focus-within) :is([data-slot=track-list-index], [data-slot=track-list-playing])`]:
				{ visibility: "visible" },
			"& tr [data-track-list-part=play]:not(:focus-visible)": { opacity: "0" },
		},
		[`@container ${CONTAINER} (max-width: ${NOTE_WIDTH})`]: {
			"&[data-note], &[data-note] > tbody": { display: "block" },
			"&[data-note] > :is(colgroup, thead)": { display: "none" },
			"&[data-note] > tbody::before": { display: "none" },
			"&[data-note] > [data-track-list-part=side] + [data-track-list-part=side]": {
				marginBlockStart: "1.5rem",
			},
			[NOTE_ROW]: {
				display: "grid",
				gridTemplateColumns: "2.25rem minmax(0, 1fr) auto auto",
				alignItems: "center",
				borderRadius: "var(--ui-radius-md, 0.375rem)",
			},
			[`${NOTE_ROW} > *`]: { gridRow: "1" },
			[`${NOTE_ROW}:is(:hover, :focus-within) > *`]: { backgroundColor: "transparent" },
			[`${NOTE_ROW} > :is([data-cell=album], [data-cell=added])`]: { display: "none" },
			"&[data-note] [data-cell=index]": { gridColumn: "1" },
			"&[data-note] :is([data-cell=title], [data-cell=side])": { gridColumn: "2" },
			"&[data-note] [data-cell=duration]": { gridColumn: "3", paddingInline: "0.5rem" },
			"&[data-note] [data-cell=trailing]": { gridColumn: "4" },
			"&[data-note] tr[data-track-list-part=row] > td:not([data-cell=note])": {
				blockSize: "auto",
				paddingBlock: "0.75rem",
			},
			"&[data-note] tr[data-track-list-part=side-header]": { alignItems: "end" },
			"&[data-note] tr[data-track-list-part=side-header] > th": {
				gridColumn: "1 / 3",
				display: "block",
			},
			[`${NOTE_ROW} > td[data-cell=note]`]: {
				gridColumn: "2 / -1",
				gridRow: "2",
				paddingBlock: "0 0.875rem",
			},
			"&[data-note] tr[data-track-list-part=row]:is(:hover, :focus-within)": {
				backgroundColor: "var(--ui-neutral-bg-tint-hover)",
			},
		},
	});
}
