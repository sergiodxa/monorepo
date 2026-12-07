/**
 * The host's own text in the reader's language. A localized build writes a `DesktopHost`
 * table into every language's `.lproj`, keyed by the English source, so the standard menus,
 * alerts and window titles follow the system language the way the app's labels do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

/// `source` in the language macOS picked for the bundle, with each `%@` filled from
/// `arguments`. An app built without languages shows the English source.
func hostText(_ source: String, _ arguments: CVarArg...) -> String {
	let text = Bundle.main.localizedString(forKey: source, value: source, table: "DesktopHost")
	return arguments.isEmpty ? text : String(format: text, arguments: arguments)
}
