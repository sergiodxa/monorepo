/**
 * Bookmarks for the `files` module: a saved reference to a file the user picked, which
 * reopens it in a later launch. A sandboxed app reaches a picked file only for one run,
 * so its bookmarks carry a security scope that `resolveBookmark` reopens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

/// Whether the App Sandbox confines this process.
let isSandboxed = ProcessInfo.processInfo.environment["APP_SANDBOX_CONTAINER_ID"] != nil

extension FilesModule {
	/// Files reopened through a security-scoped bookmark, kept open for the whole run.
	private static var opened: Set<URL> = []

	/// `bookmark` answers base64 bookmark data for `path`; `resolveBookmark` answers the
	/// path it points to now and, when the file moved, fresh data to store in its place.
	static func bookmarks(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		do {
			if method == "bookmark" {
				guard let path = args.string("path") else { return reply(.invalid("bookmark needs a path.")) }
				let data = try expandedFileURL(path).bookmarkData(
					options: isSandboxed ? .withSecurityScope : [],
					includingResourceValuesForKeys: nil,
					relativeTo: nil
				)
				return reply(.value(data.base64EncodedString()))
			}
			guard let encoded = args.string("bookmark"), let data = Data(base64Encoded: encoded) else {
				return reply(.invalid("resolveBookmark needs base64 bookmark data."))
			}
			var stale = false
			let url = try URL(
				resolvingBookmarkData: data,
				options: isSandboxed ? .withSecurityScope : [],
				relativeTo: nil,
				bookmarkDataIsStale: &stale
			)
			if isSandboxed, !opened.contains(url) {
				guard url.startAccessingSecurityScopedResource() else {
					return reply(.error(code: "denied", message: "macOS refused the bookmark's access."))
				}
				opened.insert(url)
			}
			let renewed = stale
				? try url.bookmarkData(
					options: isSandboxed ? .withSecurityScope : [],
					includingResourceValuesForKeys: nil,
					relativeTo: nil
				).base64EncodedString()
				: encoded
			reply(.value(["path": url.path, "bookmark": renewed, "stale": stale]))
		} catch let error as CocoaError where error.code == .fileNoSuchFile || error.code == .fileReadNoSuchFile {
			reply(.error(code: "not-found", message: error.localizedDescription))
		} catch {
			reply(.error(code: "failed", message: error.localizedDescription))
		}
	}
}
