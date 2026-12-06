/**
 * The `windows` module: opens more windows and tabs on app paths and lists, focuses, closes,
 * titles, moves, sizes, prints and searches them by the stable id each window gets when
 * it opens. A window id that is no longer open answers `not-found`.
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
		"focus", "close", "setTitle", "setSize", "toggleFullScreen", "bounds", "setBounds", "center",
		"minimize", "restore", "setAlwaysOnTop", "find", "print", "printToPDF", "tabs",
		"setDocumentEdited", "setRepresentedFile",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "open":
			reply(open(args))
		case "list":
			reply(.value(Host.shared.windows.map(describe)))
		case "current":
			reply(.value((Host.shared.caller ?? Host.shared.activeWindow).map { NSNumber(value: $0.id) }))
		case "mergeAll":
			reply(mergeAll(args))
		case _ where Self.perWindow.contains(method):
			guard let id = args.int("id") else { return reply(.invalid("\(method) needs a window id.")) }
			guard let page = Host.shared.windows.first(where: { $0.id == id }) else {
				return reply(.error(code: "not-found", message: "No window has id \(id)."))
			}
			apply(method, to: page, args, reply)
		default:
			reply(.unknown(name, method))
		}
	}

	/// Opens a window on `path`, sized, titled and styled when asked, and answers its id.
	private func open(_ args: NativeArgs) -> NativeReply {
		guard let path = args.string("path"), path.hasPrefix("/") else {
			return .invalid("open needs a path starting with /.")
		}
		var style = WindowStyle.configured
		if let titleBar = args.string("titleBar") { style.titleBar = titleBar }
		if let vibrancy = args.string("vibrancy") { style.vibrancy = vibrancy }
		var tabWith: PageWindow?
		if let id = args.int("tabWith") {
			guard let host = Host.shared.windows.first(where: { $0.id == id }) else {
				return .error(code: "not-found", message: "No window has id \(id).")
			}
			tabWith = host
		} else if args.bool("tab") == true {
			tabWith = Host.shared.caller ?? Host.shared.activeWindow
		}
		if tabWith != nil, WindowTabs.disallowed {
			return .error(code: "disallowed", message: "The config's window.tabbing disallows tabs.")
		}
		let page = Host.shared.openWindow(path: path, style: style, tabWith: tabWith)
		if let width = args.number("width"), let height = args.number("height") {
			page.setContentSize(width: width, height: height)
		}
		if let title = args.string("title") { page.fixedTitle = title }
		NSApp.activate()
		return .value(NSNumber(value: page.id))
	}

	private func apply(
		_ method: String,
		to page: PageWindow,
		_ args: NativeArgs,
		_ reply: @escaping (NativeReply) -> Void
	) {
		let window = page.window
		switch method {
		case "focus":
			if window.isMiniaturized { window.deminiaturize(nil) }
			window.makeKeyAndOrderFront(nil)
			NSApp.activate()
		case "close":
			window.close()
		case "setTitle":
			page.fixedTitle = args.string("title")
		case "setSize":
			guard let width = args.number("width"), let height = args.number("height"), width > 0, height > 0
			else { return reply(.invalid("setSize needs a positive width and height.")) }
			page.setContentSize(width: width, height: height)
		case "toggleFullScreen":
			window.toggleFullScreen(nil)
		case "bounds":
			return reply(.value(Self.bounds(of: window)))
		case "setBounds":
			return reply(setBounds(window, args))
		case "center":
			window.center()
		case "minimize":
			window.miniaturize(nil)
		case "restore":
			if window.isMiniaturized { window.deminiaturize(nil) }
		case "setAlwaysOnTop":
			guard let on = args.bool("on") else { return reply(.invalid("setAlwaysOnTop needs on: true or false.")) }
			window.level = on ? .floating : .normal
		case "tabs":
			return reply(.value(WindowTabs.group(of: page)))
		case "setDocumentEdited":
			guard let edited = args.bool("edited") else {
				return reply(.invalid("setDocumentEdited needs edited: true or false."))
			}
			window.isDocumentEdited = edited
		case "setRepresentedFile":
			return reply(setRepresentedFile(window, args))
		case "find":
			return find(in: page, args, reply)
		case "print":
			return print(page, reply)
		default:
			return printToPDF(page, args, reply)
		}
		reply(.done)
	}

	/// Merges every window into one tab group, gathered around window `id`, else the
	/// window the user is working in.
	private func mergeAll(_ args: NativeArgs) -> NativeReply {
		if WindowTabs.disallowed {
			return .error(code: "disallowed", message: "The config's window.tabbing disallows tabs.")
		}
		var page = Host.shared.activeWindow
		if let id = args.int("id") {
			page = Host.shared.windows.first { $0.id == id }
			if page == nil { return .error(code: "not-found", message: "No window has id \(id).") }
		}
		page?.window.makeKeyAndOrderFront(nil)
		page?.window.mergeAllWindows(nil)
		return .done
	}

	/// Puts the file's icon beside the title, which drags the file and Command-clicks to its
	/// folders; a missing path clears it. The file must exist, as Finder shows it.
	private func setRepresentedFile(_ window: NSWindow, _ args: NativeArgs) -> NativeReply {
		guard let path = args.string("path") else {
			window.representedURL = nil
			return .done
		}
		let file = URL(fileURLWithPath: (path as NSString).expandingTildeInPath)
		guard FileManager.default.fileExists(atPath: file.path) else {
			return .error(code: "not-found", message: "No file at \(file.path).")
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
			reply(.value(["matchFound": result.matchFound]))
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
	/// answers the file's bytes as base64. The temporary file is removed either way.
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
			reply(.value(data.base64EncodedString()))
		}
	}

	private func describe(_ page: PageWindow) -> [String: Any] {
		[
			"id": page.id,
			"title": page.window.title,
			"path": page.currentPath,
			"focused": page.window.isKeyWindow,
			"main": page.main,
		]
	}
}
