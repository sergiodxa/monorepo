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
