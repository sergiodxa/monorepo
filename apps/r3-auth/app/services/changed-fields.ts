/**
 * Which columns an edit changed, for an audit entry that names them and leaves their values out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A value in one form, since a flag is stored as `"true"` and edited as `true`. */
function comparable(value: unknown): string {
	return typeof value === "string" ? value : JSON.stringify(value ?? null);
}

/** The columns whose value differs from the stored one, in the order the edit lists them. */
export function changedFields(before: object, after: object): string[] {
	let stored = new Map(Object.entries(before));
	return Object.entries(after).flatMap(([field, value]) =>
		value === undefined || comparable(stored.get(field)) === comparable(value) ? [] : [field],
	);
}
