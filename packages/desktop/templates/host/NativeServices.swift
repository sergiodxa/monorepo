/**
 * The `services` module and the provider behind `config.services`: another app's Services
 * menu sends its selection here, the host emits a `service` event with the declared fields,
 * and for a service with return types it waits for the reply and writes the text back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class ServicesModule: NativeModule {
	let name = "services"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "reply":
			ServicesProvider.shared.requests.reply(name, args, reply)
		default:
			reply(.unknown(name, method))
		}
	}
}

/// The object `NSServices` entries send their `sdxcService` message to.
@MainActor
final class ServicesProvider: NSObject {
	static let shared = ServicesProvider()

	/// macOS gives a service 30 seconds by default; the reply has to land before that.
	private static let timeout: TimeInterval = 25

	let requests = ServerRequests()

	/// Registers the provider and asks macOS to reread `NSServices`, so a new or renamed
	/// service shows up without logging out.
	static func install() {
		guard appConfig?.services?.isEmpty == false else { return }
		NSApp.servicesProvider = shared
		NSUpdateDynamicServices()
	}

	/// Runs the service `userData` names on the selection in `pasteboard`. The call is
	/// synchronous, so a service that returns text spins the run loop until the server
	/// replies, which keeps the server view's JavaScript running meanwhile.
	@objc func sdxcService(
		_ pasteboard: NSPasteboard,
		userData: String?,
		error: AutoreleasingUnsafeMutablePointer<NSString?>
	) {
		guard let name = userData, let spec = appConfig?.services?[name] else {
			error.pointee = "\(appName) has no such service." as NSString
			return
		}
		let returns = spec.returnTypes?.isEmpty == false
		var detail: [String: Any] = ["service": name, "returns": returns]
		let selection = Self.selection(pasteboard, spec.sendTypes)
		guard !selection.isEmpty else {
			error.pointee = "The selection holds nothing \(spec.label) can use." as NSString
			return
		}
		detail.merge(selection) { _, new in new }

		guard returns else {
			detail["id"] = UUID().uuidString
			Host.shared.emit("service", detail)
			return
		}
		detail["deadline"] = (Date().timeIntervalSince1970 + Self.timeout) * 1000
		var answer: NativeArgs?
		var answered = false
		requests.send("service", detail, timeout: Self.timeout) { args in
			answer = args
			answered = true
		}
		while !answered {
			_ = RunLoop.current.run(mode: .default, before: Date(timeIntervalSinceNow: 0.05))
		}
		guard let answer else {
			error.pointee = "\(appName) did not answer in time." as NSString
			return
		}
		if let message = answer.string("error") {
			error.pointee = message as NSString
			return
		}
		guard let text = answer.string("text") else { return }
		pasteboard.clearContents()
		pasteboard.setString(text, forType: .string)
	}

	/// The selection fields `sendTypes` declares, each present only when the pasteboard holds
	/// it, so a service with one send type always receives that field.
	private static func selection(_ pasteboard: NSPasteboard, _ sendTypes: [String]) -> [String: Any] {
		var fields: [String: Any] = [:]
		let links = pasteboard.readObjects(forClasses: [NSURL.self]) as? [URL] ?? []
		if sendTypes.contains("text"), let text = pasteboard.string(forType: .string) {
			fields["text"] = text
		}
		let urls = links.filter { !$0.isFileURL }.map(\.absoluteString)
		if sendTypes.contains("url"), !urls.isEmpty { fields["urls"] = urls }
		let files = links.filter(\.isFileURL).map(\.path)
		if sendTypes.contains("files"), !files.isEmpty { fields["files"] = files }
		return fields
	}
}

/// The services a config declares, as `Info.plist` lists them.
struct ServiceSpec: Decodable {
	let label: String
	let sendTypes: [String]
	let returnTypes: [String]?
}
