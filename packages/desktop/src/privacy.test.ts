/**
 * Tests for what declared permissions write into a bundle: the usage strings each kind
 * needs in `Info.plist`, and the entitlements for a direct and a sandboxed build.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	permissionConditions,
	permissionEntitlements,
	sandboxEntitlements,
	usageDescriptions,
} from "./privacy.js";

describe("usageDescriptions", () => {
	test("writes every key a kind needs, with the declared reason", () => {
		expect(
			usageDescriptions({ calendars: "Show today's events.", speechRecognition: "Dictate notes." }),
		).toEqual({
			NSCalendarsUsageDescription: "Show today's events.",
			NSCalendarsFullAccessUsageDescription: "Show today's events.",
			NSSpeechRecognitionUsageDescription: "Dictate notes.",
		});
	});

	test("writes the Apple Music reason MusicKit's authorization shows", () => {
		expect(usageDescriptions({ appleMusic: "Play the songs your notes mention." })).toEqual({
			NSAppleMusicUsageDescription: "Play the songs your notes mention.",
		});
	});

	test("leaves out empty reasons and an undeclared config", () => {
		expect(usageDescriptions({ camera: "  " })).toEqual({});
		expect(usageDescriptions(undefined)).toEqual({});
	});
});

describe("permissionEntitlements", () => {
	test("grants each declared resource once", () => {
		expect(
			permissionEntitlements({
				camera: "Scan",
				microphone: "Record",
				calendars: "Events",
				reminders: "Tasks",
				speechRecognition: "Dictate",
			}),
		).toEqual({
			"com.apple.security.device.camera": true,
			"com.apple.security.device.audio-input": true,
			"com.apple.security.personal-information.calendars": true,
		});
	});
});

describe("sandboxEntitlements", () => {
	test("opens the network, picked files, Downloads and printing, plus the permissions", () => {
		expect(sandboxEntitlements({ permissions: { contacts: "Mention people." } })).toEqual({
			"com.apple.security.app-sandbox": true,
			"com.apple.security.network.client": true,
			"com.apple.security.network.server": true,
			"com.apple.security.files.user-selected.read-write": true,
			"com.apple.security.files.downloads.read-write": true,
			"com.apple.security.files.bookmarks.app-scope": true,
			"com.apple.security.print": true,
			"com.apple.security.personal-information.addressbook": true,
		});
	});
});

describe("permissionConditions", () => {
	test("links each declared framework once, and none for camera or microphone", () => {
		expect(
			permissionConditions({
				camera: "Scan",
				calendars: "Events",
				reminders: "Tasks",
				location: "Tag notes",
			}),
		).toEqual(["-D", "DESKTOP_LOCATION", "-D", "DESKTOP_CALENDARS"]);
	});

	test("links nothing optional without permissions", () => {
		expect(permissionConditions(undefined)).toEqual([]);
	});
});
