/**
 * The smoke run `DESKTOP_SMOKE=<file.js>` starts: after each page load in the main
 * window it saves a snapshot beside the log and runs the script, quitting with its
 * verdict, so an end-to-end check needs no screen-recording permission.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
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

	/// Runs the script for page `load`; `"done"` quits 0 and `"fail…"` quits 1. A page that
	/// navigates away while the script runs, such as a redirect page, hands over to the next;
	/// the run fails only when no new page loads within a few seconds of the error.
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
					Log.write("smoke \(load): \(said.isEmpty ? "ok" : said)")
					if said == "done" { exit(0) }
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
}
