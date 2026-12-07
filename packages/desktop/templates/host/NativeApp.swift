/**
 * The `app` module: what the app bundle is and where it keeps files, quitting, relaunching,
 * hiding and focusing it, its light or dark appearance (kept across launches), whether
 * it opens at login, its recent documents, and trackpad haptics.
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
			guard let preference = args.string("preference"), ["light", "dark", "system"].contains(preference)
			else {
				return reply(.invalid("appearance.set needs light, dark or system."))
			}
			Self.apply(preference)
			if preference == "system" {
				UserDefaults.standard.removeObject(forKey: appearanceKey)
			} else {
				UserDefaults.standard.set(preference, forKey: appearanceKey)
			}
			reply(.value(appearance()))
		case "openAtLogin": reply(.value(openAtLogin()))
		case "setOpenAtLogin": setOpenAtLogin(args, reply)
		case "openLoginItemsSettings":
			SMAppService.openSystemSettingsLoginItems()
			reply(.done)
		case "paths": paths(reply)
		case "addRecentDocument":
			guard let path = args.string("path") else {
				return reply(.invalid("recentDocuments.add needs a path."))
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

	/// Sets the app's appearance; `AppDelegate` emits `appearance` when that flips light and dark.
	private static func apply(_ preference: String) {
		switch preference {
		case "light": NSApp.appearance = NSAppearance(named: .aqua)
		case "dark": NSApp.appearance = NSAppearance(named: .darkAqua)
		default: NSApp.appearance = nil
		}
	}

	private func info() -> [String: Any] {
		let bundle = Bundle.main
		return [
			"name": appName,
			"identifier": bundle.bundleIdentifier ?? "",
			"version": bundle.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "",
			"build": bundle.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "",
			"path": bundle.bundlePath,
			"executable": bundle.executablePath ?? "",
			"sandboxed": ProcessModule.sandboxed,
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
		let preference: String
		switch NSApp.appearance?.name {
		case .some(.darkAqua): preference = "dark"
		case .some(.aqua): preference = "light"
		default: preference = "system"
		}
		return ["dark": isDark(), "preference": preference]
	}

	private func openAtLogin() -> [String: Any] {
		let status: String
		switch SMAppService.mainApp.status {
		case .enabled: status = "enabled"
		case .notRegistered: status = "not-registered"
		case .requiresApproval: status = "requires-approval"
		case .notFound: status = "not-found"
		@unknown default: status = "not-found"
		}
		return ["status": status]
	}

	/// Waiting on the user's approval is a state the reply carries, so only a refusal fails.
	private func setOpenAtLogin(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let enabled = args.bool("enabled") else {
			return reply(.invalid("openAtLogin.set needs enabled."))
		}
		let service = SMAppService.mainApp
		do {
			if enabled {
				try service.register()
			} else if service.status != .notRegistered {
				try service.unregister()
			}
		} catch {
			if service.status != .requiresApproval {
				return reply(.error(code: "failed", message: error.localizedDescription))
			}
		}
		reply(.value(openAtLogin()))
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
				"data": support.path,
				"caches": caches.path,
				"documents": folder(.documentDirectory)?.path ?? "",
				"downloads": folder(.downloadsDirectory)?.path ?? "",
				"desktop": folder(.desktopDirectory)?.path ?? "",
				"resources": Bundle.main.resourcePath ?? "",
			])
		)
	}
}
