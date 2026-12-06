/**
 * The `spotlight` module: indexes items in Core Spotlight so a system search finds them,
 * and removes them by id or domain. Each item's path is kept in the app's defaults, so a
 * result opened from Spotlight, which names only the id, opens the page it stands for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import CoreSpotlight
import UniformTypeIdentifiers

final class SpotlightModule: NativeModule {
	let name = "spotlight"

	/// The defaults key holding each indexed item's path and domain, by item id.
	private static let storeKey = "sdxc.desktop.spotlight"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard ["index", "remove", "removeAll"].contains(method) else { return reply(.unknown(name, method)) }
		guard CSSearchableIndex.isIndexingAvailable() else {
			return reply(.error(code: "unsupported", message: "Spotlight indexing is not available on this Mac."))
		}
		switch method {
		case "index":
			index(args, reply)
		case "remove":
			guard let ids = args.strings("ids") else { return reply(.invalid("remove needs a list of ids.")) }
			Self.forget { ids.contains($0.key) }
			CSSearchableIndex.default().deleteSearchableItems(withIdentifiers: ids) { error in
				reply(Self.outcome(error))
			}
		default:
			if let domain = args.string("domain") {
				Self.forget { ($0.value["domain"]) == domain }
				CSSearchableIndex.default().deleteSearchableItems(withDomainIdentifiers: [domain]) { error in
					reply(Self.outcome(error))
				}
			} else {
				UserDefaults.standard.removeObject(forKey: Self.storeKey)
				CSSearchableIndex.default().deleteAllSearchableItems { error in reply(Self.outcome(error)) }
			}
		}
	}

	/// Indexes every item, replacing one already indexed under the same id. The whole
	/// list is checked first, so one bad item indexes nothing.
	private func index(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let entries = args.objects("items") else { return reply(.invalid("index needs a list of items.")) }
		var items: [CSSearchableItem] = []
		var store = Self.store
		for entry in entries {
			guard let id = entry.string("id"), !id.isEmpty, let title = entry.string("title"),
				let path = entry.string("path"), path.hasPrefix("/")
			else {
				return reply(.invalid("Each item needs an id, a title and a path starting with /."))
			}
			let attributes = CSSearchableItemAttributeSet(contentType: .content)
			attributes.title = title
			attributes.contentDescription = entry.string("description")
			attributes.keywords = entry.strings("keywords")
			let domain = entry.string("domain")
			items.append(CSSearchableItem(uniqueIdentifier: id, domainIdentifier: domain, attributeSet: attributes))
			var saved = ["path": path]
			if let domain { saved["domain"] = domain }
			store[id] = saved
		}
		UserDefaults.standard.set(store, forKey: Self.storeKey)
		CSSearchableIndex.default().indexSearchableItems(items) { error in reply(Self.outcome(error)) }
	}

	/// The path `index` stored for item `id`, `nil` for an id it never indexed.
	static func path(for id: String) -> String? {
		store[id]?["path"]
	}

	private static var store: [String: [String: String]] {
		UserDefaults.standard.dictionary(forKey: storeKey) as? [String: [String: String]] ?? [:]
	}

	/// Drops the stored entries `matches` picks.
	private static func forget(_ matches: ((key: String, value: [String: String])) -> Bool) {
		let kept = store.filter { !matches($0) }
		UserDefaults.standard.set(kept, forKey: storeKey)
	}

	nonisolated private static func outcome(_ error: Error?) -> NativeReply {
		guard let error else { return .done }
		return .error(code: "failed", message: error.localizedDescription)
	}
}
