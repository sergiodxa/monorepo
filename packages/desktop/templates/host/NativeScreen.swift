/**
 * The `screen` module: the connected displays and the pointer's position, in points with
 * the origin at the top-left corner of the primary display (the one with the menu bar)
 * and y growing downward, as the web measures it. Emits `screen` when displays change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class ScreenModule: NativeModule {
	let name = "screen"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "displays": reply(.value(Self.displays()))
		case "cursor":
			let location = NSEvent.mouseLocation
			reply(.value(["x": location.x, "y": Self.primaryHeight - location.y]))
		default: reply(.unknown(name, method))
		}
	}

	/// AppKit measures from the primary display's bottom-left corner; flipping against its
	/// height puts every display in the same top-left space.
	private static var primaryHeight: CGFloat {
		NSScreen.screens.first?.frame.height ?? 0
	}

	private static func flipped(_ rect: NSRect) -> [String: Any] {
		[
			"x": rect.origin.x,
			"y": primaryHeight - rect.origin.y - rect.height,
			"width": rect.width,
			"height": rect.height,
		]
	}

	static func displays() -> [[String: Any]] {
		let primary = CGMainDisplayID()
		return NSScreen.screens.map { screen in
			let id = (screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?
				.uint32Value ?? 0
			return [
				"id": NSNumber(value: id),
				"name": screen.localizedName,
				"frame": flipped(screen.frame),
				"visibleFrame": flipped(screen.visibleFrame),
				"scale": screen.backingScaleFactor,
				"main": id == primary,
				"refreshRate": screen.maximumFramesPerSecond,
			]
		}
	}

	/// Starts the observer behind the `screen` event, which carries the displays as they are now.
	static func observe() {
		NotificationCenter.default.addObserver(
			forName: NSApplication.didChangeScreenParametersNotification,
			object: nil,
			queue: .main
		) { _ in
			MainActor.assumeIsolated { Host.shared.emit("screen", ["displays": displays()]) }
		}
	}
}
