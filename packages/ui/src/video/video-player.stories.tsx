/**
 * A lesson with its chapters and transcript beside the video, in either tone, its settings open,
 * and an episode that fills its stage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { StoryPage, storyPhoto } from "../test/story-page.js";

import { VideoPlayer } from "./video-player.js";

/** The clip's length, in seconds. */
const DURATION = 8;

/** The lesson's chapters. */
const CHAPTERS: VideoPlayer.Chapter[] = [
	{ start: 0, title: "Why 3 kg is different" },
	{ start: 2, title: "Coning up and down" },
	{ start: 4, title: "Bracing against the wheel" },
	{ start: 6, title: "Checking with a still finger" },
];

/** What the instructor says, line by line. */
const TRANSCRIPT: VideoPlayer.Cue[] = [
	{ start: 0, text: "Today it's three kilos, which changes how you sit." },
	{ start: 2, text: "Squeeze from the base and let the clay rise into a cone." },
	{ start: 3, text: "Now press it back down with the heel of your hand." },
	{ start: 4, text: "Lock your elbow against your thigh; the wheel does the work." },
	{ start: 6, text: "Rest one finger on the side. If it doesn't move, you're centred." },
];

/** The lesson; `settings` presses the gear, so its menu shows over the video. */
function Lesson(handle: Handle<{ tone: VideoPlayer.Tone; settings?: boolean }>) {
	return () => (
		<VideoPlayer
			duration={DURATION}
			chapters={CHAPTERS}
			transcript={TRANSCRIPT}
			tone={handle.props.tone}
		>
			<VideoPlayer.Screen
				label="Centering 3 kg"
				poster={storyPhoto(25, 1280, 720)}
				captionsLabel="English"
				chaptersLabel="Chapters"
			>
				<VideoPlayer.Source src="/reel.webm?q=2160" type="video/webm" label="2160p" badge="4K" />
				<VideoPlayer.Source src="/reel.webm?q=1080" type="video/webm" label="1080p" badge="HD" />
				<VideoPlayer.Controls label="Video controls">
					<VideoPlayer.Progress label="Seek" />
					<VideoPlayer.Play label="Play" pauseLabel="Pause" />
					<VideoPlayer.Time />
					<VideoPlayer.CaptionsToggle label="Subtitles/closed captions" />
					<VideoPlayer.Settings
						label="Settings"
						data-story-press={handle.props.settings ? "" : undefined}
					>
						<VideoPlayer.SettingsToggle name="ambient" checked>
							Ambient mode
						</VideoPlayer.SettingsToggle>
						<VideoPlayer.CaptionsMenu label="Subtitles/CC" offLabel="Off" backLabel="Back" />
						<VideoPlayer.SettingsMenu name="sleep" label="Sleep timer" backLabel="Back">
							<VideoPlayer.SettingsOption value="off" checked>
								Off
							</VideoPlayer.SettingsOption>
							<VideoPlayer.SettingsOption value="15">15 minutes</VideoPlayer.SettingsOption>
							<VideoPlayer.SettingsOption value="end">End of video</VideoPlayer.SettingsOption>
						</VideoPlayer.SettingsMenu>
						<VideoPlayer.SpeedMenu label="Playback speed" normalLabel="Normal" backLabel="Back" />
						<VideoPlayer.QualityMenu label="Quality" backLabel="Back" />
					</VideoPlayer.Settings>
					<VideoPlayer.Theater label="Theater mode" />
					<VideoPlayer.Fullscreen label="Full screen" />
				</VideoPlayer.Controls>
			</VideoPlayer.Screen>
			<VideoPlayer.Scrubber />
			<VideoPlayer.Caption>
				<VideoPlayer.Title>Centering 3 kg</VideoPlayer.Title>
				<VideoPlayer.Meta>Lesson 7 · 0:08</VideoPlayer.Meta>
			</VideoPlayer.Caption>
			<VideoPlayer.Side>
				<VideoPlayer.Chapters aria-label="Chapters">
					<VideoPlayer.SideLabel>Chapters</VideoPlayer.SideLabel>
				</VideoPlayer.Chapters>
				<VideoPlayer.Transcript aria-label="Transcript">
					<VideoPlayer.SideLabel>Transcript</VideoPlayer.SideLabel>
				</VideoPlayer.Transcript>
			</VideoPlayer.Side>
		</VideoPlayer>
	);
}

export default {
	lesson: () => <Lesson tone="plain" />,
	theater: () => <Lesson tone="theater" />,
	settingsOpen: () => <Lesson tone="theater" settings />,
	stage: () => (
		<StoryPage>
			<div mix={css({ blockSize: "100dvh" })}>
				<VideoPlayer duration={DURATION} layout="stage" tone="theater">
					<VideoPlayer.Screen
						label="Tidewater, episode 3"
						poster={storyPhoto(210, 1280, 720)}
						captionsLabel="English"
						chaptersLabel="Chapters"
					>
						<VideoPlayer.Source src="/reel.webm" type="video/webm" />
						<VideoPlayer.Overlay>
							<a href="#tidewater" mix={css({ color: "inherit", textDecoration: "none" })}>
								← Tidewater
							</a>
						</VideoPlayer.Overlay>
						<VideoPlayer.Controls label="Video controls">
							<VideoPlayer.Progress label="Seek" />
							<VideoPlayer.Group>
								<VideoPlayer.Mute label="Mute" unmuteLabel="Unmute" />
								<VideoPlayer.Time />
							</VideoPlayer.Group>
							<VideoPlayer.Group align="center">
								<VideoPlayer.Skip seconds={-10} label="Back 10 seconds" />
								<VideoPlayer.Play label="Play" pauseLabel="Pause" />
								<VideoPlayer.Skip seconds={10} label="Forward 10 seconds" />
							</VideoPlayer.Group>
							<VideoPlayer.Group align="end">
								<VideoPlayer.Fullscreen label="Full screen" />
							</VideoPlayer.Group>
						</VideoPlayer.Controls>
					</VideoPlayer.Screen>
				</VideoPlayer>
			</div>
		</StoryPage>
	),
} satisfies Stories;
