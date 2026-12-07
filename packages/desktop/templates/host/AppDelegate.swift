/**
 * The application's lifecycle: opens the main window and the hidden server inside it,
 * installs the menus, and turns what macOS tells the app (links and files to open,
 * activation, appearance, sleep) into events for the server bundle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
	func applicationDidFinishLaunching(_ notification: Notification) {
		Log.open()
		Log.write("launch \(appName)")
		CrashReporter.install()
		AppModule.restoreAppearance()
		NotificationsModule.install()
		NSApp.mainMenu = Menus.main()
		Menus.installStatusItem()
		ServicesProvider.install()
		CrashReporter.announce()
		let main = WindowRestore.openWindows()
		if let container = main.container {
			Host.shared.startServer(in: container)
		}
		NSApp.activate()
		Smoke.startTimer()
		DevReload.start()
		observeSystem()
		PowerModule.observe()
		ScreenModule.observe()
	}

	/// An app with a menu bar item keeps running with no window open, like a utility.
	func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
		appConfig?.statusItem == nil
	}

	/// Clicking the dock icon with every window closed opens the main window again.
	func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
		if !flag { Host.shared.openWindow(main: true) }
		return true
	}

	func application(_ application: NSApplication, open urls: [URL]) {
		for url in urls {
			if url.isFileURL {
				Host.shared.emit("open-file", ["path": url.path])
			} else if let path = openPath(url) {
				Host.shared.navigate(path)
			} else {
				Host.shared.emit("open-url", ["url": url.absoluteString])
			}
		}
	}

	func application(_ application: NSApplication, willContinueUserActivityWithType userActivityType: String) -> Bool {
		Continuation.accepts(userActivityType)
	}

	/// Handoff, a search result or a Spotlight item: emits `continue` and opens its path.
	func application(
		_ application: NSApplication,
		continue userActivity: NSUserActivity,
		restorationHandler: @escaping ([any NSUserActivityRestoring]) -> Void
	) -> Bool {
		Continuation.handle(userActivity)
	}

	/// The path a `<scheme>://open?path=/…` link names, such as a widget click, when the
	/// scheme is the app's own: the config's first URL scheme, else the bundle identifier.
	private func openPath(_ url: URL) -> String? {
		let own = appConfig?.urlSchemes?.first ?? Bundle.main.bundleIdentifier ?? ""
		guard url.scheme?.lowercased() == own.lowercased(), url.host == "open",
			let path = URLComponents(url: url, resolvingAgainstBaseURL: false)?
				.queryItems?.first(where: { $0.name == "path" })?.value,
			path.hasPrefix("/")
		else { return nil }
		return path
	}

	func applicationDockMenu(_ sender: NSApplication) -> NSMenu? {
		Menus.dock()
	}

	func applicationDidBecomeActive(_ notification: Notification) {
		Host.shared.emit("activity", ["active": true])
	}

	func applicationDidResignActive(_ notification: Notification) {
		Host.shared.emit("activity", ["active": false])
	}

	private func observeSystem() {
		let workspace = NSWorkspace.shared.notificationCenter
		workspace.addObserver(forName: NSWorkspace.willSleepNotification, object: nil, queue: .main) { _ in
			MainActor.assumeIsolated { Host.shared.emit("power", ["state": "sleep"]) }
		}
		workspace.addObserver(forName: NSWorkspace.didWakeNotification, object: nil, queue: .main) { _ in
			MainActor.assumeIsolated { Host.shared.emit("power", ["state": "wake"]) }
		}
		observeAppearance()
	}

	/// The app's drawn appearance, so `appearance` fires only when it flips light and dark.
	private var appearanceObservation: NSKeyValueObservation?

	/// Watches the appearance the app draws in, which changes with the system setting only
	/// while the app follows it, and with `app.appearance.set()`.
	private func observeAppearance() {
		var wasDark = isDark()
		appearanceObservation = NSApp.observe(\.effectiveAppearance) { _, _ in
			MainActor.assumeIsolated {
				let dark = isDark()
				guard dark != wasDark else { return }
				wasDark = dark
				Host.shared.emit("appearance", ["dark": dark])
			}
		}
	}
}

/// Whether the app currently draws in dark mode.
@MainActor
func isDark() -> Bool {
	NSApp.effectiveAppearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
}
