/**
 * WebSockets from pages to the router. WebKit opens no socket on `app://`, so a page script
 * replaces `WebSocket` for same-app URLs and `SocketModule` relays each tunnel's open,
 * frames and close between the page and the server view, by an id it gives each tunnel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import WebKit

@MainActor
enum SocketShim {
	/// A function of the page's global scope. It keeps the real `WebSocket` for every URL
	/// outside the window's own origin, and tunnels a relative or `app://` URL through the
	/// `socket` module, receiving the server's side on `__sdxcDesktopSocket`.
	static let source = #"""
	(scope) => {
		let NativeSocket = scope.WebSocket;
		let sockets = new Map();
		let nextId = 0;
		let post = (method, args) => {
			let handlers = scope.webkit && scope.webkit.messageHandlers;
			let handler = handlers && handlers.desktop;
			if (!handler) return Promise.resolve({ ok: false });
			return Promise.resolve(handler.postMessage({ module: "socket", method, args })).catch(() => ({ ok: false }));
		};
		let appURL = (url) => {
			let base;
			let target;
			try {
				base = new URL(scope.location.href);
				target = new URL(String(url), base);
			} catch {
				return null;
			}
			if (base.protocol !== "app:" || target.protocol !== "app:" || target.host !== base.host) return null;
			return target;
		};
		let toBase64 = (bytes) => {
			let parts = [];
			for (let index = 0; index < bytes.length; index += 0x8000) {
				let chunk = "";
				for (let byte of bytes.subarray(index, index + 0x8000)) chunk += String.fromCharCode(byte);
				parts.push(chunk);
			}
			return btoa(parts.join(""));
		};
		let fromBase64 = (value) => {
			let binary = atob(value);
			let bytes = new Uint8Array(binary.length);
			for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
			return bytes.buffer;
		};
		let frame = async (data) => {
			if (typeof data === "string") return { text: data };
			if (data instanceof Blob) return { binary: toBase64(new Uint8Array(await data.arrayBuffer())) };
			if (data instanceof ArrayBuffer) return { binary: toBase64(new Uint8Array(data)) };
			if (ArrayBuffer.isView(data)) return { binary: toBase64(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)) };
			return { text: String(data) };
		};
		class DesktopWebSocket extends EventTarget {
			#id;
			#queue = Promise.resolve();
			constructor(url, protocols) {
				let target = appURL(url);
				if (target === null) return protocols === undefined ? new NativeSocket(url) : new NativeSocket(url, protocols);
				super();
				let list = protocols === undefined ? [] : [].concat(protocols).map(String);
				this.url = target.href;
				this.protocol = "";
				this.extensions = "";
				this.readyState = 0;
				this.bufferedAmount = 0;
				this.binaryType = "blob";
				this.onopen = null;
				this.onmessage = null;
				this.onerror = null;
				this.onclose = null;
				nextId += 1;
				this.#id = nextId;
				sockets.set(this.#id, this);
				post("connect", { socket: this.#id, url: target.href, protocols: list }).then((reply) => {
					if (!reply || !reply.ok) this.#finish(1006, "", false);
				});
			}
			static [Symbol.hasInstance](value) {
				return value instanceof NativeSocket || Function.prototype[Symbol.hasInstance].call(this, value);
			}
			send(data) {
				if (this.readyState === 0) throw new DOMException("The socket is still connecting.", "InvalidStateError");
				if (this.readyState !== 1) return;
				let socket = this.#id;
				this.#queue = this.#queue.then(() => frame(data)).then((message) => post("send", { socket, ...message }));
			}
			close(code, reason) {
				if (code !== undefined && code !== 1000 && (code < 3000 || code > 4999)) {
					throw new DOMException("The close code must be 1000 or between 3000 and 4999.", "InvalidAccessError");
				}
				this.#close(code === undefined ? 1005 : code, reason === undefined ? "" : String(reason));
			}
			#close(code, reason) {
				if (this.readyState >= 2) return;
				this.readyState = 2;
				let socket = this.#id;
				this.#queue
					.then(() => post("close", { socket, code, reason }))
					.then(() => this.#finish(code, reason, true));
			}
			#receive(event) {
				if (event.type === "open" && this.readyState === 0) {
					this.readyState = 1;
					this.protocol = event.protocol || "";
					this.#fire(new Event("open"));
				} else if (event.type === "message" && this.readyState === 1) {
					let data = event.text;
					if (data === undefined) {
						let buffer = fromBase64(event.binary || "");
						data = this.binaryType === "arraybuffer" ? buffer : new Blob([buffer]);
					}
					this.#fire(new MessageEvent("message", { data }));
				} else if (event.type === "close") {
					this.#finish(event.code, event.reason || "", event.wasClean !== false);
				}
			}
			#finish(code, reason, wasClean) {
				if (this.readyState === 3) return;
				this.readyState = 3;
				sockets.delete(this.#id);
				if (!wasClean) this.#fire(new Event("error"));
				this.#fire(new CloseEvent("close", { code, reason, wasClean }));
			}
			#fire(event) {
				let handler = this["on" + event.type];
				if (typeof handler === "function") handler.call(this, event);
				this.dispatchEvent(event);
			}
			static {
				scope.__sdxcDesktopSocket = (id, event) => {
					let socket = sockets.get(id);
					if (!socket) return false;
					socket.#receive(event);
					return true;
				};
				scope.addEventListener("pagehide", () => {
					for (let socket of [...sockets.values()]) socket.#close(1001, "");
				});
			}
		}
		["CONNECTING", "OPEN", "CLOSING", "CLOSED"].forEach((name, value) => {
			Object.defineProperty(DesktopWebSocket, name, { value, enumerable: true });
			Object.defineProperty(DesktopWebSocket.prototype, name, { value, enumerable: true });
		});
		scope.WebSocket = DesktopWebSocket;
	}
	"""#

	/// The script every page window runs, in the page world where the bridge handler lives.
	static func userScript() -> WKUserScript {
		WKUserScript(
			source: "(\(source))(globalThis);",
			injectionTime: .atDocumentStart,
			forMainFrameOnly: true,
			in: .page
		)
	}
}

/// Relays tunnels between pages and the server view. A page calls `connect`, `send` and
/// `close`; the server's bridge calls `accept`, `reject`, `deliver` and `end`. A frame for a
/// page that is gone answers `closed`, which closes the server's socket.
@MainActor
final class SocketModule: NativeModule {
	let name = "socket"

	/// The page end of a tunnel: its web view and the id that page's script gave it.
	private struct Route {
		weak var page: WKWebView?
		let local: Int
	}

	private var routes: [Int: Route] = [:]
	private var nextId = 0

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "connect", "send", "close":
			guard let page = Host.shared.caller?.webView, let local = args.int("socket") else {
				reply(.invalid("A page socket call needs a socket id from a window."))
				return
			}
			fromPage(method, page: page, local: local, args, reply)
		case "accept", "reject", "deliver", "end":
			guard let id = args.int("id") else {
				reply(.invalid("A socket call needs an id."))
				return
			}
			fromServer(method, id: id, args, reply)
		default:
			reply(.unknown(name, method))
		}
	}

	private func fromPage(
		_ method: String,
		page: WKWebView,
		local: Int,
		_ args: NativeArgs,
		_ reply: @escaping (NativeReply) -> Void
	) {
		let existing = routes.first { $0.value.page === page && $0.value.local == local }?.key
		switch method {
		case "connect":
			if let existing {
				routes.removeValue(forKey: existing)
				toServer(existing, ["type": "close", "code": 1006, "reason": ""])
			}
			guard Host.shared.serverReady, let url = args.string("url") else {
				reply(.error(code: "unavailable", message: "The router is not running."))
				return
			}
			nextId += 1
			routes[nextId] = Route(page: page, local: local)
			toServer(nextId, ["type": "open", "url": url, "protocols": args.strings("protocols") ?? []])
			reply(.done)
		case "send":
			guard let existing else {
				reply(.error(code: "closed", message: "The socket is closed."))
				return
			}
			toServer(existing, frame(args, type: "message"))
			reply(.done)
		default:
			if let existing {
				routes.removeValue(forKey: existing)
				toServer(existing, [
					"type": "close",
					"code": args.int("code") ?? 1005,
					"reason": args.string("reason") ?? "",
				])
			}
			reply(.done)
		}
	}

	private func fromServer(
		_ method: String,
		id: Int,
		_ args: NativeArgs,
		_ reply: @escaping (NativeReply) -> Void
	) {
		switch method {
		case "accept":
			toPage(id, ["type": "open", "protocol": args.string("protocol") ?? ""])
			reply(.done)
		case "reject":
			toPage(id, ["type": "close", "code": 1006, "reason": "", "wasClean": false])
			routes.removeValue(forKey: id)
			reply(.done)
		case "deliver":
			toPage(id, frame(args, type: "message")) { delivered in
				if delivered {
					reply(.done)
				} else {
					self.routes.removeValue(forKey: id)
					reply(.error(code: "closed", message: "The page closed this socket."))
				}
			}
		default:
			toPage(id, [
				"type": "close",
				"code": args.int("code") ?? 1000,
				"reason": args.string("reason") ?? "",
				"wasClean": true,
			])
			routes.removeValue(forKey: id)
			reply(.done)
		}
	}

	/// A message event carrying the call's `text`, or its base64 `binary`.
	private func frame(_ args: NativeArgs, type: String) -> [String: Any] {
		if let text = args.string("text") { return ["type": type, "text": text] }
		return ["type": type, "binary": args.string("binary") ?? ""]
	}

	private func toServer(_ id: Int, _ event: [String: Any]) {
		guard Host.shared.serverReady, let server = Host.shared.serverView else { return }
		server.callAsyncJavaScript(
			"await globalThis.\(handlerGlobal)?.socket?.(id, event);",
			arguments: ["id": id, "event": event],
			in: nil,
			in: .page
		) { _ in }
	}

	/// Hands `event` to the page script, and `done` whether that page still had the socket.
	private func toPage(_ id: Int, _ event: [String: Any], done: ((Bool) -> Void)? = nil) {
		guard let route = routes[id], let page = route.page else {
			done?(false)
			return
		}
		page.callAsyncJavaScript(
			"return globalThis.__sdxcDesktopSocket?.(id, event) === true;",
			arguments: ["id": route.local, "event": event],
			in: nil,
			in: .page
		) { result in
			let delivered = (try? result.get()) as? Bool ?? false
			DispatchQueue.main.async {
				MainActor.assumeIsolated { done?(delivered) }
			}
		}
	}
}
