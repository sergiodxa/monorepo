/**
 * What the About page reports beyond the app itself: the access each declared permission
 * has, where this Mac is once location is granted, the installed voices, the reminders
 * waiting to be shown, and the crash reports the host saved. Only status calls run here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { crashes, location, notifications, permissions, speech } from "@sdxc/desktop/native";
import { isFailure, isSuccess } from "@sdxc/result";

import type { Notice } from "~/app/services/notice";

import app from "~/config/app";

/** A declared permission with its reason and the access macOS reports for it. */
export interface PermissionRow {
	kind: permissions.PermissionKind;
	/** The reason the config gives, which macOS shows when it asks. */
	reason: string;
	/** `null` when macOS did not answer, such as outside the app. */
	status: permissions.PermissionStatus | null;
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

/** The permissions the app declares, each with its reason, in the config's order. */
function declaredPermissions(): { kind: permissions.PermissionKind; reason: string }[] {
	return Object.entries(app.permissions ?? {}).flatMap(([kind, reason]) =>
		typeof reason === "string" ? [{ kind: kind as permissions.PermissionKind, reason }] : [],
	);
}

/** Every declared permission with its status, asked without prompting. */
async function permissionRows(): Promise<PermissionRow[]> {
	return Promise.all(
		declaredPermissions().map(async ({ kind, reason }) => {
			let status = await permissions.status(kind);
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
	return `${position.data.latitude.toFixed(2)}, ${position.data.longitude.toFixed(2)}`;
}

/** Asks macOS for everything the About page lists below the app, at once. */
export async function capabilities(): Promise<Capabilities> {
	let rows = await permissionRows();
	let [near, voices, pending, reports] = await Promise.all([
		nearHere(rows),
		speech.voices(),
		notifications.pending(),
		crashes.reports(),
	]);
	return {
		permissions: rows,
		location: near,
		voices: isSuccess(voices) ? voices.data.length : null,
		pendingReminders: isSuccess(pending) ? pending.data.length : null,
		crashes: isSuccess(reports) ? reports.data : null,
	};
}

/**
 * Opens System Settings on the privacy pane of the declared permission `kind`, where the
 * user changes it; an undeclared kind is refused.
 */
export async function changePermission(kind: string): Promise<Notice | undefined> {
	let declared = declaredPermissions().find((entry) => entry.kind === kind);
	if (declared === undefined) return { kind: "warning", title: "Notes does not use that" };
	let opened = await permissions.openSettings(declared.kind);
	return isFailure(opened)
		? { kind: "warning", title: "System Settings did not open", body: opened.error.message }
		: undefined;
}
