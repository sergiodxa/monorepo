/**
 * Values every part of the host shares: the origins and schemes it serves, the
 * environment switches for debugging and smoke runs, and small file helpers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

/// The origin the visible window browses. The router matches on the path.
let windowOrigin = "app://local/"

/// The page the hidden view loads. The host then imports `serverScript` into it,
/// so readiness is the import settling and a failed import comes back with its reason.
let serverEntry = "server://local/index.html"

/// The server bundle `sdxc-desktop build` writes. Its chunks load from the same origin.
let serverScript = "server://local/server.js"

/// The `globalThis` property `serve()` installs and every request calls.
let handlerGlobal = "__sdxcDesktop"

/// The `globalThis` function the server bundle installs to receive events.
let eventGlobal = "__sdxcDesktopEvent"

/// The message handler both web views expose for native calls.
let messageHandlerName = "desktop"

/// Schemes the window loads itself. Anything else opens in the app macOS assigns to it.
let windowSchemes: Set<String> = ["app", "about", "blob", "data"]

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

/// `httpBody` is empty for a document POST. The bytes are on the stream, and
/// `hasBytesAvailable` is false until something reads, so this reads until the stream ends.
func requestBody(_ request: URLRequest) -> Data {
	if let body = request.httpBody, !body.isEmpty { return body }
	guard let stream = request.httpBodyStream else { return Data() }
	stream.open()
	defer { stream.close() }
	var data = Data()
	let capacity = 64 * 1024
	let buffer = UnsafeMutablePointer<UInt8>.allocate(capacity: capacity)
	defer { buffer.deallocate() }
	while true {
		let count = stream.read(buffer, maxLength: capacity)
		if count <= 0 { break }
		data.append(buffer, count: count)
	}
	return data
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
