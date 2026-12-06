/**
 * Questions the host asks the server bundle and waits on: an event carries a fresh `id`,
 * the server answers with a `reply` call naming it, and the waiting side gets the reply's
 * arguments, or `nil` once its timeout passes. Services and App Intents use it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

@MainActor
final class ServerRequests {
	/// Waiting requests by id. Each callback runs once: on the reply or on the timeout.
	private var waiting: [String: (NativeArgs?) -> Void] = [:]

	/// Emits `type` with `detail` and an `id` added, and calls `done` with the reply's
	/// arguments, or with `nil` when no reply arrives within `timeout` seconds. Events wait
	/// for the server to load, so the timeout also covers a cold launch.
	func send(
		_ type: String,
		_ detail: [String: Any],
		timeout: TimeInterval,
		done: @escaping (NativeArgs?) -> Void
	) {
		let id = UUID().uuidString
		waiting[id] = done
		var event = detail
		event["id"] = id
		Host.shared.emit(type, event)
		DispatchQueue.main.asyncAfter(deadline: .now() + timeout) {
			MainActor.assumeIsolated {
				guard let callback = self.waiting.removeValue(forKey: id) else { return }
				Log.write("\(type) \(id) got no reply in \(Int(timeout))s")
				callback(nil)
			}
		}
	}

	/// Hands `args` to the request `id`; `false` when it already got a reply or timed out.
	func answer(_ id: String, _ args: NativeArgs) -> Bool {
		guard let callback = waiting.removeValue(forKey: id) else { return false }
		callback(args)
		return true
	}

	/// The `reply` method both modules expose: `{ id, text?, error? }`.
	func reply(_ module: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let id = args.string("id") else { return reply(.invalid("reply needs an id.")) }
		if answer(id, args) {
			reply(.done)
		} else {
			reply(.error(code: "not-found", message: "No \(module) request \(id) is waiting."))
		}
	}
}
