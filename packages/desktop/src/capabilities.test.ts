/**
 * Tests for App ID capabilities: the compilation conditions and entitlements each adds,
 * and the problems a build reports for a missing reason or a profile that falls short.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { ProvisioningProfile } from "./provisioning-profile.js";

import {
	capabilityConditions,
	capabilityEntitlements,
	capabilityProblem,
	keychainGroupEntitlements,
	keychainGroupProblem,
	profileProblem,
} from "./capabilities.js";

/** A Developer ID profile for the app, granting WeatherKit. */
const PROFILE: ProvisioningProfile = {
	path: "/profiles/Notes.provisionprofile",
	teamId: "ABCDE12345",
	applicationIdentifier: "ABCDE12345.com.example.notes",
	entitlements: {
		"com.apple.application-identifier": "ABCDE12345.com.example.notes",
		"com.apple.developer.team-identifier": "ABCDE12345",
		"com.apple.developer.weatherkit": true,
	},
};

describe("capabilityConditions", () => {
	test("compiles each declared capability's module once", () => {
		expect(capabilityConditions(["weatherkit", "musickit", "weatherkit"])).toEqual([
			"-D",
			"DESKTOP_WEATHERKIT",
			"-D",
			"DESKTOP_MUSICKIT",
		]);
		expect(capabilityConditions(undefined)).toEqual([]);
	});
});

describe("capabilityEntitlements", () => {
	test("grants WeatherKit's entitlement, while MusicKit and ShazamKit need none", () => {
		expect(capabilityEntitlements(["musickit", "shazamkit", "weatherkit"])).toEqual({
			"com.apple.developer.weatherkit": true,
		});
		expect(capabilityEntitlements(["musickit"])).toEqual({});
	});
});

describe("capabilityProblem", () => {
	test("asks MusicKit for the Apple Music reason", () => {
		expect(capabilityProblem({ capabilities: ["musickit"] })).toContain("permissions.appleMusic");
		expect(
			capabilityProblem({ capabilities: ["musickit"], permissions: { appleMusic: " " } }),
		).toContain("permissions.appleMusic");
		expect(
			capabilityProblem({ capabilities: ["musickit"], permissions: { appleMusic: "Play songs." } }),
		).toBeNull();
		expect(capabilityProblem({ capabilities: ["shazamkit"] })).toBeNull();
	});
});

describe("profileProblem", () => {
	test("needs nothing without capabilities", () => {
		expect(profileProblem(undefined, null)).toBeNull();
		expect(profileProblem([], null)).toBeNull();
	});

	test("asks for a profile naming every service to enable", () => {
		expect(profileProblem(["shazamkit", "weatherkit"], null)).toBe(
			"capabilities shazamkit, weatherkit need --profile <file>, a provisioning profile for an App ID with ShazamKit, WeatherKit enabled",
		);
	});

	test("accepts a profile granting each entitlement-backed capability", () => {
		expect(profileProblem(["musickit", "shazamkit", "weatherkit"], PROFILE)).toBeNull();
	});

	test("rejects a profile without the WeatherKit entitlement", () => {
		let entitlements = { ...PROFILE.entitlements, "com.apple.developer.weatherkit": undefined };

		expect(profileProblem(["weatherkit"], { ...PROFILE, entitlements })).toContain(
			"/profiles/Notes.provisionprofile does not grant WeatherKit",
		);
	});
});

describe("keychainGroupEntitlements", () => {
	test("lists the app's own group first, then each declared group under the team", () => {
		expect(keychainGroupEntitlements(["com.example.shared"], PROFILE)).toEqual({
			"keychain-access-groups": ["ABCDE12345.com.example.notes", "ABCDE12345.com.example.shared"],
		});
		expect(keychainGroupEntitlements(undefined, PROFILE)).toEqual({});
	});
});

describe("keychainGroupProblem", () => {
	test("needs nothing without groups", () => {
		expect(keychainGroupProblem(undefined, null)).toBeNull();
	});

	test("needs a profile for any group", () => {
		expect(keychainGroupProblem(["com.example.shared"], null)).toContain("need --profile");
	});

	test("accepts a profile whose wildcard covers the group", () => {
		let profile = {
			...PROFILE,
			entitlements: { ...PROFILE.entitlements, "keychain-access-groups": ["ABCDE12345.*"] },
		};
		expect(keychainGroupProblem(["com.example.shared"], profile)).toBeNull();
	});

	test("refuses a profile that grants other groups", () => {
		let profile = {
			...PROFILE,
			entitlements: {
				...PROFILE.entitlements,
				"keychain-access-groups": ["ABCDE12345.com.example.notes"],
			},
		};
		expect(keychainGroupProblem(["com.example.shared"], profile)).toContain(
			"does not grant the keychain group ABCDE12345.com.example.shared",
		);
	});
});
