/**
 * Notices the hidden server view loading again, after a crash, a live reload or a
 * relaunch of its web content, so modules holding state the server bundle owned by id
 * (child processes, sockets, open transactions) release it once nothing can reach it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import WebKit

@MainActor
enum ServerReload {
	/// What each module asked to run on a reload, by module name, so watching twice replaces.
	private static var actions: [String: () -> Void] = [:]
	private static var observation: NSKeyValueObservation?

	/// Runs every watcher's action, for a server that restarted outside a web view (the Bun helper).
	static func reloaded() {
		for action in actions.values { action() }
	}

	/// Runs `action` every time the server view starts loading from now on. Call it when a
	/// module first hands the server an id; the view exists by then, since the call came from it.
	static func watch(_ key: String, _ action: @escaping @MainActor () -> Void) {
		actions[key] = action
		guard observation == nil, let view = Host.shared.serverView else { return }
		observation = view.observe(\.isLoading, options: [.new]) { _, change in
			guard change.newValue == true else { return }
			MainActor.assumeIsolated {
				for action in actions.values { action() }
			}
		}
	}
}

/// Turns a byte stream into the strings events carry: UTF-8 text that holds back a
/// character split across two reads, or base64 when the caller asked for raw bytes.
final class ChunkDecoder: @unchecked Sendable {
	let base64: Bool
	private var pending = Data()
	private let lock = NSLock()

	init(encoding: String?) {
		base64 = encoding == "base64"
	}

	/// The text of `data` and any bytes held from before; `final` flushes everything.
	func decode(_ data: Data, final: Bool = false) -> String {
		if base64 { return data.base64EncodedString() }
		lock.lock()
		defer { lock.unlock() }
		pending.append(data)
		let cut = final ? pending.count : Self.completeLength(pending)
		let head = Data(pending.prefix(cut))
		pending = Data(pending.dropFirst(cut))
		return String(decoding: head, as: UTF8.self)
	}

	/// How many leading bytes end on a whole UTF-8 character.
	static func completeLength(_ bytes: Data) -> Int {
		let start = bytes.startIndex
		var index = bytes.count - 1
		var continuation = 0
		while index >= 0 && continuation < 4 {
			let byte = bytes[start + index]
			if byte & 0xC0 != 0x80 {
				let width = byte >= 0xF0 ? 4 : byte >= 0xE0 ? 3 : byte >= 0xC0 ? 2 : 1
				return continuation + 1 < width ? index : bytes.count
			}
			continuation += 1
			index -= 1
		}
		return bytes.count
	}

	/// Bytes JavaScript sent: a string as UTF-8, or `{ base64 }` as raw bytes.
	static func bytes(_ value: Any?) -> Data? {
		if let text = value as? String { return Data(text.utf8) }
		if let object = value as? [String: Any], let encoded = object["base64"] as? String {
			return Data(base64Encoded: encoded)
		}
		return nil
	}
}
