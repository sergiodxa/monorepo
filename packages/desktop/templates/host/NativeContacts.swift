/**
 * The `contacts` module: lists, searches and reads the user's contacts, and shows the system
 * picker, answering plain JSON with only the fields asked for. Reads ask for permission when
 * the app declared `permissions.contacts`; fetches run off the main thread, since they block.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_CONTACTS
import AppKit
import Contacts
import ContactsUI

final class ContactsModule: NativeModule {
	let name = "contacts"

	/// Kept alive so the store posts `CNContactStoreDidChange` for edits made elsewhere.
	private let store = CNContactStore()

	/// Sends `contacts:change` whenever the user's contacts change, so caches can refresh.
	init() {
		NotificationCenter.default.addObserver(forName: .CNContactStoreDidChange, object: nil, queue: .main) { _ in
			MainActor.assumeIsolated { Host.shared.emit("contacts:change", [:]) }
		}
	}

	/// The keys each field reads; `name` needs the formatter's, and `type` sorts with the rest.
	nonisolated private static let fieldKeys: [String: [CNKeyDescriptor]] = [
		"type": [CNContactTypeKey as CNKeyDescriptor],
		"name": [CNContactFormatter.descriptorForRequiredKeys(for: .fullName)],
		"givenName": [CNContactGivenNameKey as CNKeyDescriptor],
		"middleName": [CNContactMiddleNameKey as CNKeyDescriptor],
		"familyName": [CNContactFamilyNameKey as CNKeyDescriptor],
		"nickname": [CNContactNicknameKey as CNKeyDescriptor],
		"organization": [CNContactOrganizationNameKey as CNKeyDescriptor],
		"department": [CNContactDepartmentNameKey as CNKeyDescriptor],
		"jobTitle": [CNContactJobTitleKey as CNKeyDescriptor],
		"emails": [CNContactEmailAddressesKey as CNKeyDescriptor],
		"phones": [CNContactPhoneNumbersKey as CNKeyDescriptor],
		"urls": [CNContactUrlAddressesKey as CNKeyDescriptor],
		"addresses": [CNContactPostalAddressesKey as CNKeyDescriptor],
		"birthday": [CNContactBirthdayKey as CNKeyDescriptor],
		"image": [CNContactThumbnailImageDataKey as CNKeyDescriptor],
	]

	/// The fields a call reads when it names none: all of them except the thumbnail.
	nonisolated private static let defaultFields = Set(fieldKeys.keys).subtracting(["image"])

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Privacy.declared("contacts") else { return reply(Privacy.undeclared("contacts")) }
		let requested = args.strings("fields") ?? []
		if let unknown = requested.first(where: { Self.fieldKeys[$0] == nil }) {
			return reply(.invalid("contacts has no field \(unknown)."))
		}
		let fields = requested.isEmpty ? Self.defaultFields : Set(requested)
		switch method {
		case "list", "search":
			let ids = args.strings("ids")
			let limit = args.int("limit") ?? ids?.count ?? 50
			let offset = args.int("offset") ?? 0
			if limit < 1 { return reply(.invalid("\(method)'s limit must be at least 1.")) }
			if offset < 0 { return reply(.invalid("\(method)'s offset must be 0 or more.")) }
			let page = offset..<(offset + limit)
			let query = args.string("query") ?? ""
			let by = args.string("by") ?? "name"
			if method == "search", !["name", "email", "phone"].contains(by) {
				return reply(.invalid("search's by must be name, email or phone."))
			}
			read(reply) {
				method == "list"
					? Self.list(ids: ids, page: page, fields: fields)
					: Self.search(query, by: by, page: page, fields: fields)
			}
		case "get":
			guard let id = args.string("id") else { return reply(.invalid("get needs an id.")) }
			read(reply) { Self.get(id, fields: fields) }
		case "select":
			select(args, fields: fields, reply)
		default:
			reply(.unknown(name, method))
		}
	}

	/// Runs `fetch` off the main thread once the app may read contacts, asking first when undecided.
	private func read(_ reply: @escaping (NativeReply) -> Void, _ fetch: @escaping @Sendable () -> NativeReply) {
		let run = { DispatchQueue.global(qos: .userInitiated).async { reply(fetch()) } }
		let denied = NativeReply.error(code: "denied", message: "The app may not read contacts.")
		switch CNContactStore.authorizationStatus(for: .contacts) {
		case .notDetermined:
			store.requestAccess(for: .contacts) { granted, _ in granted ? run() : reply(denied) }
		case .denied, .restricted:
			reply(denied)
		default:
			run()
		}
	}

	/// Shows the picker as a popover on the calling window; closing it without a pick answers `nil`.
	private func select(_ args: NativeArgs, fields: Set<String>, _ reply: @escaping (NativeReply) -> Void) {
		guard let page = Host.shared.caller ?? Host.shared.activeWindow else {
			return reply(.error(code: "no-window", message: "No window is open to show the contact picker on."))
		}
		let session = ContactPickerSession(fields: fields, reply: reply)
		NativeCancellation.track(args) { session.abort() }
		session.show(on: page.webView)
	}

	/// The fetch keys for `fields`, plus what sorting by the user's name order needs.
	nonisolated fileprivate static func keys(_ fields: Set<String>) -> [CNKeyDescriptor] {
		fields.flatMap { fieldKeys[$0] ?? [] } + [CNContact.descriptorForAllComparatorKeys()]
	}

	nonisolated private static func list(ids: [String]?, page: Range<Int>, fields: Set<String>) -> NativeReply {
		let store = CNContactStore()
		do {
			if let ids {
				let found = try store.unifiedContacts(
					matching: CNContact.predicateForContacts(withIdentifiers: ids),
					keysToFetch: keys(fields)
				)
				let byId = Dictionary(found.map { ($0.identifier, $0) }, uniquingKeysWith: { first, _ in first })
				return .value(slice(ids.compactMap { byId[$0] }, page).map { json($0, fields) })
			}
			var contacts: [[String: Any]] = []
			var index = 0
			let request = CNContactFetchRequest(keysToFetch: keys(fields))
			request.sortOrder = .userDefault
			try store.enumerateContacts(with: request) { contact, stop in
				if page.contains(index) { contacts.append(json(contact, fields)) }
				index += 1
				if index >= page.upperBound { stop.pointee = true }
			}
			return .value(contacts)
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	/// Contacts matching `query` by name, whole email address or phone number, in the user's
	/// sort order; an empty query matches none.
	nonisolated private static func search(_ query: String, by: String, page: Range<Int>, fields: Set<String>)
		-> NativeReply
	{
		let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
		if trimmed.isEmpty { return .value([Any]()) }
		let predicate: NSPredicate
		switch by {
		case "email": predicate = CNContact.predicateForContacts(matchingEmailAddress: trimmed)
		case "phone": predicate = CNContact.predicateForContacts(matching: CNPhoneNumber(stringValue: trimmed))
		default: predicate = CNContact.predicateForContacts(matchingName: trimmed)
		}
		do {
			let found = try CNContactStore().unifiedContacts(matching: predicate, keysToFetch: keys(fields))
			let order = CNContact.comparator(forNameSortOrder: .userDefault)
			let sorted = found.sorted { order($0, $1) == .orderedAscending }
			return .value(slice(sorted, page).map { json($0, fields) })
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	nonisolated private static func get(_ id: String, fields: Set<String>) -> NativeReply {
		do {
			let contact = try CNContactStore().unifiedContact(withIdentifier: id, keysToFetch: keys(fields))
			return .value(json(contact, fields))
		} catch let error as CNError where error.code == .recordDoesNotExist {
			return .error(code: "not-found", message: "No contact has the id \(id).")
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	nonisolated private static func slice(_ contacts: [CNContact], _ page: Range<Int>) -> ArraySlice<CNContact> {
		contacts[min(page.lowerBound, contacts.count)..<min(page.upperBound, contacts.count)]
	}

	/// A contact as plain JSON with `id` and `fields`; a field the contact was fetched without,
	/// as a picked one can be, answers its empty value.
	nonisolated fileprivate static func json(_ contact: CNContact, _ fields: Set<String>) -> [String: Any] {
		var object: [String: Any] = ["id": contact.identifier]
		let has = { (key: String) in contact.isKeyAvailable(key) }
		for field in fields {
			switch field {
			case "type":
				object[field] = has(CNContactTypeKey) && contact.contactType == .organization ? "organization" : "person"
			case "name":
				let readable = contact.areKeysAvailable([CNContactFormatter.descriptorForRequiredKeys(for: .fullName)])
				object[field] = readable ? CNContactFormatter.string(from: contact, style: .fullName) ?? "" : ""
			case "givenName": object[field] = has(CNContactGivenNameKey) ? contact.givenName : ""
			case "middleName": object[field] = has(CNContactMiddleNameKey) ? contact.middleName : ""
			case "familyName": object[field] = has(CNContactFamilyNameKey) ? contact.familyName : ""
			case "nickname": object[field] = has(CNContactNicknameKey) ? contact.nickname : ""
			case "organization": object[field] = has(CNContactOrganizationNameKey) ? contact.organizationName : ""
			case "department": object[field] = has(CNContactDepartmentNameKey) ? contact.departmentName : ""
			case "jobTitle": object[field] = has(CNContactJobTitleKey) ? contact.jobTitle : ""
			case "emails":
				object[field] = has(CNContactEmailAddressesKey) ? contact.emailAddresses.map { labeled($0.label, $0.value as String) } : []
			case "phones":
				object[field] = has(CNContactPhoneNumbersKey) ? contact.phoneNumbers.map { labeled($0.label, $0.value.stringValue) } : []
			case "urls":
				object[field] = has(CNContactUrlAddressesKey) ? contact.urlAddresses.map { labeled($0.label, $0.value as String) } : []
			case "addresses":
				object[field] = has(CNContactPostalAddressesKey) ? contact.postalAddresses.map(address) : []
			case "birthday":
				object[field] = has(CNContactBirthdayKey) ? birthday(contact.birthday) : NSNull()
			case "image":
				object[field] = has(CNContactThumbnailImageDataKey) ? dataURL(contact.thumbnailImageData) : NSNull()
			default:
				break
			}
		}
		return object
	}

	nonisolated private static func labeled(_ raw: String?, _ value: String) -> [String: Any] {
		["kind": kind(raw), "label": label(raw), "value": value]
	}

	nonisolated private static func address(_ entry: CNLabeledValue<CNPostalAddress>) -> [String: Any] {
		let address = entry.value
		return [
			"kind": kind(entry.label),
			"label": label(entry.label),
			"street": address.street,
			"city": address.city,
			"state": address.state,
			"postalCode": address.postalCode,
			"country": address.country,
			"isoCountryCode": address.isoCountryCode,
		]
	}

	/// The birthday's parts, or `NSNull` unless both month and day are known.
	nonisolated private static func birthday(_ parts: DateComponents?) -> Any {
		guard let parts, let month = parts.month, let day = parts.day else { return NSNull() }
		return ["year": parts.year.map { $0 as Any } ?? NSNull(), "month": month, "day": day]
	}

	/// The thumbnail as a `data:` URL, PNG when its bytes say so and JPEG otherwise.
	nonisolated private static func dataURL(_ data: Data?) -> Any {
		guard let data, !data.isEmpty else { return NSNull() }
		let type = data.starts(with: [0x89, 0x50, 0x4E, 0x47]) ? "image/png" : "image/jpeg"
		return "data:\(type);base64,\(data.base64EncodedString())"
	}

	/// A stable key for a system label, `custom` for one the user typed and `other` for none.
	nonisolated private static func kind(_ raw: String?) -> String {
		switch raw {
		case CNLabelHome: "home"
		case CNLabelWork: "work"
		case CNLabelSchool: "school"
		case CNLabelPhoneNumberMobile, CNLabelPhoneNumberiPhone, CNLabelPhoneNumberAppleWatch: "mobile"
		case CNLabelPhoneNumberMain: "main"
		case CNLabelPhoneNumberHomeFax, CNLabelPhoneNumberWorkFax, CNLabelPhoneNumberOtherFax: "fax"
		case nil, CNLabelOther, CNLabelPhoneNumberPager, CNLabelEmailiCloud, CNLabelURLAddressHomePage: "other"
		default: "custom"
		}
	}

	nonisolated private static func label(_ raw: String?) -> String {
		raw.map { CNLabeledValue<NSString>.localizedString(forLabel: $0) } ?? ""
	}
}

/// One open contact picker, kept alive until it answers: the picked contact, `nil` once it
/// closes without a pick, or `aborted` when the caller's signal closes it.
@MainActor
private final class ContactPickerSession: NSObject, CNContactPickerDelegate {
	/// Every picker still open, since the picker holds its delegate weakly.
	private static var open: [ObjectIdentifier: ContactPickerSession] = [:]

	private let picker = CNContactPicker()
	private let fields: Set<String>
	private var reply: ((NativeReply) -> Void)?

	init(fields: Set<String>, reply: @escaping (NativeReply) -> Void) {
		self.fields = fields
		self.reply = reply
		super.init()
		picker.delegate = self
		picker.displayedKeys = fields.compactMap { Self.displayedKey[$0] }
	}

	/// The property each field shows in the picker; the name always shows.
	private static let displayedKey: [String: String] = [
		"emails": CNContactEmailAddressesKey,
		"phones": CNContactPhoneNumbersKey,
		"urls": CNContactUrlAddressesKey,
		"addresses": CNContactPostalAddressesKey,
		"birthday": CNContactBirthdayKey,
		"organization": CNContactOrganizationNameKey,
		"jobTitle": CNContactJobTitleKey,
	]

	/// Opens the picker from the middle of `view`.
	func show(on view: NSView) {
		Self.open[ObjectIdentifier(self)] = self
		let anchor = NSRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
		picker.showRelative(to: anchor, of: view, preferredEdge: .maxY)
	}

	func abort() {
		finish(.aborted("The contact picker was aborted."))
		picker.close()
	}

	nonisolated func contactPicker(_ picker: CNContactPicker, didSelect contact: CNContact) {
		MainActor.assumeIsolated {
			finish(.value(ContactsModule.json(contact, fields)))
			picker.close()
		}
	}

	nonisolated func contactPickerDidClose(_ picker: CNContactPicker) {
		MainActor.assumeIsolated { finish(.value(NSNull())) }
	}

	/// Answers once, then lets the session go.
	private func finish(_ answer: NativeReply) {
		Self.open[ObjectIdentifier(self)] = nil
		guard let reply else { return }
		self.reply = nil
		reply(answer)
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
