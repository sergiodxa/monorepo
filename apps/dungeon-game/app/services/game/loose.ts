/**
 * What a save says before anything of it is checked: objects with whatever fields a person or another version left
 * there. Whoever brings an older save up to date looks at them through here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Any object of a save that has not been checked yet. */
export type Loose = Record<string, unknown>;

/** Whether something is an object, whose fields can be looked at. */
export function isLoose(value: unknown): value is Loose {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
