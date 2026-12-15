/**
 * Unicode Normalization Form C for the short strings MessageFormat compares: names, keys
 * and selected values. Text below U+0300 is always in NFC, so most of it skips the
 * `normalize` call, which V8 makes cost more than the comparison it serves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** `text` in NFC; returned as is when every code unit is below U+0300, the first that composes. */
export function nfc(text: string): string {
	for (let index = 0; index < text.length; index++) {
		if (text.charCodeAt(index) >= 0x300) return text.normalize("NFC");
	}
	return text;
}
