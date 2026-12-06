/**
 * The permissions an app declares in `defineApp({ permissions })`, read back from the
 * usage strings `sdxc-desktop build` writes to `Info.plist`, and the page views' camera
 * and microphone requests, granted only to the app's own pages and only when declared.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import WebKit

/// The declared permissions. macOS ends a process that asks for a protected resource
/// without its usage string, so every module checks here before it asks.
enum Privacy {
	/// The `Info.plist` key that carries each kind's reason.
	static let usageKeys: [String: String] = [
		"camera": "NSCameraUsageDescription",
		"microphone": "NSMicrophoneUsageDescription",
		"location": "NSLocationUsageDescription",
		"contacts": "NSContactsUsageDescription",
		"calendars": "NSCalendarsFullAccessUsageDescription",
		"reminders": "NSRemindersFullAccessUsageDescription",
		"photos": "NSPhotoLibraryUsageDescription",
		"bluetooth": "NSBluetoothAlwaysUsageDescription",
		"speechRecognition": "NSSpeechRecognitionUsageDescription",
		"appleMusic": "NSAppleMusicUsageDescription",
	]

	/// Whether the app declared `kind`; kinds with no usage string count as declared.
	static func declared(_ kind: String) -> Bool {
		guard let key = usageKeys[kind] else { return true }
		let reason = Bundle.main.object(forInfoDictionaryKey: key) as? String
		return !(reason ?? "").isEmpty
	}

	/// The failure a call answers for a kind the config does not declare.
	static func undeclared(_ kind: String) -> NativeReply {
		.error(
			code: "undeclared",
			message: "Declare permissions.\(kind) in the app config to use it."
		)
	}
}

extension PageWindow {
	/// `getUserMedia` on one of the app's pages reaches the camera or microphone the config
	/// declares, and macOS then asks the user once; any other request is denied.
	func webView(
		_ webView: WKWebView,
		requestMediaCapturePermissionFor origin: WKSecurityOrigin,
		initiatedByFrame frame: WKFrameInfo,
		type: WKMediaCaptureType,
		decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void
	) {
		let kinds: [String]
		switch type {
		case .camera: kinds = ["camera"]
		case .microphone: kinds = ["microphone"]
		case .cameraAndMicrophone: kinds = ["camera", "microphone"]
		@unknown default: kinds = ["camera", "microphone"]
		}
		let own = origin.protocol == "http" && origin.host == "127.0.0.1"
			&& origin.port == Int(Host.shared.loopback.port ?? 0)
		let allowed = own && kinds.allSatisfy(Privacy.declared)
		Log.write("media capture \(kinds.joined(separator: "+")): \(allowed ? "granted" : "denied")")
		decisionHandler(allowed ? .grant : .deny)
	}
}
