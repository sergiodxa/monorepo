/**
 * The bridge from TypeScript to Swift. `call(module, method, args)` posts a message to
 * the `desktop` handler, the module named in it runs the method, and its reply settles
 * the promise as `{ ok: true, value }` or `{ ok: false, error: { code, message } }`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import WebKit

/// The arguments of one call, decoded from the message body.
typealias NativeArgs = [String: Any]

/// What a method answers: a value WebKit can hand to JavaScript (String, NSNumber,
/// Bool, arrays and dictionaries of those, or nil), or a stable error code with a message.
/// Codes come from the shared set TypeScript types as `NativeErrorCode` wherever one fits.
enum NativeReply {
	case value(Any?)
	case error(code: String, message: String)

	static let done = NativeReply.value(nil)

	/// Bytes as the base64 string the TypeScript wrapper turns back into a `Uint8Array`.
	static func bytes(_ data: Data) -> NativeReply {
		.value(data.base64EncodedString())
	}

	/// The caller's `AbortSignal` stopped the work.
	static func aborted(_ message: String) -> NativeReply {
		.error(code: "aborted", message: message)
	}

	/// The person dismissed a prompt, sheet or panel.
	static func cancelled(_ message: String) -> NativeReply {
		.error(code: "cancelled", message: message)
	}

	static func invalid(_ message: String) -> NativeReply {
		.error(code: "invalid", message: message)
	}

	static func unknown(_ module: String, _ method: String) -> NativeReply {
		.error(code: "unknown-method", message: "\(module) has no method \(method).")
	}

	var message: [String: Any] {
		switch self {
		case .value(let value):
			guard let value else { return ["ok": true] }
			return ["ok": true, "value": value]
		case .error(let code, let message):
			return ["ok": false, "error": ["code": code, "message": message]]
		}
	}
}

/// One group of methods TypeScript calls by `name`.
@MainActor
protocol NativeModule: AnyObject {
	var name: String { get }
	/// Runs `method` and calls `reply` exactly once, from any thread.
	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void)
}

extension Dictionary where Key == String, Value == Any {
	func string(_ key: String) -> String? { self[key] as? String }
	func number(_ key: String) -> Double? { (self[key] as? NSNumber)?.doubleValue }
	func int(_ key: String) -> Int? { (self[key] as? NSNumber)?.intValue }
	func bool(_ key: String) -> Bool? {
		guard let number = self[key] as? NSNumber, CFGetTypeID(number) == CFBooleanGetTypeID() else {
			return nil
		}
		return number.boolValue
	}
	func strings(_ key: String) -> [String]? { self[key] as? [String] }
	func object(_ key: String) -> [String: Any]? { self[key] as? [String: Any] }
	func objects(_ key: String) -> [[String: Any]]? { self[key] as? [[String: Any]] }
	/// The bytes a `Uint8Array` argument carries, sent as a base64 string.
	func data(_ key: String) -> Data? { string(key).flatMap { Data(base64Encoded: $0) } }
}

/// Every module the host offers, by name, then the app's own from `appNativeModules()`.
@MainActor
let nativeModules: [String: NativeModule] = {
	let modules: [NativeModule] = [
		ActivityModule(),
		AIModule(),
		AppModule(),
		AudioModule(),
		AuthModule(),
		BluetoothModule(),
		CalendarModule(),
		ClipboardModule(),
		ContactsModule(),
		CrashesModule(),
		DialogsModule(),
		DockModule(),
		EnvModule(),
		FilesModule(),
		HTTPModule(),
		IntentsModule(),
		KeychainModule(),
		LanguageModule(),
		LocationModule(),
		MapsModule(),
		MenuModule(),
		MLModule(),
		MusicModule(),
		NetModule(),
		NotificationsModule(),
		NowPlayingModule(),
		OSModule(),
		PDFModule(),
		PermissionsModule(),
		PowerModule(),
		ProcessModule(),
		QuickLookModule(),
		ScreenModule(),
		ServicesModule(),
		SettingsModule(),
		ShazamModule(),
		ShellModule(),
		ShortcutsModule(),
		SocketModule(),
		SoundModule(),
		SpeechModule(),
		SpotlightModule(),
		SQLiteModule(),
		StreamModule(),
		UpdatesModule(),
		VisionModule(),
		WeatherModule(),
		WidgetsModule(),
		WindowsModule(),
	]
	var byName = Dictionary(uniqueKeysWithValues: modules.map { ($0.name, $0) })
	for module in appNativeModules() {
		guard byName[module.name] == nil else {
			Log.write("native: the app's module \(module.name) is skipped; the host already has one by that name")
			continue
		}
		byName[module.name] = module
	}
	return byName
}()

/// Receives `call()` messages from both web views and routes each to its module.
final class NativeBridge: NSObject, WKScriptMessageHandlerWithReply {
	func userContentController(
		_ userContentController: WKUserContentController,
		didReceive message: WKScriptMessage,
		replyHandler: @escaping @MainActor (Any?, String?) -> Void
	) {
		guard let body = message.body as? [String: Any],
			let moduleName = body["module"] as? String,
			let method = body["method"] as? String
		else {
			replyHandler(NativeReply.invalid("A call needs a module and a method.").message, nil)
			return
		}
		let args = body["args"] as? [String: Any] ?? [:]
		guard let module = nativeModules[moduleName] else {
			replyHandler(
				NativeReply.error(code: "unknown-module", message: "There is no module \(moduleName).").message,
				nil
			)
			return
		}
		var replied = false
		Host.shared.caller = Host.shared.windows.first { $0.webView === message.webView }
		defer { Host.shared.caller = nil }
		module.call(method, args) { reply in
			let send = {
				guard !replied else { return }
				replied = true
				if case .error(let code, let text) = reply {
					Log.write("native \(moduleName).\(method): \(code) \(text)")
				}
				replyHandler(reply.message, nil)
			}
			if Thread.isMainThread {
				MainActor.assumeIsolated { send() }
			} else {
				DispatchQueue.main.async { send() }
			}
		}
	}
}
