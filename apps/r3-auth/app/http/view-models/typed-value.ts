/**
 * What a person typed in a field, so a refused form comes back with it still there to
 * correct.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The field's text exactly as it was submitted.
 *
 * @param fallback - What to show when the form had no such text field.
 */
export function typedValue(formData: FormData, name: string, fallback = ""): string {
	let value = formData.get(name);
	return typeof value === "string" ? value : fallback;
}

export default typedValue;
