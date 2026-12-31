/**
 * The player bar driving real, silent audio: play, seek, skip, shuffle, repeat and volume all work.
 * The phone card and a bar with nothing to play draw still.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";
import {
	HeartIcon,
	ListMusicIcon,
	PauseIcon,
	PlayIcon,
	Repeat1Icon,
	RepeatIcon,
	ShuffleIcon,
	SkipBackIcon,
	SkipForwardIcon,
	Volume2Icon,
	VolumeXIcon,
} from "@sdxc/icons";
import { hstack } from "@sdxc/u/layout";

import { PlayerBar } from "./player-bar.js";
import {
	createPlayQueue,
	currentIndex,
	cycleRepeat,
	nextInQueue,
	previousInQueue,
	toggleShuffle,
} from "./utils/play-queue.js";

/** What the player plays, in order. */
const TRACKS = [
	{ title: "Last Train Bloom", artist: "Neon Orchard", duration: 242, hue: 320 },
	{ title: "Contour Lines", artist: "Velvet Cartography", duration: 227, hue: 150 },
	{ title: "Last Crossing", artist: "Night Ferry", duration: 271, hue: 230 },
];

/** The name of the repeat button in each mode, which says what pressing it does. */
const REPEAT_LABELS = { off: "Enable repeat", all: "Repeat one track", one: "Disable repeat" };

/** Samples per second of the silent audio, near the lowest rate browsers play. */
const SAMPLE_RATE = 4000;

/**
 * Silence as long as a track, as an 8-bit mono WAV file, so the player has real media to play and
 * seek with nothing to download.
 *
 * @param seconds - How long it lasts
 */
function silence(seconds: number): Blob {
	let samples = seconds * SAMPLE_RATE;
	let header = new DataView(new ArrayBuffer(44));
	let fields: [offset: number, text: string][] = [
		[0, "RIFF"],
		[8, "WAVE"],
		[12, "fmt "],
		[36, "data"],
	];
	for (let [offset, text] of fields) {
		for (let index = 0; index < text.length; index++) {
			header.setUint8(offset + index, text.charCodeAt(index));
		}
	}
	header.setUint32(4, 36 + samples, true);
	header.setUint32(16, 16, true);
	header.setUint16(20, 1, true);
	header.setUint16(22, 1, true);
	header.setUint32(24, SAMPLE_RATE, true);
	header.setUint32(28, SAMPLE_RATE, true);
	header.setUint16(32, 1, true);
	header.setUint16(34, 8, true);
	header.setUint32(40, samples, true);
	return new Blob([header, new Uint8Array(samples).fill(128)], { type: "audio/wav" });
}

/** A gradient standing in for a cover. */
function Cover(handle: Handle<{ hue: number }>) {
	return () => (
		<span
			style={{
				background: `linear-gradient(150deg, oklch(0.32 0.12 ${handle.props.hue}), oklch(0.75 0.16 ${handle.props.hue + 80}))`,
			}}
		/>
	);
}

/** A working player over three tracks, opening paused part way through the first. */
export const Player = clientEntry(import.meta.url, function Player(handle: Handle) {
	let queue = createPlayQueue(TRACKS.length, 0);
	let time = 97;
	let playing = false;
	let volume = 70;
	let muted = false;
	let audio: HTMLAudioElement | undefined;

	/** The track the queue is on. */
	function track() {
		return TRACKS[currentIndex(queue) ?? 0] ?? { title: "", artist: "", duration: 0, hue: 0 };
	}

	/** The player's audio, made on the first press, since only a browser has one to make. */
	function media(): HTMLAudioElement {
		if (audio !== undefined) return audio;
		let created = new Audio();
		created.volume = volume / 100;
		created.muted = muted;
		created.addEventListener("timeupdate", () => {
			time = created.currentTime;
			void handle.update();
		});
		created.addEventListener("ended", () => move(nextInQueue(queue, true)));
		handle.signal.addEventListener("abort", () => {
			created.pause();
			URL.revokeObjectURL(created.src);
		});
		audio = created;
		return created;
	}

	/** Puts the current track in the player at {@link time}, playing if the music is on. */
	function load(): void {
		let element = media();
		URL.revokeObjectURL(element.src);
		element.src = URL.createObjectURL(silence(track().duration));
		element.currentTime = time;
		if (playing) void element.play();
	}

	/** Goes to another place in the queue, or stops at the end of it. */
	function move(next: typeof queue | null): void {
		time = 0;
		if (next === null) playing = false;
		else queue = next;
		load();
		void handle.update();
	}

	/** Starts or stops the music, loading the audio on the first press. */
	function toggle(): void {
		playing = !playing;
		if (audio === undefined) load();
		else if (playing) void audio.play();
		else audio.pause();
		void handle.update();
	}

	return () => (
		<PlayerBar label="Player" mix={css({ minInlineSize: "44rem" })}>
			<PlayerBar.Track>
				<PlayerBar.Art>
					<Cover hue={track().hue} />
				</PlayerBar.Art>
				<PlayerBar.Title>{track().title}</PlayerBar.Title>
				<PlayerBar.Subtitle>{track().artist}</PlayerBar.Subtitle>
			</PlayerBar.Track>
			<PlayerBar.Controls>
				<div mix={hstack({ gap: 2, align: "center" })}>
					<PlayerBar.Button
						label={queue.shuffle ? "Disable shuffle" : "Enable shuffle"}
						pressed={queue.shuffle}
						mix={on("click", () => {
							queue = toggleShuffle(queue);
							void handle.update();
						})}
					>
						<ShuffleIcon size={18} />
					</PlayerBar.Button>
					<PlayerBar.Button
						label="Previous"
						mix={on("click", () => move(previousInQueue(queue, time).queue))}
					>
						<SkipBackIcon size={20} fill="currentColor" />
					</PlayerBar.Button>
					<PlayerBar.Button label={playing ? "Pause" : "Play"} primary mix={on("click", toggle)}>
						{playing ? (
							<PauseIcon size={20} fill="currentColor" />
						) : (
							<PlayIcon size={20} fill="currentColor" />
						)}
					</PlayerBar.Button>
					<PlayerBar.Button label="Next" mix={on("click", () => move(nextInQueue(queue)))}>
						<SkipForwardIcon size={20} fill="currentColor" />
					</PlayerBar.Button>
					<PlayerBar.Button
						label={REPEAT_LABELS[queue.repeat]}
						pressed={queue.repeat !== "off"}
						mix={on("click", () => {
							queue = cycleRepeat(queue);
							void handle.update();
						})}
					>
						{queue.repeat === "one" ? <Repeat1Icon size={18} /> : <RepeatIcon size={18} />}
					</PlayerBar.Button>
				</div>
				<PlayerBar.Seek
					aria-label="Seek"
					current={time}
					duration={track().duration}
					mix={on("input", (event) => {
						time = event.currentTarget.valueAsNumber;
						if (audio !== undefined) audio.currentTime = time;
						void handle.update();
					})}
				/>
			</PlayerBar.Controls>
			<PlayerBar.Extras>
				<PlayerBar.Button
					label={muted ? "Unmute" : "Mute"}
					mix={on("click", () => {
						muted = !muted;
						if (audio !== undefined) audio.muted = muted;
						void handle.update();
					})}
				>
					{muted ? <VolumeXIcon size={18} /> : <Volume2Icon size={18} />}
				</PlayerBar.Button>
				<PlayerBar.Range
					aria-label="Volume"
					value={muted ? 0 : volume}
					mix={[
						css({ maxInlineSize: "6rem" }),
						on("input", (event) => {
							volume = event.currentTarget.valueAsNumber;
							muted = false;
							if (audio !== undefined) {
								audio.volume = volume / 100;
								audio.muted = false;
							}
							void handle.update();
						}),
					]}
				/>
			</PlayerBar.Extras>
		</PlayerBar>
	);
});

/** Lets a window narrower than the bar scroll it, since a phone shows the card instead. */
function WideBar(handle: Handle<{ children: RemixNode }>) {
	return () => <div mix={css({ overflowX: "auto" })}>{handle.props.children}</div>;
}

export default {
	player: () => (
		<WideBar>
			<Player />
		</WideBar>
	),
	mini: () => (
		<div mix={css({ display: "grid", gap: "1.5rem", maxInlineSize: "22rem" })}>
			<PlayerBar.Mini progress={0.4}>
				<PlayerBar.Expand aria-label="Open now playing" />
				<PlayerBar.Art>
					<Cover hue={320} />
				</PlayerBar.Art>
				<PlayerBar.Title>Last Train Bloom</PlayerBar.Title>
				<PlayerBar.Subtitle>Neon Orchard</PlayerBar.Subtitle>
				<PlayerBar.Actions>
					<PlayerBar.Button label="Pause">
						<PauseIcon size={22} fill="currentColor" />
					</PlayerBar.Button>
				</PlayerBar.Actions>
			</PlayerBar.Mini>
			<PlayerBar.Mini progress={0.85}>
				<PlayerBar.Expand aria-label="Open now playing" />
				<PlayerBar.Art>
					<Cover hue={150} />
				</PlayerBar.Art>
				<PlayerBar.Title>
					The Shop the Size of a Wardrobe, Live at the Old Customs House
				</PlayerBar.Title>
				<PlayerBar.Subtitle>Achterberg Trio with the Harbour Brass Band</PlayerBar.Subtitle>
				<PlayerBar.Actions>
					<PlayerBar.Button label="Like">
						<HeartIcon size={20} />
					</PlayerBar.Button>
					<PlayerBar.Button label="Play">
						<PlayIcon size={22} fill="currentColor" />
					</PlayerBar.Button>
				</PlayerBar.Actions>
			</PlayerBar.Mini>
		</div>
	),
	nothingPlaying: () => (
		<WideBar>
			<PlayerBar label="Player" mix={css({ minInlineSize: "44rem" })}>
				<PlayerBar.Track>
					<PlayerBar.Art />
					<PlayerBar.Title>Nothing playing</PlayerBar.Title>
				</PlayerBar.Track>
				<PlayerBar.Controls>
					<div mix={hstack({ gap: 2, align: "center" })}>
						<PlayerBar.Button label="Previous" disabled>
							<SkipBackIcon size={20} fill="currentColor" />
						</PlayerBar.Button>
						<PlayerBar.Button label="Play" primary disabled>
							<PlayIcon size={20} fill="currentColor" />
						</PlayerBar.Button>
						<PlayerBar.Button label="Next" disabled>
							<SkipForwardIcon size={20} fill="currentColor" />
						</PlayerBar.Button>
					</div>
					<PlayerBar.Seek aria-label="Seek" current={0} duration={0} disabled />
				</PlayerBar.Controls>
				<PlayerBar.Extras>
					<PlayerBar.Button label="Queue">
						<ListMusicIcon size={18} />
					</PlayerBar.Button>
				</PlayerBar.Extras>
			</PlayerBar>
		</WideBar>
	),
} satisfies Stories;
