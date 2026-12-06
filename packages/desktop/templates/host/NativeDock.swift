/**
 * The `dock` module: the badge on the Dock icon, attention bounces, and a progress bar
 * drawn over the icon. The progress bar replaces the tile's content with the app icon
 * plus a bar, and clearing it hands the tile back to macOS.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class DockModule: NativeModule {
	let name = "dock"

	private var tile: NSDockTile { NSApp.dockTile }
	private var progressView: DockProgressView?

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "setBadge":
			tile.badgeLabel = badgeLabel(args["label"])
			reply(.done)
		case "badge":
			reply(.value(tile.badgeLabel.flatMap { $0.isEmpty ? nil : $0 }))
		case "bounce":
			let kind: NSApplication.RequestUserAttentionType =
				args.bool("critical") == true ? .criticalRequest : .informationalRequest
			reply(.value(NSNumber(value: NSApp.requestUserAttention(kind))))
		case "cancelBounce":
			guard let id = args.int("id") else { return reply(.invalid("cancelBounce needs an id.")) }
			NSApp.cancelUserAttentionRequest(id)
			reply(.done)
		case "setProgress":
			setProgress(args.number("fraction"))
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}

	/// A number shows as itself and `0` clears, matching an unread count; an empty or
	/// missing label clears too.
	private func badgeLabel(_ value: Any?) -> String? {
		if let number = value as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID() {
			return number.doubleValue == 0 ? nil : number.stringValue
		}
		guard let text = value as? String, !text.isEmpty else { return nil }
		return text
	}

	private func setProgress(_ fraction: Double?) {
		guard let fraction else {
			progressView = nil
			tile.contentView = nil
			tile.display()
			return
		}
		let view = progressView ?? DockProgressView(frame: NSRect(origin: .zero, size: tile.size))
		view.fraction = min(max(fraction, 0), 1)
		progressView = view
		tile.contentView = view
		tile.display()
	}
}

/// The app icon with a rounded progress bar across its lower part.
final class DockProgressView: NSView {
	var fraction: Double = 0

	override func draw(_ dirtyRect: NSRect) {
		NSApp.applicationIconImage?.draw(in: bounds)
		let bar = NSRect(x: bounds.width * 0.1, y: bounds.height * 0.08, width: bounds.width * 0.8, height: bounds.height * 0.1)
		let radius = bar.height / 2
		NSColor.black.withAlphaComponent(0.55).setFill()
		NSBezierPath(roundedRect: bar, xRadius: radius, yRadius: radius).fill()
		let inset = bar.insetBy(dx: 2, dy: 2)
		guard fraction > 0 else { return }
		let filled = NSRect(x: inset.minX, y: inset.minY, width: max(inset.height, inset.width * fraction), height: inset.height)
		NSColor.controlAccentColor.setFill()
		NSBezierPath(roundedRect: filled, xRadius: inset.height / 2, yRadius: inset.height / 2).fill()
	}
}
