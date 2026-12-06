/**
 * The app's Dock icon: the red badge, bounces asking for attention, and a progress bar
 * drawn over the icon for long work. Clearing the progress restores the plain icon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** How `bounce` asks for attention. */
export interface BounceOptions {
	/**
	 * Bounces until the app becomes active, instead of once.
	 *
	 * @default false
	 */
	critical?: boolean;
}

/** Shows `label` on the Dock icon's badge. `0`, `null` and `""` clear it. */
export async function setBadge(label: string | number | null): Promise<Result<void, NativeError>> {
	return call("dock", "setBadge", { label });
}

/** The badge's text, or `null` when the icon has none. */
export async function badge(): Promise<Result<string | null, NativeError>> {
	return call<string | null>("dock", "badge");
}

/**
 * Bounces the Dock icon while the app is in the background and answers the request id
 * `cancelBounce` takes. macOS answers `0` and skips the bounce when the app is active.
 */
export async function bounce(options: BounceOptions = {}): Promise<Result<number, NativeError>> {
	return call<number>("dock", "bounce", { ...options });
}

/** Stops the bounce `bounce` started. */
export async function cancelBounce(id: number): Promise<Result<void, NativeError>> {
	return call("dock", "cancelBounce", { id });
}

/** Draws a progress bar filled to `fraction` (0 to 1) over the icon; `null` removes it. */
export async function setProgress(fraction: number | null): Promise<Result<void, NativeError>> {
	return call("dock", "setProgress", { fraction });
}

/**
 * Replaces the app's icon in the Dock and the app switcher with a PNG, as base64, until the
 * app quits; `null` restores the bundle's icon. Fails with `invalid` for data that is not an image.
 *
 * @example await dock.setIcon(unreadIconBase64);
 */
export async function setIcon(png: string | null): Promise<Result<void, NativeError>> {
	return call("dock", "setIcon", { png });
}
