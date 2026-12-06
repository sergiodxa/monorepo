/**
 * The `dialogs` native module: open and save panels and alerts. Each shows as a sheet
 * on the window the user is working in, else app-modal, and resolves once the user
 * answers; a cancelled panel succeeds with `null`, so cancelling needs no error branch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** Options both file panels take. */
export interface FilePanelOptions {
	title?: string;
	/** File extensions the user may pick, with or without the dot; any file when omitted. */
	extensions?: string[];
	/** The folder the panel starts in; `~` expands to the home folder. */
	directory?: string;
}

/** What `openFile()` lets the user pick. */
export interface OpenFileOptions extends FilePanelOptions {
	/** The confirm button's label. */
	prompt?: string;
	/** @default false */
	multiple?: boolean;
	/** @default false */
	directories?: boolean;
	/** @default true */
	files?: boolean;
}

/** What `saveFile()` suggests. */
export interface SaveFileOptions extends FilePanelOptions {
	defaultName?: string;
}

/** What `message()` shows. */
export interface MessageOptions {
	message: string;
	detail?: string;
	/** @default "info" */
	style?: "info" | "warning" | "critical";
	/**
	 * Button labels, the first one the default.
	 *
	 * @default ["OK"]
	 */
	buttons?: string[];
	/** Shows a "do not show again" checkbox with this label. */
	suppressible?: string;
}

/** How the user answered `message()`. */
export interface MessageAnswer {
	/** The index in `buttons` of the button pressed. */
	button: number;
	/** Whether the `suppressible` checkbox was ticked. */
	suppressed: boolean;
}

/**
 * Asks the user for files or folders and answers their paths, or `null` when they
 * cancelled. Fails with `invalid` when both `files` and `directories` are false.
 */
export async function openFile(
	options: OpenFileOptions = {},
): Promise<Result<string[] | null, NativeError>> {
	return call<string[] | null>("dialogs", "openFile", { ...options });
}

/** Asks the user where to save and answers the chosen path, or `null` when they cancelled. */
export async function saveFile(
	options: SaveFileOptions = {},
): Promise<Result<string | null, NativeError>> {
	return call<string | null>("dialogs", "saveFile", { ...options });
}

/**
 * Shows an alert and answers the button pressed. Fails with `invalid` for an empty
 * message, an empty `buttons` list or an unknown style.
 */
export async function message(
	options: MessageOptions,
): Promise<Result<MessageAnswer, NativeError>> {
	return call<MessageAnswer>("dialogs", "message", { ...options });
}
