/**
 * A music player's controls as one bar along the window's foot: what plays on the left, the
 * transport and the seek bar in the middle, volume and panel toggles on the right, with
 * {@link PlayerBar.Mini} as its phone form above a tab bar. The parts draw; a player drives them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

import { formatTrackTime } from "./utils/track-time.js";

/** Container the bar names, so its columns follow the bar's own width. */
const BAR_CONTAINER = "ui-player-bar";

/** Below this width the controls move under the track and the extras. */
const NARROW = `@container ${BAR_CONTAINER} (width < 40rem)`;

/** Prop types for {@link PlayerBar} and its parts. */
export namespace PlayerBar {
	/** Every native `<section>` attribute, plus the landmark's name. */
	export interface Props extends TagProps<"section"> {
		/** The landmark's name, such as "Player". */
		label: string;
		/** A {@link PlayerBar.Track}, {@link PlayerBar.Controls} and {@link PlayerBar.Extras}. */
		children?: RemixNode;
	}

	/** Every native `<button>` attribute, plus how the button reads. */
	export interface ButtonProps extends Omit<TagProps<"button">, "aria-label"> {
		/** The button's name; also its tooltip. */
		label: string;
		/** A toggle's state, read out and marked with a dot under the icon. */
		pressed?: boolean;
		/** The play and pause button: a filled circle, larger than the rest. */
		primary?: boolean;
		/** A 16–20px icon. */
		children: RemixNode;
	}

	/** Every native `<input>` attribute of a range, with its value required. */
	export interface RangeProps extends Omit<TagProps<"input">, "type" | "value" | "style" | "role"> {
		value: number;
		/** @default 100 */
		max?: number;
		"aria-label": string;
	}

	/** The seek bar's current time and length, with the slider's name. */
	export interface SeekProps extends Omit<RangeProps, "value" | "max"> {
		/** Seconds played. */
		current: number;
		/** Length in seconds; `0` while it is unknown. */
		duration: number;
	}

	/** Every native `<div>` attribute, plus how far the track has played. */
	export interface MiniProps extends TagProps<"div"> {
		/** The share played, from 0 to 1, drawn as a hairline along the foot. */
		progress: number;
	}
}

/**
 * Renders the bar as a {@link PlayerBar.Track}, the {@link PlayerBar.Controls} and the
 * {@link PlayerBar.Extras} in three columns, whichever order they are written in. In a box under
 * 40rem the controls take a second row; a phone usually shows a {@link PlayerBar.Mini}.
 *
 * @example
 * <PlayerBar label="Player">
 * 	<PlayerBar.Track><PlayerBar.Title>Low Tide</PlayerBar.Title></PlayerBar.Track>
 * 	<PlayerBar.Controls>{transport}<PlayerBar.Seek aria-label="Seek" current={0} duration={187} /></PlayerBar.Controls>
 * 	<PlayerBar.Extras>{toggles}</PlayerBar.Extras>
 * </PlayerBar>
 */
export function PlayerBar(handle: Handle<PlayerBar.Props>) {
	return () => {
		let { children, label, mix, ...rest } = handle.props;
		return (
			<section
				{...rest}
				aria-label={label}
				data-slot="player-bar"
				mix={mergeMix(
					[
						raw({
							container: `${BAR_CONTAINER} / inline-size`,
							minInlineSize: "0",
							paddingInline: "1rem",
							paddingBlock: "0.625rem",
							color: "var(--ui-neutral-fg)",
						}),
					],
					mix,
				)}
			>
				<div
					data-slot="player-bar-columns"
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns:
								"minmax(0, 1fr) minmax(min-content, 2fr) minmax(min-content, 1fr)",
							alignItems: "center",
							gap: "1rem",
							minInlineSize: "0",
							blockSize: "100%",
							"& > [data-player-bar-part=track]": { gridColumn: "1", gridRow: "1" },
							"& > [data-player-bar-part=controls]": { gridColumn: "2", gridRow: "1" },
							"& > [data-player-bar-part=extras]": { gridColumn: "3", gridRow: "1" },
							[NARROW]: {
								gridTemplateColumns: "minmax(0, 1fr) auto",
								rowGap: "0.5rem",
								"& > [data-player-bar-part=controls]": { gridColumn: "1 / -1", gridRow: "2" },
								"& > [data-player-bar-part=extras]": { gridColumn: "2" },
							},
						}),
					]}
				>
					{children}
				</div>
			</section>
		);
	};
}

/**
 * The cover, the title and subtitle stacked beside it, and anything else at the end, such as
 * a like button, shared by the bar's track and the mini player. Each part keeps its place
 * whichever order it is written in; a title with no subtitle centres on the cover.
 */
function trackGrid() {
	return raw({
		display: "grid",
		gridTemplateColumns: "auto minmax(0, 1fr)",
		gridAutoColumns: "auto",
		alignItems: "center",
		minInlineSize: "0",
		"&::before": { content: '""', gridColumn: "1", gridRow: "1 / span 2" },
		"& > [data-player-bar-part=art]": {
			gridColumn: "1",
			gridRow: "1 / span 2",
			marginInlineEnd: "var(--ui-player-bar-gap)",
		},
		"& > [data-player-bar-part=title]": { gridColumn: "2", gridRow: "1", alignSelf: "end" },
		"& > [data-player-bar-part=subtitle]": { gridColumn: "2", gridRow: "2", alignSelf: "start" },
		"&:not(:has(> [data-player-bar-part=subtitle])) > [data-player-bar-part=title]": {
			gridRow: "1 / span 2",
			alignSelf: "center",
		},
		"& > :not([data-player-bar-part=art], [data-player-bar-part=title], [data-player-bar-part=subtitle], [data-player-bar-part=expand], [data-player-bar-part=progress])":
			{
				gridRow: "1 / span 2",
				marginInlineStart: "var(--ui-player-bar-gap)",
			},
	});
}

/**
 * What plays: a {@link PlayerBar.Art}, a {@link PlayerBar.Title} and a
 * {@link PlayerBar.Subtitle}, each usually a link, with any other child, such as a like
 * button, at its end.
 */
PlayerBar.Track = function PlayerBarTrack(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="player-bar-track"
				{...rest}
				data-player-bar-part="track"
				mix={mergeMix(
					[
						raw({
							"--ui-player-bar-gap": "0.75rem",
							"--ui-player-bar-art-size": "3.5rem",
							"& a": { color: "inherit", textDecoration: "none" },
							"& a:hover": { textDecoration: "underline" },
							"& a:focus-visible": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "2px",
								borderRadius: "2px",
							},
						}),
						trackGrid(),
					],
					mix,
				)}
			/>
		);
	};
};

/** A square cover, its content filling it: 3.5rem in the bar, 2.5rem in the mini player. */
PlayerBar.Art = function PlayerBarArt(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="player-bar-art"
				{...rest}
				data-player-bar-part="art"
				mix={mergeMix(
					[
						raw({
							flex: "none",
							display: "block",
							inlineSize: "var(--ui-player-bar-art-size, 3.5rem)",
							blockSize: "var(--ui-player-bar-art-size, 3.5rem)",
							overflow: "clip",
							borderRadius: "var(--ui-radius-sm, 0.25rem)",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							boxShadow: "0 0 0 1px var(--ui-image-outline, rgb(0 0 0 / 0.08))",
							"& > *": {
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								objectFit: "cover",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The track's name on one truncating line, usually a link to its album. */
PlayerBar.Title = function PlayerBarTitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="player-bar-title"
				{...rest}
				data-player-bar-part="title"
				mix={mergeMix(
					[
						raw({
							overflow: "hidden",
							textOverflow: "ellipsis",
							whiteSpace: "nowrap",
							fontSize: "0.875rem",
							lineHeight: "1.25rem",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The artists on one muted, truncating line, usually links. */
PlayerBar.Subtitle = function PlayerBarSubtitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="player-bar-subtitle"
				{...rest}
				data-player-bar-part="subtitle"
				mix={mergeMix(
					[
						raw({
							overflow: "hidden",
							textOverflow: "ellipsis",
							whiteSpace: "nowrap",
							fontSize: "0.75rem",
							lineHeight: "var(--ui-player-bar-subtitle-leading, 1.125rem)",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The bar's middle column: the transport buttons in a row, then a {@link PlayerBar.Seek}. */
PlayerBar.Controls = function PlayerBarControls(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="player-bar-controls"
				{...rest}
				data-player-bar-part="controls"
				mix={mergeMix(
					[raw({ display: "grid", justifyItems: "center", gap: "0.25rem", minInlineSize: "0" })],
					mix,
				)}
			/>
		);
	};
};

/** The bar's end column: panel toggles and the volume, in a row against the end. */
PlayerBar.Extras = function PlayerBarExtras(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="player-bar-extras"
				{...rest}
				data-player-bar-part="extras"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							justifyContent: "flex-end",
							gap: "0.25rem",
							minInlineSize: "0",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One transport button. A toggle (`pressed`) reads its state and shows a dot under its icon in
 * the brand color; `primary` draws the play button as a filled circle.
 */
function PlayerBarButton(handle: Handle<PlayerBar.ButtonProps>) {
	return () => {
		let { children, label, mix, pressed, primary, type = "button", ...rest } = handle.props;
		return (
			<button
				{...rest}
				type={type}
				aria-label={label}
				title={label}
				aria-pressed={pressed}
				data-slot="player-bar-button"
				data-primary={primary ? "" : undefined}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "inline-grid",
							placeItems: "center",
							flex: "none",
							inlineSize: "2.25rem",
							blockSize: "2.25rem",
							padding: "0",
							border: "0",
							borderRadius: "999px",
							color: "var(--ui-neutral-fg-muted)",
							backgroundColor: "transparent",
							cursor: "pointer",
							transition: "color 120ms ease, background-color 120ms ease, scale 120ms ease",
							"&:hover": { color: "var(--ui-neutral-fg-emphasis)" },
							"&:active": { scale: "0.94" },
							"&:focus-visible": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "2px",
							},
							"&:disabled": { opacity: "0.4", cursor: "default" },
							"&[aria-pressed=true]": { color: "var(--ui-brand-fg)" },
							"&[aria-pressed=true]::after": {
								content: "''",
								position: "absolute",
								insetBlockEnd: "0.0625rem",
								insetInlineStart: "calc(50% - 0.125rem)",
								inlineSize: "0.25rem",
								blockSize: "0.25rem",
								borderRadius: "999px",
								backgroundColor: "currentColor",
							},
							"&[data-primary]": {
								inlineSize: "2.5rem",
								blockSize: "2.5rem",
								color: "var(--ui-neutral-bg, Canvas)",
								backgroundColor: "var(--ui-neutral-fg-emphasis)",
							},
							"&[data-primary]:hover": {
								color: "var(--ui-neutral-bg, Canvas)",
								scale: "1.05",
							},
							"@media (pointer: coarse)": {
								inlineSize: "var(--ui-target-size, 2.75rem)",
								blockSize: "var(--ui-target-size, 2.75rem)",
							},
						}),
					],
					mix,
				)}
			>
				{children}
			</button>
		);
	};
}

/**
 * A native range styled as a thin bar that thickens under the pointer, its played part filled.
 * The fill follows the `value` prop and, once script runs, the `--ui-range-fill` a player sets.
 */
function PlayerBarRange(handle: Handle<PlayerBar.RangeProps>) {
	return () => {
		let { max = 100, mix, value, ...rest } = handle.props;
		let share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
		return (
			<input
				{...rest}
				type="range"
				min={rest.min ?? 0}
				max={max}
				value={String(value)}
				data-slot="player-bar-range"
				style={{ "--ui-range-fill": `${(share * 100).toFixed(2)}%` }}
				mix={mergeMix([rangeStyles()], mix)}
			/>
		);
	};
}

/** The range's track, fill and thumb across engines, with a larger hit area than it draws. */
function rangeStyles() {
	let track =
		"linear-gradient(to var(--player-bar-range-end), var(--ui-player-bar-fill, var(--ui-neutral-fg-emphasis)) var(--ui-range-fill, 0%), var(--ui-player-bar-track, color-mix(in oklch, currentColor 22%, transparent)) var(--ui-range-fill, 0%))";
	return raw({
		"--player-bar-range-end": "right",
		"&:dir(rtl)": { "--player-bar-range-end": "left" },
		appearance: "none",
		display: "block",
		inlineSize: "100%",
		minInlineSize: "0",
		blockSize: "1rem",
		margin: "0",
		padding: "0",
		background: "transparent",
		cursor: "pointer",
		color: "var(--ui-neutral-fg-muted)",
		"&::-webkit-slider-runnable-track": {
			blockSize: "0.25rem",
			borderRadius: "999px",
			background: track,
		},
		"&::-moz-range-track": {
			blockSize: "0.25rem",
			borderRadius: "999px",
			background: track,
		},
		"&::-webkit-slider-thumb": {
			appearance: "none",
			inlineSize: "0.75rem",
			blockSize: "0.75rem",
			marginBlockStart: "-0.25rem",
			border: "0",
			borderRadius: "999px",
			backgroundColor: "var(--ui-neutral-fg-emphasis)",
			boxShadow: "0 1px 3px rgb(0 0 0 / 0.3)",
			opacity: "0",
			transition: "opacity 120ms ease",
		},
		"&::-moz-range-thumb": {
			inlineSize: "0.75rem",
			blockSize: "0.75rem",
			border: "0",
			borderRadius: "999px",
			backgroundColor: "var(--ui-neutral-fg-emphasis)",
			opacity: "0",
		},
		"&:hover, &:focus-visible": {
			"--ui-player-bar-fill": "var(--ui-brand-bg-solid)",
		},
		"&:hover::-webkit-slider-thumb, &:focus-visible::-webkit-slider-thumb": { opacity: "1" },
		"&:hover::-moz-range-thumb, &:focus-visible::-moz-range-thumb": { opacity: "1" },
		"&:focus-visible": {
			outline: "2px solid var(--ui-brand-ring)",
			outlineOffset: "2px",
			borderRadius: "999px",
		},
		"@media (pointer: coarse)": {
			blockSize: "1.75rem",
			"&::-webkit-slider-thumb": { opacity: "1" },
			"&::-moz-range-thumb": { opacity: "1" },
		},
	});
}

/** The seek bar: the time played, the slider and the track's length, in tabular figures. */
function PlayerBarSeek(handle: Handle<PlayerBar.SeekProps>) {
	return () => {
		let { current, duration, ...rest } = handle.props;
		let length = Number.isFinite(duration) && duration > 0 ? duration : 0;
		return (
			<div
				data-slot="player-bar-seek"
				mix={[
					raw({
						display: "grid",
						gridTemplateColumns: "2.75rem minmax(0, 1fr) 2.75rem",
						alignItems: "center",
						gap: "0.5rem",
						inlineSize: "100%",
						maxInlineSize: "40rem",
						fontSize: "0.6875rem",
						lineHeight: "1rem",
						fontVariantNumeric: "tabular-nums",
						color: "var(--ui-neutral-fg-muted)",
						"& > :first-child": { textAlign: "end" },
					}),
				]}
			>
				<span data-slot="player-bar-current">{formatTrackTime(current)}</span>
				<PlayerBarRange
					{...rest}
					value={Math.min(current, length)}
					max={length || 1}
					step="any"
					aria-valuetext={`${formatTrackTime(current)} / ${formatTrackTime(length)}`}
				/>
				<span data-slot="player-bar-duration">{formatTrackTime(length)}</span>
			</div>
		);
	};
}

/**
 * The phone's form: a card holding a {@link PlayerBar.Art}, a {@link PlayerBar.Title}, a
 * {@link PlayerBar.Subtitle} and {@link PlayerBar.Actions}, a hairline of progress along its
 * foot, and a {@link PlayerBar.Expand} under everything that opens the full player.
 */
PlayerBar.Mini = function PlayerBarMini(handle: Handle<PlayerBar.MiniProps>) {
	return () => {
		let { children, mix, progress, ...rest } = handle.props;
		let share = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
		return (
			<div
				data-slot="player-bar-mini"
				{...rest}
				mix={mergeMix(
					[
						raw({
							"--ui-player-bar-gap": "0.625rem",
							"--ui-player-bar-art-size": "2.5rem",
							"--ui-player-bar-subtitle-leading": "1rem",
							position: "relative",
							padding: "0.375rem",
							paddingInlineEnd: "0.25rem",
							overflow: "clip",
							borderRadius: "var(--ui-radius-lg, 0.625rem)",
							color: "var(--ui-neutral-fg)",
							backgroundColor:
								"var(--ui-player-bar-mini-bg, color-mix(in oklch, var(--ui-surface-raised, Canvas) 88%, var(--ui-brand-bg-solid)))",
							boxShadow: "0 8px 24px -8px rgb(0 0 0 / 0.35), 0 0 0 1px var(--ui-neutral-border)",
							"& > :not([data-player-bar-part=expand], [data-player-bar-part=progress])": {
								position: "relative",
								zIndex: "1",
								pointerEvents: "none",
							},
							"& > [data-player-bar-part=actions]": { pointerEvents: "auto" },
						}),
						trackGrid(),
					],
					mix,
				)}
			>
				{children}
				<span
					aria-hidden="true"
					data-slot="player-bar-mini-progress"
					data-player-bar-part="progress"
					mix={[
						raw({
							position: "absolute",
							insetInline: "0.625rem",
							insetBlockEnd: "0",
							blockSize: "2px",
							borderRadius: "999px",
							backgroundColor: "color-mix(in oklch, currentColor 18%, transparent)",
							"& > span": {
								display: "block",
								blockSize: "100%",
								borderRadius: "inherit",
								backgroundColor: "var(--ui-neutral-fg-emphasis)",
							},
						}),
					]}
				>
					<span style={{ inlineSize: `${(share * 100).toFixed(2)}%` }} />
				</span>
			</div>
		);
	};
};

/**
 * The button that opens the full player, covering the whole mini card under its other parts:
 * usually `commandfor` and `command="show-modal"` aimed at a `<dialog>`, named by `aria-label`.
 */
PlayerBar.Expand = function PlayerBarExpand(handle: Handle<TagProps<"button">>) {
	return () => {
		let { mix, type = "button", ...rest } = handle.props;
		return (
			<button
				data-slot="player-bar-mini-expand"
				{...rest}
				type={type}
				data-player-bar-part="expand"
				mix={mergeMix(
					[
						raw({
							position: "absolute",
							inset: "0",
							zIndex: "0",
							margin: "0",
							padding: "0",
							border: "0",
							background: "transparent",
							cursor: "pointer",
							borderRadius: "inherit",
							"&:focus-visible": {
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

/** Controls at the mini card's end that stay pressable over its expand button, such as play. */
PlayerBar.Actions = function PlayerBarActions(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="player-bar-mini-actions"
				{...rest}
				data-player-bar-part="actions"
				mix={mergeMix([raw({ display: "flex", alignItems: "center" })], mix)}
			/>
		);
	};
};

PlayerBar.Button = PlayerBarButton;
PlayerBar.Range = PlayerBarRange;
PlayerBar.Seek = PlayerBarSeek;
