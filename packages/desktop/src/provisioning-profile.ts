/**
 * Reads a Mac App Store provisioning profile for `build --app-store`: decodes the signed
 * profile with `security cms`, checks it covers the bundle identifier and has not expired,
 * and answers the team and application identifier the app's signature must carry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { AnyCommandContext } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";

/** The entitlements every Mac App Store profile grants, the two a signature must repeat. */
const PROFILE_ENTITLEMENTS = s.object(
	{
		"com.apple.application-identifier": s.string(),
		"com.apple.developer.team-identifier": s.string(),
	},
	{ unknownKeys: "passthrough" },
);

/** What a build takes from a provisioning profile. */
export interface ProvisioningProfile {
	path: string;
	teamId: string;
	/** `<team>.<bundle identifier>`, resolved from a wildcard profile to this app's. */
	applicationIdentifier: string;
}

/**
 * The profile at `path`, read for the app `identifier`. Fails when the file is no signed
 * profile, names another app, or expired, each with a message naming the profile.
 */
export async function readProfile(
	ctx: AnyCommandContext,
	path: string,
	identifier: string,
): Promise<Result<ProvisioningProfile, Error>> {
	let scratch = await wrap(() => mkdtemp(join(tmpdir(), "sdxc-desktop-profile-")));
	if (isFailure(scratch)) return failure(scratch.error);
	let read = await decodeAndCheck(ctx, path, identifier, join(scratch.data, "profile.plist"));
	await wrap(() => rm(scratch.data, { recursive: true, force: true }));
	return read;
}

/** The entitlements a signature made with `profile` must carry. */
export function profileEntitlements(profile: ProvisioningProfile): Record<string, string> {
	return {
		"com.apple.application-identifier": profile.applicationIdentifier,
		"com.apple.developer.team-identifier": profile.teamId,
	};
}

/** Decodes the profile into `decoded`, then reads and checks its entitlements and expiry. */
async function decodeAndCheck(
	ctx: AnyCommandContext,
	path: string,
	identifier: string,
	decoded: string,
): Promise<Result<ProvisioningProfile, Error>> {
	let unwrapped = await ctx.exec(["security", "cms", "-D", "-i", path, "-o", decoded], {
		stdio: "collect",
	});
	if (isFailure(unwrapped)) return failure(new Error(`${path} is not a provisioning profile`));
	let extracted = await ctx.exec(
		["plutil", "-extract", "Entitlements", "json", "-o", "-", decoded],
		{
			stdio: "collect",
		},
	);
	if (isFailure(extracted)) return failure(new Error(`${path} lists no entitlements`));
	let parsed = wrap((): unknown => JSON.parse(extracted.data.stdout));
	let checked = isFailure(parsed) ? null : s.parseSafe(PROFILE_ENTITLEMENTS, parsed.data);
	if (checked === null || !checked.success) {
		return failure(new Error(`${path} grants no application identifier`));
	}
	let teamId = checked.value["com.apple.developer.team-identifier"];
	let granted = checked.value["com.apple.application-identifier"];
	let wanted = `${teamId}.${identifier}`;
	if (!covers(granted, wanted)) {
		return failure(new Error(`${path} is for ${granted}, not ${wanted}`));
	}

	let expiry = await ctx.exec(["plutil", "-extract", "ExpirationDate", "raw", "-o", "-", decoded], {
		stdio: "collect",
	});
	let expires = isFailure(expiry) ? Number.NaN : Date.parse(expiry.data.stdout.trim());
	if (Number.isFinite(expires) && expires < Date.now()) {
		return failure(new Error(`${path} expired on ${new Date(expires).toISOString()}`));
	}
	return success({ path, teamId, applicationIdentifier: wanted });
}

/** Whether the profile's application identifier, possibly ending in `*`, covers `wanted`. */
function covers(granted: string, wanted: string): boolean {
	if (granted.endsWith("*")) return wanted.startsWith(granted.slice(0, -1));
	return granted === wanted;
}
