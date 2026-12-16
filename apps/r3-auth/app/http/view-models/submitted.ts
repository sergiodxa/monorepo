/**
 * Reads a refused submission back as the text a form starts with, so the page that says
 * what is wrong still holds everything that was typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The text posted under each name. A name the form left out, or posted as a file, reads
 * as empty, which is how an untouched input would have posted it.
 */
export function submittedText<Name extends string>(
	formData: FormData,
	names: readonly Name[],
): Record<Name, string> {
	let values = {} as Record<Name, string>;
	for (let name of names) {
		let value = formData.get(name);
		values[name] = typeof value === "string" ? value : "";
	}
	return values;
}
