/**
 * A page window's chrome: the title bar style and vibrancy from the config or
 * `windows.open`, the view that lays out the find bar above the page, and the drag
 * regions that move a window whose title bar the page draws itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

/// How a window's title bar and background look. `hiddenInset` lets the page run under a
/// transparent title bar with the traffic lights kept; `hidden` also drops the title text.
struct WindowStyle {
	var titleBar: String?
	var vibrancy: String?

	/// The style `app.json` declares for every window.
	static var configured: WindowStyle {
		WindowStyle(titleBar: appConfig?.window?.titleBar, vibrancy: appConfig?.window?.vibrancy)
	}

	var styleMask: NSWindow.StyleMask {
		var mask: NSWindow.StyleMask = [.titled, .closable, .miniaturizable, .resizable]
		if titleBar == "hiddenInset" || titleBar == "hidden" { mask.insert(.fullSizeContentView) }
		return mask
	}

	/// The material behind a transparent page, `nil` for an opaque window.
	var material: NSVisualEffectView.Material? {
		switch vibrancy {
		case "sidebar": .sidebar
		case "window": .windowBackground
		case "under-window": .underWindowBackground
		case "hud": .hudWindow
		default: nil
		}
	}

	func apply(to window: NSWindow) {
		guard titleBar == "hiddenInset" || titleBar == "hidden" else { return }
		window.titlebarAppearsTransparent = true
		window.titleVisibility = titleBar == "hidden" ? .hidden : .visible
		window.isMovableByWindowBackground = false
	}
}

/// The window's content view: the page fills it, the find bar sits under the title bar
/// when shown, and `performTextFinderAction(_:)` from the Find menu items reaches it
/// through the responder chain, since the web view leaves that action to its superviews.
@MainActor
final class PageContainer: NSView, @preconcurrency NSTextFinderBarContainer, NSMenuItemValidation {
	let textFinder = NSTextFinder()
	private weak var page: WKWebView?

	init(frame: NSRect, page: WKWebView) {
		self.page = page
		super.init(frame: frame)
		textFinder.client = page
		textFinder.findBarContainer = self
		textFinder.isIncrementalSearchingEnabled = true
		textFinder.incrementalSearchingShouldDimContentView = false
	}

	required init?(coder: NSCoder) { nil }

	var findBarView: NSView? {
		didSet {
			oldValue?.removeFromSuperview()
			if let findBarView {
				findBarView.isHidden = !isFindBarVisible
				addSubview(findBarView)
			}
			needsLayout = true
		}
	}

	var isFindBarVisible = false {
		didSet {
			findBarView?.isHidden = !isFindBarVisible
			needsLayout = true
		}
	}

	func findBarViewDidChangeHeight() {
		needsLayout = true
	}

	override func setFrameSize(_ newSize: NSSize) {
		super.setFrameSize(newSize)
		needsLayout = true
	}

	/// The find bar goes below the title bar, which a full-size content view reaches under,
	/// and the page shrinks by the bar's height so no match hides behind it.
	override func layout() {
		super.layout()
		var pageFrame = bounds
		if isFindBarVisible, let bar = findBarView {
			let height = bar.frame.height
			bar.frame = NSRect(x: 0, y: bounds.maxY - safeAreaInsets.top - height, width: bounds.width, height: height)
			pageFrame.size.height = max(0, bounds.height - height)
		}
		page?.frame = pageFrame
	}

	override func performTextFinderAction(_ sender: Any?) {
		guard let tag = (sender as? NSValidatedUserInterfaceItem)?.tag,
			let action = NSTextFinder.Action(rawValue: tag)
		else { return }
		textFinder.performAction(action)
	}

	func validateMenuItem(_ menuItem: NSMenuItem) -> Bool {
		guard menuItem.action == #selector(performTextFinderAction(_:)),
			let action = NSTextFinder.Action(rawValue: menuItem.tag)
		else { return true }
		return textFinder.validateAction(action)
	}
}

/// Moves windows from drag regions the page marks. A region is an element with
/// `data-desktop-drag` or the inherited CSS property `--desktop-app-region: drag`;
/// controls, links, `data-desktop-no-drag` and `--desktop-app-region: no-drag` stay clickable.
@MainActor
enum DragRegions {
	/// The message handler the drag script posts to.
	static let handlerName = "desktopDrag"

	/// The last left mouse-down the app received. The script's message arrives after the
	/// page saw the click, so the drag starts from this event rather than the current one.
	private static var mouseDown: NSEvent?
	private static var monitor: Any?

	/// The script every page runs. WebKit on macOS drops `-webkit-app-region` while
	/// parsing CSS, so a custom property, which every element inherits, carries the region.
	static let script = """
	(() => {
		const CONTROLS = 'a[href],button,input,select,textarea,label,summary,option,video,audio,[contenteditable]:not([contenteditable="false"]),[data-desktop-no-drag]';
		function region(target) {
			let element = target instanceof Element ? target : target && target.parentElement;
			if (!element || element.closest(CONTROLS)) return false;
			if (element.closest('[data-desktop-drag]')) return true;
			return getComputedStyle(element).getPropertyValue('--desktop-app-region').trim() === 'drag';
		}
		addEventListener('mousedown', (event) => {
			if (event.button !== 0 || !region(event.target)) return;
			event.preventDefault();
			window.webkit.messageHandlers.\(handlerName).postMessage(event.detail === 2 ? 'zoom' : 'drag');
		}, true);
	})();
	"""

	/// Adds the drag script and its handler to `webView`, and starts watching mouse-downs.
	static func install(in webView: WKWebView, for window: NSWindow) {
		if monitor == nil {
			monitor = NSEvent.addLocalMonitorForEvents(matching: .leftMouseDown) { event in
				MainActor.assumeIsolated { DragRegions.mouseDown = event }
				return event
			}
		}
		let controller = webView.configuration.userContentController
		controller.addUserScript(
			WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true)
		)
		controller.add(DragMessages(window: window), contentWorld: .page, name: handlerName)
	}

	/// Drags `window` from the mouse-down that started it, while the button is still held.
	static func drag(_ window: NSWindow) {
		guard let event = mouseDown, event.window === window, NSEvent.pressedMouseButtons & 1 == 1 else { return }
		window.performDrag(with: event)
	}

	/// Runs what the system's "double-click a window's title bar" setting asks for.
	static func doubleClick(_ window: NSWindow) {
		switch UserDefaults.standard.string(forKey: "AppleActionOnDoubleClick") {
		case "Minimize":
			window.miniaturize(nil)
		case "None", "Do Nothing":
			break
		default:
			window.zoom(nil)
		}
	}
}

/// Receives the drag script's messages for one window. It holds the window weakly, so the
/// content controller that retains it keeps no closed window alive.
private final class DragMessages: NSObject, WKScriptMessageHandler {
	private weak var window: NSWindow?

	init(window: NSWindow) {
		self.window = window
	}

	func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
		MainActor.assumeIsolated {
			guard let window else { return }
			if message.body as? String == "zoom" {
				DragRegions.doubleClick(window)
			} else {
				DragRegions.drag(window)
			}
		}
	}
}

/// Keeps a print operation's delegate alive until it ends, then reports whether it ran
/// to completion: printed, or saved when the operation writes a file.
@MainActor
final class PrintRun: NSObject {
	private static var running: [PrintRun] = []
	private let done: (Bool) -> Void

	private init(done: @escaping (Bool) -> Void) {
		self.done = done
	}

	/// Runs `operation` as a sheet on `window`, or with no UI when its panels are off.
	static func start(_ operation: NSPrintOperation, in window: NSWindow, done: @escaping (Bool) -> Void) {
		let run = PrintRun(done: done)
		running.append(run)
		operation.runModal(
			for: window,
			delegate: run,
			didRun: #selector(printOperationDidRun(_:success:contextInfo:)),
			contextInfo: nil
		)
	}

	@objc private func printOperationDidRun(
		_ operation: NSPrintOperation,
		success: Bool,
		contextInfo: UnsafeMutableRawPointer?
	) {
		PrintRun.running.removeAll { $0 === self }
		done(success)
	}
}
