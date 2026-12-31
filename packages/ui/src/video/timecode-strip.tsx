/**
 * A runtime drawn as a strip, sprocketed film or a plain tape, with a numbered mark at every
 * annotated moment, each mark a link to its note. It suits a film's notes, a podcast's show
 * notes or a recording's timestamps, and reads as a list of times to a screen reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";

import { formatVideoTime, isoDuration } from "./utils/timeline.js";

/** Prop types for {@link TimecodeStrip} and its parts. */
export namespace TimecodeStrip {
	/** `film` draws sprocket holes along both edges; `plain` draws a quiet track. */
	export type Variant = "film" | "plain";

	/**
	 * The custom properties the strip reads, set on it through `mix` or `style`. Each one falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** The strip's colour. */
		"--ui-timecode-strip-bg"?: string;
		/** The sprocket holes' colour on a `film` strip. */
		"--ui-timecode-strip-sprocket"?: string;
		/** The strip's height; 3.25rem by default. */
		"--ui-timecode-strip-height"?: string;
		/** A mark's tick and number colour. */
		"--ui-timecode-strip-mark"?: string;
		/** The marks' and readings' typeface. */
		"--ui-timecode-strip-font-family"?: string;
		/** The start and end readings' colour. */
		"--ui-timecode-strip-muted"?: string;
		/** The focus ring's colour on a mark. */
		"--ui-timecode-strip-ring-color"?: string;
	}

	/** Every native `<div>` attribute, plus the runtime the marks fall within. */
	export interface Props extends TagProps<"div"> {
		/** The runtime in seconds; the strip's end reading. */
		duration: number;
		/** @default "film" */
		variant?: Variant;
		/** The {@link TimecodeStrip.Mark}s, in any order. */
		children?: RemixNode;
	}

	/** What the strip shares with its marks. */
	export interface Context {
		duration: number;
	}

	/** Every native `<a>` attribute, plus the moment the mark stands at. */
	export type MarkProps = TagProps<"a"> & MarkOptions;

	/** The moment a mark stands at and its visible label. */
	export interface MarkOptions {
		/** Seconds into the runtime. */
		at: number;
		/** The mark's visible label, usually its number. */
		children?: RemixNode;
	}
}

/**
 * Renders the strip as a group holding a list of marks over the runtime, with the start and
 * end readings under it. Name it with `aria-label`; each mark carries its time for a screen
 * reader, so the list reads as "1, 0:12:40".
 *
 * @example
 * <TimecodeStrip duration={6720} aria-label="Moments to catch">
 * 	<TimecodeStrip.Mark at={760} href="#moment-1">1</TimecodeStrip.Mark>
 * 	<TimecodeStrip.Mark at={3125} href="#moment-2">2</TimecodeStrip.Mark>
 * </TimecodeStrip>
 */
export function TimecodeStrip(handle: Handle<TimecodeStrip.Props, TimecodeStrip.Context>) {
	return () => {
		let { children, duration, mix, variant = "film", ...rest } = handle.props;
		handle.context.set({ duration });
		return (
			<div
				role="group"
				data-slot="timecode-strip"
				{...rest}
				data-variant={variant}
				mix={mergeMix([stripStyles()], mix)}
			>
				<ol data-slot="timecode-strip-track">{children}</ol>
				<div data-slot="timecode-strip-scale" aria-hidden="true">
					<span>{formatVideoTime(0)}</span>
					<span>{formatVideoTime(duration)}</span>
				</div>
			</div>
		);
	};
}

/**
 * One annotated moment: a numbered tick standing at its share of the runtime, a link to its
 * note, with the time written out for a screen reader. A moment past the end pins to the end.
 */
TimecodeStrip.Mark = function TimecodeStripMark(handle: Handle<TimecodeStrip.MarkProps>) {
	return () => {
		let { at, children, ...rest } = handle.props;
		let strip = handle.context.get(TimecodeStrip) as TimecodeStrip.Context | undefined;
		let duration = strip?.duration ?? at;
		let share = duration > 0 ? Math.min(Math.max(at / duration, 0), 1) : 0;
		return (
			<li
				data-slot="timecode-strip-mark"
				style={{ insetInlineStart: `${(share * 100).toFixed(2)}%` }}
			>
				<a {...rest} data-timecode-strip-part="mark">
					<span data-slot="timecode-strip-label">{children}</span>
					<span data-slot="timecode-strip-tick" aria-hidden="true" />
					<time datetime={isoDuration(at)} mix={[visuallyHidden()]}>
						{formatVideoTime(at)}
					</time>
				</a>
			</li>
		);
	};
};

/** The strip's look: the film or tape, the marks standing over it, and the readings under it. */
function stripStyles() {
	return raw({
		display: "grid",
		gap: "0.375rem",
		paddingBlockStart: "1.5rem",
		fontFamily: "var(--ui-timecode-strip-font-family, var(--ui-font-mono, monospace))",
		"& > ol": {
			position: "relative",
			listStyle: "none",
			margin: "0",
			padding: "0",
			blockSize: "var(--ui-timecode-strip-height, 3.25rem)",
			backgroundColor: "var(--ui-timecode-strip-bg, #151515)",
			borderRadius: "2px",
		},
		"&[data-variant=film] > ol": {
			backgroundImage:
				"radial-gradient(circle, var(--ui-timecode-strip-sprocket, #f2efe6) 0 2px, transparent 2.4px), radial-gradient(circle, var(--ui-timecode-strip-sprocket, #f2efe6) 0 2px, transparent 2.4px)",
			backgroundSize: "11px 11px",
			backgroundPosition: "0 0, 0 100%",
			backgroundRepeat: "repeat-x",
		},
		"&[data-variant=plain] > ol": {
			blockSize: "var(--ui-timecode-strip-height, 0.75rem)",
			backgroundColor: "var(--ui-timecode-strip-bg, var(--ui-neutral-border))",
			borderRadius: "999px",
		},
		"& [data-slot=timecode-strip-mark]": {
			position: "absolute",
			insetBlock: "-1.4rem 0.2rem",
			translate: "-50% 0",
			display: "flex",
		},
		"& [data-slot=timecode-strip-mark]:dir(rtl)": { translate: "50% 0" },
		"& [data-timecode-strip-part=mark]": {
			display: "flex",
			flexDirection: "column",
			alignItems: "center",
			minInlineSize: "1.5rem",
			color: "var(--ui-timecode-strip-mark, var(--ui-brand-fg))",
			textDecoration: "none",
			borderRadius: "2px",
		},
		"& [data-timecode-strip-part=mark]:focus-visible": {
			outline: "2px solid var(--ui-timecode-strip-ring-color, var(--ui-brand-ring))",
			outlineOffset: "2px",
		},
		"& [data-slot=timecode-strip-label]": {
			fontSize: "0.6875rem",
			fontWeight: "700",
			lineHeight: "1.1rem",
		},
		"& [data-slot=timecode-strip-tick]": {
			flex: "1",
			inlineSize: "3px",
			backgroundColor: "currentColor",
		},
		"& [data-timecode-strip-part=mark]:hover [data-slot=timecode-strip-tick]": {
			inlineSize: "5px",
		},
		"& > [data-slot=timecode-strip-scale]": {
			display: "flex",
			justifyContent: "space-between",
			fontSize: "0.6875rem",
			color: "var(--ui-timecode-strip-muted, var(--ui-neutral-fg-muted))",
		},
	});
}
