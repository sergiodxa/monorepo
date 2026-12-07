/**
 * What the About page reports beyond the app itself: the access each declared permission
 * has, where this Mac is once location is granted, the installed voices, the reminders
 * waiting to be shown, and the crash reports the host saved. Only a posted Ask shows a prompt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import * as crashes from "@sdxc/desktop/macos/crashes";
import * as location from "@sdxc/desktop/macos/location";
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as permissions from "@sdxc/desktop/macos/permissions";
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure, isSuccess } from "@sdxc/result";

import type { Notice } from "~/app/services/notice";

import { errorText } from "~/app/services/notice";
import app from "~/config/app";
import { placeOf } from "~/resources/components/live-location";

/** A declared permission with its reason and the access macOS reports for it. */
export interface PermissionRow {
	kind: permissions.PermissionKind;
	/** The reason the config gives, which macOS shows when it asks. */
	reason: string;
	/** `null` when macOS did not answer, such as outside the app. */
	status: permissions.PermissionState | null;
}

/** What the About page lists below the app's details; a part macOS did not answer is `null`. */
export interface Capabilities {
	permissions: PermissionRow[];
	/** Where the notes are written, rounded to about a kilometer; only read once granted. */
	location: string | null;
	voices: number | null;
	/** Saved-note reminders scheduled and not shown yet. */
	pendingReminders: number | null;
	crashes: crashes.CrashReport[] | null;
}

/**
 * Whether macOS answers a permission query for the declared `kind`. Apple Music access is
 * asked for by the music module itself, so it has no row.
 */
function isQueryable(kind: string): kind is permissions.PermissionKind {
	return kind !== "appleMusic";
}

/** The permissions the app declares that macOS reports on, each with its reason, in the config's order. */
function declaredPermissions(): { kind: permissions.PermissionKind; reason: string }[] {
	return Object.entries(app.permissions ?? {}).flatMap(([kind, reason]) =>
		typeof reason === "string" && isQueryable(kind) ? [{ kind, reason }] : [],
	);
}

/** Every declared permission with its status, asked without prompting. */
async function permissionRows(): Promise<PermissionRow[]> {
	return Promise.all(
		declaredPermissions().map(async ({ kind, reason }) => {
			let status = await permissions.query(kind);
			return { kind, reason, status: isSuccess(status) ? status.data : null };
		}),
	);
}

/**
 * This Mac's position as two decimals of latitude and longitude, or `null` unless the
 * location permission is already granted, so the page never makes macOS ask.
 */
async function nearHere(rows: PermissionRow[]): Promise<string | null> {
	let row = rows.find((entry) => entry.kind === "location");
	if (row?.status !== "granted") return null;
	let position = await location.current({ accuracy: "medium", timeout: 5000 });
	if (isFailure(position)) return null;
	return placeOf(position.data);
}

/** Asks macOS for everything the About page lists below the app, at once. */
export async function capabilities(): Promise<Capabilities> {
	let rows = await permissionRows();
	let [near, voices, pending, reports] = await Promise.all([
		nearHere(rows),
		speech.voices(),
		notifications.list(),
		crashes.reports(),
	]);
	return {
		permissions: rows,
		location: near,
		voices: isSuccess(voices) ? voices.data.length : null,
		pendingReminders: isSuccess(pending)
			? pending.data.filter((entry) => !entry.delivered).length
			: null,
		crashes: isSuccess(reports) ? reports.data : null,
	};
}

/**
 * Asks for the declared permission `kind` with the system prompt while macOS has never asked,
 * and otherwise opens its privacy pane in System Settings, where the user changes it. An
 * undeclared kind is refused.
 */
export async function changePermission(kind: string, { t }: I18n): Promise<Notice | undefined> {
	let declared = declaredPermissions().find((entry) => entry.kind === kind);
	if (declared === undefined) return { kind: "warning", title: t("notices.unknownPermission") };
	let state = await permissions.query(declared.kind);
	if (isSuccess(state) && state.data === "prompt") {
		let asked = await permissions.request(declared.kind);
		return isFailure(asked)
			? { kind: "warning", title: t("notices.permissionRefused"), body: errorText(t, asked.error) }
			: undefined;
	}
	let opened = await permissions.openSettings(declared.kind);
	return isFailure(opened)
		? { kind: "warning", title: t("notices.settingsRefused"), body: errorText(t, opened.error) }
		: undefined;
}
