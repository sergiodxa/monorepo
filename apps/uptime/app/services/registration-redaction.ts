/**
 * Which parts of a domain's registration its registry chose to withhold, read from the fields the
 * last lookup stored. A page asks here before calling a missing value unpublished.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RDAP } from "@sdxc/rdap";

/**
 * Whether the registry withheld a field at the last lookup, so a page says "hidden by the
 * registry" rather than "not published". A contact redacted whole hides each of its fields.
 *
 * @param redacted - The stored `registration_redacted`
 * @param fields - The fields that make up the value shown, such as a contact's name and organization
 * @returns `true` when any of them was redacted
 */
export function hiddenByRegistry(
	redacted: readonly string[] | null,
	fields: readonly RDAP.Field[],
): boolean {
	if (redacted === null) return false;
	return fields.some((field) => {
		let role = field.split(".")[0];
		return redacted.includes(field) || redacted.includes(`${role}.contact`);
	});
}
