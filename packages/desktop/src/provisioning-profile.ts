/**
 * Reads a provisioning profile for `build --profile`, or finds an installed one that fits:
 * decodes it with `security cms`, checks it covers the bundle identifier and has not
 * expired, and answers the team, application identifier and entitlements it grants.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import type { AnyCommandContext } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import * as s from "@remix-run/data-schema";
import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { SigningIdentity } from "./signing-identity.js";

/** The entitlements every provisioning profile grants, the two a signature must repeat. */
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
	/** Every entitlement the profile grants, which bounds what the signature may claim. */
	entitlements: Record<string, unknown>;
}

/** Which certificate a profile is made for, deciding where the signed app may run. */
export type ProfileKind = "developer-id" | "development" | "app-store";

/** What {@link findProfile} looks for. */
export interface ProfileSearch {
	identifier: string;
	/** The certificate the build signs with; the profile must list it. */
	identity: SigningIdentity;
	kind: ProfileKind;
	/** Whether a candidate grants what the build needs, such as the capabilities' entitlements. */
	fits: (profile: ProvisioningProfile) => boolean;
}

/** An installed profile {@link findProfile} chose, with the name Xcode shows for it. */
export interface InstalledProfile extends ProvisioningProfile {
	name: string;
}

/** Where Xcode and the Finder install profiles, under the home folder. */
const PROFILE_FOLDERS = [
	["Library", "Developer", "Xcode", "UserData", "Provisioning Profiles"],
	["Library", "MobileDevice", "Provisioning Profiles"],
];

/** The kind of certificate an identity's name starts with. */
export function identityKind(identity: SigningIdentity): ProfileKind {
	if (identity.name.startsWith("Developer ID Application:")) return "developer-id";
	if (identity.name.startsWith("Apple Development:")) return "development";
	return "app-store";
}

/**
 * The first installed macOS profile under `home` that covers `search.identifier`, has not
 * expired, lists the signing certificate, is of `search.kind` (a development one listing
 * this Mac), and `fits`; `null` when none does or `home` is unknown.
 */
export async function findProfile(
	ctx: AnyCommandContext,
	home: string | undefined,
	search: ProfileSearch,
): Promise<InstalledProfile | null> {
	if (home === undefined) return null;
	let files: string[] = [];
	for (let folder of PROFILE_FOLDERS) {
		let dir = join(home, ...folder);
		let listed = await wrap(() => readdir(dir));
		if (isFailure(listed)) continue;
		for (let file of listed.data.sort()) {
			if (file.endsWith(".provisionprofile")) files.push(join(dir, file));
		}
	}
	if (files.length === 0) return null;
	let scratch = await wrap(() => mkdtemp(join(tmpdir(), "sdxc-desktop-profiles-")));
	if (isFailure(scratch)) return null;
	let certificate = await identityCertificate(ctx, search.identity);
	let device = search.kind === "development" ? await provisioningUDID(ctx) : null;
	let found: InstalledProfile | null = null;
	for (let [index, file] of files.entries()) {
		let decoded = join(scratch.data, `${index}-${basename(file)}.plist`);
		let candidate =
			certificate === null
				? null
				: await readInstalled(ctx, file, decoded, { search, certificate, device });
		if (candidate !== null) {
			found = candidate;
			break;
		}
	}
	await wrap(() => rm(scratch.data, { recursive: true, force: true }));
	return found;
}

/** What every candidate profile is checked against. */
interface ProfileCheck {
	search: ProfileSearch;
	/** The signing certificate's DER bytes, base64-encoded without whitespace. */
	certificate: string;
	/** This Mac's provisioning UDID, which a development profile must list. */
	device: string | null;
}

/** The installed profile at `file` when it meets every condition of `check`, else `null`. */
async function readInstalled(
	ctx: AnyCommandContext,
	file: string,
	decoded: string,
	{ search, certificate, device }: ProfileCheck,
): Promise<InstalledProfile | null> {
	let unwrapped = await ctx.exec(["security", "cms", "-D", "-i", file, "-o", decoded], {
		stdio: "collect",
	});
	if (isFailure(unwrapped)) return null;
	let platforms = await extract(ctx, decoded, "Platform", "json");
	if (!jsonArray(platforms).includes("OSX")) return null;
	let checked = s.parseSafe(
		PROFILE_ENTITLEMENTS,
		parseJSON(await extract(ctx, decoded, "Entitlements", "json")),
	);
	if (!checked.success) return null;
	let teamId = checked.value["com.apple.developer.team-identifier"];
	let wanted = `${teamId}.${search.identifier}`;
	if (!covers(checked.value["com.apple.application-identifier"], wanted)) return null;
	let expires = Date.parse((await extract(ctx, decoded, "ExpirationDate", "raw"))?.trim() ?? "");
	if (!Number.isFinite(expires) || expires < Date.now()) return null;
	let certificates = await extract(ctx, decoded, "DeveloperCertificates", "xml1");
	if (!listedCertificates(certificates ?? "").includes(certificate)) return null;
	let allDevices = (await extract(ctx, decoded, "ProvisionsAllDevices", "raw"))?.trim() === "true";
	let devices = jsonArray(await extract(ctx, decoded, "ProvisionedDevices", "json"));
	let kind = profileKind(allDevices, devices);
	if (kind !== search.kind) return null;
	if (kind === "development" && (device === null || !devices.includes(device))) return null;
	let profile: InstalledProfile = {
		path: file,
		teamId,
		applicationIdentifier: wanted,
		entitlements: checked.value,
		name: (await extract(ctx, decoded, "Name", "raw"))?.trim() ?? basename(file),
	};
	return search.fits(profile) ? profile : null;
}

/**
 * A Developer ID profile runs on every Mac, a development one on the Macs it lists, and a
 * Mac App Store one lists no Mac.
 */
function profileKind(allDevices: boolean, devices: readonly string[]): ProfileKind {
	if (allDevices) return "developer-id";
	return devices.length > 0 ? "development" : "app-store";
}

/** One key of the decoded profile in `format`, or `null` when it is absent. */
async function extract(
	ctx: AnyCommandContext,
	decoded: string,
	key: string,
	format: "json" | "raw" | "xml1",
): Promise<string | null> {
	let read = await ctx.exec(["plutil", "-extract", key, format, "-o", "-", decoded], {
		stdio: "collect",
	});
	return isFailure(read) ? null : read.data.stdout;
}

/** Each certificate in a `DeveloperCertificates` array, as base64 DER without whitespace. */
function listedCertificates(xml: string): string[] {
	return [...xml.matchAll(/<data>([^<]*)<\/data>/g)].map(([, encoded = ""]) =>
		encoded.replaceAll(/\s/g, ""),
	);
}

/**
 * The signing identity's certificate as base64 DER without whitespace, picked by the
 * fingerprint `security` prints so a renewed certificate with the same name stays apart;
 * `null` when the keychain has no certificate with that fingerprint.
 */
async function identityCertificate(
	ctx: AnyCommandContext,
	identity: SigningIdentity,
): Promise<string | null> {
	let read = await ctx.exec(
		["security", "find-certificate", "-a", "-Z", "-p", "-c", identity.name],
		{ stdio: "collect" },
	);
	if (isFailure(read)) return null;
	let wanted = identity.hash.toUpperCase();
	for (let block of read.data.stdout.split("-----END CERTIFICATE-----")) {
		let fingerprint = /SHA-1 hash:\s*([0-9A-Fa-f]{40})/.exec(block)?.[1]?.toUpperCase();
		let begin = block.indexOf("-----BEGIN CERTIFICATE-----");
		if (fingerprint !== wanted || begin === -1) continue;
		return block.slice(begin + "-----BEGIN CERTIFICATE-----".length).replaceAll(/\s/g, "");
	}
	return null;
}

/** This Mac's provisioning UDID, which development profiles list, or `null`. */
async function provisioningUDID(ctx: AnyCommandContext): Promise<string | null> {
	let read = await ctx.exec(["system_profiler", "SPHardwareDataType"], { stdio: "collect" });
	if (isFailure(read)) return null;
	let output = read.data.stdout;
	let udid = /Provisioning UDID:\s*(\S+)/.exec(output) ?? /Hardware UUID:\s*(\S+)/.exec(output);
	return udid?.[1] ?? null;
}

/** `text` parsed as JSON, or `null`. */
function parseJSON(text: string | null): unknown {
	if (text === null) return null;
	let parsed = wrap((): unknown => JSON.parse(text));
	return isFailure(parsed) ? null : parsed.data;
}

/** The strings in a JSON array, or none. */
function jsonArray(text: string | null): string[] {
	let parsed = parseJSON(text);
	return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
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
	return success({ path, teamId, applicationIdentifier: wanted, entitlements: checked.value });
}

/** Whether the profile's application identifier, possibly ending in `*`, covers `wanted`. */
function covers(granted: string, wanted: string): boolean {
	if (granted.endsWith("*")) return wanted.startsWith(granted.slice(0, -1));
	return granted === wanted;
}
