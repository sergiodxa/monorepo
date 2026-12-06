/**
 * The `notifications` native module: asks macOS for permission and posts, schedules
 * and withdraws notifications. A click, a chosen action or a typed reply arrives as a
 * `notification` event through `on("notification", …)`, with the id and data given to `show()`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** Whether the app may post notifications; `provisional` ones arrive quietly in Notification Center. */
export type NotificationPermission = "granted" | "denied" | "not-determined" | "provisional";

/** A button on a notification. Choosing it emits a `notification` event with `action` set to `id`. */
export interface NotificationAction {
	id: string;
	title: string;
	/** Draws the button in red, for an action that deletes or discards. */
	destructive?: boolean;
	/** Runs the action with the app left where it is, as a snooze or a reply usually should. */
	background?: boolean;
	/** Turns the button into a text field; what the user types arrives as the event's `reply`. */
	reply?: { placeholder?: string; button?: string };
}

/** What `show()` posts. */
export interface NotificationOptions {
	/** Reusing an id replaces the earlier notification. A new id is generated when omitted. */
	id?: string;
	title: string;
	subtitle?: string;
	body?: string;
	/**
	 * Plays the default sound.
	 *
	 * @default true
	 */
	sound?: boolean;
	/** Handed back in the `notification` event when it is clicked. */
	data?: Record<string, string>;
	actions?: NotificationAction[];
	/** Delivers it at this moment instead of now; a moment already past delivers it now. */
	at?: Date | string;
	/** Delivers it after this many seconds, when `at` is not given. */
	delaySeconds?: number;
	/** Groups notifications sharing it in Notification Center. */
	threadId?: string;
	/** Emits a `notification` event with `action: "dismiss"` when the user clears it. */
	reportDismiss?: boolean;
}

/** A notification scheduled and not delivered yet. */
export interface PendingNotification {
	id: string;
	title: string;
	/** When it is delivered, as an ISO 8601 date. */
	at?: string;
}

/** A notification still listed in Notification Center. */
export interface DeliveredNotification {
	id: string;
	title: string;
}

/** The current permission, without asking the user. */
export async function permission(): Promise<Result<NotificationPermission, NativeError>> {
	return call<NotificationPermission>("notifications", "permission");
}

/**
 * Asks the user for permission the first time and answers the resulting permission;
 * later calls answer the permission without asking again. Fails with `failed` when
 * macOS cannot ask, as for an unsigned app.
 */
export async function requestPermission(
	options: { sound?: boolean; badge?: boolean } = {},
): Promise<Result<NotificationPermission, NativeError>> {
	return call<NotificationPermission>("notifications", "requestPermission", { ...options });
}

/**
 * Posts or schedules a notification and answers its id, for `cancel()`. Fails with
 * `denied` when the user turned notifications off, `invalid` for a missing title or a
 * malformed `at`, and `failed` otherwise.
 */
export async function show(options: NotificationOptions): Promise<Result<string, NativeError>> {
	let { at, ...rest } = options;
	let args: Record<string, unknown> = { ...rest };
	if (at !== undefined) args.at = at instanceof Date ? at.toISOString() : at;
	return call<string>("notifications", "show", args);
}

/** Withdraws the notification `id`, whether still scheduled or already delivered. */
export async function cancel(id: string): Promise<Result<void, NativeError>> {
	return call("notifications", "cancel", { id });
}

/** The notifications scheduled and not delivered yet. */
export async function pending(): Promise<Result<PendingNotification[], NativeError>> {
	return call<PendingNotification[]>("notifications", "pending");
}

/** Withdraws every scheduled notification that has not been delivered yet. */
export async function cancelAll(): Promise<Result<void, NativeError>> {
	return call("notifications", "cancelAll");
}

/** The app's notifications still listed in Notification Center. */
export async function delivered(): Promise<Result<DeliveredNotification[], NativeError>> {
	return call<DeliveredNotification[]>("notifications", "delivered");
}

/** Removes the delivered notifications `ids` from Notification Center, or all of them when omitted. */
export async function removeDelivered(ids?: string[]): Promise<Result<void, NativeError>> {
	return call("notifications", "removeDelivered", ids === undefined ? {} : { ids });
}
