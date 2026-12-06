/**
 * Native context menus for pages: a script in every window turns a right-click inside an
 * element marked `data-desktop-context-menu` into a `menu.showContext` call, and `popUp`
 * shows a menu at a page point and reports the command chosen from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

@MainActor
enum ContextMenu {
	/// Listens in the bubbling phase and skips an event the page already prevented, so a
	/// page's own handler wins; an unmarked element keeps WebKit's menu.
	private static let source = """
	addEventListener("contextmenu", (event) => {
		if (event.defaultPrevented) return;
		let target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
		let owner = target && target.closest("[data-desktop-context-menu]");
		if (!owner) return;
		event.preventDefault();
		let holder = target.closest("[data-desktop-context]");
		let args = {
			name: owner.getAttribute("data-desktop-context-menu"),
			context: holder ? holder.getAttribute("data-desktop-context") : null,
			x: event.clientX,
			y: event.clientY,
		};
		window.webkit.messageHandlers.\(messageHandlerName)
			.postMessage({ module: "menu", method: "showContext", args })
			.catch(() => {});
	});
	"""

	/// The script every page window runs, in the page world where the bridge handler lives.
	static func userScript() -> WKUserScript {
		WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true, in: .page)
	}

	/// Pops `menu` up at the CSS point (`x`, `y`) of `page`'s web view once the current message
	/// returns, and calls `done` with the chosen command a turn after it closes, since the
	/// chosen item's action can arrive after `popUp` returns.
	static func popUp(_ menu: NSMenu, x: Double, y: Double, in page: PageWindow, done: @escaping (String?) -> Void) {
		DispatchQueue.main.async {
			MainActor.assumeIsolated {
				let webView = page.webView
				let scale = webView.pageZoom * webView.magnification
				let top = y * scale
				let point = NSPoint(x: x * scale, y: webView.isFlipped ? top : webView.bounds.height - top)
				MenuTarget.shared.chosenCommand = nil
				menu.popUp(positioning: nil, at: point, in: webView)
				DispatchQueue.main.async {
					MainActor.assumeIsolated {
						let chosen = MenuTarget.shared.chosenCommand
						MenuTarget.shared.chosenCommand = nil
						done(chosen)
					}
				}
			}
		}
	}
}
