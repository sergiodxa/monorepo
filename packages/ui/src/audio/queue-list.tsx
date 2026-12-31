/**
 * A music player's queue as headed lists of compact rows: "Now playing" with the track on,
 * then "Next up" in playing order. Each row is a cover, two lines and a length, with an
 * optional control that jumps to it, so a queue panel or a now-playing screen reads the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

import { Equalizer } from "./equalizer.js";
import { formatTrackTime } from "./utils/track-time.js";

/** Prop types for {@link QueueList} and its parts. */
export namespace QueueList {
	/** Every native heading attribute, plus the level that fits where the list sits. */
	export interface HeadingProps extends TagProps<"h3"> {
		/** @default 3 */
		level?: 2 | 3 | 4;
	}

	/** Every native `<li>` attribute, plus whether this is the track playing. */
	export interface ItemProps extends TagProps<"li"> {
		/** The track playing; its title takes the brand color and an {@link Equalizer}. */
		current?: boolean;
	}

	/** What a row shares with its parts. */
	export interface ItemContext {
		current: boolean;
	}

	/** Every native `<span>` attribute but `children`, plus the length to show. */
	export interface DurationProps extends Omit<TagProps<"span">, "children"> {
		/** Length in seconds. */
		seconds: number;
	}
}

/**
 * Renders one headed group of queued tracks: a {@link QueueList.Heading}, then a
 * {@link QueueList.Items} of rows or, when nothing is queued, a {@link QueueList.Empty} line.
 * A panel stacks a "Now playing" list with one row over a "Next up" list.
 *
 * @example
 * <QueueList>
 * 	<QueueList.Heading>Next up</QueueList.Heading>
 * 	<QueueList.Items>
 * 		<QueueList.Item>
 * 			<QueueList.Title>Low Tide</QueueList.Title>
 * 			<QueueList.Subtitle>Lumen Harbor</QueueList.Subtitle>
 * 			<QueueList.Duration seconds={187} />
 * 		</QueueList.Item>
 * 	</QueueList.Items>
 * </QueueList>
 */
export function QueueList(handle: Handle<TagProps<"section">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<section
				data-slot="queue-list"
				{...rest}
				mix={mergeMix([raw({ display: "grid", gap: "0.375rem", minInlineSize: "0" })], mix)}
			/>
		);
	};
}

/** The group's name, such as "Now playing" or "Next up", at the level the page outline needs. */
QueueList.Heading = function QueueListHeading(handle: Handle<QueueList.HeadingProps>) {
	return () => {
		let { level = 3, mix, ...rest } = handle.props;
		let Heading = `h${level}` as "h3";
		return (
			<Heading
				data-slot="queue-list-heading"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "0.9375rem",
							lineHeight: "1.375rem",
							fontWeight: "700",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The rows in playing order, as an ordered list a screen reader counts. */
QueueList.Items = function QueueListItems(handle: Handle<TagProps<"ol">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="queue-list-items"
				{...rest}
				mix={mergeMix(
					[raw({ display: "grid", margin: "0", padding: "0", listStyle: "none" })],
					mix,
				)}
			/>
		);
	};
};

/** The muted line a group shows in place of its rows, such as "Nothing queued". */
QueueList.Empty = function QueueListEmpty(handle: Handle<TagProps<"p">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="queue-list-empty"
				{...rest}
				mix={mergeMix(
					[raw({ margin: "0", fontSize: "0.875rem", color: "var(--ui-neutral-fg-muted)" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * One queued track: a {@link QueueList.Art} beside a {@link QueueList.Title} and
 * {@link QueueList.Subtitle}, then a {@link QueueList.Duration} and a {@link QueueList.Action}
 * at its end. Each part keeps its place whichever order it is written in, and a title with no
 * subtitle centres on the cover.
 */
QueueList.Item = function QueueListItem(
	handle: Handle<QueueList.ItemProps, QueueList.ItemContext>,
) {
	return () => {
		let { current = false, mix, ...rest } = handle.props;
		handle.context.set({ current });
		return (
			<li
				data-slot="queue-list-item"
				{...rest}
				aria-current={current ? "true" : undefined}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "grid",
							gridTemplateColumns: "auto minmax(0, 1fr)",
							gridAutoColumns: "auto",
							alignItems: "center",
							padding: "0.375rem",
							borderRadius: "var(--ui-radius-md, 0.375rem)",
							minInlineSize: "0",
							"&::before": { content: '""', gridColumn: "1", gridRow: "1 / span 2" },
							"& > [data-queue-list-part=art]": {
								gridColumn: "1",
								gridRow: "1 / span 2",
								marginInlineEnd: "0.75rem",
							},
							"& > [data-queue-list-part=title]": {
								gridColumn: "2",
								gridRow: "1",
								alignSelf: "end",
							},
							"& > [data-queue-list-part=subtitle]": {
								gridColumn: "2",
								gridRow: "2",
								alignSelf: "start",
							},
							"&:not(:has(> [data-queue-list-part=subtitle])) > [data-queue-list-part=title]": {
								gridRow: "1 / span 2",
								alignSelf: "center",
							},
							"& > :not([data-queue-list-part=art], [data-queue-list-part=title], [data-queue-list-part=subtitle])":
								{ gridRow: "1 / span 2", marginInlineStart: "0.75rem" },
							"& > [data-queue-list-part=action]": { marginInlineStart: "0" },
							"&:hover, &:focus-within": { backgroundColor: "var(--ui-neutral-bg-tint-hover)" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** A small square cover at the row's start. */
QueueList.Art = function QueueListArt(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="queue-list-art"
				{...rest}
				data-queue-list-part="art"
				mix={mergeMix(
					[
						raw({
							flex: "none",
							inlineSize: "2.5rem",
							blockSize: "2.5rem",
							overflow: "clip",
							borderRadius: "var(--ui-radius-sm, 0.25rem)",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							"& > *": { display: "block", inlineSize: "100%", blockSize: "100%" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The track's name on one truncating line. On the row playing it takes the brand color and
 * an {@link Equalizer} before the name.
 */
QueueList.Title = function QueueListTitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let row = handle.context.get(QueueList.Item) as QueueList.ItemContext | undefined;
		let current = row?.current ?? false;
		return (
			<span
				data-slot="queue-list-title"
				{...rest}
				data-queue-list-part="title"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.375rem",
							overflow: "hidden",
							whiteSpace: "nowrap",
							fontSize: "0.875rem",
							lineHeight: "1.25rem",
							fontWeight: "500",
							color: current ? "var(--ui-brand-fg)" : "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			>
				{current ? <Equalizer mix={[raw({ flex: "none", fontSize: "0.75rem" })]} /> : null}
				<span mix={[raw({ overflow: "hidden", textOverflow: "ellipsis" })]}>{children}</span>
			</span>
		);
	};
};

/** The artists on one muted, truncating line. */
QueueList.Subtitle = function QueueListSubtitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="queue-list-subtitle"
				{...rest}
				data-queue-list-part="subtitle"
				mix={mergeMix(
					[
						raw({
							overflow: "hidden",
							textOverflow: "ellipsis",
							whiteSpace: "nowrap",
							fontSize: "0.75rem",
							lineHeight: "1rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The track's length as minutes and seconds, in tabular figures. */
QueueList.Duration = function QueueListDuration(handle: Handle<QueueList.DurationProps>) {
	return () => {
		let { mix, seconds, ...rest } = handle.props;
		return (
			<span
				data-slot="queue-list-duration"
				{...rest}
				data-queue-list-part="duration"
				mix={mergeMix(
					[
						raw({
							flex: "none",
							fontSize: "0.75rem",
							fontVariantNumeric: "tabular-nums",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			>
				{formatTrackTime(seconds)}
			</span>
		);
	};
};

/**
 * Holds a button that covers the whole row and jumps to the track; the button's own
 * `aria-label` names it, and the row draws its hover wash around it.
 */
QueueList.Action = function QueueListAction(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="queue-list-action"
				{...rest}
				data-queue-list-part="action"
				mix={mergeMix(
					[
						raw({
							"& > *": {
								position: "absolute",
								inset: "0",
								margin: "0",
								padding: "0",
								border: "0",
								borderRadius: "inherit",
								background: "transparent",
								cursor: "pointer",
							},
							"& > :focus-visible": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "-2px",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};
