/**
 * What each declared permission writes into the bundle: the `Info.plist` usage strings
 * macOS shows when it asks, and the entitlements the hardened runtime and the App Sandbox
 * require. A resource missing from the config stays unreachable, so macOS never prompts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppConfig, PermissionsSpec } from "./config.js";

/** The keys `permissions` takes, each a protected resource the app may ask for. */
export type DeclaredPermission = keyof PermissionsSpec;

/** What one declared permission adds to the bundle. */
interface PermissionEffect {
	/** Every `Info.plist` key that carries the reason, since macOS versions read different ones. */
	usageKeys: string[];
	/** The entitlement that lets a signed app reach the resource, when one exists. */
	entitlement?: string;
}

/** Each permission's usage keys and entitlement, in the order the config documents them. */
const PERMISSION_EFFECTS: Record<DeclaredPermission, PermissionEffect> = {
	camera: {
		usageKeys: ["NSCameraUsageDescription"],
		entitlement: "com.apple.security.device.camera",
	},
	microphone: {
		usageKeys: ["NSMicrophoneUsageDescription"],
		entitlement: "com.apple.security.device.audio-input",
	},
	location: {
		usageKeys: ["NSLocationUsageDescription", "NSLocationWhenInUseUsageDescription"],
		entitlement: "com.apple.security.personal-information.location",
	},
	contacts: {
		usageKeys: ["NSContactsUsageDescription"],
		entitlement: "com.apple.security.personal-information.addressbook",
	},
	calendars: {
		usageKeys: ["NSCalendarsUsageDescription", "NSCalendarsFullAccessUsageDescription"],
		entitlement: "com.apple.security.personal-information.calendars",
	},
	reminders: {
		usageKeys: ["NSRemindersUsageDescription", "NSRemindersFullAccessUsageDescription"],
		entitlement: "com.apple.security.personal-information.calendars",
	},
	photos: {
		usageKeys: ["NSPhotoLibraryUsageDescription"],
		entitlement: "com.apple.security.personal-information.photos-library",
	},
	bluetooth: {
		usageKeys: ["NSBluetoothAlwaysUsageDescription"],
		entitlement: "com.apple.security.device.bluetooth",
	},
	speechRecognition: { usageKeys: ["NSSpeechRecognitionUsageDescription"] },
	appleMusic: { usageKeys: ["NSAppleMusicUsageDescription"] },
};

/** The compilation condition of each permission whose framework the host links on demand. */
const PERMISSION_CONDITIONS: Partial<Record<DeclaredPermission, string>> = {
	location: "DESKTOP_LOCATION",
	contacts: "DESKTOP_CONTACTS",
	calendars: "DESKTOP_CALENDARS",
	reminders: "DESKTOP_CALENDARS",
	photos: "DESKTOP_PHOTOS",
	bluetooth: "DESKTOP_BLUETOOTH",
	speechRecognition: "DESKTOP_SPEECH_RECOGNITION",
};

/**
 * The `Info.plist` usage strings for the declared permissions, every key a resource reads
 * set to its reason. An empty reason is left out, because macOS rejects one.
 */
export function usageDescriptions(
	permissions: PermissionsSpec | undefined,
): Record<string, string> {
	let entries: Record<string, string> = {};
	for (let [kind, reason] of declared(permissions)) {
		for (let key of PERMISSION_EFFECTS[kind].usageKeys) entries[key] = reason;
	}
	return entries;
}

/** The entitlements the declared permissions need, each listed once. */
export function permissionEntitlements(
	permissions: PermissionsSpec | undefined,
): Record<string, true> {
	let entries: Record<string, true> = {};
	for (let [kind] of declared(permissions)) {
		let { entitlement } = PERMISSION_EFFECTS[kind];
		if (entitlement !== undefined) entries[entitlement] = true;
	}
	return entries;
}

/**
 * The Swift compilation conditions that link each declared permission's framework, so an
 * app links Core Location, Contacts, EventKit, Photos, Core Bluetooth and Speech only for
 * what it declares, and App Store review finds a purpose string for every framework it uses.
 */
export function permissionConditions(permissions: PermissionsSpec | undefined): string[] {
	let conditions = new Set<string>();
	for (let [kind] of declared(permissions)) {
		let condition = PERMISSION_CONDITIONS[kind];
		if (condition !== undefined) conditions.add(condition);
	}
	return [...conditions].flatMap((condition) => ["-D", condition]);
}

/**
 * The App Sandbox entitlements for `config`: outbound network for `fetch()` and updates,
 * the loopback server the pages browse, read-write access to files the user picks and to
 * ~/Downloads, printing, and the declared permissions; nothing else outside its container.
 */
export function sandboxEntitlements(config: Pick<AppConfig, "permissions">): Record<string, true> {
	return {
		"com.apple.security.app-sandbox": true,
		"com.apple.security.network.client": true,
		"com.apple.security.network.server": true,
		"com.apple.security.files.user-selected.read-write": true,
		"com.apple.security.files.downloads.read-write": true,
		"com.apple.security.files.bookmarks.app-scope": true,
		"com.apple.security.print": true,
		...permissionEntitlements(config.permissions),
	};
}

/** The declared permissions with a non-empty reason, in the table's order. */
function declared(permissions: PermissionsSpec | undefined): [DeclaredPermission, string][] {
	if (permissions === undefined) return [];
	let found: [DeclaredPermission, string][] = [];
	for (let kind of Object.keys(PERMISSION_EFFECTS) as DeclaredPermission[]) {
		let reason = permissions[kind];
		if (reason !== undefined && reason.trim() !== "") found.push([kind, reason]);
	}
	return found;
}
