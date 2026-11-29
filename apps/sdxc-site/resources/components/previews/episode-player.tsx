/**
 * Live preview for `EpisodePlayer`: one episode of a read-aloud letter with the browser's
 * own controls, four chapters and a short transcript. The audio is a placeholder that
 * chimes at each chapter, so pressing a chapter is audible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is, maxIs } from "@sdxc/u/size";
import { EpisodePlayer } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<EpisodePlayer src="/demos/newsletter/episode-63.mp3">
	<EpisodePlayer.Header>
		<EpisodePlayer.Title>The pressure at the top of the hill</EpisodePlayer.Title>
		<EpisodePlayer.Meta>Episode 63 · 14:20</EpisodePlayer.Meta>
	</EpisodePlayer.Header>
	<EpisodePlayer.Audio
		type="audio/mpeg"
		captions={{ src: "/demos/newsletter/episode-63.vtt", srclang: "en", label: "English" }}
	>
		<a href="/demos/newsletter/episode-63.mp3">Download the episode</a>
	</EpisodePlayer.Audio>
	<EpisodePlayer.Chapters aria-label="Chapters">
		<EpisodePlayer.Chapter start={0}>The shower on the ninth floor</EpisodePlayer.Chapter>
		<EpisodePlayer.Chapter start={112}>What pressure means at a tap</EpisodePlayer.Chapter>
		<EpisodePlayer.Chapter start={270}>The tower on Linden Hill</EpisodePlayer.Chapter>
		<EpisodePlayer.Chapter start={785}>Credits</EpisodePlayer.Chapter>
	</EpisodePlayer.Chapters>
	<EpisodePlayer.Transcript>
		<EpisodePlayer.Summary>Read the transcript</EpisodePlayer.Summary>
		<EpisodePlayer.Cue start={0}>
			<EpisodePlayer.Speaker>Tove</EpisodePlayer.Speaker> This is Undercurrent. I'm Tove Adler.
		</EpisodePlayer.Cue>
		<EpisodePlayer.Cue start={112}>
			<EpisodePlayer.Speaker>Rafi</EpisodePlayer.Speaker> Pressure is height you borrow from a tank.
		</EpisodePlayer.Cue>
	</EpisodePlayer.Transcript>
</EpisodePlayer>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full"), maxIs("36rem")]}>
			<EpisodePlayer src="/demos/newsletter/episode-63.mp3">
				<EpisodePlayer.Header>
					<EpisodePlayer.Title>The pressure at the top of the hill</EpisodePlayer.Title>
					<EpisodePlayer.Meta>Episode 63 · 14:20</EpisodePlayer.Meta>
				</EpisodePlayer.Header>
				<EpisodePlayer.Audio
					type="audio/mpeg"
					captions={{ src: "/demos/newsletter/episode-63.vtt", srclang: "en", label: "English" }}
				>
					<a href="/demos/newsletter/episode-63.mp3">Download the episode</a>
				</EpisodePlayer.Audio>
				<EpisodePlayer.Chapters aria-label="Chapters">
					<EpisodePlayer.Chapter start={0}>The shower on the ninth floor</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={112}>What pressure means at a tap</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={270}>The tower on Linden Hill</EpisodePlayer.Chapter>
					<EpisodePlayer.Chapter start={785}>Credits</EpisodePlayer.Chapter>
				</EpisodePlayer.Chapters>
				<EpisodePlayer.Transcript>
					<EpisodePlayer.Summary>Read the transcript</EpisodePlayer.Summary>
					<EpisodePlayer.Cue start={0}>
						<EpisodePlayer.Speaker>Tove</EpisodePlayer.Speaker> This is Undercurrent. I'm Tove
						Adler.
					</EpisodePlayer.Cue>
					<EpisodePlayer.Cue start={112}>
						<EpisodePlayer.Speaker>Rafi</EpisodePlayer.Speaker> Pressure is height you borrow from a
						tank.
					</EpisodePlayer.Cue>
				</EpisodePlayer.Transcript>
			</EpisodePlayer>
		</div>
	),
};
