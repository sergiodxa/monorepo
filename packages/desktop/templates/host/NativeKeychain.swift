/**
 * The `keychain` module: generic-password items keyed by service and account, read and
 * written on a background queue so a keychain prompt never stalls the app. Synced or
 * grouped items live in the data-protection keychain, which a provisioned signature unlocks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Security

/// Where a call's items live: the service, and whether they sync or share an access group.
private struct KeychainPlace: Sendable {
	let service: String
	let sync: Bool
	let group: String?

	/// The query matching this place's items, or the one item under `account`.
	func query(account: String? = nil) -> [String: Any] {
		var query: [String: Any] = [
			kSecClass as String: kSecClassGenericPassword,
			kSecAttrService as String: service,
		]
		if let account { query[kSecAttrAccount as String] = account }
		if sync || group != nil { query[kSecUseDataProtectionKeychain as String] = true }
		if sync { query[kSecAttrSynchronizable as String] = true }
		if let group { query[kSecAttrAccessGroup as String] = group }
		return query
	}
}

final class KeychainModule: NativeModule {
	let name = "keychain"

	/// Every keychain call runs here, one at a time, off the main thread.
	nonisolated private static let queue = DispatchQueue(label: "sdxc.desktop.keychain")

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let place = KeychainPlace(
			service: args.string("service") ?? Bundle.main.bundleIdentifier ?? appName,
			sync: args.bool("sync") == true,
			group: args.string("group").map(Self.teamGroup)
		)
		let account = args.string("account")
		let accounts = args.strings("accounts")
		let secret = args.string("secret")
		let label = args.string("label")
		let name = name
		let run: (@escaping () -> NativeReply) -> Void = { work in Self.queue.async { reply(work()) } }
		switch method {
		case "get":
			guard let account else { return reply(.invalid("get needs an account.")) }
			run { Self.get(account, in: place) }
		case "has":
			guard let account else { return reply(.invalid("has needs an account.")) }
			run { Self.has(account, in: place) }
		case "set":
			guard let account, let secret else { return reply(.invalid("set needs an account and a secret.")) }
			run { Self.set(account, secret: secret, label: label, in: place) }
		case "delete":
			guard let account else { return reply(.invalid("delete needs an account.")) }
			run { Self.delete(place.query(account: account)) }
		case "accounts":
			run { Self.accounts(in: place) }
		case "clear":
			run {
				guard let accounts else { return Self.delete(place.query()) }
				for account in accounts {
					let reply = Self.delete(place.query(account: account))
					if case .error = reply { return reply }
				}
				return .done
			}
		default:
			reply(.unknown(name, method))
		}
	}

	/// The signature's team, which prefixes every access group the app's profile grants.
	nonisolated private static let team: String? = {
		guard let task = SecTaskCreateFromSelf(nil) else { return nil }
		let entitlement = "com.apple.developer.team-identifier" as CFString
		return SecTaskCopyValueForEntitlement(task, entitlement, nil) as? String
	}()

	/// `group` as the keychain names it, `<team>.<group>`; a name already carrying the team
	/// or an unsigned app's name passes through as given.
	nonisolated private static func teamGroup(_ group: String) -> String {
		guard let team, !group.hasPrefix("\(team).") else { return group }
		return "\(team).\(group)"
	}

	nonisolated private static func get(_ account: String, in place: KeychainPlace) -> NativeReply {
		var search = place.query(account: account)
		search[kSecReturnData as String] = true
		search[kSecMatchLimit as String] = kSecMatchLimitOne
		var result: CFTypeRef?
		let status = SecItemCopyMatching(search as CFDictionary, &result)
		if status == errSecItemNotFound { return .value(nil) }
		guard status == errSecSuccess else { return failure(status) }
		guard let data = result as? Data, let secret = String(data: data, encoding: .utf8) else {
			return .error(code: "failed", message: "The item is not UTF-8 text.")
		}
		return .value(secret)
	}

	/// Asks for the item's attributes alone, so answering never decrypts the secret or
	/// shows the prompt that reading it would.
	nonisolated private static func has(_ account: String, in place: KeychainPlace) -> NativeReply {
		var search = place.query(account: account)
		search[kSecReturnAttributes as String] = true
		search[kSecMatchLimit as String] = kSecMatchLimitOne
		var result: CFTypeRef?
		let status = SecItemCopyMatching(search as CFDictionary, &result)
		if status == errSecItemNotFound { return .value(false) }
		return status == errSecSuccess ? .value(true) : failure(status)
	}

	/// Updates the item when it exists and adds it otherwise, so `set` is one upsert.
	nonisolated private static func set(
		_ account: String, secret: String, label: String?, in place: KeychainPlace
	) -> NativeReply {
		var attributes: [String: Any] = [kSecValueData as String: Data(secret.utf8)]
		if let label { attributes[kSecAttrLabel as String] = label }
		let match = place.query(account: account)
		let status = SecItemUpdate(match as CFDictionary, attributes as CFDictionary)
		if status == errSecSuccess { return .done }
		guard status == errSecItemNotFound else { return failure(status) }
		let added = SecItemAdd(match.merging(attributes) { $1 } as CFDictionary, nil)
		return added == errSecSuccess ? .done : failure(added)
	}

	/// Deleting what is already gone succeeds, so `delete` and `clear` are idempotent.
	nonisolated private static func delete(_ query: [String: Any]) -> NativeReply {
		let status = SecItemDelete(query as CFDictionary)
		return status == errSecSuccess || status == errSecItemNotFound ? .done : failure(status)
	}

	nonisolated private static func accounts(in place: KeychainPlace) -> NativeReply {
		var search = place.query()
		search[kSecReturnAttributes as String] = true
		search[kSecMatchLimit as String] = kSecMatchLimitAll
		var result: CFTypeRef?
		let status = SecItemCopyMatching(search as CFDictionary, &result)
		if status == errSecItemNotFound { return .value([String]()) }
		guard status == errSecSuccess else { return failure(status) }
		let items = result as? [[String: Any]] ?? []
		return .value(items.compactMap { $0[kSecAttrAccount as String] as? String }.sorted())
	}

	/// `denied` when the user or the system refused access, `unsupported` when the signature
	/// lacks the entitlement synced or grouped items need, `failed` for anything else.
	nonisolated private static func failure(_ status: OSStatus) -> NativeReply {
		let message = SecCopyErrorMessageString(status, nil) as String? ?? "Keychain error \(status)."
		switch status {
		case errSecAuthFailed, errSecUserCanceled, errSecInteractionNotAllowed:
			return .error(code: "denied", message: message)
		case errSecMissingEntitlement:
			return .error(
				code: "unsupported",
				message: "Synced and grouped keychain items need an app signed with a provisioning profile."
			)
		default:
			return .error(code: "failed", message: message)
		}
	}
}
