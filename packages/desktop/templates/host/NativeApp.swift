/**
 * The `app` module: what the app is and where it keeps files, quitting, relaunching,
 * hiding and focusing it, its light or dark appearance (kept across launches), whether
 * it opens at login, and trackpad haptics.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import ServiceManagement

/// The `UserDefaults` key holding the chosen appearance; absent means follow the system.
private let appearanceKey = "sdxc.appearance"

final class AppModule: NativeModule {
	let name = "app"

	/// Applies the appearance chosen in an earlier run, before the first window draws.
	static func restoreAppearance() {
		apply(UserDefaults.standard.string(forKey: appearanceKey) ?? "system")
	}

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "info": reply(.value(info()))
		case "quit":
			reply(.done)
			DispatchQueue.main.async { NSApp.terminate(nil) }
		case "relaunch": relaunch(reply)
		case "haptic": reply(haptic(args.string("pattern") ?? "generic"))
		case "hide":
			NSApp.hide(nil)
			reply(.done)
		case "focus":
			NSApp.unhide(nil)
			NSApp.activate()
			Host.shared.activeWindow?.window.makeKeyAndOrderFront(nil)
			reply(.done)
		case "appearance": reply(.value(appearance()))
		case "setAppearance":
			guard let setting = args.string("setting"), ["light", "dark", "system"].contains(setting) else {
				return reply(.invalid("setAppearance needs light, dark or system."))
			}
			let wasDark = isDark()
			Self.apply(setting)
			if setting == "system" {
				UserDefaults.standard.removeObject(forKey: appearanceKey)
			} else {
				UserDefaults.standard.set(setting, forKey: appearanceKey)
			}
			let dark = isDark()
			if dark != wasDark { Host.shared.emit("appearance", ["dark": dark]) }
			reply(.value(appearance()))
		case "loginItem": reply(.value(loginItem()))
		case "setLoginItem": setLoginItem(args, reply)
		case "paths": paths(reply)
		case "addRecentDocument":
			guard let path = args.string("path") else {
				return reply(.invalid("addRecentDocument needs a path."))
			}
			let url = expandedFileURL(path)
			guard FileManager.default.fileExists(atPath: url.path) else {
				return reply(.error(code: "not-found", message: "Nothing exists at \(url.path)."))
			}
			NSDocumentController.shared.noteNewRecentDocumentURL(url)
			reply(.done)
		case "recentDocuments":
			reply(.value(NSDocumentController.shared.recentDocumentURLs.map(\.path)))
		case "clearRecentDocuments":
			NSDocumentController.shared.clearRecentDocuments(nil)
			reply(.done)
		default: reply(.unknown(name, method))
		}
	}

	/// Taps the Force Touch trackpad; macOS plays it only while a finger rests on one.
	private func haptic(_ pattern: String) -> NativeReply {
		let kinds: [String: NSHapticFeedbackManager.FeedbackPattern] = [
			"generic": .generic, "alignment": .alignment, "levelChange": .levelChange,
		]
		guard let kind = kinds[pattern] else {
			return .invalid("haptic needs generic, alignment or levelChange.")
		}
		NSHapticFeedbackManager.defaultPerformer.perform(kind, performanceTime: .now)
		return .done
	}

	private static func apply(_ setting: String) {
		switch setting {
		case "light": NSApp.appearance = NSAppearance(named: .aqua)
		case "dark": NSApp.appearance = NSAppearance(named: .darkAqua)
		default: NSApp.appearance = nil
		}
	}

	private func info() -> [String: Any] {
		let bundle = Bundle.main
		let os = ProcessInfo.processInfo.operatingSystemVersion
		#if arch(arm64)
			let architecture = "arm64"
		#else
			let architecture = "x86_64"
		#endif
		return [
			"name": appName,
			"identifier": bundle.bundleIdentifier ?? "",
			"version": bundle.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "",
			"build": bundle.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "",
			"path": bundle.bundlePath,
			"executable": bundle.executablePath ?? "",
			"architecture": architecture,
			"systemVersion": "\(os.majorVersion).\(os.minorVersion).\(os.patchVersion)",
		]
	}

	/// A shell waits for this process to exit, then opens the bundle again, so the new
	/// instance starts only once this one has released its windows and data store.
	private func relaunch(_ reply: @escaping (NativeReply) -> Void) {
		let process = Process()
		process.executableURL = URL(fileURLWithPath: "/bin/sh")
		process.arguments = [
			"-c",
			"while /bin/kill -0 \"$1\" 2>/dev/null; do /bin/sleep 0.2; done; /usr/bin/open -n \"$2\"",
			"relaunch",
			String(ProcessInfo.processInfo.processIdentifier),
			Bundle.main.bundlePath,
		]
		do {
			try process.run()
		} catch {
			return reply(.error(code: "failed", message: error.localizedDescription))
		}
		reply(.done)
		DispatchQueue.main.async { NSApp.terminate(nil) }
	}

	private func appearance() -> [String: Any] {
		let setting: String
		switch NSApp.appearance?.name {
		case .some(.darkAqua): setting = "dark"
		case .some(.aqua): setting = "light"
		default: setting = "system"
		}
		return ["dark": isDark(), "setting": setting]
	}

	private func loginItem() -> [String: Any] {
		let status: String
		let service = SMAppService.mainApp
		switch service.status {
		case .enabled: status = "enabled"
		case .notRegistered: status = "not-registered"
		case .requiresApproval: status = "requires-approval"
		case .notFound: status = "not-found"
		@unknown default: status = "not-found"
		}
		return ["enabled": service.status == .enabled, "status": status]
	}

	private func setLoginItem(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let enabled = args.bool("enabled") else {
			return reply(.invalid("setLoginItem needs enabled."))
		}
		let service = SMAppService.mainApp
		do {
			if enabled {
				try service.register()
			} else if service.status != .notRegistered {
				try service.unregister()
			}
		} catch {
			let code = service.status == .requiresApproval ? "requires-approval" : "failed"
			return reply(.error(code: code, message: error.localizedDescription))
		}
		reply(.value(loginItem()))
	}

	/// The app's own folders under Application Support and Caches are created on demand.
	private func paths(_ reply: @escaping (NativeReply) -> Void) {
		let files = FileManager.default
		let identifier = Bundle.main.bundleIdentifier ?? appName
		func folder(_ directory: FileManager.SearchPathDirectory) -> URL? {
			files.urls(for: directory, in: .userDomainMask).first
		}
		guard let support = folder(.applicationSupportDirectory)?.appendingPathComponent(identifier),
			let caches = folder(.cachesDirectory)?.appendingPathComponent(identifier)
		else {
			return reply(.error(code: "failed", message: "The user's Library folders are unavailable."))
		}
		do {
			try files.createDirectory(at: support, withIntermediateDirectories: true)
			try files.createDirectory(at: caches, withIntermediateDirectories: true)
		} catch {
			return reply(.error(code: "failed", message: error.localizedDescription))
		}
		reply(
			.value([
				"home": NSHomeDirectory(),
				"data": support.path,
				"caches": caches.path,
				"documents": folder(.documentDirectory)?.path ?? "",
				"downloads": folder(.downloadsDirectory)?.path ?? "",
				"desktop": folder(.desktopDirectory)?.path ?? "",
				"temporary": files.temporaryDirectory.path,
				"resources": Bundle.main.resourcePath ?? "",
			])
		)
	}
}
