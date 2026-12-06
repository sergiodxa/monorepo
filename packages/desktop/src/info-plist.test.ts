/**
 * Tests for the property lists a build writes: `Info.plist`, with its optional keys only
 * when the config sets them, and the entitlements file, through the shared XML writer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { entitlementsPlist } from "./entitlements.js";
import { infoPlist, plist } from "./info-plist.js";

/** The keys every app has. */
const BASE = {
	name: "Notes & More",
	executable: "Notes & More",
	identifier: "com.example.notes",
	version: "1.2.0",
	minimumSystemVersion: "14.0",
};

describe("infoPlist", () => {
	test("names the app and escapes every value", () => {
		let xml = infoPlist(BASE);

		expect(xml).toContain("<key>CFBundleName</key>\n\t<string>Notes &amp; More</string>");
		expect(xml).toContain("<key>LSMinimumSystemVersion</key>\n\t<string>14.0</string>");
		expect(xml).toContain("<key>NSHighResolutionCapable</key>\n\t<true/>");
	});

	test("leaves out every optional key the options do not set", () => {
		let xml = infoPlist({ ...BASE, urlSchemes: [], fileTypes: [], menuBarOnly: false });

		for (let key of [
			"CFBundleURLTypes",
			"CFBundleDocumentTypes",
			"CFBundleIconFile",
			"NSHumanReadableCopyright",
			"LSApplicationCategoryType",
			"LSUIElement",
		]) {
			expect(xml).not.toContain(`<key>${key}</key>`);
		}
	});

	test("registers URL schemes under the bundle identifier", () => {
		let xml = infoPlist({ ...BASE, urlSchemes: ["notes", "notes-beta"] });

		expect(xml).toContain(
			[
				"\t<key>CFBundleURLTypes</key>",
				"\t<array>",
				"\t\t<dict>",
				"\t\t\t<key>CFBundleURLName</key>",
				"\t\t\t<string>com.example.notes</string>",
				"\t\t\t<key>CFBundleURLSchemes</key>",
				"\t\t\t<array>",
				"\t\t\t\t<string>notes</string>",
				"\t\t\t\t<string>notes-beta</string>",
				"\t\t\t</array>",
				"\t\t</dict>",
				"\t</array>",
			].join("\n"),
		);
	});

	test("declares document types, editing unless the role is viewer", () => {
		let xml = infoPlist({
			...BASE,
			fileTypes: [
				{ name: "Note", extensions: ["note"] },
				{ name: "Markdown", extensions: ["md", "markdown"], role: "viewer" },
			],
		});

		expect(xml.match(/<key>CFBundleTypeRole<\/key>\n\t+<string>(\w+)<\/string>/g)).toEqual([
			"<key>CFBundleTypeRole</key>\n\t\t\t<string>Editor</string>",
			"<key>CFBundleTypeRole</key>\n\t\t\t<string>Viewer</string>",
		]);
		expect(xml).toContain("<string>markdown</string>");
	});

	test("adds the icon, copyright, category and menu bar mode when set", () => {
		let xml = infoPlist({
			...BASE,
			iconFile: "AppIcon",
			copyright: "© 2026 Example",
			category: "public.app-category.productivity",
			menuBarOnly: true,
		});

		expect(xml).toContain("<key>CFBundleIconFile</key>\n\t<string>AppIcon</string>");
		expect(xml).toContain("<key>NSHumanReadableCopyright</key>\n\t<string>© 2026 Example</string>");
		expect(xml).toContain(
			"<key>LSApplicationCategoryType</key>\n\t<string>public.app-category.productivity</string>",
		);
		expect(xml).toContain("<key>LSUIElement</key>\n\t<true/>");
	});
});

describe("plist", () => {
	test("writes integers, reals and booleans with their own tags, skipping what it cannot hold", () => {
		let xml = plist({ count: 3, ratio: 1.5, off: false, gone: undefined, empty: null });

		expect(xml).toContain("<key>count</key>\n\t<integer>3</integer>");
		expect(xml).toContain("<key>ratio</key>\n\t<real>1.5</real>");
		expect(xml).toContain("<key>off</key>\n\t<false/>");
		expect(xml).not.toContain("gone");
		expect(xml).not.toContain("empty");
	});
});

describe("entitlementsPlist", () => {
	test("writes each entitlement, and a valid empty dictionary for none", () => {
		expect(entitlementsPlist({})).toContain('<plist version="1.0">\n<dict>\n</dict>\n</plist>');
		expect(
			entitlementsPlist({ "com.apple.security.files.user-selected.read-write": true }),
		).toContain("<key>com.apple.security.files.user-selected.read-write</key>\n\t<true/>");
	});
});
