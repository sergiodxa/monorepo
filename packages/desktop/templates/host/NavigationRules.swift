/**
 * The config's path rules: where a path opens (`push`, a tab, a sheet, Settings, a window),
 * matched in Swift for links the host follows and handed to every page view as a script that
 * routes clicks and form submissions, honouring each element's `data-mac-open`, before WebKit navigates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation
import WebKit

/// Where a path opens.
enum NavigationTarget: Equatable {
	case push
	case replace
	case sheet(width: Double?, height: Double?)
	case settings
	case window
	case tab(String)

	/// The target `name` spells, as a rule's `open` or `data-mac-open` does, or `nil`.
	init?(_ name: String, width: Double? = nil, height: Double? = nil) {
		switch name {
		case "push": self = .push
		case "replace": self = .replace
		case "sheet": self = .sheet(width: width, height: height)
		case "settings": self = .settings
		case "window": self = .window
		default:
			guard name.hasPrefix("tab:"), name.count > 4 else { return nil }
			self = .tab(String(name.dropFirst(4)))
		}
	}
}

@MainActor
final class NavigationRules {
	/// The app's rules, or `nil` when the config declares no `window.navigation`.
	static let shared: NavigationRules? = appConfig?.window?.navigation.map(NavigationRules.init)

	let spec: NavigationSpec
	private let rules: [(NSRegularExpression, NavigationRuleSpec)]

	init(_ spec: NavigationSpec) {
		self.spec = spec
		rules = spec.paths.compactMap { rule in
			guard let expression = try? NSRegularExpression(pattern: rule.pattern) else {
				Log.write("navigation: cannot read pattern \(rule.pattern)")
				return nil
			}
			return (expression, rule)
		}
	}

	/// Where `path` opens: the first rule whose pattern matches its pathname, else `push`.
	func target(for path: String) -> NavigationTarget {
		let pathname = URLComponents(string: path)?.path ?? path
		let range = NSRange(pathname.startIndex..., in: pathname)
		for (expression, rule) in rules where expression.firstMatch(in: pathname, range: range) != nil {
			return NavigationTarget(rule.open, width: rule.width, height: rule.height) ?? .push
		}
		return .push
	}

	/// The size the rule for `path` gives its sheet.
	func sheetSize(for path: String) -> (width: Double?, height: Double?) {
		if case .sheet(let width, let height) = target(for: path) { return (width, height) }
		return (nil, nil)
	}

	/// The script every page view runs: a click on a same-app link, or a submission of a form
	/// without files, goes to the host when its `data-mac-open` or the rules send it anywhere
	/// but the current view. It listens on `window` in the bubble phase, after the page's own
	/// handlers, and before WebKit starts the navigation that Remix's client navigation intercepts.
	func userScript() -> WKUserScript {
		let rules = spec.paths.map { ["pattern": $0.pattern, "open": $0.open] }
		let json = (try? JSONSerialization.data(withJSONObject: rules)).flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
		let source = """
		(() => {
			const RULES = \(json).map((rule) => ({ pattern: new RegExp(rule.pattern), open: rule.open }));
			const targetFor = (url, element) => {
				const explicit = element.getAttribute("data-mac-open");
				if (explicit) return explicit;
				const rule = RULES.find((rule) => rule.pattern.test(url.pathname));
				return rule ? rule.open : "push";
			};
			const send = (args) => {
				window.webkit.messageHandlers.\(messageHandlerName).postMessage({ module: "navigation", method: "open", args });
			};
			const replace = (url) => {
				if (globalThis.navigation?.navigate) navigation.navigate(url.href, { history: "replace" });
				else location.replace(url.href);
			};
			addEventListener("click", (event) => {
				if (event.defaultPrevented || event.button !== 0) return;
				if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
				const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
				if (!link || link.hasAttribute("download")) return;
				const frame = link.getAttribute("target");
				if (frame && frame !== "_self") return;
				const url = new URL(link.href, location.href);
				if (url.origin !== location.origin) return;
				const open = targetFor(url, link);
				if (open === "push") return;
				event.preventDefault();
				if (open === "replace") return replace(url);
				send({ path: url.pathname + url.search, open });
			});
			addEventListener("submit", (event) => {
				const form = event.target;
				if (event.defaultPrevented || !(form instanceof HTMLFormElement)) return;
				const submitter = event.submitter;
				const action = submitter?.getAttribute("formaction") ?? form.getAttribute("action") ?? location.href;
				const method = (submitter?.getAttribute("formmethod") ?? form.getAttribute("method") ?? "get").toUpperCase();
				const url = new URL(action, location.href);
				if (url.origin !== location.origin) return;
				const open = targetFor(url, form);
				if (open === "push") return;
				const data = new FormData(form, submitter);
				if ([...data.values()].some((value) => typeof value !== "string")) return;
				const body = new URLSearchParams(data).toString();
				if (method === "GET") url.search = body;
				if (open === "replace") {
					if (method !== "GET") return;
					event.preventDefault();
					return replace(url);
				}
				event.preventDefault();
				send(method === "GET" ? { path: url.pathname + url.search, open } : { path: url.pathname + url.search, open, method, body });
			});
		})();
		"""
		return WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
	}
}
