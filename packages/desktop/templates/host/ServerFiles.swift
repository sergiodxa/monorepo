/**
 * Answers `server://` from `Resources/server`, so the server bundle can import its chunks.
 * WebKit loads module scripts in CORS mode and a custom scheme's origin is opaque, so
 * every file allows any origin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import WebKit

final class ServerFiles: NSObject, WKURLSchemeHandler {
	func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
		guard let url = urlSchemeTask.request.url,
			let file = bundleFile(root: "server", path: url.path),
			let data = try? Data(contentsOf: file)
		else {
			let missing = Data("Not found".utf8)
			reply(urlSchemeTask, status: 404, type: "text/plain; charset=utf-8", body: missing)
			return
		}
		reply(urlSchemeTask, status: 200, type: contentType(file), body: data)
	}

	func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}

	private func reply(_ task: WKURLSchemeTask, status: Int, type: String, body: Data) {
		guard let url = task.request.url,
			let response = HTTPURLResponse(
				url: url,
				statusCode: status,
				httpVersion: "HTTP/1.1",
				headerFields: [
					"Content-Type": type,
					"Cache-Control": "no-cache",
					"Access-Control-Allow-Origin": "*",
				]
			)
		else { return }
		task.didReceive(response)
		task.didReceive(body)
		task.didFinish()
	}
}
