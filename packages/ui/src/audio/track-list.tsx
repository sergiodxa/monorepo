/**
 * The track table of an album, a playlist or an artist's top songs: a number that turns into a
 * play button under the pointer, the title with its artists, the album, when it was added and
 * its length. The playing row carries `aria-current="true"` and shows an {@link Equalizer}.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { ClockIcon, PlayIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";

import { Equalizer } from "./equalizer.js";
import { formatTrackTime } from "./utils/track-time.js";

/** The container the table's columns respond to, so it fits a side panel as well as a page. */
const CONTAINER = "ui-track-list";

/** Prop types for {@link TrackList} and its parts. */
export namespace TrackList {
	/** Which optional columns the table shows; a playlist shows both, an album neither. */
	export interface Columns {
		album?: boolean;
		added?: boolean;
	}

	/** The columns a heading can name, matching the row's cell parts. */
	export type Cell = "index" | "title" | "album" | "added" | "duration" | "trailing";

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
	}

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
		handle.context.set({ playingLabel });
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
					mix={mergeMix([tableStyles()], mix)}
				>
					<colgroup>
						<col data-col="index" />
						<col data-col="title" />
						{columns.album ? <col data-col="album" /> : null}
						{columns.added ? <col data-col="added" /> : null}
						<col data-col="duration" />
						<col data-col="trailing" />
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
		return (
			<td {...rest} data-cell="index">
				<span data-slot="track-list-marker">
					<span data-slot="track-list-index">{index}</span>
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
		"& tr:hover [data-slot=track-list-index], & tr:focus-within [data-slot=track-list-index], & tr:hover [data-slot=track-list-playing], & tr:focus-within [data-slot=track-list-playing]":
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
			"& tr:hover [data-slot=track-list-index], & tr:focus-within [data-slot=track-list-index]": {
				visibility: "visible",
			},
			"& tr:hover [data-slot=track-list-playing], & tr:focus-within [data-slot=track-list-playing]":
				{ visibility: "visible" },
			"& tr [data-track-list-part=play]:not(:focus-visible)": { opacity: "0" },
		},
	});
}
