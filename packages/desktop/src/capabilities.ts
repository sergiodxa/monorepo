/**
 * What each App ID capability in `defineApp({ capabilities })` needs: the entitlement the
 * signature carries, the Swift compilation condition that links its framework, and the
 * provisioning profile Apple's servers check the app's identity against.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppConfig, Capability } from "./config.js";
import type { ProvisioningProfile } from "./provisioning-profile.js";

/** What one capability adds to the build. */
interface CapabilityEffect {
	/** The service's name as the Certificates, Identifiers & Profiles page shows it. */
	service: string;
	/** The entitlement the profile grants and the signature repeats, when the service has one. */
	entitlement?: string;
	/** The condition that compiles the host module using the framework. */
	condition: string;
}

/**
 * Each capability's effect. MusicKit and ShazamKit are App Services with no entitlement:
 * Apple issues their tokens for the App ID the signature's profile names.
 */
const CAPABILITY_EFFECTS: Record<Capability, CapabilityEffect> = {
	musickit: { service: "MusicKit", condition: "DESKTOP_MUSICKIT" },
	shazamkit: { service: "ShazamKit", condition: "DESKTOP_SHAZAMKIT" },
	weatherkit: {
		service: "WeatherKit",
		entitlement: "com.apple.developer.weatherkit",
		condition: "DESKTOP_WEATHERKIT",
	},
};

/** The Swift compilation conditions that compile the declared capabilities' modules. */
export function capabilityConditions(capabilities: readonly Capability[] | undefined): string[] {
	return unique(capabilities).flatMap((name) => ["-D", CAPABILITY_EFFECTS[name].condition]);
}

/** The entitlements the declared capabilities add to the signature, each set to `true`. */
export function capabilityEntitlements(
	capabilities: readonly Capability[] | undefined,
): Record<string, true> {
	let entries: Record<string, true> = {};
	for (let name of unique(capabilities)) {
		let { entitlement } = CAPABILITY_EFFECTS[name];
		if (entitlement !== undefined) entries[entitlement] = true;
	}
	return entries;
}

/**
 * Why the config's capabilities cannot be built, or `null` when they can: MusicKit asks
 * for library access, so it needs the `permissions.appleMusic` reason macOS shows.
 */
export function capabilityProblem(
	config: Pick<AppConfig, "capabilities" | "permissions">,
): string | null {
	let declared = unique(config.capabilities);
	let reason = config.permissions?.appleMusic?.trim() ?? "";
	if (declared.includes("musickit") && reason === "") {
		return 'capabilities "musickit" needs permissions.appleMusic, the reason macOS shows before the app reads the music library';
	}
	return null;
}

/**
 * Why `profile` cannot sign the declared capabilities, or `null` when it can. Every
 * capability needs a profile, and an entitlement-backed one needs the profile to grant it.
 */
export function profileProblem(
	capabilities: readonly Capability[] | undefined,
	profile: ProvisioningProfile | null,
): string | null {
	let declared = unique(capabilities);
	if (declared.length === 0) return null;
	let services = declared.map((name) => CAPABILITY_EFFECTS[name].service).join(", ");
	if (profile === null) {
		return `capabilities ${declared.join(", ")} need --profile <file>, a provisioning profile for an App ID with ${services} enabled`;
	}
	for (let name of declared) {
		let { entitlement, service } = CAPABILITY_EFFECTS[name];
		if (entitlement !== undefined && profile.entitlements[entitlement] !== true) {
			return `${profile.path} does not grant ${service}; enable it for ${profile.applicationIdentifier} under Certificates, Identifiers & Profiles and download the profile again`;
		}
	}
	return null;
}

/** The entitlement listing the keychain access groups a signature may read and write. */
const KEYCHAIN_GROUPS_ENTITLEMENT = "keychain-access-groups";

/**
 * The `keychain-access-groups` entitlement for `groups`, each prefixed with the profile's
 * team. The app's own identifier comes first, so items stored without a group keep landing
 * in the group macOS gives an app by default.
 */
export function keychainGroupEntitlements(
	groups: readonly string[] | undefined,
	profile: ProvisioningProfile,
): Record<string, string[]> {
	let declared = [...new Set(groups ?? [])];
	if (declared.length === 0) return {};
	let named = declared.map((group) => `${profile.teamId}.${group}`);
	return { [KEYCHAIN_GROUPS_ENTITLEMENT]: [profile.applicationIdentifier, ...named] };
}

/**
 * Why `profile` cannot sign the keychain groups, or `null` when it can: each group needs a
 * profile whose `keychain-access-groups` covers `<team>.<group>`, a `*` matching any suffix.
 */
export function keychainGroupProblem(
	groups: readonly string[] | undefined,
	profile: ProvisioningProfile | null,
): string | null {
	let declared = [...new Set(groups ?? [])];
	if (declared.length === 0) return null;
	if (profile === null) {
		return `keychainGroups ${declared.join(", ")} need --profile <file>, a provisioning profile for an App ID with Keychain Sharing`;
	}
	let granted = profile.entitlements[KEYCHAIN_GROUPS_ENTITLEMENT];
	let patterns = Array.isArray(granted)
		? granted.filter((pattern): pattern is string => typeof pattern === "string")
		: [];
	for (let group of declared) {
		let wanted = `${profile.teamId}.${group}`;
		if (!patterns.some((pattern) => covers(pattern, wanted))) {
			return `${profile.path} does not grant the keychain group ${wanted}; add it to ${profile.applicationIdentifier} under Certificates, Identifiers & Profiles and download the profile again`;
		}
	}
	return null;
}

/** Whether a granted pattern covers `wanted`, a trailing `*` matching any suffix. */
function covers(granted: string, wanted: string): boolean {
	if (granted.endsWith("*")) return wanted.startsWith(granted.slice(0, -1));
	return granted === wanted;
}

/** The declared capabilities, each once, in the order they were declared. */
function unique(capabilities: readonly Capability[] | undefined): Capability[] {
	return [...new Set(capabilities ?? [])];
}
