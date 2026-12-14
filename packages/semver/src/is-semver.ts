/**
 * The yes-or-no form of the grammar gate, for a filter or a guard that only needs to know
 * whether text is a version, so it answers without building the elements or an error.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { CLASSES, WORD } from "./scan.js";

/**
 * Whether `text` is a version `parse()` accepts: SemVer 2.0.0 with an optional leading `v`.
 *
 * @param text - Text to check, e.g. an entry of a registry listing or a git tag.
 * @returns `true` exactly when `parse(text)` succeeds.
 *
 * @example
 * isSemVer("v1.2.3-rc.1+build.5"); // true
 * @example
 * ["1.0.0", "latest", "1.2"].filter(isSemVer); // ["1.0.0"]
 */
export function isSemVer(text: string): boolean {
	let length = text.length;
	let index = text.charCodeAt(0) === 118 ? 1 : 0;
	for (let part = 0; part < 3; part++) {
		if (index >= length) return false;
		let code = text.charCodeAt(index++);
		if (code === 48) {
			if (index < length) {
				code = text.charCodeAt(index);
				if (code >= 48 && code <= 57) return false;
			}
		} else if (code >= 49 && code <= 57) {
			while (index < length) {
				code = text.charCodeAt(index);
				if (code < 48 || code > 57) break;
				index++;
			}
		} else return false;
		if (part < 2) {
			if (index >= length || text.charCodeAt(index) !== 46) return false;
			index++;
		}
	}
	if (index === length) return true;
	let code = text.charCodeAt(index++);
	let prerelease = code === 45;
	if (!prerelease && code !== 43) return false;
	for (;;) {
		let first = index;
		let digits = true;
		while (index < length) {
			code = text.charCodeAt(index);
			let kind = code < 128 ? CLASSES[code] : 0;
			if (kind === 0) break;
			if (kind === WORD) digits = false;
			index++;
		}
		if (index === first) return false;
		if (prerelease && digits && index - first > 1 && text.charCodeAt(first) === 48) return false;
		if (index === length) return true;
		code = text.charCodeAt(index++);
		if (code === 46) continue;
		if (!prerelease || code !== 43) return false;
		prerelease = false;
	}
}
