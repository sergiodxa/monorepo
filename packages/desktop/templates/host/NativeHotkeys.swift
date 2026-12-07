/**
 * The `hotkeys` module: system-wide hot keys registered through Carbon's
 * `RegisterEventHotKey`, which needs no accessibility permission and delivers a press while
 * another app is in front. Each hotkey is bound by its catalog name and sends a `hotkey` event.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Carbon.HIToolbox
import Cocoa

final class HotkeysModule: NativeModule {
	let name = "hotkeys"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let hotkey = args.string("hotkey"), !hotkey.isEmpty else {
			return reply(.invalid("hotkey must be a non-empty string."))
		}
		switch method {
		case "bind":
			guard let shortcut = args.string("shortcut") else { return reply(.invalid("shortcut must be a string.")) }
			reply(Hotkeys.bind(hotkey, shortcut))
		case "unbind":
			Hotkeys.unbind(hotkey)
			reply(.done)
		case "binding":
			reply(.value(Hotkeys.binding(hotkey)))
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

/// Every hot key the app holds, by the hotkey name it was bound under.
@MainActor
enum Hotkeys {
	private struct Registration {
		let ref: EventHotKeyRef
		let combo: HotKeyCombo
		let shortcut: String
		let id: UInt32
	}

	private static var registrations: [String: Registration] = [:]
	private static var nextID: UInt32 = 1
	private static var handlerInstalled = false

	/// Holds `shortcut` for `hotkey`, then frees the combination `hotkey` held before, so a
	/// failed bind leaves the old one working. A combination another hotkey holds is `taken`.
	static func bind(_ hotkey: String, _ shortcut: String) -> NativeReply {
		guard let combo = HotKeyCombo(shortcut) else {
			return .invalid("Cannot read the shortcut \(shortcut).")
		}
		if let current = registrations[hotkey], current.combo == combo { return .done }
		if let holder = registrations.first(where: { $0.value.combo == combo })?.key {
			return .error(code: "taken", message: "The hotkey \(holder) holds the shortcut \(shortcut).")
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
		unbind(hotkey)
		registrations[hotkey] = Registration(ref: ref, combo: combo, shortcut: shortcut, id: id)
		return .done
	}

	/// Frees the combination `hotkey` holds, if any.
	static func unbind(_ hotkey: String) {
		guard let registration = registrations.removeValue(forKey: hotkey) else { return }
		UnregisterEventHotKey(registration.ref)
	}

	/// The shortcut `hotkey` was bound with, as the server spelled it; `nil` while unbound.
	static func binding(_ hotkey: String) -> String? {
		registrations[hotkey]?.shortcut
	}

	/// Sends the server the `hotkey` event for the hot key registered under `id`.
	static func fire(_ id: UInt32) {
		guard let hotkey = registrations.first(where: { $0.value.id == id })?.key else { return }
		Host.shared.emit("hotkey", ["hotkey": hotkey])
	}

	/// Installs the one Carbon handler every hot key press reaches, the first time one is bound.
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
				MainActor.assumeIsolated { Hotkeys.fire(id) }
			}
			return noErr
		}, 1, &spec, nil, nil)
	}
}
