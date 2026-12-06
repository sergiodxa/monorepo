/**
 * The `keychain` module: generic-password items in the login keychain, keyed by service
 * and account. The service defaults to the bundle identifier, so each app keeps its own
 * secrets; a missing item reads as `nil` and every refusal maps to a stable code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Security

final class KeychainModule: NativeModule {
	let name = "keychain"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let service = args.string("service") ?? Bundle.main.bundleIdentifier ?? appName
		switch method {
		case "get":
			guard let account = args.string("account") else { return reply(.invalid("get needs an account.")) }
			reply(get(account, service: service))
		case "set":
			guard let account = args.string("account"), let secret = args.string("secret") else {
				return reply(.invalid("set needs an account and a secret."))
			}
			reply(set(account, secret: secret, service: service, label: args.string("label")))
		case "remove":
			guard let account = args.string("account") else { return reply(.invalid("remove needs an account.")) }
			let status = SecItemDelete(query(service: service, account: account) as CFDictionary)
			reply(status == errSecSuccess || status == errSecItemNotFound ? .done : failure(status))
		case "accounts":
			reply(accounts(service: service))
		case "clear":
			let status = SecItemDelete(query(service: service) as CFDictionary)
			reply(status == errSecSuccess || status == errSecItemNotFound ? .done : failure(status))
		default:
			reply(.unknown(name, method))
		}
	}

	private func query(service: String, account: String? = nil) -> [String: Any] {
		var query: [String: Any] = [
			kSecClass as String: kSecClassGenericPassword,
			kSecAttrService as String: service,
		]
		if let account { query[kSecAttrAccount as String] = account }
		return query
	}

	private func get(_ account: String, service: String) -> NativeReply {
		var search = query(service: service, account: account)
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

	/// Updates the item when it exists and adds it otherwise, so `set` is one upsert.
	private func set(_ account: String, secret: String, service: String, label: String?) -> NativeReply {
		var attributes: [String: Any] = [kSecValueData as String: Data(secret.utf8)]
		if let label { attributes[kSecAttrLabel as String] = label }
		let match = query(service: service, account: account)
		let status = SecItemUpdate(match as CFDictionary, attributes as CFDictionary)
		if status == errSecSuccess { return .done }
		guard status == errSecItemNotFound else { return failure(status) }
		let added = SecItemAdd(match.merging(attributes) { $1 } as CFDictionary, nil)
		return added == errSecSuccess ? .done : failure(added)
	}

	private func accounts(service: String) -> NativeReply {
		var search = query(service: service)
		search[kSecReturnAttributes as String] = true
		search[kSecMatchLimit as String] = kSecMatchLimitAll
		var result: CFTypeRef?
		let status = SecItemCopyMatching(search as CFDictionary, &result)
		if status == errSecItemNotFound { return .value([String]()) }
		guard status == errSecSuccess else { return failure(status) }
		let items = result as? [[String: Any]] ?? []
		return .value(items.compactMap { $0[kSecAttrAccount as String] as? String }.sorted())
	}

	/// `denied` when the user or the system refused access, `failed` for anything else,
	/// with the Security framework's own description as the message.
	private func failure(_ status: OSStatus) -> NativeReply {
		let message = SecCopyErrorMessageString(status, nil) as String? ?? "Keychain error \(status)."
		switch status {
		case errSecAuthFailed, errSecUserCanceled, errSecInteractionNotAllowed:
			return .error(code: "denied", message: message)
		default:
			return .error(code: "failed", message: message)
		}
	}
}
