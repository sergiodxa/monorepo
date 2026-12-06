/**
 * The `windows` module: opens more windows and tabs on app paths and lets an `AppWindow`
 * handle title, move, size, navigate, print and search its window by the opaque string id
 * the window got when it opened. An id that is no longer open answers `not-found`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

final class WindowsModule: NativeModule {
	let name = "windows"

	/// Methods that act on one window, named by `id`.
	private static let perWindow: Set<String> = [
		"info", "navigate", "reload", "focus", "close", "setTitle", "bounds", "setBounds", "center",
		"setMinimized", "setFullScreen", "setAlwaysOnTop", "setEdited", "setFile", "tabs",
		"mergeAllWindows", "find", "print", "printToPDF",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "open":
			reply(open(args))
		case "list":
			reply(.value(Host.shared.windows.map(\.key)))
		case "current":
			reply(.value((Host.shared.caller ?? Host.shared.activeWindow)?.key))
		case _ where Self.perWindow.contains(method):
			guard let id = args.string("id") else { return reply(.invalid("\(method) needs a window id.")) }
			guard let page = Self.window(id) else { return reply(Self.closed(id)) }
			apply(method, to: page, args, reply)
		default:
			reply(.unknown(name, method))
		}
	}

	/// The open window `id` names.
	private static func window(_ id: String) -> PageWindow? {
		Host.shared.windows.first { $0.key == id }
	}

	private static func closed(_ id: String) -> NativeReply {
		.error(code: "not-found", message: "No open window has id \(id).")
	}

	private static let tabsOff = NativeReply.error(
		code: "unavailable",
		message: "The config's window.tabbing disallows tabs."
	)

	/// Opens a window on `path`, sized, titled and styled when asked, and answers its id.
	/// The app comes forward unless `activate` is `false`.
	private func open(_ args: NativeArgs) -> NativeReply {
		guard let path = args.string("path"), path.hasPrefix("/") else {
			return .invalid("open needs a path starting with /.")
		}
		let width = args.number("width"), height = args.number("height")
		if (width == nil) != (height == nil) { return .invalid("open needs width and height together.") }
		if let width, let height, width <= 0 || height <= 0 {
			return .invalid("open needs a positive width and height.")
		}
		var style = WindowStyle.configured
		if let titleBar = args.string("titleBar") { style.titleBar = titleBar }
		if let vibrancy = args.string("vibrancy") { style.vibrancy = vibrancy }
		var tabWith: PageWindow?
		if let id = args.string("tabWith") {
			guard let host = Self.window(id) else { return Self.closed(id) }
			tabWith = host
		} else if args.bool("tab") == true {
			tabWith = Host.shared.caller ?? Host.shared.activeWindow
		}
		if tabWith != nil, WindowTabs.disallowed { return Self.tabsOff }
		let page = Host.shared.openWindow(path: path, style: style, tabWith: tabWith)
		if let width, let height { page.setContentSize(width: width, height: height) }
		if let title = args.string("title") { page.fixedTitle = title }
		if args.bool("activate") ?? true { NSApp.activate() }
		return .value(page.key)
	}

	private func apply(
		_ method: String,
		to page: PageWindow,
		_ args: NativeArgs,
		_ reply: @escaping (NativeReply) -> Void
	) {
		let window = page.window
		switch method {
		case "info":
			return reply(.value(Self.info(of: page)))
		case "navigate":
			guard let path = args.string("path"), path.hasPrefix("/") else {
				return reply(.invalid("navigate needs a path starting with /."))
			}
			page.load(path: path)
		case "reload":
			page.webView.reload()
		case "focus":
			if window.isMiniaturized { window.deminiaturize(nil) }
			window.makeKeyAndOrderFront(nil)
			NSApp.activate()
		case "close":
			window.close()
		case "setTitle":
			page.fixedTitle = args.string("title")
		case "bounds":
			return reply(.value(Self.bounds(of: window)))
		case "setBounds":
			return reply(setBounds(window, args))
		case "center":
			window.center()
		case "setMinimized", "setFullScreen", "setAlwaysOnTop", "setEdited":
			guard let on = args.bool("on") else { return reply(.invalid("\(method) needs on: true or false.")) }
			Self.set(method, on, page)
		case "setFile":
			return reply(setFile(window, args))
		case "tabs":
			return reply(.value(WindowTabs.group(of: page).compactMap { id in
				Host.shared.windows.first { $0.id == id }?.key
			}))
		case "mergeAllWindows":
			if WindowTabs.disallowed { return reply(Self.tabsOff) }
			window.makeKeyAndOrderFront(nil)
			window.mergeAllWindows(nil)
		case "find":
			return find(in: page, args, reply)
		case "print":
			return print(page, reply)
		default:
			return printToPDF(page, args, reply)
		}
		reply(.done)
	}

	/// Puts the window in the asked state; asking for the state it is in changes nothing,
	/// which `toggleFullScreen` alone would not guarantee.
	private static func set(_ method: String, _ on: Bool, _ page: PageWindow) {
		let window = page.window
		switch method {
		case "setMinimized":
			if on, !window.isMiniaturized { window.miniaturize(nil) }
			if !on, window.isMiniaturized { window.deminiaturize(nil) }
		case "setFullScreen":
			if on != window.styleMask.contains(.fullScreen) { window.toggleFullScreen(nil) }
		case "setAlwaysOnTop":
			window.level = on ? .floating : .normal
		default:
			window.isDocumentEdited = on
		}
	}

	/// Puts the file's icon beside the title, which drags the file and Command-clicks to its
	/// folders; a missing path clears it. The file must exist, as Finder shows it.
	private func setFile(_ window: NSWindow, _ args: NativeArgs) -> NativeReply {
		guard let path = args.string("path") else {
			window.representedURL = nil
			return .done
		}
		let file = URL(fileURLWithPath: (path as NSString).expandingTildeInPath)
		guard FileManager.default.fileExists(atPath: file.path) else {
			return .invalid("No file at \(file.path).")
		}
		window.representedURL = file
		return .done
	}

	/// AppKit measures from the primary display's bottom-left corner; flipping against its
	/// height gives the top-left space the `screen` module and the web use.
	private static var primaryHeight: CGFloat {
		NSScreen.screens.first?.frame.height ?? 0
	}

	/// The window's frame, title bar included, in top-left screen points.
	private static func bounds(of window: NSWindow) -> [String: Any] {
		let frame = window.frame
		return [
			"x": frame.minX,
			"y": primaryHeight - frame.maxY,
			"width": frame.width,
			"height": frame.height,
		]
	}

	/// Moves and sizes the frame; each of x, y, width and height left out keeps its value.
	private func setBounds(_ window: NSWindow, _ args: NativeArgs) -> NativeReply {
		let x = args.number("x"), y = args.number("y")
		let width = args.number("width"), height = args.number("height")
		guard x != nil || y != nil || width != nil || height != nil else {
			return .invalid("setBounds needs x, y, width or height.")
		}
		if let width, width <= 0 { return .invalid("setBounds needs a positive width.") }
		if let height, height <= 0 { return .invalid("setBounds needs a positive height.") }
		let current = window.frame
		let top = y.map { Self.primaryHeight - $0 } ?? current.maxY
		let newHeight = height ?? current.height
		let frame = NSRect(
			x: x ?? current.minX,
			y: top - newHeight,
			width: width ?? current.width,
			height: newHeight
		)
		window.setFrame(frame, display: true, animate: false)
		return .done
	}

	/// Finds `text` in the page, selecting and scrolling to the match like Find Next does.
	private func find(in page: PageWindow, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let text = args.string("text"), !text.isEmpty else {
			return reply(.invalid("find needs some text."))
		}
		let configuration = WKFindConfiguration()
		configuration.backwards = args.bool("backwards") ?? false
		configuration.caseSensitive = args.bool("caseSensitive") ?? false
		configuration.wraps = args.bool("wraps") ?? true
		page.webView.find(text, configuration: configuration) { result in
			reply(.value(result.matchFound))
		}
	}

	/// Shows the print panel as a sheet and answers whether the page was printed.
	private func print(_ page: PageWindow, _ reply: @escaping (NativeReply) -> Void) {
		guard page.window.attachedSheet == nil else {
			return reply(.error(code: "busy", message: "The window is already showing a sheet."))
		}
		let operation = page.webView.printOperation(with: NSPrintInfo.shared)
		operation.view?.frame = page.webView.bounds
		PrintRun.start(operation, in: page.window) { printed in reply(.value(printed)) }
	}

	/// Prints the page to a PDF on the system's paper size, paginated, with no panel, and
	/// answers the file's bytes. The temporary file is removed either way.
	private func printToPDF(_ page: PageWindow, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard page.window.attachedSheet == nil else {
			return reply(.error(code: "busy", message: "The window is already showing a sheet."))
		}
		let file = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).pdf")
		guard let info = NSPrintInfo.shared.copy() as? NSPrintInfo else {
			return reply(.error(code: "failed", message: "Cannot prepare the print settings."))
		}
		info.jobDisposition = .save
		info.dictionary()[NSPrintInfo.AttributeKey.jobSavingURL] = file
		info.orientation = args.bool("landscape") == true ? .landscape : .portrait
		info.horizontalPagination = .fit
		info.verticalPagination = .automatic
		let operation = page.webView.printOperation(with: info)
		operation.showsPrintPanel = false
		operation.showsProgressPanel = false
		operation.view?.frame = page.webView.bounds
		PrintRun.start(operation, in: page.window) { saved in
			defer { try? FileManager.default.removeItem(at: file) }
			guard saved, let data = try? Data(contentsOf: file) else {
				return reply(.error(code: "failed", message: "The page could not be printed to PDF."))
			}
			reply(.bytes(data))
		}
	}

	private static func info(of page: PageWindow) -> [String: Any] {
		let window = page.window
		return [
			"title": window.title,
			"path": page.currentPath,
			"focused": window.isKeyWindow,
			"main": page.main,
			"minimized": window.isMiniaturized,
			"fullScreen": window.styleMask.contains(.fullScreen),
			"alwaysOnTop": window.level != .normal,
			"edited": window.isDocumentEdited,
			"file": window.representedURL?.path as Any? ?? NSNull(),
		]
	}
}

extension PageWindow {
	/// The window's id as the string TypeScript stores and sends back.
	var key: String { "\(id)" }
}
