/**
 * The `screen` module: the connected displays, the pointer's position and screenshots, in
 * points with the origin at the top-left corner of the primary display (the one with the
 * menu bar) and y growing downward, as the web measures it. Emits `screen` when displays change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import ScreenCaptureKit

final class ScreenModule: NativeModule {
	let name = "screen"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		MainActor.assumeIsolated { dispatch(method, args, reply) }
	}

	@MainActor
	private func dispatch(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "displays": reply(.value(Self.displays()))
		case "cursor":
			let location = NSEvent.mouseLocation
			reply(.value(["x": location.x, "y": Self.primaryHeight - location.y]))
		case "displayAt":
			guard let x = args.number("x"), let y = args.number("y") else {
				return reply(.invalid("displayAt needs a point with x and y."))
			}
			reply(.value(Self.screen(at: CGPoint(x: x, y: y)).map(Self.describe) ?? NSNull()))
		case "capture": Self.capture(args, reply)
		default: reply(.unknown(name, method))
		}
	}

	/// AppKit measures from the primary display's bottom-left corner; flipping against its
	/// height puts every display in the same top-left space.
	@MainActor
	private static var primaryHeight: CGFloat {
		NSScreen.screens.first?.frame.height ?? 0
	}

	@MainActor
	private static func topLeft(_ rect: NSRect) -> CGRect {
		CGRect(x: rect.origin.x, y: primaryHeight - rect.origin.y - rect.height, width: rect.width, height: rect.height)
	}

	private static func json(_ rect: CGRect) -> [String: Any] {
		["x": rect.origin.x, "y": rect.origin.y, "width": rect.width, "height": rect.height]
	}

	private static func displayID(_ screen: NSScreen) -> CGDirectDisplayID {
		(screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.uint32Value ?? 0
	}

	/// The display's UUID, which outlives reconnects and restarts where the `CGDirectDisplayID` does not.
	private static func uuid(_ id: CGDirectDisplayID) -> String {
		guard let uuid = CGDisplayCreateUUIDFromDisplayID(id)?.takeRetainedValue() else { return "\(id)" }
		return CFUUIDCreateString(nil, uuid) as String
	}

	@MainActor
	private static func describe(_ screen: NSScreen) -> [String: Any] {
		let id = displayID(screen)
		return [
			"id": uuid(id),
			"name": screen.localizedName,
			"frame": json(topLeft(screen.frame)),
			"visibleFrame": json(topLeft(screen.visibleFrame)),
			"scale": screen.backingScaleFactor,
			"primary": id == CGMainDisplayID(),
			"main": screen == NSScreen.main,
			"internal": CGDisplayIsBuiltin(id) != 0,
			"refreshRate": screen.maximumFramesPerSecond,
		]
	}

	@MainActor
	static func displays() -> [[String: Any]] {
		NSScreen.screens.map(describe)
	}

	/// Edges count toward the display right or below them, so adjacent displays never both claim a point.
	@MainActor
	private static func screen(at point: CGPoint) -> NSScreen? {
		NSScreen.screens.first { topLeft($0.frame).contains(point) }
	}

	@MainActor
	private static func screen(id: String) -> NSScreen? {
		NSScreen.screens.first { uuid(displayID($0)) == id }
	}

	/// Photographs one display with ScreenCaptureKit, cropped to `rect` when given, and answers PNG bytes.
	@MainActor
	private static func capture(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		var rect: CGRect?
		if let given = args.object("rect") {
			guard let x = given.number("x"), let y = given.number("y"), let width = given.number("width"),
				let height = given.number("height"), width > 0, height > 0
			else { return reply(.invalid("capture needs a rect with x, y and a positive width and height.")) }
			rect = CGRect(x: x, y: y, width: width, height: height)
		}
		let picked: NSScreen?
		if let id = args.string("display") {
			guard let found = screen(id: id) else {
				return reply(.error(code: "not-found", message: "There is no display \(id)."))
			}
			picked = found
		} else {
			picked = rect.flatMap { screen(at: CGPoint(x: $0.midX, y: $0.midY)) } ?? NSScreen.main ?? NSScreen.screens.first
		}
		guard let screen = picked else { return reply(.error(code: "not-found", message: "There is no display.")) }
		let frame = topLeft(screen.frame)
		var source = CGRect(origin: .zero, size: frame.size)
		if let rect {
			let clipped = rect.intersection(frame)
			guard !clipped.isNull, !clipped.isEmpty else {
				return reply(.invalid("The rect lies outside display \(uuid(displayID(screen)))."))
			}
			source = clipped.offsetBy(dx: -frame.minX, dy: -frame.minY)
		}
		guard CGPreflightScreenCaptureAccess() else {
			return reply(.error(code: "denied", message: "The app lacks the Screen Recording permission."))
		}
		let id = displayID(screen)
		let scale = screen.backingScaleFactor
		let task = Task {
			do {
				let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
				guard let display = content.displays.first(where: { $0.displayID == id }) else {
					return reply(.error(code: "not-found", message: "The display disconnected."))
				}
				let configuration = SCStreamConfiguration()
				configuration.sourceRect = source
				configuration.width = Int((source.width * scale).rounded())
				configuration.height = Int((source.height * scale).rounded())
				configuration.showsCursor = false
				let image = try await SCScreenshotManager.captureImage(
					contentFilter: SCContentFilter(display: display, excludingWindows: []),
					configuration: configuration
				)
				try Task.checkCancellation()
				guard let png = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:]) else {
					return reply(.error(code: "failed", message: "The screenshot could not be encoded as PNG."))
				}
				reply(.bytes(png))
			} catch is CancellationError {
				reply(.aborted("screen.capture was aborted."))
			} catch {
				reply(.error(code: "failed", message: error.localizedDescription))
			}
		}
		NativeCancellation.track(args) { task.cancel() }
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
