/**
 * Tests for writing a stylesheet's address into code: whatever a file is called, the string reads back
 * the same and holds nothing that ends a script or a line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { stringLiteral } from "./style-imports.js";

test.each([
	["/a/theme.css", '"/a/theme.css"'],
	['/a/"b".css', String.raw`"/a/\"b\".css"`],
	["/a/</script>.css", String.raw`"/a/\u003c/script\u003e.css"`],
	["/a/\u2028\u2029.css", String.raw`"/a/\u2028\u2029.css"`],
])("writes %j as a string of code", (text, literal) => {
	expect(stringLiteral(text)).toBe(literal);
	expect(JSON.parse(literal)).toBe(text);
});
