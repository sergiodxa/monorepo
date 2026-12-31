/**
 * An episode with the browser's own controls and chapters to press, and with its transcript open.
 * The clip is silent and eight seconds long, so every chapter is a press away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { EpisodePlayer } from "./episode-player.js";

/** The clip's captions, written in place so the story needs no second file. */
const CAPTIONS = `data:text/vtt,${encodeURIComponent("WEBVTT\n\n00:00.000 --> 00:02.000\nThis is Undercurrent.\n")}`;

export default {
	chapters: () => (
		<div mix={css({ maxInlineSize: "36rem", marginInline: "auto" })}>
			<EpisodePlayer src="/reel.webm">
				<EpisodePlayer.Header>
					<EpisodePlayer.Title>The pressure at the top of the hill</EpisodePlayer.Title>
					<EpisodePlayer.Meta>Trailer · 0:08</EpisodePlayer.Meta>
				</EpisodePlayer.Header>
				<EpisodePlayer.Audio
					type="video/webm"
					captions={{ src: CAPTIONS, srclang: "en", label: "English" }}
				>
					<a href="/reel.webm">Download the episode</a>
				</EpisodePlayer.Audio>
				<EpisodePlayer.Chapters aria-label="Chapters">
					<EpisodePlayer.Chapter start={0}>The shower on the ninth floor</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={2}>What pressure means at a tap</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={4}>The tower on Linden Hill</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={6}>Credits</EpisodePlayer.Chapter>
				</EpisodePlayer.Chapters>
				<EpisodePlayer.Transcript>
					<EpisodePlayer.Summary>Read the transcript</EpisodePlayer.Summary>
					<EpisodePlayer.Cue start={0}>
						<EpisodePlayer.Speaker>Tove</EpisodePlayer.Speaker> This is Undercurrent. I'm Tove
						Adler.
					</EpisodePlayer.Cue>
					<EpisodePlayer.Cue start={2}>
						<EpisodePlayer.Speaker>Rafi</EpisodePlayer.Speaker> Pressure is height you borrow from a
						tank.
					</EpisodePlayer.Cue>
				</EpisodePlayer.Transcript>
			</EpisodePlayer>
		</div>
	),
	transcriptOpen: () => (
		<div mix={css({ maxInlineSize: "36rem", marginInline: "auto" })}>
			<EpisodePlayer src="/reel.webm">
				<EpisodePlayer.Header>
					<EpisodePlayer.Title>The pressure at the top of the hill</EpisodePlayer.Title>
					<EpisodePlayer.Meta>Trailer · 0:08</EpisodePlayer.Meta>
				</EpisodePlayer.Header>
				<EpisodePlayer.Audio
					type="video/webm"
					captions={{ src: CAPTIONS, srclang: "en", label: "English" }}
				>
					<a href="/reel.webm">Download the episode</a>
				</EpisodePlayer.Audio>
				<EpisodePlayer.Chapters aria-label="Chapters">
					<EpisodePlayer.Chapter start={0}>The shower on the ninth floor</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={2}>What pressure means at a tap</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={4}>The tower on Linden Hill</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={6}>Credits</EpisodePlayer.Chapter>
				</EpisodePlayer.Chapters>
				<EpisodePlayer.Transcript open>
					<EpisodePlayer.Summary>Read the transcript</EpisodePlayer.Summary>
					<EpisodePlayer.Cue start={0}>
						<EpisodePlayer.Speaker>Tove</EpisodePlayer.Speaker> This is Undercurrent. I'm Tove
						Adler.
					</EpisodePlayer.Cue>
					<EpisodePlayer.Cue start={2}>
						<EpisodePlayer.Speaker>Rafi</EpisodePlayer.Speaker> Pressure is height you borrow from a
						tank.
					</EpisodePlayer.Cue>
				</EpisodePlayer.Transcript>
			</EpisodePlayer>
		</div>
	),
} satisfies Stories;
