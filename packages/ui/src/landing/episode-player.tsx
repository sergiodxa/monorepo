/**
 * An episode player for a podcast or a read-aloud letter, built from parts: the browser's own
 * `<audio>` controls, a list of chapters and a timed transcript. Every time is a media-fragment
 * link that plays from that point with no script; the island makes it seek the player instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { hidden } from "@sdxc/u/layout";
import { focusVisible, hover, when } from "@sdxc/u/state";

import { Heading } from "../components/heading.js";
import { mediaSync } from "../mixins/media-sync.js";

/** Translucent ink the rules draw with, the page's hairline when it sets one. */
const HAIRLINE = "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 12%, transparent))";

/**
 * Prop types for {@link EpisodePlayer}.
 */
export namespace EpisodePlayer {
	/**
	 * Props accepted by {@link EpisodePlayer}.
	 */
	export interface Props extends TagProps<"div"> {
		/** Address of the audio file; every time link appends `#t=<whole seconds>` to it. */
		src: string;
		/**
		 * The player's parts in reading order: a {@link EpisodePlayer.Header}, the
		 * {@link EpisodePlayer.Audio}, {@link EpisodePlayer.Chapters}, a
		 * {@link EpisodePlayer.Transcript} and a {@link EpisodePlayer.Note}.
		 */
		children: RemixNode;
	}

	/** What {@link EpisodePlayer} resolves for its time links. */
	export interface Context {
		src: string;
	}

	/** Every native `<audio>` attribute, plus the file's media type. */
	export interface AudioProps extends TagProps<"audio"> {
		/** Media type of the file, such as `audio/mpeg`, so a browser skips a format it cannot play. */
		type?: string;
		/** The WebVTT captions file for the audio, which assistive technology can read out. */
		captions: { src: string; srclang: string; label: string };
		/** What a browser without audio support shows, such as a download link. */
		children?: RemixNode;
	}

	/** Every native `<li>` attribute, plus where the chapter starts. */
	export interface ChapterProps extends TagProps<"li"> {
		/** Seconds from the start of the audio. */
		start: number;
		/** The chapter's name, the link text a reader presses to play from its start. */
		children: RemixNode;
	}

	/** Every native `<p>` attribute, plus where the passage starts. */
	export interface CueProps extends TagProps<"p"> {
		/** Seconds from the start of the audio. */
		start: number;
		/** An optional {@link EpisodePlayer.Speaker}, then what is said. */
		children: RemixNode;
	}
}

/**
 * Writes seconds as a clock reading: `m:ss` under an hour and `h:mm:ss` from one.
 *
 * @param seconds Whole or fractional seconds from the start.
 * @returns The reading, such as `1:52` or `1:02:03`.
 */
export function formatEpisodeTime(seconds: number): string {
	let total = Math.max(0, Math.floor(seconds));
	let h = Math.floor(total / 3600);
	let m = Math.floor((total % 3600) / 60);
	let s = String(total % 60).padStart(2, "0");
	return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** The same moment as an ISO 8601 duration, for a `<time dateTime>` attribute. */
function isoDuration(seconds: number): string {
	let total = Math.max(0, Math.floor(seconds));
	return `PT${Math.floor(total / 60)}M${total % 60}S`;
}

/** Styling shared by every time link: muted tabular figures that take the brand on hover. */
function timeLink() {
	return [
		fg("neutral.muted"),
		raw({
			fontVariantNumeric: "tabular-nums",
			textDecoration: "none",
			borderRadius: "var(--ui-radius-xs, 0.25rem)",
		}),
		hover(raw({ color: "var(--ui-brand-fg)" })),
		focusVisible(raw({ outline: "2px solid var(--ui-focus-ring, var(--ui-brand-fg))" })),
	];
}

/**
 * The player's column: its parts in the order written, each time link opening the file at its
 * moment with no script. Map {@link EpisodeSync} (`@sdxc/ui/landing/episode-player`) in the
 * browser entry to seek in place and mark what plays.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the player.
 * @example
 * <EpisodePlayer src="/audio/63.mp3">
 * 	<EpisodePlayer.Header>
 * 		<EpisodePlayer.Title>No. 63</EpisodePlayer.Title>
 * 		<EpisodePlayer.Meta>Episode 63 · 14:20</EpisodePlayer.Meta>
 * 	</EpisodePlayer.Header>
 * 	<EpisodePlayer.Audio type="audio/mpeg" captions={{ src: "/audio/63.vtt", srclang: "en", label: "English" }}>
 * 		<a href="/audio/63.mp3">Download</a>
 * 	</EpisodePlayer.Audio>
 * 	<EpisodePlayer.Chapters aria-label="Chapters">
 * 		<EpisodePlayer.Chapter start={0}>Opening</EpisodePlayer.Chapter>
 * 	</EpisodePlayer.Chapters>
 * 	<EpisodePlayer.Transcript>
 * 		<EpisodePlayer.Summary>Read the transcript</EpisodePlayer.Summary>
 * 		<EpisodePlayer.Cue start={0}>
 * 			<EpisodePlayer.Speaker>Tove</EpisodePlayer.Speaker> This is Undercurrent.
 * 		</EpisodePlayer.Cue>
 * 	</EpisodePlayer.Transcript>
 * </EpisodePlayer>
 */
export function EpisodePlayer(handle: Handle<EpisodePlayer.Props, EpisodePlayer.Context>) {
	return () => {
		let { children, mix, src, ...rest } = handle.props;
		handle.context.set({ src });

		return (
			<div
				{...rest}
				data-slot="episode-player"
				mix={mergeMix(
					[raw({ display: "flex", flexDirection: "column", gap: "1.25rem", minInlineSize: "0" })],
					mix,
				)}
			>
				{children}
				<EpisodeSync />
			</div>
		);
	};
}

/** The `#t=` link to `start` seconds into the player's file. */
function timeHref(handle: Handle<object>, start: number): string {
	let context = handle.context.get(EpisodePlayer) as EpisodePlayer.Context | undefined;
	return `${context?.src ?? ""}#t=${Math.floor(start)}`;
}

/**
 * The episode's title over its meta line, held close together apart from the rest.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the header.
 * @example
 * <EpisodePlayer.Header>
 * 	<EpisodePlayer.Title>No. 63</EpisodePlayer.Title>
 * </EpisodePlayer.Header>
 */
EpisodePlayer.Header = function EpisodePlayerHeader(handle: Handle<TagProps<"div">>) {
	return () => <div {...handle.props} data-slot="episode-player-header" />;
};

/**
 * The episode's title as a heading at the surrounding level.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <EpisodePlayer.Title>No. 63</EpisodePlayer.Title>
 */
EpisodePlayer.Title = function EpisodePlayerTitle(handle: Handle<Heading.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Heading
				{...rest}
				data-slot="episode-player-title"
				mix={mergeMix([raw({ margin: "0", fontSize: "1.25rem", lineHeight: "1.3" })], mix)}
			/>
		);
	};
};

/**
 * A muted line under the title in tabular figures, such as the number, date and running time.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the line.
 * @example <EpisodePlayer.Meta>Episode 63 · 14:20</EpisodePlayer.Meta>
 */
EpisodePlayer.Meta = function EpisodePlayerMeta(handle: Handle<TagProps<"p">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="episode-player-meta"
				mix={mergeMix(
					[fg("neutral.muted"), raw({ margin: "0.25rem 0 0", fontVariantNumeric: "tabular-nums" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The browser's own audio controls across the column, loading only metadata until played,
 * with the episode's captions track; its children are the fallback for a browser without audio.
 *
 * @param handle Runtime handle carrying the host `<audio>`'s props.
 * @returns The render function producing the player.
 * @example
 * <EpisodePlayer.Audio type="audio/mpeg" captions={{ src: "/audio/63.vtt", srclang: "en", label: "English" }}>
 * 	<a href="/audio/63.mp3">Download</a>
 * </EpisodePlayer.Audio>
 */
EpisodePlayer.Audio = function EpisodePlayerAudio(handle: Handle<EpisodePlayer.AudioProps>) {
	return () => {
		let { captions, children, mix, type, ...rest } = handle.props;
		let context = handle.context.get(EpisodePlayer) as EpisodePlayer.Context | undefined;
		return (
			<audio
				controls
				preload="metadata"
				{...rest}
				data-slot="episode-player-audio"
				mix={mergeMix([raw({ display: "block", inlineSize: "100%" })], mix)}
			>
				<source src={context?.src} type={type} />
				<track
					kind="captions"
					src={captions.src}
					srclang={captions.srclang}
					label={captions.label}
				/>
				{children}
			</audio>
		);
	};
};

/**
 * The chapter list as a named navigation of ruled rows; give it an `aria-label` such as
 * "Chapters". `--ui-landing-hairline` colours the rules.
 *
 * @param handle Runtime handle carrying the host `<nav>`'s props.
 * @returns The render function producing the list.
 * @example
 * <EpisodePlayer.Chapters aria-label="Chapters">
 * 	<EpisodePlayer.Chapter start={0}>Opening</EpisodePlayer.Chapter>
 * </EpisodePlayer.Chapters>
 */
EpisodePlayer.Chapters = function EpisodePlayerChapters(handle: Handle<TagProps<"nav">>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<nav {...rest} data-slot="episode-player-chapters">
				<ol
					mix={[
						raw({
							margin: "0",
							padding: "0",
							listStyle: "none",
							borderBlockStart: `1px solid ${HAIRLINE}`,
						}),
					]}
				>
					{children}
				</ol>
			</nav>
		);
	};
};

/**
 * One chapter: its start time beside its name, the whole row a link that plays from there.
 * The playing chapter takes the brand ink.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the row.
 * @example <EpisodePlayer.Chapter start={112}>Pressure</EpisodePlayer.Chapter>
 */
EpisodePlayer.Chapter = function EpisodePlayerChapter(handle: Handle<EpisodePlayer.ChapterProps>) {
	return () => {
		let { children, mix, start, ...rest } = handle.props;
		return (
			<li
				{...rest}
				data-slot="episode-player-chapter"
				mix={mergeMix([raw({ borderBlockEnd: `1px solid ${HAIRLINE}` })], mix)}
			>
				<a
					href={timeHref(handle, start)}
					data-start={start}
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "4.5rem minmax(0, 1fr)",
							gap: "1rem",
							paddingBlock: "0.625rem",
							color: "var(--ui-neutral-fg)",
							textDecoration: "none",
						}),
						hover(raw({ color: "var(--ui-brand-fg)" })),
						focusVisible(raw({ outline: "2px solid var(--ui-focus-ring, var(--ui-brand-fg))" })),
						when('&[aria-current="true"]', raw({ color: "var(--ui-brand-fg)", fontWeight: "600" })),
					]}
				>
					<time
						dateTime={isoDuration(start)}
						mix={[raw({ fontVariantNumeric: "tabular-nums", opacity: "0.75" })]}
					>
						{formatEpisodeTime(start)}
					</time>
					<span>{children}</span>
				</a>
			</li>
		);
	};
};

/**
 * The timed transcript in a closed disclosure: a {@link EpisodePlayer.Summary}, then one
 * {@link EpisodePlayer.Cue} per passage.
 *
 * @param handle Runtime handle carrying the host `<details>`'s props.
 * @returns The render function producing the disclosure.
 * @example
 * <EpisodePlayer.Transcript>
 * 	<EpisodePlayer.Summary>Read the transcript</EpisodePlayer.Summary>
 * </EpisodePlayer.Transcript>
 */
EpisodePlayer.Transcript = function EpisodePlayerTranscript(handle: Handle<TagProps<"details">>) {
	return () => <details {...handle.props} data-slot="episode-player-transcript" />;
};

/**
 * The transcript disclosure's visible label, such as "Read the transcript".
 *
 * @param handle Runtime handle carrying the host `<summary>`'s props.
 * @returns The render function producing the label.
 * @example <EpisodePlayer.Summary>Read the transcript</EpisodePlayer.Summary>
 */
EpisodePlayer.Summary = function EpisodePlayerSummary(handle: Handle<TagProps<"summary">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<summary
				{...rest}
				data-slot="episode-player-summary"
				mix={mergeMix(
					[
						raw({ cursor: "pointer", fontWeight: "600", inlineSize: "fit-content" }),
						focusVisible(raw({ outline: "2px solid var(--ui-focus-ring, var(--ui-brand-fg))" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One transcript passage: a time link to its start, then its speaker and words. The playing
 * passage carries a brand rule on its start edge.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the passage.
 * @example <EpisodePlayer.Cue start={0}>This is Undercurrent.</EpisodePlayer.Cue>
 */
EpisodePlayer.Cue = function EpisodePlayerCue(handle: Handle<EpisodePlayer.CueProps>) {
	return () => {
		let { children, mix, start, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="episode-player-cue"
				data-cue={start}
				mix={mergeMix(
					[
						raw({
							margin: "1rem 0 0",
							paddingInlineStart: "0.875rem",
							borderInlineStart: "2px solid transparent",
						}),
						when('&[aria-current="true"]', raw({ borderInlineStartColor: "var(--ui-brand-fg)" })),
					],
					mix,
				)}
			>
				<a href={timeHref(handle, start)} data-start={start} mix={timeLink()}>
					<time dateTime={isoDuration(start)}>{formatEpisodeTime(start)}</time>
				</a>{" "}
				{children}
			</p>
		);
	};
};

/**
 * The speaker's name at the start of a passage, in semibold.
 *
 * @param handle Runtime handle carrying the host `<strong>`'s props.
 * @returns The render function producing the name.
 * @example <EpisodePlayer.Speaker>Tove</EpisodePlayer.Speaker>
 */
EpisodePlayer.Speaker = function EpisodePlayerSpeaker(handle: Handle<TagProps<"strong">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<strong
				{...rest}
				data-slot="episode-player-speaker"
				mix={mergeMix([raw({ fontWeight: "600" })], mix)}
			/>
		);
	};
};

/**
 * A muted line under the player, such as a credit or a download link.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the line.
 * @example <EpisodePlayer.Note>Produced by Undercurrent</EpisodePlayer.Note>
 */
EpisodePlayer.Note = function EpisodePlayerNote(handle: Handle<TagProps<"p">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="episode-player-note"
				mix={mergeMix([fg("neutral.muted"), raw({ margin: "0" })], mix)}
			/>
		);
	};
};

/**
 * The island inside every {@link EpisodePlayer}: a hidden marker running {@link mediaSync},
 * so a time link seeks and plays, and the playing chapter and passage carry `aria-current`.
 * It loads from `@sdxc/ui/landing/episode-player`, which the browser entry maps to an import.
 */
export const EpisodeSync: EntryComponent<Record<never, never>> = clientEntry(
	"@sdxc/ui/landing/episode-player#EpisodeSync",
	function EpisodeSync() {
		return () => (
			<span
				mix={[
					hidden(),
					mediaSync({
						root: '[data-slot="episode-player"]',
						marks: ['[data-slot="episode-player-chapters"] a', '[data-slot="episode-player-cue"]'],
					}),
				]}
			/>
		);
	},
);
