/**
 * The `dialogs` native module: open and save panels, alerts and confirmations. Each shows
 * as a sheet on the window the user is working in, else app-modal, and resolves once the
 * user answers; a cancelled panel succeeds with `null`, so cancelling needs no error branch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { NativeError, call } from "./call.js";

/** Options every dialog takes. */
export interface DialogOptions {
	/** Closes the dialog when aborted, and the call fails with `aborted`. */
	signal?: AbortSignal;
}

/** Options both file panels take. */
export interface PanelOptions extends DialogOptions {
	/** The text shown at the top of the panel. */
	message?: string;
	/** The confirm button's label. */
	prompt?: string;
	/**
	 * What the user may pick: a file extension, with or without the dot, or a uniform type
	 * identifier such as `public.image`, told apart by the dot inside it. Any file when omitted.
	 */
	types?: string[];
	/** The folder the panel starts in; `~` expands to the home folder. */
	directory?: string;
	/** @default false */
	showHiddenFiles?: boolean;
}

/** What `open()` lets the user pick. */
export interface OpenOptions extends PanelOptions {
	/** @default "files" */
	select?: "files" | "directories" | "any";
	/** Answers every picked path instead of one. */
	multiple?: boolean;
}

/** What `save()` suggests. */
export interface SaveOptions extends PanelOptions {
	suggestedName?: string;
}

/** The text and look both alerts share. */
interface AlertText extends DialogOptions {
	message: string;
	detail?: string;
	/** @default "info" */
	style?: "info" | "warning" | "critical";
	/** Shows a checkbox with this label, answered as `checked`. */
	checkbox?: string;
}

/** What `alert()` shows. */
export interface AlertOptions extends AlertText {
	/**
	 * Button labels, the first one pressed by Return.
	 *
	 * @default ["OK"]
	 */
	buttons?: string[];
	/** The label, one of `buttons`, of the button Escape presses. */
	cancel?: string;
}

/** How the user answered `alert()`. */
export interface AlertAnswer {
	/** The label of the button pressed. */
	button: string;
	/** Whether the `checkbox` was ticked; `false` without one. */
	checked: boolean;
}

/** What `confirm()` asks. */
export interface ConfirmOptions extends Omit<AlertText, "checkbox"> {
	/**
	 * The label of the button that confirms, pressed by Return.
	 *
	 * @default "OK"
	 */
	confirm?: string;
	/**
	 * The label of the button that declines, pressed by Escape.
	 *
	 * @default "Cancel"
	 */
	cancel?: string;
}

/**
 * Asks the user for a file or folder and answers its path, every picked path with
 * `multiple: true`, or `null` when they cancelled. Fails with `invalid` for an unknown
 * `select` or a type that is neither an extension nor a known identifier.
 *
 * @example let picked = await dialogs.open({ types: ["md", "txt"], directory: "~/Documents" });
 */
export async function open(
	options: OpenOptions & { multiple: true },
): Promise<Result<string[] | null, NativeError>>;
export async function open(
	options?: OpenOptions & { multiple?: false },
): Promise<Result<string | null, NativeError>>;
export async function open(
	options?: OpenOptions,
): Promise<Result<string | string[] | null, NativeError>>;
export async function open(
	options: OpenOptions = {},
): Promise<Result<string | string[] | null, NativeError>> {
	return show<string | string[] | null>("open", options);
}

/**
 * Asks the user where to save and answers the chosen path, or `null` when they cancelled.
 *
 * @example let path = await dialogs.save({ suggestedName: "notes.md", types: ["md"] });
 */
export async function save(options: SaveOptions = {}): Promise<Result<string | null, NativeError>> {
	return show<string | null>("save", options);
}

/**
 * Shows an alert and answers the label of the button pressed. Fails with `invalid` for an
 * empty message, an empty `buttons` list, a `cancel` missing from `buttons` or an unknown style.
 *
 * @example let answer = await dialogs.alert({ message: "Delete 3 notes?", buttons: ["Delete", "Cancel"], cancel: "Cancel" });
 */
export async function alert(options: AlertOptions): Promise<Result<AlertAnswer, NativeError>> {
	return show<AlertAnswer>("alert", options);
}

/**
 * Asks a yes-or-no question and answers whether the user pressed the confirm button.
 * Fails with `invalid` when both buttons share a label, since the answer could not tell them apart.
 *
 * @example let yes = await dialogs.confirm({ message: "Delete 3 notes?", confirm: "Delete", style: "critical" });
 */
export async function confirm(options: ConfirmOptions): Promise<Result<boolean, NativeError>> {
	let { confirm: yes = "OK", cancel = "Cancel", ...text } = options;
	if (yes === cancel) {
		return failure(
			new NativeError("invalid", "confirm needs different confirm and cancel labels."),
		);
	}
	let answer = await alert({ ...text, buttons: [yes, cancel], cancel });
	if (isFailure(answer)) return answer;
	return success(answer.data.button === yes);
}

/**
 * Shows the dialog `method` names with `options`. With a signal the call carries an id,
 * so aborting asks Swift to dismiss that dialog, which then fails with `aborted`.
 */
async function show<Value>(
	method: string,
	options: DialogOptions & object,
): Promise<Result<Value, NativeError>> {
	let { signal, ...args } = options;
	if (signal === undefined) return call<Value>("dialogs", method, args);
	if (signal.aborted) return failure(new NativeError("aborted", "The dialog was aborted."));
	let id = generateUUID();
	let abort = () => void call("dialogs", "dismiss", { id });
	signal.addEventListener("abort", abort, { once: true });
	let answer = await call<Value>("dialogs", method, { ...args, id });
	signal.removeEventListener("abort", abort);
	return answer;
}
