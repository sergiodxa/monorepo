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
	/// navigates away while the script runs, such as a redirect page, hands over to the next.
	static func run(_ webView: WKWebView, load: Int) {
		guard let script = smokeScript else { return }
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
				case .failure(let error) where webView.isLoading:
					Log.write("smoke \(load): left for the next page (\(error.localizedDescription))")
				case .failure(let error):
					Log.write("smoke \(load) failed: \(error.localizedDescription)")
					exit(1)
				}
			}
		}
	}
}
