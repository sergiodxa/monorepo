/**
 * One window on the app's loopback origin: a single page, or with `window.navigation` a shell
 * of tabs each with its own web view, plus the sheets its pages open. It routes every path to
 * where the rules send it and reports window and navigation events to the server and pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

@MainActor
final class PageWindow: NSObject, NSWindowDelegate {
	/// Opaque and unique, so TypeScript can store it and name the window in later calls.
	let id = UUID().uuidString.lowercased()
	let window: NSWindow
	let main: Bool
	private let style: WindowStyle
	/// Whether the first page was requested; it waits for the server to be ready.
	private(set) var loaded = false
	/// A title set through `windows.setTitle`, kept over the page's `<title>`.
	var fixedTitle: String? {
		didSet { updateTitle() }
	}
	/// The `resize` and `move` events waiting for the window to hold still.
	private var settling: [String: DispatchWorkItem] = [:]
	/// The tabs, when the config declares `window.navigation`.
	private(set) var shell: NavigationShell?
	/// The window's only page, without `window.navigation`.
	private var single: PageView?
	/// The open sheets, the first one opened first.
	private var sheets: [SheetSession] = []
	/// The view whose loads a smoke run follows: the first one the main window opened.
	private(set) weak var smokeView: PageView?

	/// The key the main window's full-screen state is kept under between launches.
	private var fullScreenKey: String { "\(appName) Window FullScreen" }

	/// Opens on `path` with `style`'s title bar and background, the config's by default, as a
	/// tab of `tabWith` when one is given; `restoring` holds the tabs a previous launch saved.
	init(
		path: String,
		main: Bool,
		style: WindowStyle = .configured,
		tabWith: PageWindow? = nil,
		restoring: [String: Any]? = nil
	) {
		self.main = main
		self.style = style
		let spec = appConfig?.window
		let size = NSSize(width: spec?.width ?? 880, height: spec?.height ?? 640)
		window = NSWindow(
			contentRect: NSRect(origin: .zero, size: size),
			styleMask: style.styleMask,
			backing: .buffered,
			defer: false
		)
		super.init()
		window.title = appName
		window.isReleasedWhenClosed = false
		window.backgroundColor = .windowBackgroundColor
		window.delegate = self
		style.apply(to: window)
		WindowTabs.configure(window)
		if let minWidth = spec?.minWidth, let minHeight = spec?.minHeight {
			window.contentMinSize = NSSize(width: minWidth, height: minHeight)
			window.minFullScreenContentSize = window.contentMinSize
		}
		if let navigation = NavigationRules.shared?.spec {
			let shell = NavigationShell(page: self, spec: navigation, size: size, material: style.material)
			self.shell = shell
			shell.open(path: path, restoring: restoring)
			smokeView = shell.selectedView
		} else {
			let view = PageView(role: .page, owner: self, window: window, path: path, material: style.material)
			view.container.frame = NSRect(origin: .zero, size: size)
			window.contentView = view.container
			single = view
			smokeView = view
			view.load(path: path)
		}
		window.setContentSize(size)
		if let tabWith {
			tabWith.window.addTabbedWindow(window, ordered: .above)
		} else if main {
			window.setFrameAutosaveName("\(appName) Window")
			if !window.setFrameUsingName("\(appName) Window") { window.center() }
		} else {
			window.cascadeTopLeft(from: NSApp.keyWindow?.frame.origin ?? .zero)
		}
		window.makeKeyAndOrderFront(nil)
		if main, UserDefaults.standard.bool(forKey: fullScreenKey) {
			DispatchQueue.main.async { self.window.toggleFullScreen(nil) }
		}
		if Host.shared.pagesReady { loadInitial() }
	}

	/// The view the window shows: the selected tab's, or the only page.
	var selectedView: PageView {
		if let shell { return shell.selectedView }
		return single!
	}

	/// The selected view's web view, which menus, find, print and zoom act on.
	var webView: WKWebView { selectedView.webView }

	/// Every live view of the window: its loaded tabs or only page, then its sheets.
	var views: [PageView] {
		let pages = shell?.loadedViews ?? [single].compactMap { $0 }
		return pages + sheets.map(\.view)
	}

	/// The view the hidden server view lives in, which only the main window hosts.
	var container: NSView? { shell?.contentHost ?? window.contentView }

	/// The selected view's path and query on the app's origin.
	var currentPath: String { selectedView.currentPath }

	/// Requests every view's first page, which waited for the router and the loopback server.
	func loadInitial() {
		loaded = true
		views.forEach { $0.loadPending() }
	}

	/// Shows `path` where the path rules send it, from the selected view.
	func visit(_ path: String) {
		route(path, to: NavigationRules.shared?.target(for: path) ?? .push, from: nil)
	}

	/// Opens `path` as `target` from `view` (the selected view by default). A sheet target from a
	/// sheet stays in that sheet; a sheet sending a path to a tab, Settings or another window
	/// closes as cancelled first. `navigation.sheet()` is how one sheet stacks on another.
	func route(_ path: String, to target: NavigationTarget, from view: PageView?, form: FormSubmission? = nil) {
		let origin = view ?? selectedView
		var target = target
		if origin.isSheet, case .sheet = target { target = .push }
		switch target {
		case .push:
			origin.navigate(path, form: form)
		case .replace:
			origin.navigate(path, replace: true, form: form)
		case .sheet(let width, let height):
			_ = openSheet(path, width: width, height: height, opener: origin, form: form, reply: nil)
		case .settings, .window, .tab:
			if origin.isSheet {
				closeSheet(of: origin, with: .cancelled("The sheet sent \(path) elsewhere."))
			}
			switch target {
			case .settings:
				SettingsWindow.show(href: path)
			case .window:
				Host.shared.openWindow(path: path)
				NSApp.activate()
			case .tab(let key):
				if let shell, shell.open(key, path: path, form: form) { return }
				selectedView.navigate(path, form: form)
			default:
				break
			}
		}
	}

	/// Opens `path` in a sheet on `opener`'s window (on its sheet when `opener` is one), and
	/// answers `reply` with what the sheet dismisses with. Answers `busy` without opening when
	/// `opener` already has a sheet open.
	func openSheet(
		_ path: String,
		width: Double?,
		height: Double?,
		opener: PageView,
		form: FormSubmission? = nil,
		reply: ((NativeReply) -> Void)?
	) -> NativeReply? {
		if sheets.contains(where: { $0.opener === opener }) {
			return .error(code: "busy", message: "This view already has a sheet open.")
		}
		let parent = sheets.first { $0.view === opener }?.window ?? window
		let size = NSSize(width: width ?? 480, height: height ?? 360)
		let sheetWindow = SheetWindow(
			contentRect: NSRect(origin: .zero, size: size),
			styleMask: [.titled, .resizable],
			backing: .buffered,
			defer: false
		)
		sheetWindow.isReleasedWhenClosed = false
		let view = PageView(role: .sheet, owner: self, window: sheetWindow, path: path, material: nil)
		view.container.frame = NSRect(origin: .zero, size: size)
		sheetWindow.contentView = view.container
		let session = SheetSession(view: view, window: sheetWindow, opener: opener, reply: reply)
		sheetWindow.onCancel = { [weak self, weak view] in
			guard let self, let view else { return }
			self.closeSheet(of: view, with: .cancelled("The sheet was closed."))
		}
		sheets.append(session)
		if let form, form.method != "GET" {
			view.navigate(path, form: form)
		} else {
			view.load(path: path)
		}
		parent.beginSheet(sheetWindow)
		sheetWindow.makeFirstResponder(view.webView)
		return nil
	}

	/// The open sheet `opener` opened, if any.
	func sheet(openedBy opener: PageView) -> SheetSession? {
		sheets.first { $0.opener === opener }
	}

	/// The sheet `view` shows, if it is one of this window's.
	func sheet(of view: PageView) -> SheetSession? {
		sheets.first { $0.view === view }
	}

	/// Closes the sheet `view` shows, and every sheet stacked on it, answering each opener:
	/// `reply` for this one, `cancelled` for those above it.
	func closeSheet(of view: PageView, with reply: NativeReply) {
		guard let session = sheets.first(where: { $0.view === view }) else { return }
		for stacked in sheets where stacked.opener === view {
			closeSheet(of: stacked.view, with: .cancelled("The sheet under it closed."))
		}
		sheets.removeAll { $0 === session }
		let parent = session.window.sheetParent ?? window
		parent.endSheet(session.window)
		session.window.orderOut(nil)
		session.view.close()
		let answer = session.reply
		session.reply = nil
		answer?(reply)
	}

	/// Resizes the window's content area, keeping its top-left corner where it is.
	func setContentSize(width: Double, height: Double) {
		var frame = window.frameRect(forContentRect: NSRect(x: 0, y: 0, width: width, height: height))
		frame.origin = NSPoint(x: window.frame.minX, y: window.frame.maxY - frame.height)
		window.setFrame(frame, display: true, animate: false)
	}

	/// Replaces the selected page with `message`, for failures the router cannot render.
	func show(_ message: String) {
		Log.write("show: \(message)")
		let html = """
		<!DOCTYPE html><meta charset="utf-8"><title>\(escapeHTML(appName))</title>
		<body style="font: 16px ui-sans-serif; padding: 2rem"><pre>\(escapeHTML(message))</pre>
		"""
		webView.loadHTMLString(html, baseURL: nil)
	}

	/// The window follows the selected view's `<title>` unless `windows.setTitle` fixed one.
	func viewTitleChanged(_ view: PageView) {
		if view === selectedView { updateTitle() }
	}

	/// The selected view changed: the window shows its title.
	func updateTitle() {
		window.title = fixedTitle ?? selectedView.title
	}

	/// A view landed on a new path: the tab remembers it, and pages and the server hear `visit`.
	func viewVisited(_ view: PageView) {
		shell?.viewVisited(view)
		emitNavigation("visit", view: view)
	}

	/// A view's Back or Forward availability changed; the toolbar follows the selected one.
	func viewHistoryChanged(_ view: PageView) {
		if view === selectedView { shell?.updateHistoryButtons() }
	}

	/// Sends a `navigation` event about `view`.
	func emitNavigation(_ state: String, view: PageView) {
		Host.shared.emit(
			"navigation",
			["state": state, "window": id, "tab": view.tabKey ?? NSNull(), "path": view.currentPath]
		)
	}

	/// Sends the `window` event for this window in `state`.
	private func emitState(_ state: String) {
		Host.shared.emit("window", ["id": id, "state": state])
	}

	/// Sends `state` once the window has held still for 250ms, so a drag or a resize
	/// reports where it ended instead of every step on the way.
	private func emitSettled(_ state: String) {
		settling[state]?.cancel()
		let work = DispatchWorkItem { [weak self] in
			MainActor.assumeIsolated {
				guard let self else { return }
				self.settling[state] = nil
				self.emitState(state)
			}
		}
		settling[state] = work
		DispatchQueue.main.asyncAfter(deadline: .now() + 0.25, execute: work)
	}

	/// The tab bar's "+" button, which AppKit shows because this responder handles it.
	@objc func newWindowForTab(_ sender: Any?) {
		WindowTabs.newTab(from: self)
	}

	func windowWillClose(_ notification: Notification) {
		for session in sheets.reversed() {
			closeSheet(of: session.view, with: .cancelled("The window closed."))
		}
		shell?.close()
		window.userActivity?.invalidate()
		window.userActivity = nil
		settling.values.forEach { $0.cancel() }
		settling = [:]
		emitState("close")
		Host.shared.windowClosed(self)
	}

	/// The activity a handoff `set` gave the window becomes current whenever the user returns to it.
	func windowDidBecomeKey(_ notification: Notification) {
		window.userActivity?.becomeCurrent()
		emitState("focus")
	}

	func windowDidResignKey(_ notification: Notification) {
		emitState("blur")
	}

	/// A live resize reports once, when the user lets go.
	func windowDidResize(_ notification: Notification) {
		if !window.inLiveResize { emitSettled("resize") }
	}

	func windowDidEndLiveResize(_ notification: Notification) {
		settling.removeValue(forKey: "resize")?.cancel()
		emitState("resize")
	}

	func windowDidMove(_ notification: Notification) {
		emitSettled("move")
	}

	func windowDidMiniaturize(_ notification: Notification) {
		emitState("minimize")
	}

	func windowDidDeminiaturize(_ notification: Notification) {
		emitState("restore")
	}

	/// The main window reopens in full screen when it was left there.
	func windowDidEnterFullScreen(_ notification: Notification) {
		if main { UserDefaults.standard.set(true, forKey: fullScreenKey) }
		emitState("fullscreen")
	}

	/// Leaving full screen reports `restore`, the window back to its own frame.
	func windowDidExitFullScreen(_ notification: Notification) {
		if main { UserDefaults.standard.set(false, forKey: fullScreenKey) }
		emitState("restore")
	}
}

/// An open sheet: its view, its window, the view that opened it and who waits for its value.
@MainActor
final class SheetSession {
	let view: PageView
	let window: SheetWindow
	weak var opener: PageView?
	var reply: ((NativeReply) -> Void)?

	init(view: PageView, window: SheetWindow, opener: PageView, reply: ((NativeReply) -> Void)?) {
		self.view = view
		self.window = window
		self.opener = opener
		self.reply = reply
	}
}

/// A sheet's window: Esc, which the page left unhandled, closes it as cancelled.
final class SheetWindow: NSWindow {
	var onCancel: (@MainActor () -> Void)?

	override var canBecomeKey: Bool { true }

	override func cancelOperation(_ sender: Any?) {
		onCancel?()
	}

	override func keyDown(with event: NSEvent) {
		if event.keyCode == 53 { onCancel?() } else { super.keyDown(with: event) }
	}
}
