/**
 * What the app is playing, shown in Control Center's Now Playing and answered by the media
 * keys, shaped like the web's `navigator.mediaSession`: metadata, playback state and
 * position each set on their own, and one handler per action the app takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { bytesToBase64 } from "../base64.js";

import { call, NativeError } from "./call.js";
import { on } from "./events.js";

/**
 * An action the person chose in Now Playing, on the media keys or on AirPods. The play/pause
 * key arrives as `pause` while the state is `playing` and as `play` otherwise.
 */
export type MediaCommandEvent =
	| { action: "play" }
	| { action: "pause" }
	| { action: "stop" }
	| { action: "previoustrack" }
	| { action: "nexttrack" }
	| { action: "seekto"; seekTime: number }
	| { action: "seekforward"; seekOffset: number }
	| { action: "seekbackward"; seekOffset: number }
	| { action: "changeplaybackrate"; playbackRate: number };

/** The actions an app can take from Now Playing. */
export type MediaSessionAction = MediaCommandEvent["action"];

/** What one action carries: `seekTime` and `seekOffset` in seconds, `playbackRate` as a factor. */
export type MediaSessionActionDetails<Action extends MediaSessionAction = MediaSessionAction> =
	Extract<MediaCommandEvent, { action: Action }>;

/** Runs when the person chooses `Action`. */
export type MediaSessionActionHandler<Action extends MediaSessionAction = MediaSessionAction> = (
	details: MediaSessionActionDetails<Action>,
) => void;

/** How macOS offers an action. */
export interface MediaSessionActionOptions {
	/** Seconds `seekforward` and `seekbackward` jump, shown on their buttons. */
	seekOffset?: number;
	/** The speeds `changeplaybackrate` offers. */
	playbackRates?: readonly number[];
}

/** An artwork image, read with `fetch`, so a `data:` URL works wherever an `http(s)` one does. */
export interface MediaImage {
	src: string;
	/** Space-separated `WxH` sizes, or `any`; the largest image is the one shown. */
	sizes?: string;
	type?: string;
}

/** The item Now Playing shows. */
export interface MediaMetadataInit {
	title?: string;
	artist?: string;
	album?: string;
	artwork?: readonly MediaImage[];
	/** @default "audio" */
	mediaType?: "audio" | "video";
}

/** `none` leaves Now Playing idle with the item still shown. */
export type MediaSessionPlaybackState = "none" | "paused" | "playing";

/** Where playback is, from which macOS advances the progress bar while the state is `playing`. */
export interface MediaPositionState {
	/** Seconds; `Infinity` for a live stream. */
	duration?: number;
	/**
	 * Seconds played.
	 * @default 0
	 */
	position?: number;
	/**
	 * The speed, independent of whether it is playing.
	 * @default 1
	 */
	playbackRate?: number;
}

/** The handler of every action the app took, called from one `media-command` listener. */
const HANDLERS = new Map<MediaSessionAction, MediaSessionActionHandler>();

/** The `media-command` listener, present while any handler is. */
const SUBSCRIPTION: { stop?: () => void } = {};

/**
 * Replaces the item Now Playing shows, making the app the target of the media keys; the
 * playback state and position stay. Fails like `fetch` when the artwork cannot be read:
 * `not-found` for a response that is not OK, `failed` when it never arrives.
 */
export async function setMetadata(metadata: MediaMetadataInit): Promise<Result<void, NativeError>> {
	let { artwork, ...rest } = metadata;
	let image = largestImage(artwork ?? []);
	if (!image) return call("nowPlaying", "setMetadata", { ...rest });
	let bytes = await readImage(image);
	if (isFailure(bytes)) return bytes;
	return call("nowPlaying", "setMetadata", { ...rest, artwork: bytes.data });
}

/** Sets whether Now Playing shows the item as playing, freezing the progress bar otherwise. */
export async function setPlaybackState(
	state: MediaSessionPlaybackState,
): Promise<Result<void, NativeError>> {
	return call("nowPlaying", "setPlaybackState", { state });
}

/**
 * Sets the progress bar; with no argument it hides it. Fails with `invalid` for a negative
 * duration, a position outside `0…duration`, or a zero `playbackRate`.
 */
export async function setPositionState(
	state?: MediaPositionState,
): Promise<Result<void, NativeError>> {
	return call("nowPlaying", "setPositionState", { ...state });
}

/**
 * Offers `action` in Now Playing and on the media keys, running `handler` when the person
 * chooses it; `null` turns the action off. Setting it again replaces the handler and options.
 */
export async function setActionHandler<Action extends MediaSessionAction>(
	action: Action,
	handler: MediaSessionActionHandler<Action> | null,
	options: MediaSessionActionOptions = {},
): Promise<Result<void, NativeError>> {
	let { seekOffset, playbackRates } = options;
	let result = await call("nowPlaying", "setActionHandler", {
		action,
		enabled: handler !== null,
		seekOffset,
		playbackRates: playbackRates && [...playbackRates],
	});
	if (isFailure(result)) return result;
	if (handler) {
		HANDLERS.set(action, (details) => handler(details as MediaSessionActionDetails<Action>));
	} else HANDLERS.delete(action);
	listen();
	return result;
}

/** Removes the app from Now Playing and turns every action off, dropping their handlers. */
export async function clear(): Promise<Result<void, NativeError>> {
	HANDLERS.clear();
	listen();
	return call("nowPlaying", "clear");
}

/** Keeps exactly one `media-command` listener while any handler exists. */
function listen() {
	if (HANDLERS.size > 0 && !SUBSCRIPTION.stop) {
		SUBSCRIPTION.stop = on("media-command", (details) => HANDLERS.get(details.action)?.(details));
	}
	if (HANDLERS.size === 0 && SUBSCRIPTION.stop) {
		SUBSCRIPTION.stop();
		SUBSCRIPTION.stop = undefined;
	}
}

/** The image with the largest declared area, `any` counting as largest and the first on a tie. */
function largestImage(images: readonly MediaImage[]): MediaImage | undefined {
	let best: { image: MediaImage; area: number } | undefined;
	for (let image of images) {
		let area = imageArea(image.sizes);
		if (!best || area > best.area) best = { image, area };
	}
	return best?.image;
}

/** The largest area in a `sizes` list, `0` when it names none. */
function imageArea(sizes = ""): number {
	let areas = sizes
		.toLowerCase()
		.split(/\s+/)
		.map((size) => {
			if (size === "any") return Number.POSITIVE_INFINITY;
			let [width, height] = size.split("x").map(Number);
			return (width ?? 0) * (height ?? 0) || 0;
		});
	return Math.max(0, ...areas);
}

/** The image's bytes as the base64 Swift decodes. */
async function readImage(image: MediaImage): Promise<Result<string, NativeError>> {
	try {
		let response = await fetch(image.src);
		if (!response.ok) {
			return failure(
				new NativeError("not-found", `Artwork ${image.src} answered ${response.status}.`),
			);
		}
		return success(bytesToBase64(new Uint8Array(await response.arrayBuffer())));
	} catch (error) {
		let reason = error instanceof Error ? error.message : String(error);
		return failure(new NativeError("failed", `Artwork ${image.src} could not be read: ${reason}`));
	}
}
