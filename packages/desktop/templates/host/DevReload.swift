/**
 * Live reload for `sdxc-desktop dev`. In debug mode the host polls `Resources/.reload`,
 * which the command line rewrites once every bundle is rebuilt, then reloads the server
 * view and, once the new server has installed its handler, every window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

@MainActor
enum DevReload {
	/// The file `sdxc-desktop dev` writes after a rebuild, under `Contents/Resources`.
	static let stampName = ".reload"
	/// A flag set on the old server page, so polling can tell the reloaded one apart.
	private static let staleGlobal = "__sdxcDevStale"
	private static var timer: Timer?
	private static var lastStamp: Date?
	private static var reloading = false

	/// Starts polling in debug mode; release runs never touch the bundle again.
	static func start() {
		guard debugMode, timer == nil,
			let stamp = Bundle.main.resourceURL?.appendingPathComponent(stampName)
		else { return }
		lastStamp = modificationDate(stamp)
		timer = Timer.scheduledTimer(withTimeInterval: 0.3, repeats: true) { _ in
			MainActor.assumeIsolated { check(stamp) }
		}
	}

	private static func check(_ stamp: URL) {
		guard !reloading, let modified = modificationDate(stamp), modified != lastStamp else { return }
		lastStamp = modified
		reloadServer()
	}

	/// Marks the running server page stale, then reloads it past WebKit's cache.
	private static func reloadServer() {
		if usesBunRuntime {
			reloading = true
			Log.write("dev: restarting the Bun server")
			Host.shared.bunHelper.restart {
				Log.write("dev: reloading \(Host.shared.windows.count) window(s)")
				Host.shared.windows.flatMap(\.views).forEach { $0.webView.reloadFromOrigin() }
				reloading = false
			}
			return
		}
		guard let server = Host.shared.serverView else { return }
		reloading = true
		Log.write("dev: reloading the server")
		server.evaluateJavaScript("globalThis.\(staleGlobal) = true; true") { _, _ in
			DispatchQueue.main.async {
				server.reloadFromOrigin()
				waitForServer(server, attempts: 100)
			}
		}
	}

	/// Polls every 100 ms, up to `attempts` times, for the new page's handler, then reloads the windows.
	private static func waitForServer(_ server: WKWebView, attempts: Int) {
		let probe = "globalThis.\(staleGlobal) !== true && typeof globalThis.\(handlerGlobal) === 'function'"
		server.evaluateJavaScript(probe) { result, _ in
			DispatchQueue.main.async {
				if (result as? Bool) == true {
					Log.write("dev: reloading \(Host.shared.windows.count) window(s)")
					Host.shared.windows.flatMap(\.views).forEach { $0.webView.reloadFromOrigin() }
					reloading = false
				} else if attempts <= 1 {
					Log.write("dev: the reloaded server did not install a handler")
					reloading = false
				} else {
					DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
						waitForServer(server, attempts: attempts - 1)
					}
				}
			}
		}
	}

	private static func modificationDate(_ file: URL) -> Date? {
		(try? FileManager.default.attributesOfItem(atPath: file.path))?[.modificationDate] as? Date
	}
}
