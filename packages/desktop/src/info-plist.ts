/**
 * The `Info.plist` a built app carries, and the XML property-list writer it and the
 * entitlements share. macOS reads the name, identifier, URL schemes, document types and
 * icon from it, and the Swift host reads `CFBundleName` for the window title and menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FileTypeSpec } from "./config.js";

/** A value a property list holds. */
export type PlistValue = string | number | boolean | PlistValue[] | { [key: string]: PlistValue };

/** What the property list names. */
export interface InfoPlistOptions {
	name: string;
	executable: string;
	identifier: string;
	version: string;
	/** The oldest macOS the host's APIs run on. */
	minimumSystemVersion: string;
	/** Schemes such as `"notes"`, registered so `notes://…` links open the app. */
	urlSchemes?: string[];
	/** Document types Finder offers to open with the app. */
	fileTypes?: FileTypeSpec[];
	/** The `.icns` file's name in `Resources`, without its extension. */
	iconFile?: string;
	copyright?: string;
	/** An App Store category such as `"public.app-category.productivity"`. */
	category?: string;
	/** Runs the app with no Dock icon and no menu bar, as a menu bar utility. */
	menuBarOnly?: boolean;
}

/** The property list as XML, with every value escaped and the optional keys only when set. */
export function infoPlist(options: InfoPlistOptions): string {
	let entries: Record<string, PlistValue | undefined> = {
		CFBundleDevelopmentRegion: "en",
		CFBundleExecutable: options.executable,
		CFBundleIdentifier: options.identifier,
		CFBundleInfoDictionaryVersion: "6.0",
		CFBundleName: options.name,
		CFBundleDisplayName: options.name,
		CFBundlePackageType: "APPL",
		CFBundleShortVersionString: options.version,
		CFBundleVersion: options.version,
		LSMinimumSystemVersion: options.minimumSystemVersion,
		NSPrincipalClass: "NSApplication",
		NSHighResolutionCapable: true,
		CFBundleIconFile: options.iconFile,
		NSHumanReadableCopyright: options.copyright,
		LSApplicationCategoryType: options.category,
		LSUIElement: options.menuBarOnly === true ? true : undefined,
	};
	if (options.urlSchemes !== undefined && options.urlSchemes.length > 0) {
		entries.CFBundleURLTypes = [
			{ CFBundleURLName: options.identifier, CFBundleURLSchemes: options.urlSchemes },
		];
	}
	if (options.fileTypes !== undefined && options.fileTypes.length > 0) {
		entries.CFBundleDocumentTypes = options.fileTypes.map((type) => ({
			CFBundleTypeName: type.name,
			CFBundleTypeExtensions: type.extensions,
			CFBundleTypeRole: type.role === "viewer" ? "Viewer" : "Editor",
			LSHandlerRank: "Default",
		}));
	}
	return plist(entries);
}

/**
 * A whole property-list document for `dict`. Keys whose value is `undefined`, and values
 * a property list cannot hold (functions, symbols, `null`), are left out.
 */
export function plist(dict: Readonly<Record<string, unknown>>): string {
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
		'<plist version="1.0">',
		...dictLines(dict, ""),
		"</plist>",
		"",
	].join("\n");
}

/** `<dict>` with each key and value one level deeper than `indent`. */
function dictLines(dict: Readonly<Record<string, unknown>>, indent: string): string[] {
	let lines = [`${indent}<dict>`];
	for (let [key, value] of Object.entries(dict)) {
		let rendered = valueLines(value, `${indent}\t`);
		if (rendered.length === 0) continue;
		lines.push(`${indent}\t<key>${escapeXML(key)}</key>`, ...rendered);
	}
	lines.push(`${indent}</dict>`);
	return lines;
}

/** One value's lines at `indent`, or none for a value a property list cannot hold. */
function valueLines(value: unknown, indent: string): string[] {
	if (typeof value === "string") return [`${indent}<string>${escapeXML(value)}</string>`];
	if (typeof value === "boolean") return [`${indent}<${value ? "true" : "false"}/>`];
	if (typeof value === "number" && Number.isFinite(value)) {
		let tag = Number.isInteger(value) ? "integer" : "real";
		return [`${indent}<${tag}>${value}</${tag}>`];
	}
	if (Array.isArray(value)) {
		return [
			`${indent}<array>`,
			...value.flatMap((item) => valueLines(item, `${indent}\t`)),
			`${indent}</array>`,
		];
	}
	if (typeof value === "object" && value !== null) {
		return dictLines(Object.fromEntries(Object.entries(value)), indent);
	}
	return [];
}

/** `value` safe as XML text. */
function escapeXML(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}
