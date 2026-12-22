/**
 * The autosave slot: the running city's save file, kept apart from the player's manual save, and
 * beside it the page's own state (camera, speed, overlays) so a reload continues where the
 * player was looking. Writes report failure instead of throwing, so a full storage never stops play.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { SaveFile } from "~/app/services/engines/catalog";
import type { Speed } from "~/app/services/simulation/protocol";

import { readSaveFile } from "~/app/services/engines/catalog";
import { MONTH } from "~/app/services/simulation/calendar";

import type { Camera } from "./camera";
import type { Overlays } from "./renderer";

/** Where the running city's autosave is kept. */
export const AUTOSAVE_KEY = "civitas:autosave";

/** Where the page's view of the autosaved city is kept, apart from the world. */
export const AUTOSAVE_VIEW_KEY = "civitas:autosave:view";

/** How long after the player's last command the city is autosaved, in milliseconds. */
export const COMMAND_SAVE_DELAY_MS = 2_000;

/** The part of `Storage` the autosave uses. */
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
	file: SaveFile;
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
export function readAutosave(storage: AutosaveStorage): Autosave | null {
	let file = readSaveFile(parse(storage.getItem(AUTOSAVE_KEY)));
	if (file === null) return null;
	let view = parse(storage.getItem(AUTOSAVE_VIEW_KEY));
	return { file, view: isViewState(view) ? view : null };
}

/** Writes the city to the autosave slot, reporting a storage error such as a full quota. */
export function writeAutosave(storage: AutosaveStorage, file: SaveFile): Result<null, Error> {
	try {
		storage.setItem(AUTOSAVE_KEY, JSON.stringify(file));
		return success(null);
	} catch (error) {
		return failure(error instanceof Error ? error : new Error(String(error)));
	}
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

/** Whether the clock crossed into a new month between two minutes of the game's time. */
export function monthTurned(before: number, after: number): boolean {
	return Math.floor(after / MONTH) > Math.floor(before / MONTH);
}
