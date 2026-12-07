/**
 * Builds the WidgetKit extension for the widgets `config.widgets` declares into
 * `Contents/PlugIns/<Name>Widgets.appex`: generates the Swift that lists the kinds,
 * compiles it with the template, writes its `Info.plist` and signs it sandboxed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { copyFile, mkdir, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { AnyCommandContext } from "@sdxc/cli";

import { exit } from "@sdxc/cli";
import { isFailure, wrap } from "@sdxc/result";

import type { AppConfig, WidgetFamily, WidgetSpec } from "./config.js";

/** The extension's SwiftUI sources, compiled with the generated `Kinds.swift`. */
const TEMPLATE_DIR = fileURLToPath(new URL("../templates/widget/", import.meta.url));
/** The view tree renderer the host compiles too. */
const SHARED_DIR = fileURLToPath(new URL("../templates/shared/", import.meta.url));

/** A kind names a JSON file on disk, so it stays a plain file name. */
const KIND_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** How WidgetKit spells each family. */
const FAMILIES: Record<WidgetFamily, string> = {
	small: ".systemSmall",
	medium: ".systemMedium",
	large: ".systemLarge",
};

/** What one extension build needs from the app build around it. */
export interface WidgetBuild {
	/** The `<Name>.app` the extension goes into. */
	app: string;
	config: AppConfig;
	/** The folder a widget's Swift view and images resolve from. */
	configDir: string;
	/** The app's bundle identifier; the extension's is `<identifier>.widgets`. */
	identifier: string;
	/** The macOS SDK path `xcrun --show-sdk-path` printed. */
	sdk: string;
	/** `["arm64"]`, or `["arm64", "x86_64"]` for a universal binary. */
	architectures: string[];
	minimumSystemVersion: string;
	/** A codesign identity, or `"-"` to sign ad hoc. */
	identity: string;
	/** The version Finder shows, matching the app's. @default config.version, else "0.0.1" */
	version?: string;
	/** The app's languages, whose widget titles and descriptions the extension carries. */
	localization?: WidgetLocalization | null;
}

/** What a localized app hands its widget extension. */
export interface WidgetLocalization {
	/** The development region, the language of the titles the generated Swift carries. */
	source: string;
	locales: string[];
	/** `<lang>.lproj/Localizable.strings` tables, by path from the extension's `Contents/Resources`. */
	widgets: Record<string, string>;
}

/**
 * Builds and signs the extension when the config declares widgets, and does nothing
 * otherwise. Answers `null` when done, or the exit to return: 2 for a kind that is not a
 * plain file name or a view that cannot be built, 1 when writing, compiling or signing fails.
 */
export async function buildWidgets(
	ctx: AnyCommandContext,
	options: WidgetBuild,
): Promise<ReturnType<typeof exit> | null> {
	let kinds = Object.keys(options.config.widgets ?? {});
	if (kinds.length === 0) return null;
	let invalid = kinds.find((kind) => !KIND_NAME.test(kind));
	if (invalid !== undefined) {
		return exit(
			2,
			`The widget kind ${JSON.stringify(invalid)} must start with a letter or digit and use only letters, digits, dots, dashes and underscores`,
		);
	}
	if (options.architectures.length === 0)
		return exit(2, "The widgets need an architecture to build for");
	let problem = Object.entries(options.config.widgets ?? {})
		.map(([kind, spec]) => widgetProblem(kind, spec))
		.find((found) => found !== null);
	if (problem !== undefined && problem !== null) return exit(2, problem);
	let files = widgetFiles(options.config, options.configDir);
	for (let source of [...files.swift, ...files.images.map((image) => image.source)]) {
		let found = await wrap(() => stat(source));
		if (isFailure(found) || !found.data.isFile()) return exit(2, `Cannot read ${source}`);
	}

	let name = basename(options.app, ".app");
	let executable = `${name}Widgets`;
	let appex = join(options.app, "Contents", "PlugIns", `${executable}.appex`);
	let binary = join(appex, "Contents", "MacOS", executable);

	let work = await wrap(() => mkdtemp(join(tmpdir(), "sdxc-desktop-widgets-")));
	if (isFailure(work)) return exit(1, `Cannot create a build folder: ${work.error.message}`);
	let built = await compileAndSign(ctx, options, files, {
		work: work.data,
		appex,
		binary,
		executable,
		name,
	});
	await wrap(() => rm(work.data, { recursive: true, force: true }));
	return built;
}

/** The paths one extension build writes. */
interface ExtensionLayout {
	work: string;
	appex: string;
	binary: string;
	executable: string;
	name: string;
}

/** Writes, compiles and signs in order, stopping at the first step that fails. */
async function compileAndSign(
	ctx: AnyCommandContext,
	options: WidgetBuild,
	files: WidgetFiles,
	layout: ExtensionLayout,
): Promise<ReturnType<typeof exit> | null> {
	let kindsFile = join(layout.work, "Kinds.swift");
	let entitlementsFile = join(layout.work, "widgets.entitlements");
	let written = await wrap(async () => {
		await rm(layout.appex, { recursive: true, force: true });
		await mkdir(join(layout.appex, "Contents", "MacOS"), { recursive: true });
		await writeFile(kindsFile, widgetSource(options.config, options.identifier));
		for (let image of files.images) {
			let target = join(layout.appex, "Contents", "Resources", image.target);
			await mkdir(dirname(target), { recursive: true });
			await copyFile(image.source, target);
		}
		for (let [path, content] of Object.entries(options.localization?.widgets ?? {})) {
			let target = join(layout.appex, "Contents", "Resources", path);
			await mkdir(dirname(target), { recursive: true });
			await writeFile(target, content);
		}
		await writeFile(entitlementsFile, plist(extensionEntitlements(options.identifier)));
		await writeFile(
			join(layout.appex, "Contents", "Info.plist"),
			plist(
				extensionInfo({
					name: layout.name,
					executable: layout.executable,
					identifier: `${options.identifier}.widgets`,
					version: options.version ?? options.config.version ?? "0.0.1",
					minimumSystemVersion: options.minimumSystemVersion,
					developmentRegion: options.localization?.source ?? "en",
					localizations: options.localization?.locales,
				}),
			),
		);
	});
	if (isFailure(written)) return exit(1, `Cannot write ${layout.appex}: ${written.error.message}`);

	let templates = await wrap(async () => [
		...(await swiftFiles(TEMPLATE_DIR)),
		...(await swiftFiles(SHARED_DIR)),
	]);
	if (isFailure(templates)) {
		return exit(1, `Cannot read the widget sources: ${templates.error.message}`);
	}

	let slices =
		options.architectures.length === 1
			? [layout.binary]
			: options.architectures.map((arch) => join(layout.work, `${layout.executable}-${arch}`));
	let steps: string[][] = options.architectures.map((arch, index) => [
		"swiftc",
		"-swift-version",
		"5",
		"-target",
		`${arch}-apple-macosx${options.minimumSystemVersion}`,
		"-sdk",
		options.sdk,
		"-O",
		"-application-extension",
		"-Xlinker",
		"-e",
		"-Xlinker",
		"_NSExtensionMain",
		"-parse-as-library",
		"-module-name",
		"Widgets",
		"-o",
		slices[index] ?? layout.binary,
		...templates.data,
		...files.swift,
		kindsFile,
	]);
	if (slices.length > 1) steps.push(["lipo", "-create", "-output", layout.binary, ...slices]);
	steps.push([
		"codesign",
		"--force",
		"--sign",
		options.identity,
		...(options.identity === "-" ? [] : ["--options", "runtime", "--timestamp"]),
		"--entitlements",
		entitlementsFile,
		layout.appex,
	]);
	for (let step of steps) {
		let ran = await ctx.exec(step, { stdio: "stderr" });
		if (isFailure(ran)) return exit(1, `${step[0]} failed for the widgets: ${ran.error.message}`);
	}
	return null;
}

/**
 * The entitlements the host app needs to share data with the widgets: write access to the
 * folder the extension reads, which only matters to a sandboxed host. Empty without widgets.
 */
export function appEntitlements(config: AppConfig, identifier: string): Record<string, unknown> {
	if (Object.keys(config.widgets ?? {}).length === 0) return {};
	return {
		"com.apple.security.temporary-exception.files.home-relative-path.read-write": [
			widgetFolder(identifier),
		],
	};
}

/**
 * The sandbox WidgetKit requires of every extension, opened to read the one folder the
 * host writes, which spares the app an App Group and a provisioning profile.
 */
export function extensionEntitlements(identifier: string): Record<string, unknown> {
	return {
		"com.apple.security.app-sandbox": true,
		"com.apple.security.temporary-exception.files.home-relative-path.read-only": [
			widgetFolder(identifier),
		],
	};
}

/** Where the host stores each kind's data, relative to the user's home. */
export function widgetFolder(identifier: string): string {
	return `/Library/Application Support/${identifier}/Widgets/`;
}

/**
 * The generated `Kinds.swift`: the host's identifier and URL scheme, one spec per kind,
 * a `Widget` type per kind, and the `@main` bundle listing them, since a widget bundle's
 * body is fixed at compile time. A click opens `<first urlScheme or identifier>://open`.
 */
export function widgetSource(config: AppConfig, identifier: string): string {
	let widgets = Object.entries(config.widgets ?? {});
	let specs = widgets.map(([kind, spec]) => {
		let families = (
			spec.families.length === 0 ? (["small", "medium", "large"] as const) : spec.families
		)
			.map((family) => FAMILIES[family])
			.join(", ");
		return `\tWidgetKindSpec(kind: ${swiftString(kind)}, title: ${swiftString(spec.title)}, description: ${swiftString(spec.description)}, families: [${families}], style: ${swiftString(JSON.stringify(styleOf(kind, spec)))}),`;
	});
	let types = widgets.map(([, spec], index) => {
		let custom = customView(spec);
		let configuration =
			custom === null
				? `widgetConfiguration(widgetSpecs[${index}])`
				: `customWidgetConfiguration(widgetSpecs[${index}], ${swiftTypeName(custom)}.self)`;
		return `struct ConfiguredWidget${index}: Widget {\n\tvar body: some WidgetConfiguration { ${configuration} }\n}`;
	});
	let members = widgets.map((_, index) => `\t\tConfiguredWidget${index}()`);
	return [
		"/** Generated by sdxc-desktop build from the app's config.widgets. */",
		"",
		"import SwiftUI",
		"import WidgetKit",
		"",
		`let widgetHost = ${swiftString(identifier)}`,
		`let widgetScheme = ${swiftString(config.urlSchemes?.[0] ?? identifier)}`,
		"",
		"let widgetSpecs: [WidgetKindSpec] = [",
		...specs,
		"]",
		"",
		...types,
		"",
		"@main",
		"struct AppWidgets: WidgetBundle {",
		"\tvar body: some Widget {",
		...members,
		"\t}",
		"}",
		"",
	].join("\n");
}

/** The macOS system colors a widget color may name. */
const SYSTEM_COLORS = new Set([
	"primary",
	"secondary",
	"red",
	"orange",
	"yellow",
	"green",
	"mint",
	"teal",
	"cyan",
	"blue",
	"indigo",
	"purple",
	"pink",
	"brown",
	"gray",
	"white",
	"black",
]);

/** `#rgb`, `#rrggbb` or `#rrggbbaa`. */
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** A Swift type name, which a custom view's file name must be. */
const SWIFT_TYPE = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** The image formats a widget bundles, which `NSImage` reads in the extension. */
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg"]);

/** The Swift file of a widget drawn by its own view, or `null` for the built-in layout. */
function customView(spec: WidgetSpec): string | null {
	return spec.view !== undefined && "swift" in spec.view ? spec.view.swift : null;
}

/** The SwiftUI type a custom view's file declares: the file's name without `.swift`. */
function swiftTypeName(file: string): string {
	return basename(file, ".swift");
}

/** Where an image of `kind` goes, from the extension's `Contents/Resources`. */
function imageTarget(kind: string, key: string, source: string): string {
	return `Images/${kind}/${key}${extname(source).toLowerCase()}`;
}

/**
 * The built-in layout's styles as the extension decodes them, with every image named by
 * where the build puts it; an empty object for a widget drawn by its own view.
 */
function styleOf(kind: string, spec: WidgetSpec): Record<string, unknown> {
	if (spec.view === undefined || "swift" in spec.view) return {};
	let { images = {}, ...style } = spec.view;
	let targets = Object.fromEntries(
		Object.entries(images).map(([key, source]) => [key, imageTarget(kind, key, source)]),
	);
	return { ...style, images: targets };
}

/** The files the extension bundles: every custom view's Swift once, and every image. */
export interface WidgetFiles {
	swift: string[];
	images: { source: string; target: string }[];
}

/** Resolves every widget's Swift view and images from `configDir`. */
export function widgetFiles(config: AppConfig, configDir: string): WidgetFiles {
	let swift = new Set<string>();
	let images: WidgetFiles["images"] = [];
	for (let [kind, spec] of Object.entries(config.widgets ?? {})) {
		let custom = customView(spec);
		if (custom !== null) swift.add(resolve(configDir, custom));
		else if (spec.view !== undefined && !("swift" in spec.view)) {
			for (let [key, source] of Object.entries(spec.view.images ?? {})) {
				images.push({ source: resolve(configDir, source), target: imageTarget(kind, key, source) });
			}
		}
	}
	return { swift: [...swift], images };
}

/** Whether `value` is one color: a system color name, a hex string or sRGB channels. */
function isPaint(value: unknown): boolean {
	if (typeof value === "string") return SYSTEM_COLORS.has(value) || HEX_COLOR.test(value);
	if (typeof value !== "object" || value === null) return false;
	let { r, g, b, alpha } = value as Record<string, unknown>;
	return (
		typeof r === "number" &&
		typeof g === "number" &&
		typeof b === "number" &&
		(alpha === undefined || typeof alpha === "number")
	);
}

/** Whether `value` is a color, or a `{ light, dark }` pair of them. */
export function isWidgetColor(value: unknown): boolean {
	if (isPaint(value)) return true;
	if (typeof value !== "object" || value === null) return false;
	let { light, dark } = value as Record<string, unknown>;
	return isPaint(light) && isPaint(dark);
}

/** Whether `value` is a background: a color, a gradient of colors, or a key of `images`. */
function isBackground(value: unknown, images: Record<string, string>): boolean {
	if (isWidgetColor(value)) return true;
	if (typeof value !== "object" || value === null) return false;
	let { gradient, image } = value as Record<string, unknown>;
	if (Array.isArray(gradient)) return gradient.length >= 2 && gradient.every(isWidgetColor);
	return typeof image === "string" && Object.hasOwn(images, image);
}

/**
 * Why `spec`'s view cannot be built, or `null` when it can: a custom view's file must be a
 * `.swift` file named like a Swift type, and the built-in layout's colors and images must parse.
 */
export function widgetProblem(kind: string, spec: WidgetSpec): string | null {
	let at = `widgets.${kind}.view`;
	let custom = customView(spec);
	if (custom !== null) {
		if (!custom.endsWith(".swift") || !SWIFT_TYPE.test(swiftTypeName(custom))) {
			return `${at}.swift must be a .swift file named like the Swift type it declares`;
		}
		return null;
	}
	if (spec.view === undefined || "swift" in spec.view) return null;
	let { tint, background, images = {} } = spec.view;
	for (let [key, source] of Object.entries(images)) {
		if (!KIND_NAME.test(key)) return `${at}.images key ${JSON.stringify(key)} must be a plain name`;
		if (!IMAGE_EXTENSIONS.has(extname(source).toLowerCase())) {
			return `${at}.images.${key} must be a PNG or JPEG file`;
		}
	}
	if (tint !== undefined && !isWidgetColor(tint)) {
		return `${at}.tint must be a system color, a hex color, sRGB channels or { light, dark }; pass a Color through widgets.define()`;
	}
	if (background !== undefined && !isBackground(background, images)) {
		return `${at}.background must be a color, { gradient } of two or more colors, or { image } naming a key of images`;
	}
	return null;
}

/** What the extension's `Info.plist` names. */
interface ExtensionInfo {
	name: string;
	executable: string;
	identifier: string;
	version: string;
	minimumSystemVersion: string;
	developmentRegion: string;
	/** The languages the extension ships `.lproj` folders for. */
	localizations?: string[] | undefined;
}

/** An extension bundle (`XPC!`) at WidgetKit's extension point, with no principal class. */
function extensionInfo(info: ExtensionInfo): Record<string, unknown> {
	return {
		CFBundleDevelopmentRegion: info.developmentRegion,
		...(info.localizations === undefined ? {} : { CFBundleLocalizations: info.localizations }),
		CFBundleDisplayName: info.name,
		CFBundleExecutable: info.executable,
		CFBundleIdentifier: info.identifier,
		CFBundleInfoDictionaryVersion: "6.0",
		CFBundleName: info.executable,
		CFBundlePackageType: "XPC!",
		CFBundleShortVersionString: info.version,
		CFBundleVersion: info.version,
		LSMinimumSystemVersion: info.minimumSystemVersion,
		NSExtension: { NSExtensionPointIdentifier: "com.apple.widgetkit-extension" },
	};
}

/** A property list document of strings, booleans, numbers, arrays and dictionaries. */
export function plist(root: Record<string, unknown>): string {
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
		'<plist version="1.0">',
		plistValue(root, ""),
		"</plist>",
		"",
	].join("\n");
}

/** One value as plist XML, nested containers indented by a tab per level. */
function plistValue(value: unknown, indent: string): string {
	if (typeof value === "boolean") return `${indent}<${value}/>`;
	if (typeof value === "number") {
		return Number.isInteger(value)
			? `${indent}<integer>${value}</integer>`
			: `${indent}<real>${value}</real>`;
	}
	if (Array.isArray(value)) {
		let items = value.map((item) => plistValue(item, `${indent}\t`));
		return [`${indent}<array>`, ...items, `${indent}</array>`].join("\n");
	}
	if (typeof value === "object" && value !== null) {
		let entries = Object.entries(value).flatMap(([key, item]) => [
			`${indent}\t<key>${escapeXML(key)}</key>`,
			plistValue(item, `${indent}\t`),
		]);
		return [`${indent}<dict>`, ...entries, `${indent}</dict>`].join("\n");
	}
	return `${indent}<string>${escapeXML(String(value))}</string>`;
}

function escapeXML(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

/** Characters a Swift string literal spells with a short escape. */
const SWIFT_ESCAPES: Record<string, string> = {
	"\\": "\\\\",
	'"': '\\"',
	"\n": "\\n",
	"\r": "\\r",
	"\t": "\\t",
};

/** `value` as a Swift string literal; other control characters use Swift's `\u{…}` escape. */
export function swiftString(value: string): string {
	let body = Array.from(value, (char) => {
		let escape = SWIFT_ESCAPES[char];
		if (escape !== undefined) return escape;
		let code = char.codePointAt(0) ?? 0;
		return code < 0x20 || code === 0x7f ? `\\u{${code.toString(16)}}` : char;
	}).join("");
	return `"${body}"`;
}

/** The `.swift` files directly in `directory`, sorted, as absolute paths. */
export async function swiftFiles(directory: string): Promise<string[]> {
	return (await readdir(directory))
		.filter((file) => file.endsWith(".swift"))
		.sort()
		.map((file) => join(directory, file));
}
