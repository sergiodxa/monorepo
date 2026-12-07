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
import type { BluetoothDisconnectEvent, BluetoothValueEvent } from "./bluetooth.js";
import type { CrashEvent } from "./crashes.js";
import type { FilesEvent } from "./files.js";
import type { IntentRequest } from "./intents.js";
import type { LocationEvent } from "./location.js";
import type { NavigationEvent } from "./navigation.js";
import type { RemoteAddress } from "./net.js";
import type { NotificationRequest } from "./notifications.js";
import type { MediaCommandEvent } from "./now-playing.js";
import type { ThermalState } from "./power.js";
import type { ProcessOutput } from "./process.js";
import type { Display } from "./screen.js";
import type { ServiceRequest } from "./services.js";
import type { SettingEvent } from "./settings.js";
import type { ShazamEvent } from "./shazam.js";
import type { UpdateProgress } from "./updates.js";

/** The `globalThis` function Swift calls with each event. */
export const EVENT_GLOBAL = "__sdxcDesktopEvent";

/** Every event Swift sends, by type, with what it carries. */
export interface DesktopEvents {
	/**
	 * A command ran, from a menu, the dock menu, the menu bar item, a page's context menu,
	 * the tab bar or the Settings window. `context` is the clicked element's `data-mac-context`, so the
	 * server knows which record a context menu was opened on.
	 */
	command: {
		command: string;
		source: "menu" | "dock" | "status-item" | "shortcut" | "context-menu" | "tab-bar" | "settings";
		context?: string;
	};
	/** A hotkey the runner bound was pressed, in any app; `hotkey` is its catalog key. */
	hotkey: { hotkey: string };
	/**
	 * A setting changed in the Settings window, a page's setting control, or through
	 * `settings.set` or `reset`; typed by key once the app declares `SettingsTypes`.
	 */
	setting: SettingEvent;
	/** The user's contacts changed, in the Contacts app or by sync; read them again. */
	"contacts:change": Record<string, never>;
	/** The app was asked to open a URL with one of its schemes. */
	"open-url": { url: string };
	/**
	 * The app was asked to open a file from Finder, Open Recent or a drop on its Dock icon;
	 * several files arrive as one event each.
	 */
	"open-file": { path: string };
	/**
	 * Files from Finder were dropped on an element marked `data-mac-drop` in window
	 * `window`. `target` is that attribute's value, `context` the nearest
	 * `data-mac-context`, and `x`/`y` the drop point in the page's CSS pixels.
	 */
	drop: {
		window: string;
		paths: string[];
		target: string;
		context: string | null;
		x: number;
		y: number;
	};
	/**
	 * The app was asked to continue an activity from Handoff or search (`source:
	 * "activity"`) or a Spotlight item (`"spotlight"`, with its `id` and `domain`). The active window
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
		| {
				source: "spotlight";
				type: string;
				path: string | null;
				id: string;
				domain: string | null;
		  };
	/**
	 * A notification was clicked, one of its actions chosen, or it was dismissed; a runner
	 * from `notifications.createNotifications` answers it through the kind's handler.
	 */
	notification: NotificationRequest;
	/**
	 * Another app ran one of `config.services` on its selection. The runner from
	 * `services.createServices()` answers it; other listeners only observe the run.
	 */
	service: ServiceRequest;
	/**
	 * Shortcuts, Siri or Spotlight ran one of `config.intents`. The runner from
	 * `intents.createIntents()` answers it; other listeners only observe the run.
	 */
	intent: IntentRequest;
	/**
	 * The host crashed in an earlier run (`report`, sent every launch until `crashes.clear`),
	 * a page's web content process or the server process ended (`process`), or a script threw
	 * an error nothing caught (`script`).
	 */
	crash: CrashEvent;
	/** The system switched between light and dark. */
	appearance: { dark: boolean };
	/** The app became active or went to the background. */
	activity: { active: boolean };
	/**
	 * The Mac is about to sleep or woke, its screen locked or unlocked, it switched to
	 * battery, a power adapter or a UPS, its thermal pressure changed to `thermal`, or
	 * Low Power Mode turned on or off.
	 */
	power:
		| { state: "sleep" | "wake" | "lock" | "unlock" | "battery" | "ac" | "ups" }
		| { state: "thermal"; thermal: ThermalState }
		| { state: "low-power"; lowPowerMode: boolean };
	/**
	 * Window `id` gained or lost focus, closed, was minimized, entered full screen, or came
	 * back from the Dock or full screen (`restore`). `resize` and `move` arrive once the
	 * window holds still, at the end of a live resize or 250ms after the last change.
	 */
	window: {
		id: string;
		state: "focus" | "blur" | "close" | "resize" | "move" | "minimize" | "restore" | "fullscreen";
	};
	/**
	 * A tab was shown (`select`), a tab or sheet landed on a path (`visit`), or a background
	 * tab's web view was freed (`unload`); `navigation.on` filters these by state.
	 */
	navigation: NavigationEvent;
	/** A display was connected, removed, rearranged or changed resolution. */
	screen: { displays: Display[] };
	/** How `updates.install()` is progressing. */
	update: UpdateProgress;
	/**
	 * A download a page started ended. `path` is where it was saved in ~/Downloads,
	 * or `null` when it failed before a file was chosen.
	 */
	download: { path: string | null; url: string; state: "finished" | "failed" };
	/** A position or failure for a `location.watch()` iterable; the iterable reads these for you. */
	location: LocationEvent;
	/** A batch of changes from a running `files` watch; `ended` when the watched path went away. */
	files: FilesEvent;
	/** A piece of a streamed `ai` answer, then its end; `ai.stream()` reads these for you. */
	ai: AIStreamEvent;
	/** A recording's level while `levels` is on, when it pauses or resumes, and its end. */
	audio: AudioEvent;
	/** A Now Playing control or media key pressed; `nowPlaying.setActionHandler` reads these for you. */
	"media-command": MediaCommandEvent;
	/** A song recognized by a `shazam.listen()` iterable; the iterable reads these for you. */
	shazam: ShazamEvent;
	/** A chunk of a spawned process's stdout or stderr, then its exit, always last. */
	"process-output": ProcessOutput;
	/** A value for a `bluetooth` subscription; the `subscribe()` iterable yields it for you. */
	"bluetooth-value": BluetoothValueEvent;
	/** A connected `bluetooth` device dropped; its `Peripheral` reads this for you. */
	"bluetooth-disconnect": BluetoothDisconnectEvent;
	/** Bytes for `net` socket `id`, as text or, for `encoding: "bytes"`, base64; the socket yields them for you. */
	"net-data": { id: string; data: string };
	/** `net` socket, server or UDP port `id` closed, with the failure's code as `error`; the `net` objects read it for you. */
	"net-close": { id: string; error: string | null };
	/** A client of the `net.listen()` server `server`, as socket `id`; the server yields it for you. */
	"net-connection": { server: string; id: string; remote: RemoteAddress };
	/** A datagram for the `net.bind()` port `id`, as text or base64 like `net-data`; the port yields it for you. */
	"net-message": { id: string; data: string; remote: RemoteAddress };
}

/** The type of an event Swift sends. */
export type DesktopEventType = keyof DesktopEvents;

/** A listener for events of type `Type`. */
export type DesktopListener<Type extends DesktopEventType> = (detail: DesktopEvents[Type]) => void;

/** How long a listener given to {@link on} stays subscribed. */
export interface DesktopListenerOptions {
	/** Stops the listener when it aborts; an already aborted signal subscribes nothing. */
	signal?: AbortSignal;
	/** Stops the listener after the first event it receives. */
	once?: boolean;
}

/** Listeners by event type. */
const LISTENERS = new Map<DesktopEventType, Set<DesktopListener<DesktopEventType>>>();

/**
 * Calls `listener` with every event of `type` Swift sends until the returned function
 * runs, `signal` aborts, or, with `once`, the first event arrives. The first listener
 * installs the global Swift calls.
 *
 * @example on("command", ({ command }) => run(command), { signal: controller.signal });
 * @example on("open-url", ({ url }) => open(url), { once: true });
 */
export function on<Type extends DesktopEventType>(
	type: Type,
	listener: DesktopListener<Type>,
	options: DesktopListenerOptions = {},
): () => void {
	let { signal, once = false } = options;
	if (signal?.aborted) return () => {};
	installEventGlobal();
	let listeners = LISTENERS.get(type) ?? new Set();
	LISTENERS.set(type, listeners);
	let stop = () => {
		listeners.delete(stored);
		signal?.removeEventListener("abort", stop);
	};
	let typed = listener as DesktopListener<DesktopEventType>;
	let stored: DesktopListener<DesktopEventType> = once
		? (detail) => {
				stop();
				typed(detail);
			}
		: typed;
	listeners.add(stored);
	signal?.addEventListener("abort", stop, { once: true });
	return stop;
}

/**
 * Hands one event to the listeners of `type` on a microtask each, so a listener that
 * throws does not stop the others, and one stopped before its turn receives nothing.
 */
export function dispatch(type: string, detail: unknown): void {
	let listeners = LISTENERS.get(type as DesktopEventType);
	if (!listeners) return;
	for (let listener of listeners) {
		queueMicrotask(() => {
			if (listeners.has(listener)) listener(detail as DesktopEvents[DesktopEventType]);
		});
	}
}

/** Installs the function Swift calls, once. */
export function installEventGlobal(): void {
	if (typeof Reflect.get(globalThis, EVENT_GLOBAL) === "function") return;
	Reflect.set(globalThis, EVENT_GLOBAL, (type: string, detail: unknown) => dispatch(type, detail));
}
