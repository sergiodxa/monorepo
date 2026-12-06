/**
 * The codesign identity a build uses when `--sign` is left out: an Apple-issued certificate
 * from the keychain, so widgets load and the app keeps its permissions across rebuilds, and
 * an ad hoc signature on a Mac that has none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AnyCommandContext } from "@sdxc/cli";

import { isFailure } from "@sdxc/result";

/** The certificate kinds a build picks, most preferred first. */
const PREFERRED_KINDS = ["Apple Development", "Developer ID Application"];

/** The certificate kinds that sign an app for the Mac App Store, most preferred first. */
export const APP_STORE_KINDS = ["Apple Distribution", "3rd Party Mac Developer Application"];

/**
 * The certificate kinds that sign an installer package: the Mac App Store's two names for
 * one certificate first, then the Developer ID one for packages handed out directly.
 */
export const INSTALLER_KINDS = [
	"3rd Party Mac Developer Installer",
	"Mac Installer Distribution",
	"Developer ID Installer",
];

/** One line of `security find-identity`: `  1) <SHA-1> "<name>"`. */
const IDENTITY_LINE = /^\s*\d+\)\s+([0-9A-F]{40})\s+"(.+)"$/;

/** A signing certificate, addressed by its SHA-1 so two with one name stay distinct. */
export interface SigningIdentity {
	hash: string;
	name: string;
}

/**
 * The preferred identity in `security find-identity -v` output, the first of `kinds`
 * found: by default an Apple Development certificate, else a Developer ID one, else `null`.
 */
export function pickIdentity(
	output: string,
	kinds: readonly string[] = PREFERRED_KINDS,
): SigningIdentity | null {
	let found: SigningIdentity[] = [];
	for (let line of output.split("\n")) {
		let match = IDENTITY_LINE.exec(line);
		if (match?.[1] !== undefined && match[2] !== undefined) {
			found.push({ hash: match[1], name: match[2] });
		}
	}
	for (let kind of kinds) {
		let identity = found.find((candidate) => candidate.name.startsWith(`${kind}:`));
		if (identity !== undefined) return identity;
	}
	return null;
}

/**
 * The keychain's first identity of `kinds`, or `null` when `security` cannot read the
 * keychain or holds none. Installer certificates are listed only without the codesigning policy.
 */
export async function findIdentity(
	ctx: AnyCommandContext,
	kinds: readonly string[],
	policy: "codesigning" | "any" = "codesigning",
): Promise<SigningIdentity | null> {
	let command = ["security", "find-identity", "-v", ...(policy === "any" ? [] : ["-p", policy])];
	let listed = await ctx.exec(command, { stdio: "collect" });
	return isFailure(listed) ? null : pickIdentity(listed.data.stdout, kinds);
}

/**
 * The keychain identity `sign` names, by SHA-1 or full name, or the first of `kinds` when
 * `sign` is left out; `null` for ad hoc, an unreadable keychain, or a name it lacks.
 */
export async function resolveIdentity(
	ctx: AnyCommandContext,
	sign: string | undefined,
	kinds: readonly string[] = PREFERRED_KINDS,
): Promise<SigningIdentity | null> {
	if (sign === "-") return null;
	if (sign === undefined) return findIdentity(ctx, kinds);
	let listed = await ctx.exec(["security", "find-identity", "-v", "-p", "codesigning"], {
		stdio: "collect",
	});
	if (isFailure(listed)) return null;
	for (let line of listed.data.stdout.split("\n")) {
		let match = IDENTITY_LINE.exec(line);
		if (match?.[1] === undefined || match[2] === undefined) continue;
		if (match[1] === sign.toUpperCase() || match[2] === sign)
			return { hash: match[1], name: match[2] };
	}
	return null;
}

/**
 * The identity a build signs with when `--sign` is left out, said on stderr. A keychain
 * `security` cannot read, or one without an Apple certificate, gives `"-"`: ad hoc.
 */
export async function keychainIdentity(ctx: AnyCommandContext): Promise<string> {
	let identity = await findIdentity(ctx, PREFERRED_KINDS);
	if (identity === null) {
		ctx.stderr("Signing ad hoc: the keychain has no Apple signing certificate\n");
		return "-";
	}
	ctx.stderr(`Signing with ${identity.name} (pass --sign - to sign ad hoc)\n`);
	return identity.hash;
}
