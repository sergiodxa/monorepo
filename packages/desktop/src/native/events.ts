/**
 * Events Swift sends the server bundle: a command chosen from a menu, a setting
 * changed in the Settings window, a link or file the app was asked to open, a click
 * on a notification. Swift calls one global function and this module dispatches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ThermalState } from "./power.js";
import type { Display } from "./screen.js";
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
		source: "menu" | "dock" | "statusItem" | "shortcut" | "context-menu" | "global-shortcut";
		context?: string;
	};
	/** A setting changed in the Settings window or through `settings.set`. */
	setting: { key: string; value: unknown };
	/** The app was asked to open a URL with one of its schemes. */
	"open-url": { url: string };
	/** The app was asked to open a file from Finder. */
	"open-file": { path: string };
	/** A notification was clicked, or one of its actions chosen. */
	notification: { id: string; action: string | null; data: Record<string, string> };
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
