/**
 * The autosave slot: the running city's save in the save store, apart from the player's
 * manual save, and the page's own state (camera, speed, overlays) in localStorage so a reload
 * continues where the player was looking. Writes report failure, so a full storage never stops play.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Speed } from "~/app/services/simulation/protocol";

import { MONTH } from "~/app/services/simulation/calendar";

import type { Camera } from "./camera";
import type { Locale } from "./language";
import type { Overlays } from "./renderer";
import type { Saved, SaveStore } from "./save-store";

/** Where the page's view of the autosaved city is kept, apart from the world. */
export const AUTOSAVE_VIEW_KEY = "civitas:autosave:view";

/** How long after the player's last command the city is autosaved, in milliseconds. */
export const COMMAND_SAVE_DELAY_MS = 2_000;

/** The part of `Storage` the view state uses. */
export interface AutosaveStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

/** How the player was looking at the city: restored with it, never part of the world. */
export interface ViewState {
	camera: Camera;
	speed: Speed;
	overlays: Overlays;
	/** The growth notice the player dismissed, by the reason it gave; absent in older saves. */
	dismissedHint?: string | null;
}

/** What the autosave slot holds: the city, and how the player was looking at it when present. */
export interface Autosave {
	saved: Saved;
	view: ViewState | null;
}

/** `text` parsed as JSON, or undefined when it is missing or malformed. */
function parse(text: string | null): unknown {
	if (text === null) return undefined;
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

/** Whether `value` has the shape of a saved view; an unreadable one is dropped, never the city. */
function isViewState(value: unknown): value is ViewState {
	if (typeof value !== "object" || value === null) return false;
	let { camera, speed, overlays } = value as Partial<ViewState>;
	return (
		typeof camera?.x === "number" &&
		typeof camera.y === "number" &&
		typeof camera.zoom === "number" &&
		[0, 1, 2, 3, 4].includes(speed as number) &&
		typeof overlays === "object" &&
		overlays !== null
	);
}

/** The autosaved city, or null when the slot is empty or holds no readable save. */
export async function readAutosave(
	saves: SaveStore,
	storage: AutosaveStorage,
): Promise<Autosave | null> {
	let saved = await saves.read("autosave");
	if (saved === null) return null;
	let view = parse(storage.getItem(AUTOSAVE_VIEW_KEY));
	return { saved, view: isViewState(view) ? view : null };
}

/** Writes the city to the autosave slot, reporting a storage error such as a full quota. */
export function writeAutosave(saves: SaveStore, saved: Saved): Promise<Result<null, Error>> {
	return saves.write("autosave", saved);
}

/** Writes how the player is looking at the city; small and synchronous, so safe while unloading. */
export function writeViewState(storage: AutosaveStorage, view: ViewState): Result<null, Error> {
	try {
		storage.setItem(AUTOSAVE_VIEW_KEY, JSON.stringify(view));
		return success(null);
	} catch (error) {
		return failure(error instanceof Error ? error : new Error(String(error)));
	}
}

/**
 * Why a save could not be kept, in the player's words: a browser out of room says so plainly,
 * any other refusal gives the browser's own reason.
 */
export function saveErrorText(locale: Locale, error: Error): string {
	if (error.name === "QuotaExceededError") return locale.t("saves.full");
	return error.message;
}

/** Whether the clock crossed into a new month between two minutes of the game's time. */
export function monthTurned(before: number, after: number): boolean {
	return Math.floor(after / MONTH) > Math.floor(before / MONTH);
}
