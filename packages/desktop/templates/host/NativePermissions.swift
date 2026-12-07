/**
 * The `permissions` module: reads and requests the app's access to protected resources,
 * from the camera to Full Disk Access, as the web's `granted`, `denied` or `prompt`, or
 * `restricted`, and opens the System Settings pane where the user changes it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import ApplicationServices
import AVFoundation
import Cocoa
import UserNotifications

#if DESKTOP_CONTACTS
	import Contacts
#endif
#if DESKTOP_CALENDARS
	import EventKit
#endif
#if DESKTOP_PHOTOS
	import Photos
#endif
#if DESKTOP_SPEECH_RECOGNITION
	import Speech
#endif
#if DESKTOP_MUSICKIT
	import MusicKit
#endif

final class PermissionsModule: NativeModule {
	let name = "permissions"

	/// The Privacy & Security anchor of each kind's System Settings pane.
	private static let settingsAnchors: [String: String] = [
		"camera": "Privacy_Camera",
		"microphone": "Privacy_Microphone",
		"location": "Privacy_LocationServices",
		"contacts": "Privacy_Contacts",
		"calendars": "Privacy_Calendars",
		"reminders": "Privacy_Reminders",
		"photos": "Privacy_Photos",
		"bluetooth": "Privacy_Bluetooth",
		"speechRecognition": "Privacy_SpeechRecognition",
		"screenRecording": "Privacy_ScreenCapture",
		"accessibility": "Privacy_Accessibility",
		"fullDiskAccess": "Privacy_AllFiles",
		"appleMusic": "Privacy_Media",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let kind = args.string("kind"),
			kind == "notifications" || Self.settingsAnchors[kind] != nil
		else { return reply(.invalid("\(method) needs a known permission kind.")) }
		#if !DESKTOP_MUSICKIT
		if kind == "appleMusic", method != "openSettings" { return reply(Capabilities.undeclared("musickit")) }
		#endif
		switch method {
		case "query":
			guard Privacy.declared(kind) else { return reply(.value("denied")) }
			Self.status(kind) { reply(.value($0)) }
		case "request":
			guard Privacy.declared(kind) else { return reply(Privacy.undeclared(kind)) }
			Self.request(kind, reply)
		case "openSettings":
			let target =
				kind == "notifications"
				? "x-apple.systempreferences:com.apple.preference.notifications?id=\(Bundle.main.bundleIdentifier ?? "")"
				: "x-apple.systempreferences:com.apple.preference.security?\(Self.settingsAnchors[kind] ?? "")"
			guard let url = URL(string: target), NSWorkspace.shared.open(url) else {
				return reply(.error(code: "failed", message: "System Settings did not open."))
			}
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	/// The app's access to `kind` right now, without asking. Screen recording, accessibility
	/// and Full Disk Access report only `granted` or `denied`, as macOS tells no more; a kind
	/// whose framework the build left out answers `denied`.
	static func status(_ kind: String, _ done: @escaping (String) -> Void) {
		switch kind {
		case "camera": done(capture(AVCaptureDevice.authorizationStatus(for: .video)))
		case "microphone": done(capture(AVCaptureDevice.authorizationStatus(for: .audio)))
		#if DESKTOP_LOCATION
		case "location": LocationService.shared.status { done(prompt($0)) }
		#endif
		#if DESKTOP_CONTACTS
		case "contacts": done(contacts(CNContactStore.authorizationStatus(for: .contacts)))
		#endif
		#if DESKTOP_CALENDARS
		case "calendars": done(events(EKEventStore.authorizationStatus(for: .event)))
		case "reminders": done(events(EKEventStore.authorizationStatus(for: .reminder)))
		#endif
		#if DESKTOP_PHOTOS
		case "photos": done(photos(PHPhotoLibrary.authorizationStatus(for: .readWrite)))
		#endif
		#if DESKTOP_BLUETOOTH
		case "bluetooth": done(prompt(BluetoothService.status()))
		#endif
		#if DESKTOP_SPEECH_RECOGNITION
		case "speechRecognition": done(speech(SFSpeechRecognizer.authorizationStatus()))
		#endif
		#if DESKTOP_MUSICKIT
		case "appleMusic": done(music(MusicAuthorization.currentStatus))
		#endif
		case "screenRecording": done(CGPreflightScreenCaptureAccess() ? "granted" : "denied")
		case "accessibility": done(AXIsProcessTrusted() ? "granted" : "denied")
		case "fullDiskAccess": done(fullDiskAccess())
		case "notifications":
			UNUserNotificationCenter.current().getNotificationSettings { settings in
				done(notifications(settings.authorizationStatus))
			}
		default: done("denied")
		}
	}

	/// The web's `prompt` for the `not-determined` that the location and Bluetooth services answer.
	nonisolated static func prompt(_ status: String) -> String {
		status == "not-determined" ? "prompt" : status
	}

	/// Asks for `kind` and answers the status the user left it in. A kind already decided
	/// answers its status at once, since macOS asks only once per app.
	private static func request(_ kind: String, _ reply: @escaping (NativeReply) -> Void) {
		let answer: @Sendable (Bool) -> Void = { _ in
			DispatchQueue.main.async { MainActor.assumeIsolated { status(kind) { reply(.value($0)) } } }
		}
		switch kind {
		case "camera": AVCaptureDevice.requestAccess(for: .video, completionHandler: answer)
		case "microphone": AVCaptureDevice.requestAccess(for: .audio, completionHandler: answer)
		#if DESKTOP_LOCATION
		case "location": LocationService.shared.authorize { reply(.value(prompt($0))) }
		#endif
		#if DESKTOP_CONTACTS
		case "contacts": CNContactStore().requestAccess(for: .contacts) { granted, _ in answer(granted) }
		#endif
		#if DESKTOP_CALENDARS
		case "calendars": CalendarModule.store.requestFullAccessToEvents { granted, _ in answer(granted) }
		case "reminders": CalendarModule.store.requestFullAccessToReminders { granted, _ in answer(granted) }
		#endif
		#if DESKTOP_PHOTOS
		case "photos": PHPhotoLibrary.requestAuthorization(for: .readWrite) { _ in answer(true) }
		#endif
		#if DESKTOP_BLUETOOTH
		case "bluetooth": BluetoothService.shared.authorize { reply(.value(prompt($0))) }
		#endif
		#if DESKTOP_SPEECH_RECOGNITION
		case "speechRecognition": SFSpeechRecognizer.requestAuthorization { _ in answer(true) }
		#endif
		#if DESKTOP_MUSICKIT
		case "appleMusic": Task { @MainActor in reply(.value(music(await MusicAuthorization.request()))) }
		#endif
		case "screenRecording": answer(CGRequestScreenCaptureAccess())
		case "accessibility":
			answer(AXIsProcessTrustedWithOptions(["AXTrustedCheckOptionPrompt": true] as CFDictionary))
		case "notifications":
			UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) {
				granted, _ in answer(granted)
			}
		default:
			reply(
				.error(
					code: "unsupported",
					message: "macOS has no prompt for \(kind); open its settings with openSettings."
				)
			)
		}
	}

	nonisolated static func notifications(_ status: UNAuthorizationStatus) -> String {
		switch status {
		case .denied: return "denied"
		case .notDetermined: return "prompt"
		default: return "granted"
		}
	}

	nonisolated static func capture(_ status: AVAuthorizationStatus) -> String {
		switch status {
		case .authorized: return "granted"
		case .denied: return "denied"
		case .restricted: return "restricted"
		case .notDetermined: return "prompt"
		@unknown default: return "denied"
		}
	}

	#if DESKTOP_CONTACTS
	nonisolated static func contacts(_ status: CNAuthorizationStatus) -> String {
		switch status {
		case .denied: return "denied"
		case .restricted: return "restricted"
		case .notDetermined: return "prompt"
		default: return "granted"
		}
	}
	#endif

	#if DESKTOP_CALENDARS
	/// Write-only calendar access answers `denied`, since the module reads what it lists.
	nonisolated static func events(_ status: EKAuthorizationStatus) -> String {
		switch status {
		case .fullAccess: return "granted"
		case .restricted: return "restricted"
		case .notDetermined: return "prompt"
		default: return "denied"
		}
	}
	#endif

	#if DESKTOP_PHOTOS
	nonisolated static func photos(_ status: PHAuthorizationStatus) -> String {
		switch status {
		case .denied: return "denied"
		case .restricted: return "restricted"
		case .notDetermined: return "prompt"
		default: return "granted"
		}
	}
	#endif

	#if DESKTOP_SPEECH_RECOGNITION
	nonisolated static func speech(_ status: SFSpeechRecognizerAuthorizationStatus) -> String {
		switch status {
		case .authorized: return "granted"
		case .restricted: return "restricted"
		case .notDetermined: return "prompt"
		default: return "denied"
		}
	}
	#endif

	#if DESKTOP_MUSICKIT
	nonisolated static func music(_ status: MusicAuthorization.Status) -> String {
		switch status {
		case .authorized: return "granted"
		case .restricted: return "restricted"
		case .notDetermined: return "prompt"
		default: return "denied"
		}
	}
	#endif

	/// Opening the system's privacy database succeeds only with Full Disk Access.
	private static func fullDiskAccess() -> String {
		let database = "/Library/Application Support/com.apple.TCC/TCC.db"
		guard let handle = FileHandle(forReadingAtPath: database) else { return "denied" }
		try? handle.close()
		return "granted"
	}
}
