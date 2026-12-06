/**
 * The `spotlight` module: indexes a domain's items in Core Spotlight so a system search
 * finds them, and removes them by id or domain. Each item's path is kept in the app's
 * defaults, so a result opened from Spotlight, which names only the id, opens its page.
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

	/// One named index for every call, so `replace` can run its delete and add as one batch.
	private static let searchIndex = CSSearchableIndex(name: "sdxc.desktop")

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard ["set", "delete", "replace", "clear"].contains(method) else { return reply(.unknown(name, method)) }
		guard CSSearchableIndex.isIndexingAvailable() else {
			return reply(.error(code: "unsupported", message: "Spotlight indexing is not available on this Mac."))
		}
		if method == "clear" { return clear(args.string("domain"), reply) }
		guard let domain = args.string("domain"), !domain.isEmpty else {
			return reply(.invalid("\(method) needs a domain."))
		}
		switch method {
		case "delete":
			guard let ids = args.strings("ids") else { return reply(.invalid("delete needs a list of ids.")) }
			Self.forget { ids.contains($0.key) }
			Self.searchIndex.deleteSearchableItems(withIdentifiers: ids) { error in reply(Self.outcome(error)) }
		default:
			index(domain, args, replacing: method == "replace", reply)
		}
	}

	/// Removes every item in `domain`, or every item the app indexed when it is `nil`.
	private func clear(_ domain: String?, _ reply: @escaping (NativeReply) -> Void) {
		if let domain {
			Self.forget { $0.value["domain"] == domain }
			Self.searchIndex.deleteSearchableItems(withDomainIdentifiers: [domain]) { error in reply(Self.outcome(error)) }
		} else {
			UserDefaults.standard.removeObject(forKey: Self.storeKey)
			Self.searchIndex.deleteAllSearchableItems { error in reply(Self.outcome(error)) }
		}
	}

	/// Indexes every item under `domain`, replacing one already indexed under the same id;
	/// `replacing` first empties the domain within the same batch. The whole list is checked
	/// before anything changes, so one bad item leaves the index as it was.
	private func index(_ domain: String, _ args: NativeArgs, replacing: Bool, _ reply: @escaping (NativeReply) -> Void) {
		guard let entries = args.objects("items") else { return reply(.invalid("The call needs a list of items.")) }
		let expiration = args.number("expiresIn").map { Date(timeIntervalSinceNow: $0 / 1000) } ?? .distantFuture
		var items: [CSSearchableItem] = []
		var paths: [String: String] = [:]
		for entry in entries {
			guard let id = entry.string("id"), !id.isEmpty, let title = entry.string("title"),
				let path = entry.string("path"), Self.isAppPath(path)
			else {
				return reply(.invalid("Each item needs an id, a title and a path starting with a single /."))
			}
			let item = CSSearchableItem(uniqueIdentifier: id, domainIdentifier: domain, attributeSet: Self.attributes(entry, title))
			item.expirationDate = expiration
			items.append(item)
			paths[id] = path
		}
		var store = replacing ? Self.store.filter { $0.value["domain"] != domain } : Self.store
		for (id, path) in paths { store[id] = ["path": path, "domain": domain] }
		UserDefaults.standard.set(store, forKey: Self.storeKey)
		guard replacing else {
			return Self.searchIndex.indexSearchableItems(items) { error in reply(Self.outcome(error)) }
		}
		Self.searchIndex.beginBatch()
		Self.searchIndex.deleteSearchableItems(withDomainIdentifiers: [domain])
		Self.searchIndex.indexSearchableItems(items)
		Self.searchIndex.endBatch(withClientState: Data()) { error in reply(Self.outcome(error)) }
	}

	/// What a result shows: title, description, keywords, thumbnail and modification date.
	private static func attributes(_ entry: [String: Any], _ title: String) -> CSSearchableItemAttributeSet {
		let attributes = CSSearchableItemAttributeSet(contentType: .content)
		attributes.title = title
		attributes.contentDescription = entry.string("description")
		attributes.keywords = entry.strings("keywords")
		attributes.thumbnailData = entry.data("thumbnail")
		if let modified = entry.string("modifiedAt") {
			attributes.contentModificationDate = Self.isoDate(modified)
		}
		return attributes
	}

	/// Whether `path` stays on the app's origin: one leading `/`, never `//` or `/\`, which a
	/// browser reads as another host.
	static func isAppPath(_ path: String) -> Bool {
		path.hasPrefix("/") && !path.hasPrefix("//") && !path.hasPrefix("/\\")
	}

	/// Parses the ISO 8601 string `Date.toISOString()` writes, with its milliseconds.
	private static func isoDate(_ text: String) -> Date? {
		let formatter = ISO8601DateFormatter()
		formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
		return formatter.date(from: text) ?? ISO8601DateFormatter().date(from: text)
	}

	/// The path `set` stored for item `id`, `nil` for an id it never indexed.
	static func path(for id: String) -> String? {
		store[id]?["path"]
	}

	/// The domain `set` stored for item `id`, `nil` for an id it never indexed.
	static func domain(for id: String) -> String? {
		store[id]?["domain"]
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
