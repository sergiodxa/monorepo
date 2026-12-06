/**
 * The `contacts` module: searches the user's contacts by name or email and reads one by
 * id, answering plain JSON. The first call asks for permission when the app declared
 * `permissions.contacts`; fetches run off the main thread, since Contacts reads block.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_CONTACTS
import Contacts

final class ContactsModule: NativeModule {
	let name = "contacts"

	/// The fields every answer carries, plus what the full-name formatter needs.
	nonisolated private static let keys: [CNKeyDescriptor] = [
		CNContactIdentifierKey as CNKeyDescriptor,
		CNContactGivenNameKey as CNKeyDescriptor,
		CNContactFamilyNameKey as CNKeyDescriptor,
		CNContactNicknameKey as CNKeyDescriptor,
		CNContactOrganizationNameKey as CNKeyDescriptor,
		CNContactJobTitleKey as CNKeyDescriptor,
		CNContactEmailAddressesKey as CNKeyDescriptor,
		CNContactPhoneNumbersKey as CNKeyDescriptor,
		CNContactPostalAddressesKey as CNKeyDescriptor,
		CNContactBirthdayKey as CNKeyDescriptor,
		CNContactFormatter.descriptorForRequiredKeys(for: .fullName),
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Privacy.declared("contacts") else { return reply(Privacy.undeclared("contacts")) }
		let query = args.string("query") ?? ""
		let id = args.string("id")
		let limit = max(1, args.int("limit") ?? 50)
		switch method {
		case "search", "get":
			if method == "get", id == nil { return reply(.invalid("get needs an id.")) }
			Self.withAccess(reply) {
				DispatchQueue.global(qos: .userInitiated).async {
					reply(method == "get" ? Self.get(id ?? "") : Self.search(query, limit: limit))
				}
			}
		default:
			reply(.unknown(name, method))
		}
	}

	/// Runs `action` once the app may read contacts, asking first when undecided.
	private static func withAccess(_ reply: @escaping (NativeReply) -> Void, _ action: @escaping () -> Void) {
		let status = CNContactStore.authorizationStatus(for: .contacts)
		let denied = NativeReply.error(code: "denied", message: "The app may not read contacts.")
		if status == .notDetermined {
			CNContactStore().requestAccess(for: .contacts) { granted, _ in
				if granted { action() } else { reply(denied) }
			}
			return
		}
		if status == .denied || status == .restricted { return reply(denied) }
		action()
	}

	/// Contacts whose name matches `query`, or whose email does when it holds an `@`;
	/// an empty query lists the first `limit` contacts.
	nonisolated private static func search(_ query: String, limit: Int) -> NativeReply {
		let store = CNContactStore()
		let trimmed = query.trimmingCharacters(in: .whitespaces)
		do {
			if trimmed.isEmpty {
				var contacts: [[String: Any]] = []
				let request = CNContactFetchRequest(keysToFetch: keys)
				request.sortOrder = .userDefault
				try store.enumerateContacts(with: request) { contact, stop in
					contacts.append(json(contact))
					if contacts.count >= limit { stop.pointee = true }
				}
				return .value(contacts)
			}
			let predicate =
				trimmed.contains("@")
				? CNContact.predicateForContacts(matchingEmailAddress: trimmed)
				: CNContact.predicateForContacts(matchingName: trimmed)
			let contacts = try store.unifiedContacts(matching: predicate, keysToFetch: keys)
			return .value(contacts.prefix(limit).map(json))
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	nonisolated private static func get(_ id: String) -> NativeReply {
		do {
			return .value(json(try CNContactStore().unifiedContact(withIdentifier: id, keysToFetch: keys)))
		} catch let error as CNError where error.code == .recordDoesNotExist {
			return .error(code: "not-found", message: "No contact has the id \(id).")
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	/// A contact as plain JSON, its labels localized and its birthday as `YYYY-MM-DD`
	/// (`--MM-DD` without a year).
	nonisolated private static func json(_ contact: CNContact) -> [String: Any] {
		let birthday: Any = contact.birthday.map { parts -> String in
			let month = String(format: "%02d", parts.month ?? 1)
			let day = String(format: "%02d", parts.day ?? 1)
			return "\(parts.year.map { String(format: "%04d", $0) } ?? "-")-\(month)-\(day)"
		} ?? NSNull()
		return [
			"id": contact.identifier,
			"name": CNContactFormatter.string(from: contact, style: .fullName) ?? "",
			"givenName": contact.givenName,
			"familyName": contact.familyName,
			"nickname": contact.nickname,
			"organization": contact.organizationName,
			"jobTitle": contact.jobTitle,
			"emails": contact.emailAddresses.map { ["label": label($0.label), "value": $0.value as String] },
			"phones": contact.phoneNumbers.map { ["label": label($0.label), "value": $0.value.stringValue] },
			"addresses": contact.postalAddresses.map { entry -> [String: Any] in
				let address = entry.value
				return [
					"label": label(entry.label),
					"street": address.street,
					"city": address.city,
					"state": address.state,
					"postalCode": address.postalCode,
					"country": address.country,
				]
			},
			"birthday": birthday,
		]
	}

	nonisolated private static func label(_ raw: String?) -> String {
		raw.map { CNLabeledValue<NSString>.localizedString(forLabel: $0) } ?? ""
	}
}
#else
/// Answers `undeclared` for every call, since the config declares no `permissions.contacts`
/// and the app links no framework for it.
final class ContactsModule: NativeModule {
	let name = "contacts"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Privacy.undeclared("contacts"))
	}
}
#endif
