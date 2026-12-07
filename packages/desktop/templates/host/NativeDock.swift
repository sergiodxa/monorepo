/**
 * The `dock` module: the badge, attention bounces, a replacement icon, a progress bar over
 * the icon and the tile's menu. The progress bar replaces the tile's content with the app
 * icon plus a bar, and clearing it hands the tile back to macOS.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class DockModule: NativeModule {
	let name = "dock"

	/// The menu `setMenu` installed, shown in place of the config's `dockMenu` while set.
	private(set) static var menu: NSMenu?

	private var tile: NSDockTile { NSApp.dockTile }
	private var progressView: DockProgressView?
	private var animation: Timer?

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "setBadge":
			tile.badgeLabel = badgeLabel(args["label"])
			reply(.done)
		case "bounce":
			let kind: NSApplication.RequestUserAttentionType =
				args.bool("critical") == true ? .criticalRequest : .informationalRequest
			let id = NSApp.requestUserAttention(kind)
			if id != 0 {
				NativeCancellation.track(args, ongoing: true) { NSApp.cancelUserAttentionRequest(id) }
			}
			reply(.done)
		case "setProgress":
			reply(setProgress(args))
		case "setIcon":
			reply(setIcon(args))
		case "setMenu":
			reply(setMenu(args["items"]))
		default:
			reply(.unknown(name, method))
		}
	}

	/// A number shows rounded and anything below one clears, matching an unread count; an
	/// empty or missing label clears too.
	private func badgeLabel(_ value: Any?) -> String? {
		if let number = value as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID() {
			let count = number.doubleValue.rounded()
			return count.isFinite && count > 0 ? String(Int(count)) : nil
		}
		guard let text = value as? String, !text.isEmpty else { return nil }
		return text
	}

	/// Replaces the app's icon in the Dock, the app switcher and alerts until the app quits,
	/// from a file's `path` or base64 `data`; neither hands it back to the bundle's icon. A
	/// progress bar redraws over the new icon.
	private func setIcon(_ args: NativeArgs) -> NativeReply {
		var image: NSImage?
		if let path = args.string("path") {
			let file = (path as NSString).expandingTildeInPath
			guard FileManager.default.fileExists(atPath: file) else {
				return .error(code: "not-found", message: "There is no file at \(path).")
			}
			guard let read = NSImage(contentsOfFile: file) else { return .invalid("\(path) is not an image.") }
			image = read
		} else if args["data"] != nil {
			guard let data = args.data("data"), let read = NSImage(data: data) else {
				return .invalid("setIcon needs image data macOS can read.")
			}
			image = read
		}
		NSApp.applicationIconImage = image
		tile.display()
		return .done
	}

	/// Shows `fraction` filled, or a moving segment for `indeterminate`, until a `null`
	/// fraction removes the bar and hands the tile back to macOS.
	private func setProgress(_ args: NativeArgs) -> NativeReply {
		let indeterminate = args.bool("indeterminate") == true
		let fraction = args.number("fraction")
		guard indeterminate || fraction != nil else {
			stopAnimation()
			progressView = nil
			tile.contentView = nil
			tile.display()
			return .done
		}
		if let fraction, !fraction.isFinite { return .invalid("A progress fraction must be finite.") }
		let view = progressView ?? DockProgressView(frame: NSRect(origin: .zero, size: tile.size))
		view.fraction = indeterminate ? nil : min(max(fraction ?? 0, 0), 1)
		progressView = view
		tile.contentView = view
		if indeterminate { startAnimation() } else { stopAnimation() }
		tile.display()
		return .done
	}

	/// Redraws the tile about 20 times a second, since the Dock draws a tile only on `display()`.
	private func startAnimation() {
		guard animation == nil else { return }
		animation = Timer.scheduledTimer(withTimeInterval: 0.05, repeats: true) { [weak self] _ in
			MainActor.assumeIsolated {
				guard let self, let view = self.progressView else { return }
				view.phase = (view.phase + 0.02).truncatingRemainder(dividingBy: 2)
				self.tile.display()
			}
		}
	}

	private func stopAnimation() {
		animation?.invalidate()
		animation = nil
	}

	/// Builds the menu `items` describe and shows it on a right-click of the Dock icon; `nil`
	/// goes back to the config's `dockMenu`. A command the config does not declare refuses the
	/// whole menu, so the Dock never shows a dead item.
	private func setMenu(_ raw: Any?) -> NativeReply {
		guard let raw, !(raw is NSNull) else {
			DockModule.menu = nil
			return .done
		}
		guard let list = raw as? [Any],
			let data = try? JSONSerialization.data(withJSONObject: list),
			let items = try? JSONDecoder().decode([MenuItemSpec].self, from: data)
		else { return .invalid("setMenu needs an array of menu items or null.") }
		if let missing = undeclaredCommand(in: items) {
			return .error(code: "not-found", message: "The app declares no command \(missing).")
		}
		DockModule.menu = Menus.transient(items, source: .dock, context: nil, path: "Dock")
		return .done
	}

	/// The first command in `items`, submenus included, that the config does not declare.
	private func undeclaredCommand(in items: [MenuItemSpec]) -> String? {
		for item in items {
			if item.type == "command" {
				guard let id = item.command else { return "(none)" }
				if appConfig?.commands?[id] == nil { return id }
			}
			if let missing = undeclaredCommand(in: item.items ?? []) { return missing }
		}
		return nil
	}
}

/// The app icon with a rounded progress bar across its lower part: filled to `fraction`, or
/// a segment sliding back and forth by `phase` when `fraction` is `nil`.
final class DockProgressView: NSView {
	var fraction: Double? = 0
	var phase: Double = 0

	override func draw(_ dirtyRect: NSRect) {
		NSApp.applicationIconImage?.draw(in: bounds)
		let bar = NSRect(x: bounds.width * 0.1, y: bounds.height * 0.08, width: bounds.width * 0.8, height: bounds.height * 0.1)
		let radius = bar.height / 2
		NSColor.black.withAlphaComponent(0.55).setFill()
		NSBezierPath(roundedRect: bar, xRadius: radius, yRadius: radius).fill()
		let inset = bar.insetBy(dx: 2, dy: 2)
		let filled: NSRect
		if let fraction {
			guard fraction > 0 else { return }
			filled = NSRect(x: inset.minX, y: inset.minY, width: max(inset.height, inset.width * fraction), height: inset.height)
		} else {
			let width = inset.width * 0.3
			let travel = phase <= 1 ? phase : 2 - phase
			filled = NSRect(x: inset.minX + (inset.width - width) * travel, y: inset.minY, width: width, height: inset.height)
		}
		NSColor.controlAccentColor.setFill()
		NSBezierPath(roundedRect: filled, xRadius: inset.height / 2, yRadius: inset.height / 2).fill()
	}
}
