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

/** One line of `security find-identity`: `  1) <SHA-1> "<name>"`. */
const IDENTITY_LINE = /^\s*\d+\)\s+([0-9A-F]{40})\s+"(.+)"$/;

/** A signing certificate, addressed by its SHA-1 so two with one name stay distinct. */
export interface SigningIdentity {
	hash: string;
	name: string;
}

/**
 * The preferred identity in `security find-identity -v -p codesigning` output: an Apple
 * Development certificate, else a Developer ID one, else `null`.
 */
export function pickIdentity(output: string): SigningIdentity | null {
	let found: SigningIdentity[] = [];
	for (let line of output.split("\n")) {
		let match = IDENTITY_LINE.exec(line);
		if (match?.[1] !== undefined && match[2] !== undefined) {
			found.push({ hash: match[1], name: match[2] });
		}
	}
	for (let kind of PREFERRED_KINDS) {
		let identity = found.find((candidate) => candidate.name.startsWith(`${kind}:`));
		if (identity !== undefined) return identity;
	}
	return null;
}

/**
 * The identity a build signs with when `--sign` is left out, said on stderr. A keychain
 * `security` cannot read, or one without an Apple certificate, gives `"-"`: ad hoc.
 */
export async function keychainIdentity(ctx: AnyCommandContext): Promise<string> {
	let listed = await ctx.exec(["security", "find-identity", "-v", "-p", "codesigning"], {
		stdio: "collect",
	});
	let identity = isFailure(listed) ? null : pickIdentity(listed.data.stdout);
	if (identity === null) {
		ctx.stderr("Signing ad hoc: the keychain has no Apple signing certificate\n");
		return "-";
	}
	ctx.stderr(`Signing with ${identity.name} (pass --sign - to sign ad hoc)\n`);
	return identity.hash;
}
