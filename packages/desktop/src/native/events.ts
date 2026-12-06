/**
 * Events Swift sends the server bundle: a command chosen from a menu, a setting
 * changed in the Settings window, a link or file the app was asked to open, a click
 * on a notification. Swift calls one global function and this module dispatches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The `globalThis` function Swift calls with each event. */
export const EVENT_GLOBAL = "__sdxcDesktopEvent";

/** Every event Swift sends, by type, with what it carries. */
export interface DesktopEvents {
	/** A declared command ran, from a menu, the dock menu or the menu bar item. */
	command: { command: string; source: "menu" | "dock" | "statusItem" | "shortcut" };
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
	/** The machine is about to sleep or just woke. */
	power: { state: "sleep" | "wake" };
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
