/**
 * The permissions a person grants someone else over their reading: the AI tools they connect and
 * the support staff who visit their account. Both read this one list, so a permission means the
 * same thing whoever holds it. Each is registered by this name at the identity provider.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AbilityName } from "@sdxc/authz";

import type abilities from "~/app/policies/abilities";

/** An ability's dotted name, as a grant spells it. */
type ReaderAbility = AbilityName<typeof abilities>;

/**
 * What each permission grants. Changing something includes reading it, so one permission is
 * enough to work. The plan, the billing, the AI tool tokens, the settings and the whole-account
 * download stay with the person: no permission grants them.
 */
export const PERMISSIONS = {
	"posts:read": ["library.readPosts"],
	"posts:write": ["library.readPosts", "library.changePosts"],
	"feeds:read": ["library.readFeeds"],
	"feeds:write": ["library.readFeeds", "library.changeFeeds"],
	"feeds:delete": ["library.readFeeds", "library.leaveFeeds"],
	"filters:read": ["library.readFilters"],
	"filters:write": ["library.readFilters", "library.changeFilters"],
} satisfies Record<string, ReaderAbility[]>;

/** The name of one permission, as a token's `scope` spells it. */
export type Permission = keyof typeof PERMISSIONS;

/** Every permission's name, in the order a person reads them. */
export const PERMISSION_NAMES = Object.keys(PERMISSIONS) as Permission[];

/**
 * The permissions of this app among some granted names, dropping any name the app has retired
 * or never had, which therefore grants nothing.
 *
 * @param granted - The names a token carries.
 */
export function permissionsIn(granted: readonly string[]): Permission[] {
	return PERMISSION_NAMES.filter((permission) => granted.includes(permission));
}

/** The ceiling role standing for one permission. */
export function permissionRole(permission: Permission): `permission:${Permission}` {
	return `permission:${permission}`;
}

/**
 * The ceiling a set of granted names amounts to, which is empty, and so refuses everything,
 * when none of them is a permission of this app.
 *
 * @param granted - The names a token carries.
 */
export function permissionCeiling(granted: readonly string[]): string[] {
	return permissionsIn(granted).map(permissionRole);
}

/**
 * Whether what was granted covers a permission, by holding it or by holding others that grant
 * everything it does: `posts:write` covers `posts:read`.
 *
 * @param granted - The names a token or a visit carries.
 * @param permission - The permission something asks for.
 * @example covers(["posts:write"], "posts:read");
 */
export function covers(granted: readonly string[], permission: Permission): boolean {
	let held = new Set<ReaderAbility>(permissionsIn(granted).flatMap((name) => PERMISSIONS[name]));
	return PERMISSIONS[permission].every((ability) => held.has(ability));
}
