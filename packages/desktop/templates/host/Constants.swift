/**
 * Values every part of the host shares: the server view's page and script, the
 * environment switches for debugging and smoke runs, and small file helpers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

/// The loopback path the hidden view loads, answered from `Resources/server`. The host then
/// imports `serverScriptPath` into it, so readiness is the import settling and a failed
/// import comes back with its reason.
let serverPagePath = "/__desktop/server/"

/// The server bundle `sdxc-desktop build` writes. Its chunks load beside it.
let serverScriptPath = "/__desktop/server/server.js"

/// The `globalThis` property `serve()` installs and every request calls.
let handlerGlobal = "__sdxcDesktop"

/// The `globalThis` function the server bundle installs to receive events.
let eventGlobal = "__sdxcDesktopEvent"

/// The message handler both web views expose for native calls.
let messageHandlerName = "desktop"

/// Schemes a window loads itself, besides the app's own origin. Anything else opens in the
/// app macOS assigns to it.
let windowSchemes: Set<String> = ["about", "blob", "data"]

/// The path prefix answered from `Resources/assets`.
let assetPrefix = "/assets/"

/// Content types by file extension, for the files the bundle serves itself.
let contentTypes: [String: String] = [
	"html": "text/html; charset=utf-8",
	"js": "text/javascript; charset=utf-8",
	"mjs": "text/javascript; charset=utf-8",
	"css": "text/css; charset=utf-8",
	"json": "application/json",
	"map": "application/json",
	"svg": "image/svg+xml",
	"png": "image/png",
	"jpg": "image/jpeg",
	"jpeg": "image/jpeg",
	"gif": "image/gif",
	"webp": "image/webp",
	"ico": "image/x-icon",
	"woff": "font/woff",
	"woff2": "font/woff2",
	"txt": "text/plain; charset=utf-8",
	"wasm": "application/wasm",
]

let environment = ProcessInfo.processInfo.environment

/// `DESKTOP_SMOKE=<file.js>` runs that script in the window after every page load. It
/// defines `globalThis.__desktopSmoke = async (load) => …`, called with 1, 2, … per page,
/// which may return `"done"` to quit with status 0, or a string starting with `"fail"`
/// to quit with status 1.
let smokeScript = environment["DESKTOP_SMOKE"].flatMap { path in
	try? String(contentsOfFile: path, encoding: .utf8)
}

/// `DESKTOP_DEBUG=1` (or a smoke run) writes the request trace and page text to a log in
/// the temporary directory and lets Safari's Develop menu attach to both web views.
let debugMode = smokeScript != nil || environment["DESKTOP_DEBUG"] == "1"

/// The app's name: the config's, else what `sdxc-desktop build` wrote into `Info.plist`.
let appName =
	Bundle.main.object(forInfoDictionaryKey: "CFBundleName") as? String ?? "App"

/// The file `path` names under `Resources/<root>`, or `nil` when it is missing or
/// would resolve outside that folder.
func bundleFile(root: String, path: String) -> URL? {
	guard let resources = Bundle.main.resourceURL else { return nil }
	let base = resources.appendingPathComponent(root, isDirectory: true).standardizedFileURL
	let relative = path.hasPrefix("/") ? String(path.dropFirst()) : path
	guard !relative.isEmpty else { return nil }
	let file = base.appendingPathComponent(relative).standardizedFileURL
	guard file.path.hasPrefix(base.path + "/") else { return nil }
	var isDirectory: ObjCBool = false
	guard FileManager.default.fileExists(atPath: file.path, isDirectory: &isDirectory),
		!isDirectory.boolValue
	else { return nil }
	return file
}

func contentType(_ file: URL) -> String {
	contentTypes[file.pathExtension.lowercased()] ?? "application/octet-stream"
}

func executableName() -> String {
	Bundle.main.executableURL?.lastPathComponent ?? appName
}

/// The per-user temporary directory, where a debug run's log and snapshots go.
func logDirectory() -> URL {
	FileManager.default.temporaryDirectory
}

func escapeHTML(_ text: String) -> String {
	text
		.replacingOccurrences(of: "&", with: "&amp;")
		.replacingOccurrences(of: "<", with: "&lt;")
		.replacingOccurrences(of: ">", with: "&gt;")
}

func hostError(_ message: String) -> NSError {
	NSError(domain: appName, code: 1, userInfo: [NSLocalizedDescriptionKey: message])
}
