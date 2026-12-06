/**
 * The `intents` module and the runner behind the App Intents `sdxc-desktop build`
 * generates from `config.intents`: running one in Shortcuts, Siri or Spotlight emits an
 * `intent` event with its deadline and waits for the server's reply, whose text becomes the result.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

final class IntentsModule: NativeModule {
	let name = "intents"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "reply":
			IntentRunner.requests.reply(name, args, reply)
		default:
			reply(.unknown(name, method))
		}
	}
}

/// Why an intent ended without a result; Shortcuts shows the message.
struct IntentFailure: Error, CustomLocalizedStringResourceConvertible {
	let message: String

	var localizedStringResource: LocalizedStringResource { "\(message)" }
}

@MainActor
enum IntentRunner {
	/// Long enough for a launch that has to load the server first.
	private static let timeout: TimeInterval = 25

	static let requests = ServerRequests()

	/// Emits `intent` for `name` with its parameter values and the moment it stops waiting,
	/// so the server's handler aborts then too, and answers the reply's text, `""` when the
	/// server replied without one. Throws the server's error, or a timeout.
	static func run(_ name: String, _ parameters: [String: Any]) async throws -> String {
		let deadline = (Date().timeIntervalSince1970 + timeout) * 1000
		let detail: [String: Any] = ["intent": name, "parameters": parameters, "deadline": deadline]
		let args: NativeArgs? = await withCheckedContinuation { continuation in
			requests.send("intent", detail, timeout: timeout) {
				continuation.resume(returning: $0)
			}
		}
		guard let args else {
			throw IntentFailure(message: "\(appName) did not answer in time.")
		}
		if let error = args.string("error") { throw IntentFailure(message: error) }
		return args.string("text") ?? ""
	}

	/// A parameter value as the server reads it: dates as ISO 8601, a missing value as `null`.
	nonisolated static func value(_ value: Any?) -> Any {
		switch value {
		case let date as Date: ISO8601DateFormatter().string(from: date)
		case let value?: value
		case nil: NSNull()
		}
	}
}
