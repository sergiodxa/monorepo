/**
 * The app's Dock tile: the red badge, bounces asking for attention, a progress bar over the
 * icon, a replacement icon and the tile's menu. The tile is one per app, so every function
 * changes it in place, and `null` hands each piece back to what the bundle and config declare.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { MenuItemSpec } from "../config.js";

import { bytesToBase64 } from "../base64.js";

import type { NativeFile } from "./files.js";

import { call, NativeError } from "./call.js";

/** How `bounce` asks for attention. */
export interface BounceOptions {
	/**
	 * Bounces until the app becomes active, instead of once.
	 *
	 * @default false
	 */
	critical?: boolean;
	/** Aborting it stops the bounce; macOS also stops it when the app becomes active. */
	signal?: AbortSignal;
}

/** An image `setIcon` accepts: its bytes in any format macOS reads, or a file holding them. */
export type DockIcon = ArrayBuffer | ArrayBufferView | Blob | Response | NativeFile;

/**
 * Shows `label` on the Dock icon's badge until the app quits. A number is a count: it shows
 * rounded, and `0` or less clears the badge, as do `null` and `""`. A number that is not
 * finite fails with `invalid`.
 *
 * @example await dock.setBadge(unread);
 */
export async function setBadge(label: string | number | null): Promise<Result<void, NativeError>> {
	if (typeof label !== "number") return call("dock", "setBadge", { label: label || null });
	if (!Number.isFinite(label)) {
		return failure(new NativeError("invalid", `A badge count must be finite, not ${label}.`));
	}
	let count = Math.round(label);
	return call("dock", "setBadge", { label: count > 0 ? count : null });
}

/**
 * Bounces the Dock icon while the app is in the background; an active app gets no bounce.
 * Aborting `signal` stops a bounce still running, so a request's signal ends the bounce it asked for.
 *
 * @example await dock.bounce({ critical: true, signal: AbortSignal.timeout(10_000) });
 */
export async function bounce(options: BounceOptions = {}): Promise<Result<void, NativeError>> {
	let { signal, critical = false } = options;
	return call("dock", "bounce", { critical }, { signal, ongoing: true });
}

/**
 * Draws a progress bar over the icon: filled to `fraction`, clamped to 0 through 1, or
 * moving back and forth for `"indeterminate"` work of unknown length; `null` removes it.
 * A fraction that is not finite fails with `invalid`.
 *
 * @example await dock.setProgress(done / total);
 */
export async function setProgress(
	fraction: number | "indeterminate" | null,
): Promise<Result<void, NativeError>> {
	if (fraction === "indeterminate") return call("dock", "setProgress", { indeterminate: true });
	if (typeof fraction === "number" && !Number.isFinite(fraction)) {
		return failure(
			new NativeError("invalid", `A progress fraction must be finite, not ${fraction}.`),
		);
	}
	return call("dock", "setProgress", { fraction });
}

/**
 * Replaces the app's icon in the Dock and the app switcher until the app quits; `null`
 * restores the bundle's icon. Fails with `invalid` for data macOS cannot read as an image,
 * and `not-found` for a file that does not exist.
 *
 * @example await dock.setIcon(files.file("~/Library/Application Support/Notes/unread.png"));
 * @example await dock.setIcon(await fetch(iconURL));
 */
export async function setIcon(image: DockIcon | null): Promise<Result<void, NativeError>> {
	if (image === null) return call("dock", "setIcon", {});
	if (isNativeFile(image)) return call("dock", "setIcon", { path: image.name });
	let bytes = await bytesOf(image);
	if (isFailure(bytes)) return bytes;
	return call("dock", "setIcon", { data: bytesToBase64(bytes.data) });
}

/**
 * Replaces the menu the Dock icon shows on a right-click until the app quits; `null` restores
 * the config's `dockMenu`, and `[]` shows only the items macOS adds. Fails with `not-found`
 * for a command the config does not declare, and the menu stays as it was.
 *
 * @example await dock.setMenu([{ type: "command", command: "newNote" }, { type: "separator" }, ...recent.map((note) => ({ type: "link", label: note.title, href: `/notes/${note.id}` }))]);
 */
export async function setMenu(items: MenuItemSpec[] | null): Promise<Result<void, NativeError>> {
	return call("dock", "setMenu", { items });
}

/** Whether `image` is a handle from `files.file()`, the one kind of `DockIcon` that is a plain object. */
function isNativeFile(image: DockIcon): image is NativeFile {
	if (image instanceof ArrayBuffer || ArrayBuffer.isView(image)) return false;
	if (typeof Blob !== "undefined" && image instanceof Blob) return false;
	if (typeof Response !== "undefined" && image instanceof Response) return false;
	return true;
}

/** The bytes of `image`; a body that cannot be read, such as a used one, fails `invalid`. */
async function bytesOf(
	image: ArrayBuffer | ArrayBufferView | Blob | Response,
): Promise<Result<Uint8Array, NativeError>> {
	if (ArrayBuffer.isView(image)) {
		return success(new Uint8Array(image.buffer, image.byteOffset, image.byteLength));
	}
	if (image instanceof ArrayBuffer) return success(new Uint8Array(image));
	let body = await wrap(() => image.arrayBuffer());
	if (isFailure(body)) return failure(new NativeError("invalid", body.error.message));
	return success(new Uint8Array(body.data));
}
