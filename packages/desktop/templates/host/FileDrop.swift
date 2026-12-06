/**
 * Native file drops onto pages: an element marked `data-desktop-drop` accepts files from
 * Finder, and the drop reaches the server as a `drop` event carrying the files' real
 * paths, which the DOM's `File` objects never expose. Unmarked elements keep WebKit's drop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

@MainActor
enum FileDrop {
	/// The message handler the drop script posts to.
	static let handlerName = "desktopDrop"

	/// Listens in the bubbling phase and skips events the page already prevented, so a
	/// page's own drop handler wins. `data-desktop-drop-over` marks the element under a
	/// drag, for styling, and is removed when the drag leaves or drops.
	private static let source = """
	(() => {
		let over = null;
		function owner(event) {
			let target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
			return target ? target.closest("[data-desktop-drop]") : null;
		}
		function hasFiles(event) {
			return !!event.dataTransfer && Array.from(event.dataTransfer.types).includes("Files");
		}
		function mark(element) {
			if (over === element) return;
			if (over) over.removeAttribute("data-desktop-drop-over");
			over = element;
			if (over) over.setAttribute("data-desktop-drop-over", "");
		}
		function accept(event) {
			if (event.defaultPrevented || !hasFiles(event)) return;
			let element = owner(event);
			mark(element);
			if (!element) return;
			event.preventDefault();
			event.dataTransfer.dropEffect = "copy";
		}
		addEventListener("dragenter", accept);
		addEventListener("dragover", accept);
		addEventListener("dragleave", (event) => {
			if (!event.relatedTarget) mark(null);
		});
		addEventListener("drop", (event) => {
			mark(null);
			if (event.defaultPrevented || !hasFiles(event)) return;
			let element = owner(event);
			if (!element) return;
			event.preventDefault();
			let holder = event.target instanceof Element ? event.target.closest("[data-desktop-context]") : null;
			window.webkit.messageHandlers.\(handlerName).postMessage({
				target: element.getAttribute("data-desktop-drop"),
				context: holder ? holder.getAttribute("data-desktop-context") : null,
				x: event.clientX,
				y: event.clientY,
			});
		});
	})();
	"""

	/// Adds the drop script and its handler to `webView`.
	static func install(in webView: WKWebView) {
		let controller = webView.configuration.userContentController
		controller.addUserScript(
			WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true, in: .page)
		)
		controller.add(FileDropMessages(), contentWorld: .page, name: handlerName)
	}

	/// The file paths of the drag that just ended. The drag pasteboard keeps the last
	/// drag's items until the next drag starts, so the drop script's message, which
	/// arrives after WebKit handled the drop, still finds them.
	static func droppedPaths() -> [String] {
		let urls = NSPasteboard(name: .drag).readObjects(
			forClasses: [NSURL.self],
			options: [.urlReadingFileURLsOnly: true]
		) as? [URL] ?? []
		return urls.map(\.path)
	}
}

/// Receives the drop script's messages and emits `drop` for the window that sent one.
private final class FileDropMessages: NSObject, WKScriptMessageHandler {
	func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
		MainActor.assumeIsolated {
			guard let body = message.body as? [String: Any],
				let page = Host.shared.windows.first(where: { $0.webView === message.webView })
			else { return }
			let paths = FileDrop.droppedPaths()
			guard !paths.isEmpty else { return }
			Host.shared.emit(
				"drop",
				[
					"window": page.id,
					"paths": paths,
					"target": body["target"] as? String ?? "",
					"context": body["context"] as? String ?? NSNull(),
					"x": (body["x"] as? NSNumber)?.doubleValue ?? 0,
					"y": (body["y"] as? NSNumber)?.doubleValue ?? 0,
				]
			)
		}
	}
}
