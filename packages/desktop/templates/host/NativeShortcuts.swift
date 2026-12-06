/**
 * The `shortcuts` module and the config's `global` commands: system-wide hot keys
 * registered through Carbon's `RegisterEventHotKey`, which needs no accessibility
 * permission and delivers a press while another app is in front.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Carbon.HIToolbox
import Cocoa

final class ShortcutsModule: NativeModule {
	let name = "shortcuts"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "register":
			guard let shortcut = args.string("shortcut") else { return reply(.invalid("shortcut must be a string.")) }
			guard let command = args.string("command"), !command.isEmpty else {
				return reply(.invalid("command must be a non-empty string."))
			}
			reply(GlobalShortcuts.register(shortcut, command: command))
		case "unregister":
			guard let shortcut = args.string("shortcut") else { return reply(.invalid("shortcut must be a string.")) }
			reply(GlobalShortcuts.unregister(shortcut))
		case "unregisterAll":
			GlobalShortcuts.unregisterAll()
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}
}

/// A shortcut as Carbon names it: an ANSI virtual key code and its modifier mask.
struct HotKeyCombo: Hashable {
	let keyCode: UInt32
	let modifiers: UInt32

	/// `nil` for text `KeyShortcut` cannot read or a key with no fixed virtual key code.
	init?(_ text: String) {
		guard let parsed = KeyShortcut(text), let code = HotKeyCombo.keyCodes[parsed.key] else { return nil }
		var modifiers = 0
		if parsed.modifiers.contains(.command) { modifiers |= cmdKey }
		if parsed.modifiers.contains(.shift) { modifiers |= shiftKey }
		if parsed.modifiers.contains(.option) { modifiers |= optionKey }
		if parsed.modifiers.contains(.control) { modifiers |= controlKey }
		keyCode = UInt32(code)
		self.modifiers = UInt32(modifiers)
	}

	/// Virtual key codes by the character `KeyShortcut` reads for a key; the codes name
	/// positions on an ANSI keyboard, which is how macOS identifies a hot key.
	private static let keyCodes: [String: Int] = {
		var codes: [String: Int] = [
			"a": kVK_ANSI_A, "b": kVK_ANSI_B, "c": kVK_ANSI_C, "d": kVK_ANSI_D, "e": kVK_ANSI_E,
			"f": kVK_ANSI_F, "g": kVK_ANSI_G, "h": kVK_ANSI_H, "i": kVK_ANSI_I, "j": kVK_ANSI_J,
			"k": kVK_ANSI_K, "l": kVK_ANSI_L, "m": kVK_ANSI_M, "n": kVK_ANSI_N, "o": kVK_ANSI_O,
			"p": kVK_ANSI_P, "q": kVK_ANSI_Q, "r": kVK_ANSI_R, "s": kVK_ANSI_S, "t": kVK_ANSI_T,
			"u": kVK_ANSI_U, "v": kVK_ANSI_V, "w": kVK_ANSI_W, "x": kVK_ANSI_X, "y": kVK_ANSI_Y,
			"z": kVK_ANSI_Z,
			"0": kVK_ANSI_0, "1": kVK_ANSI_1, "2": kVK_ANSI_2, "3": kVK_ANSI_3, "4": kVK_ANSI_4,
			"5": kVK_ANSI_5, "6": kVK_ANSI_6, "7": kVK_ANSI_7, "8": kVK_ANSI_8, "9": kVK_ANSI_9,
			"-": kVK_ANSI_Minus, "=": kVK_ANSI_Equal, "[": kVK_ANSI_LeftBracket,
			"]": kVK_ANSI_RightBracket, ";": kVK_ANSI_Semicolon, "'": kVK_ANSI_Quote,
			",": kVK_ANSI_Comma, ".": kVK_ANSI_Period, "/": kVK_ANSI_Slash,
			"\\": kVK_ANSI_Backslash, "`": kVK_ANSI_Grave,
			" ": kVK_Space, "\r": kVK_Return, "\t": kVK_Tab, "\u{1b}": kVK_Escape,
		]
		let functionKeys: [(Int, Int)] = [
			(NSBackspaceCharacter, kVK_Delete),
			(NSDeleteFunctionKey, kVK_ForwardDelete),
			(NSUpArrowFunctionKey, kVK_UpArrow),
			(NSDownArrowFunctionKey, kVK_DownArrow),
			(NSLeftArrowFunctionKey, kVK_LeftArrow),
			(NSRightArrowFunctionKey, kVK_RightArrow),
			(NSHomeFunctionKey, kVK_Home),
			(NSEndFunctionKey, kVK_End),
			(NSPageUpFunctionKey, kVK_PageUp),
			(NSPageDownFunctionKey, kVK_PageDown),
		]
		let fKeys = [
			kVK_F1, kVK_F2, kVK_F3, kVK_F4, kVK_F5, kVK_F6, kVK_F7, kVK_F8, kVK_F9, kVK_F10,
			kVK_F11, kVK_F12, kVK_F13, kVK_F14, kVK_F15, kVK_F16, kVK_F17, kVK_F18, kVK_F19, kVK_F20,
		]
		for (character, code) in functionKeys + fKeys.enumerated().map({ (NSF1FunctionKey + $0.offset, $0.element) }) {
			if let scalar = UnicodeScalar(UInt16(character)) { codes[String(Character(scalar))] = code }
		}
		return codes
	}()
}

/// `sdxc`, which tells this app's hot keys apart in a Carbon event.
private let hotKeySignature: OSType = 0x7364_7863

/// Every hot key the app holds, with the command each press runs.
@MainActor
enum GlobalShortcuts {
	private struct Registration {
		let ref: EventHotKeyRef
		var command: String
		let id: UInt32
	}

	private static var registrations: [HotKeyCombo: Registration] = [:]
	private static var nextID: UInt32 = 1
	private static var handlerInstalled = false

	/// Registers each declared command with `global: true` and a shortcut; one that is taken
	/// or unreadable is logged and skipped, so the app still launches.
	static func installDeclared() {
		for (id, command) in appConfig?.commands?.entries ?? [] where command.global == true {
			guard let shortcut = command.shortcut else {
				Log.write("shortcuts: \(id) is global but has no shortcut")
				continue
			}
			if case .error(_, let message) = register(shortcut, command: id) {
				Log.write("shortcuts: \(id): \(message)")
			}
		}
	}

	/// Holds `shortcut` for `command`; a combination the app already holds moves to `command`.
	static func register(_ shortcut: String, command: String) -> NativeReply {
		guard let combo = HotKeyCombo(shortcut) else {
			return .invalid("Cannot read the shortcut \(shortcut).")
		}
		if registrations[combo] != nil {
			registrations[combo]?.command = command
			return .done
		}
		installHandler()
		let id = nextID
		var ref: EventHotKeyRef?
		let status = RegisterEventHotKey(
			combo.keyCode,
			combo.modifiers,
			EventHotKeyID(signature: hotKeySignature, id: id),
			GetApplicationEventTarget(),
			OptionBits(kEventHotKeyExclusive),
			&ref
		)
		if status == OSStatus(eventHotKeyExistsErr) {
			return .error(code: "taken", message: "Another app holds the shortcut \(shortcut).")
		}
		guard status == noErr, let ref else {
			return .error(code: "failed", message: "macOS refused the shortcut \(shortcut) (\(status)).")
		}
		nextID += 1
		registrations[combo] = Registration(ref: ref, command: command, id: id)
		return .done
	}

	static func unregister(_ shortcut: String) -> NativeReply {
		guard let combo = HotKeyCombo(shortcut) else {
			return .invalid("Cannot read the shortcut \(shortcut).")
		}
		guard let registration = registrations.removeValue(forKey: combo) else {
			return .error(code: "not-found", message: "The app holds no global shortcut \(shortcut).")
		}
		UnregisterEventHotKey(registration.ref)
		return .done
	}

	static func unregisterAll() {
		for registration in registrations.values { UnregisterEventHotKey(registration.ref) }
		registrations = [:]
	}

	/// Runs the command registered under hot key `id`: its `href` opens and brings the app
	/// forward, otherwise the server gets the `command` event. A disabled command does nothing.
	static func fire(_ id: UInt32) {
		guard let registration = registrations.values.first(where: { $0.id == id }) else { return }
		let command = registration.command
		guard !Menus.disabledCommands.contains(command) else { return }
		if let href = appConfig?.commands?[command]?.href {
			Host.shared.navigate(href)
		} else {
			Host.shared.emit("command", ["command": command, "source": "global-shortcut"])
		}
	}

	/// Installs the one Carbon handler every hot key press reaches, the first time one is registered.
	private static func installHandler() {
		guard !handlerInstalled else { return }
		handlerInstalled = true
		var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
		InstallEventHandler(GetApplicationEventTarget(), { _, event, _ in
			var hotKey = EventHotKeyID()
			let status = GetEventParameter(
				event,
				EventParamName(kEventParamDirectObject),
				EventParamType(typeEventHotKeyID),
				nil,
				MemoryLayout<EventHotKeyID>.size,
				nil,
				&hotKey
			)
			guard status == noErr, hotKey.signature == hotKeySignature else { return OSStatus(eventNotHandledErr) }
			let id = hotKey.id
			DispatchQueue.main.async {
				MainActor.assumeIsolated { GlobalShortcuts.fire(id) }
			}
			return noErr
		}, 1, &spec, nil, nil)
	}
}
