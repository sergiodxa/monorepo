/**
 * The smoke run `DESKTOP_SMOKE=<file.js>` starts: after each page load in the main window it
 * saves a snapshot beside the log and runs the script, and once the script is done it checks
 * the loopback server's refusals over raw connections, then quits with the verdict.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Network
import WebKit

@MainActor
enum Smoke {
	/// The page load the script last ran for, so a failure can tell whether a newer page came.
	private static var latestLoad = 0

	/// How long a failed page waits for the next load before the run fails.
	private static let navigationGrace: TimeInterval = 3

	/// Quits with status 1 when the script has not finished after 60 seconds.
	static func startTimer() {
		guard smokeScript != nil else { return }
		DispatchQueue.main.asyncAfter(deadline: .now() + 60) {
			Log.write("smoke: timed out")
			exit(1)
		}
	}

	static func snapshot(_ webView: WKWebView, load: Int, then next: @escaping () -> Void) {
		guard smokeScript != nil else { return next() }
		webView.takeSnapshot(with: nil) { image, error in
			DispatchQueue.main.async {
				defer { next() }
				guard let tiff = image?.tiffRepresentation,
					let rep = NSBitmapImageRep(data: tiff),
					let png = rep.representation(using: .png, properties: [:])
				else {
					Log.write("snapshot \(load): \(error?.localizedDescription ?? "no image")")
					return
				}
				let file = logDirectory().appendingPathComponent("\(executableName())-page-\(load).png")
				try? png.write(to: file)
				Log.write("snapshot \(load) \(file.path)")
			}
		}
	}

	/// Runs the script for page `load`; `"done"` quits 0 once the loopback checks pass, and
	/// `"fail…"` quits 1. A page that navigates away while the script runs hands over to the
	/// next; the run fails only when no new page loads within a few seconds of the error.
	static func run(_ webView: WKWebView, load: Int) {
		guard let script = smokeScript else { return }
		latestLoad = load
		webView.callAsyncJavaScript(
			"\(script)\n;return await globalThis.__desktopSmoke(load);",
			arguments: ["load": load],
			in: nil,
			in: .page
		) { result in
			DispatchQueue.main.async {
				switch result {
				case .success(let value):
					let said = value as? String ?? ""
					if said == "done" {
						Task { @MainActor in
							let failure = await checkLoopback()
							Log.write("smoke \(load): \(failure.map { "fail: \($0)" } ?? "done")")
							exit(failure == nil ? 0 : 1)
						}
						return
					}
					Log.write("smoke \(load): \(said.isEmpty ? "ok" : said)")
					if said.hasPrefix("fail") { exit(1) }
				case .failure(let error):
					failUnlessReplaced(load: load, error: error)
				}
			}
		}
	}

	/// A script error on a page that is being replaced is the navigation it started, so the
	/// run continues on the next page; with no newer load after the grace period, it fails.
	private static func failUnlessReplaced(load: Int, error: Error) {
		Log.write("smoke \(load): waiting for the next page (\(error.localizedDescription))")
		DispatchQueue.main.asyncAfter(deadline: .now() + navigationGrace) {
			guard latestLoad == load else { return }
			Log.write("smoke \(load) failed: \(error.localizedDescription)")
			exit(1)
		}
	}

	/// Reaches the loopback server the way another process or a rebinding website would, and
	/// answers the first rule it failed to enforce: requests without the session cookie, with a
	/// foreign `Host`, from a cross-site `Origin` or with a spent token are refused; a chunked
	/// body sent after `100 Continue` reaches the router; a kept-alive connection serves twice.
	private static func checkLoopback() async -> String? {
		let loopback = Host.shared.loopback
		guard let port = loopback.port, let entry = loopback.entryURL("/") else { return "the loopback server is not listening" }
		let host = "127.0.0.1:\(port)"
		let target = entry.path + "?" + (entry.query ?? "")
		let signIn = await RawClient.exchange(port, "GET \(target) HTTP/1.1\r\nHost: \(host)\r\nConnection: close\r\n\r\n")
		guard status(signIn) == 303,
			let cookie = signIn.components(separatedBy: "\r\n").first(where: { $0.lowercased().hasPrefix("set-cookie:") })?
				.dropFirst("set-cookie:".count).split(separator: ";").first?.trimmingCharacters(in: .whitespaces)
		else { return "the session exchange answered \(status(signIn))" }
		let refusals: [(String, String)] = [
			("no session cookie", "GET / HTTP/1.1\r\nHost: \(host)\r\n\r\n"),
			("a foreign Host", "GET / HTTP/1.1\r\nHost: localhost:\(port)\r\nCookie: \(cookie)\r\n\r\n"),
			("a cross-site Origin", "POST /copy HTTP/1.1\r\nHost: \(host)\r\nCookie: \(cookie)\r\nOrigin: http://example.com\r\nContent-Length: 0\r\n\r\n"),
			("a spent entry token", "GET \(target) HTTP/1.1\r\nHost: \(host)\r\n\r\n"),
		]
		for (rule, request) in refusals {
			let answer = await RawClient.exchange(port, request)
			guard status(answer) == 403 else { return "a request with \(rule) answered \(status(answer)), not 403" }
			Log.write("smoke: loopback refuses \(rule)")
		}
		let client = RawClient(port: port)
		client.send("POST /__smoke HTTP/1.1\r\nHost: \(host)\r\nCookie: \(cookie)\r\nOrigin: http://\(host)\r\nTransfer-Encoding: chunked\r\nExpect: 100-continue\r\n\r\n")
		let continued = await client.read { $0.contains("\r\n\r\n") }
		guard status(continued) == 100 else { return "a body waiting on 100 Continue got \(status(continued))" }
		client.send("5\r\nhello\r\n0\r\n\r\nGET /__smoke HTTP/1.1\r\nHost: \(host)\r\nCookie: \(cookie)\r\nConnection: close\r\n\r\n")
		let answers = await client.read { _ in false }
		let statuses = answers.components(separatedBy: "HTTP/1.1 ").dropFirst().compactMap { Int($0.prefix(3)) }.filter { $0 != 100 }
		guard statuses.count == 2, statuses.allSatisfy({ ![400, 403, 500].contains($0) }) else {
			return "a chunked body and a second request on one connection answered \(statuses)"
		}
		Log.write("smoke: loopback reads chunked bodies and keeps connections alive (\(statuses))")
		return await checkServerView()
	}

	/// The server view shares the pages' origin: it reads what the page wrote to `localStorage`
	/// under `smoke:shared`, and its own `fetch("/")` comes back through the loopback server to
	/// its router, rendered with this run's note, without waiting on itself.
	private static func checkServerView() async -> String? {
		if usesBunRuntime {
			Log.write("smoke: the Bun runtime has no server view; the shared-storage check is WebKit-only")
			return nil
		}
		guard let serverView = Host.shared.serverView else { return "no server view" }
		let probe = """
			let page = await fetch("/", { cache: "no-store" });
			let text = await page.text();
			let shared = localStorage.getItem("smoke:shared");
			return [location.origin, String(page.status), shared ?? "", String(shared !== null && text.includes(shared))];
			"""
		let answer = await withCheckedContinuation { (done: CheckedContinuation<[String], Never>) in
			serverView.callAsyncJavaScript(probe, arguments: [:], in: nil, in: .page) { result in
				done.resume(returning: (try? result.get()) as? [String] ?? [])
			}
		}
		guard answer.count == 4 else { return "the server view's probe did not answer" }
		guard answer[0] == Host.shared.loopback.origin else { return "the server view runs on \(answer[0]), not the pages' origin" }
		guard answer[1] == "200" else { return "the server view's own fetch(\"/\") answered \(answer[1])" }
		guard !answer[2].isEmpty else { return "the server view cannot read the page's localStorage" }
		guard answer[3] == "true" else { return "the router's render of / lacks the note the page stored" }
		Log.write("smoke: the server view shares the pages' origin and storage, and fetches its own router")
		return nil
	}

	/// The status code on an answer's first line, or 0.
	private static func status(_ answer: String) -> Int {
		Int(answer.dropFirst("HTTP/1.1 ".count).prefix(3)) ?? 0
	}
}

/// A bare TCP client for the smoke run's loopback checks, writing requests byte for byte.
@MainActor
private final class RawClient {
	private let connection: NWConnection
	private var received = Data()

	init(port: UInt16) {
		connection = NWConnection(host: "127.0.0.1", port: NWEndpoint.Port(rawValue: port) ?? .any, using: .tcp)
		connection.start(queue: .main)
	}

	/// Sends `request` on a fresh connection and reads the answer until the server closes it.
	static func exchange(_ port: UInt16, _ request: String) async -> String {
		let client = RawClient(port: port)
		client.send(request)
		return await client.read { _ in false }
	}

	func send(_ text: String) {
		connection.send(content: Data(text.utf8), completion: .idempotent)
	}

	/// The text read so far once `enough` holds for it, the server closes, or 5 seconds pass.
	func read(until enough: @escaping (String) -> Bool) async -> String {
		await withCheckedContinuation { continuation in
			var finished = false
			let finish = {
				guard !finished else { return }
				finished = true
				continuation.resume(returning: String(decoding: self.received, as: UTF8.self))
			}
			func next() {
				connection.receive(minimumIncompleteLength: 1, maximumLength: 65536) { data, _, complete, error in
					MainActor.assumeIsolated {
						if let data { self.received.append(data) }
						if complete || error != nil || enough(String(decoding: self.received, as: UTF8.self)) {
							finish()
						} else {
							next()
						}
					}
				}
			}
			DispatchQueue.main.asyncAfter(deadline: .now() + 5) {
				MainActor.assumeIsolated { finish() }
			}
			next()
		}
	}
}
