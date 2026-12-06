/**
 * The entitlements file `codesign` embeds in the app. The capabilities an app's config
 * asks for (an app group shared with its widgets, network access) arrive as a record and
 * leave as the property list `codesign --entitlements` reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { plist } from "./info-plist.js";

/**
 * The entitlements property list for `entitlements`, keys in the order given. A record
 * with no keys still makes a valid, empty file, so signing always passes one.
 *
 * @example entitlementsPlist({ "com.apple.security.application-groups": ["TEAM.com.example.notes"] })
 */
export function entitlementsPlist(entitlements: Readonly<Record<string, unknown>>): string {
	return plist(entitlements);
}
