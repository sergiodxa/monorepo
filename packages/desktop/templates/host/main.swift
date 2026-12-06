/**
 * The entry point `sdxc-desktop build` compiles with every other file in this folder.
 * A hidden WKWebView runs the app's server bundle; the visible one browses `app://local/`
 * and this process forwards each request between them. Nothing listens on a TCP port.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

MainActor.assumeIsolated {
	/// Retains the delegate for the life of the process. `NSApplication` holds it weakly.
	let delegate = AppDelegate()
	let application = NSApplication.shared
	application.setActivationPolicy(.regular)
	application.delegate = delegate
	withExtendedLifetime(delegate) { application.run() }
}
