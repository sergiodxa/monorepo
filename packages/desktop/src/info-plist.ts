/**
 * The `Info.plist` a built app carries. macOS reads the name, executable and
 * identifier from it, and the Swift host reads `CFBundleName` for the window title
 * and menus, so the one file names the app everywhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What the property list names. */
export interface InfoPlistOptions {
	name: string;
	executable: string;
	identifier: string;
	version: string;
	/** The oldest macOS the host's APIs run on. */
	minimumSystemVersion: string;
}

/** The property list as XML, with every value escaped. */
export function infoPlist(options: InfoPlistOptions): string {
	let entries: [string, string][] = [
		["CFBundleDevelopmentRegion", "en"],
		["CFBundleExecutable", options.executable],
		["CFBundleIdentifier", options.identifier],
		["CFBundleInfoDictionaryVersion", "6.0"],
		["CFBundleName", options.name],
		["CFBundleDisplayName", options.name],
		["CFBundlePackageType", "APPL"],
		["CFBundleShortVersionString", options.version],
		["CFBundleVersion", options.version],
		["LSMinimumSystemVersion", options.minimumSystemVersion],
		["NSPrincipalClass", "NSApplication"],
	];
	let body = entries
		.map(([key, value]) => `\t<key>${key}</key>\n\t<string>${escapeXML(value)}</string>`)
		.join("\n");
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
		'<plist version="1.0">',
		"<dict>",
		body,
		"\t<key>NSHighResolutionCapable</key>",
		"\t<true/>",
		"</dict>",
		"</plist>",
		"",
	].join("\n");
}

/** `value` safe as XML text. */
function escapeXML(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}
