/**
 * Events Swift sends the server bundle: a command chosen from a menu, a setting
 * changed in the Settings window, a link or file the app was asked to open, a click
 * on a notification. Swift calls one global function and this module dispatches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AIStreamEvent } from "./ai.js";
import type { AudioEvent } from "./audio.js";
import type { CrashEvent } from "./crashes.js";
import type { IntentRequest } from "./intents.js";
import type { Position } from "./location.js";
import type { RemoteAddress } from "./net.js";
import type { MediaCommandEvent } from "./now-playing.js";
import type { ThermalState } from "./power.js";
import type { ProcessOutput } from "./process.js";
import type { Display } from "./screen.js";
import type { ServiceRequest } from "./services.js";
import type { ShazamEvent } from "./shazam.js";
import type { UpdateProgress } from "./updates.js";

/** The `globalThis` function Swift calls with each event. */
export const EVENT_GLOBAL = "__sdxcDesktopEvent";

/** Every event Swift sends, by type, with what it carries. */
export interface DesktopEvents {
	/**
	 * A command ran, from a menu, the dock menu, the menu bar item, a page's context menu or
	 * a global shortcut. `context` is the clicked element's `data-desktop-context`, so the
	 * server knows which record a context menu was opened on.
	 */
	command: {
		command: string;
		source:
			| "menu"
			| "dock"
			| "statusItem"
			| "shortcut"
			| "context-menu"
			| "global-shortcut"
			| "tab-bar";
		context?: string;
	};
	/** A setting changed in the Settings window or through `settings.set`. */
	setting: { key: string; value: unknown };
	/** The app was asked to open a URL with one of its schemes. */
	"open-url": { url: string };
	/**
	 * The app was asked to open a file from Finder, Open Recent or a drop on its Dock icon;
	 * several files arrive as one event each.
	 */
	"open-file": { path: string };
	/**
	 * Files from Finder were dropped on an element marked `data-desktop-drop` in window
	 * `window`. `target` is that attribute's value, `context` the nearest
	 * `data-desktop-context`, and `x`/`y` the drop point in the page's CSS pixels.
	 */
	drop: {
		window: number;
		paths: string[];
		target: string;
		context: string | null;
		x: number;
		y: number;
	};
	/**
	 * The app was asked to continue an activity from Handoff or search (`source:
	 * "activity"`) or a Spotlight item (`"spotlight"`, with its `id`). The active window
	 * has already opened `path` when it is known.
	 */
	continue:
		| {
				source: "activity";
				type: string;
				path: string | null;
				title: string | null;
				url: string | null;
		  }
		| { source: "spotlight"; type: string; path: string | null; id: string };
	/**
	 * A notification was clicked (`action: null`), one of its actions chosen, or it was
	 * dismissed (`"dismiss"`, with `reportDismiss`). `reply` is the text typed in a reply action.
	 */
	notification: { id: string; action: string | null; data: Record<string, string>; reply?: string };
	/**
	 * Another app ran one of `config.services` on its selection. A service with return types
	 * waits for `services.reply(id, text)`, which replaces the selection.
	 */
	service: ServiceRequest;
	/** Shortcuts, Siri or Spotlight ran one of `config.intents`; `intents.reply(id, text)` answers it. */
	intent: IntentRequest;
	/**
	 * The host crashed in an earlier run (`native`, sent every launch until `crashes.clear`),
	 * a web content process ended, or a script threw an error nothing caught.
	 */
	crash: CrashEvent;
	/** The system switched between light and dark. */
	appearance: { dark: boolean };
	/** The app became active or went to the background. */
	activity: { active: boolean };
	/**
	 * The Mac is about to sleep or woke, its screen locked or unlocked, it switched to
	 * battery or a power adapter, or its thermal pressure changed to `thermal`.
	 */
	power:
		| { state: "sleep" | "wake" | "lock" | "unlock" | "battery" | "ac" }
		| { state: "thermal"; thermal: ThermalState };
	/**
	 * Window `id` gained or lost focus, closed, was minimized, entered full screen, or came
	 * back from the Dock or full screen (`restore`). `resize` and `move` arrive once the
	 * window holds still, at the end of a live resize or 250ms after the last change.
	 */
	window: {
		id: number;
		state: "focus" | "blur" | "close" | "resize" | "move" | "minimize" | "restore" | "fullscreen";
	};
	/** A display was connected, removed, rearranged or changed resolution. */
	screen: { displays: Display[] };
	/** How `updates.install()` is progressing. */
	update: UpdateProgress;
	/**
	 * A download a page started ended. `path` is where it was saved in ~/Downloads,
	 * or `null` when it failed before a file was chosen.
	 */
	download: { path: string | null; url: string; state: "finished" | "failed" };
	/** A new position, sent between `location.watch()` and `location.unwatch()`. */
	location: Position;
	/** A piece of a streamed `ai` answer, then its end; `ai.stream()` reads these for you. */
	ai: AIStreamEvent;
	/** A recording's level while `levels` is on, and the end of every recording. */
	audio: AudioEvent;
	/** A Now Playing control or media key the app enabled with `nowPlaying.enableCommands`. */
	"media-command": MediaCommandEvent;
	/** A song recognized by a `shazam.listen()` iterable; the iterable reads these for you. */
	shazam: ShazamEvent;
	/** A chunk of a spawned process's stdout or stderr, then its exit, always last. */
	"process-output": ProcessOutput;
	/** Bytes that arrived on `net` connection `id`. */
	"net-data": { id: string; data: string };
	/** Connection, server or UDP port `id` closed; `error` says why when it failed. */
	"net-close": { id: string; error: string | null };
	/** A client connected to the `net.listen()` server `server`, as connection `id`. */
	"net-connection": { server: string; id: string; remote: RemoteAddress };
	/** A datagram arrived on the UDP port `net.bind()` answered as `id`. */
	"net-message": { id: string; data: string; remote: RemoteAddress };
}

/** The type of an event Swift sends. */
export type DesktopEventType = keyof DesktopEvents;

/** A listener for events of type `Type`. */
export type DesktopListener<Type extends DesktopEventType> = (detail: DesktopEvents[Type]) => void;

/** Listeners by event type. */
const LISTENERS = new Map<DesktopEventType, Set<DesktopListener<DesktopEventType>>>();

/**
 * Calls `listener` with every event of `type` Swift sends, and returns a function
 * that stops it. The first listener installs the global Swift calls.
 */
export function on<Type extends DesktopEventType>(
	type: Type,
	listener: DesktopListener<Type>,
): () => void {
	installEventGlobal();
	let listeners = LISTENERS.get(type) ?? new Set();
	LISTENERS.set(type, listeners);
	// The map stores listeners under their own type, so the widened entry is read back as `Type`.
	let stored = listener as DesktopListener<DesktopEventType>;
	listeners.add(stored);
	return () => listeners.delete(stored);
}

/** Hands one event to its listeners; a listener that throws does not stop the others. */
export function dispatch(type: string, detail: unknown): void {
	let listeners = LISTENERS.get(type as DesktopEventType);
	if (!listeners) return;
	for (let listener of listeners) {
		queueMicrotask(() => listener(detail as DesktopEvents[DesktopEventType]));
	}
}

/** Installs the function Swift calls, once. */
export function installEventGlobal(): void {
	if (typeof Reflect.get(globalThis, EVENT_GLOBAL) === "function") return;
	Reflect.set(globalThis, EVENT_GLOBAL, (type: string, detail: unknown) => dispatch(type, detail));
}
