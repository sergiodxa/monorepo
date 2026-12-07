/**
 * A page of the app inside the Settings window, as a tab or a form row. The host requests
 * its path from the router; a view tree answer draws as native controls whose forms post back
 * to the router, and any other answer shows in a web view on the app's origin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Combine
import SwiftUI
@preconcurrency import WebKit

/// The media type of a view tree a page route answers.
let viewTreeType = "application/vnd.sdxc.view+json"

/// One page: its path, what the router answered for it, and the values typed into its fields.
@MainActor
final class SettingsPageModel: ObservableObject {
	enum State {
		case loading
		case tree([String: Any])
		case web(String)
		case failed(String)
	}

	@Published private(set) var state: State = .loading
	/// What the fields hold, by name, from the tree's `value`s until the person edits them.
	@Published var values: [String: Any] = [:]
	private var task: Task<Void, Never>?

	init(href: String) { load(href) }

	/// Requests `path` with GET and shows the answer.
	func load(_ path: String) {
		send(path, method: "GET", body: nil)
	}

	/// Posts the fields inside `form`, and the clicked button's `name=value`, to the form's action.
	func submit(_ form: [String: Any], button: [String: Any]?) {
		guard let action = form["action"] as? String else { return }
		var pairs: [(String, String)] = []
		for field in Self.fields(in: form) {
			guard let name = field["name"] as? String else { continue }
			switch field["type"] as? String {
			case "toggle":
				if (values[name] as? Bool) ?? (field["value"] as? Bool) ?? false { pairs.append((name, "on")) }
			default:
				pairs.append((name, (values[name] as? String) ?? (field["value"] as? String) ?? ""))
			}
		}
		if let name = button?["name"] as? String { pairs.append((name, button?["value"] as? String ?? "")) }
		send(action, method: "POST", body: Self.formBody(pairs))
	}

	private func send(_ path: String, method: String, body: Data?) {
		task?.cancel()
		task = Task { [weak self] in
			let answer = await SettingsPageLoader.request(path, method: method, body: body)
			guard let self, !Task.isCancelled else { return }
			switch answer {
			case .tree(let tree):
				self.values = [:]
				self.state = .tree(tree)
			case .other(let finalPath):
				self.state = .web(finalPath)
			case .failed(let message):
				self.state = .failed(message)
			}
		}
	}

	/// The inputs a form posts: every field, toggle and picker inside it, at any depth.
	private static func fields(in node: [String: Any]) -> [[String: Any]] {
		let children = node["children"] as? [[String: Any]] ?? []
		return children.flatMap { child -> [[String: Any]] in
			switch child["type"] as? String {
			case "field", "toggle", "picker": [child]
			default: fields(in: child)
			}
		}
	}

	private static func formBody(_ pairs: [(String, String)]) -> Data {
		var allowed = CharacterSet.alphanumerics
		allowed.insert(charactersIn: "-._*")
		let encode = { (text: String) in
			(text.addingPercentEncoding(withAllowedCharacters: allowed) ?? "").replacingOccurrences(of: "%20", with: "+")
		}
		return Data(pairs.map { "\(encode($0.0))=\(encode($0.1))" }.joined(separator: "&").utf8)
	}
}

/// Sends a page's requests to the router through the loopback server, as the app's own
/// windows would: with the session cookie and the windows' cookies, storing the cookies it
/// answers, and following redirects as GETs.
@MainActor
enum SettingsPageLoader {
	enum Answer {
		case tree([String: Any])
		case other(String)
		case failed(String)
	}

	private static let session: URLSession = {
		let configuration = URLSessionConfiguration.ephemeral
		configuration.httpCookieStorage = nil
		configuration.httpShouldSetCookies = false
		return URLSession(configuration: configuration, delegate: RedirectRefusal(), delegateQueue: nil)
	}()

	static func request(_ path: String, method: String, body: Data?) async -> Answer {
		let loopback = Host.shared.loopback
		var path = path
		var method = method
		var body = body
		for _ in 0..<5 {
			guard path.hasPrefix("/"), let url = URL(string: loopback.origin + path) else {
				return .failed("\(path) is not an app path.")
			}
			var request = URLRequest(url: url)
			request.httpMethod = method
			request.httpBody = body
			request.setValue("\(viewTreeType), text/html;q=0.9", forHTTPHeaderField: "Accept")
			request.setValue(loopback.origin, forHTTPHeaderField: "Origin")
			request.setValue("same-origin", forHTTPHeaderField: "Sec-Fetch-Site")
			request.setValue(await cookieHeader(for: url), forHTTPHeaderField: "Cookie")
			if body != nil { request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type") }
			guard let (data, response) = try? await session.data(for: request), let http = response as? HTTPURLResponse else {
				return .failed("The app did not answer \(path).")
			}
			await store(http, for: url)
			if (300...399).contains(http.statusCode), let location = http.value(forHTTPHeaderField: "Location") {
				path = URL(string: location, relativeTo: url).map { loopback.appPath($0) } ?? location
				method = "GET"
				body = nil
				continue
			}
			if (http.value(forHTTPHeaderField: "Content-Type") ?? "").hasPrefix(viewTreeType) {
				guard let tree = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
					return .failed("\(path) answered a view tree that is not JSON.")
				}
				let check = ViewTreeCheck(images: [], inputs: true)
				if let problem = check.problem(tree, at: "tree") { return .failed(problem.message) }
				return .tree(tree)
			}
			guard (200...299).contains(http.statusCode) else { return .failed("\(path) answered \(http.statusCode).") }
			return .other(path)
		}
		return .failed("\(path) redirected too many times.")
	}

	/// The session cookie and every cookie the app's windows hold for the loopback origin.
	private static func cookieHeader(for url: URL) async -> String {
		let cookies = await WKWebsiteDataStore.default().httpCookieStore.allCookies()
		let pairs = cookies.filter { $0.domain == url.host && $0.name != Loopback.cookieName }.map { "\($0.name)=\($0.value)" }
		return ([Host.shared.loopback.sessionCookie] + pairs).joined(separator: "; ")
	}

	/// Keeps the cookies a response sets where the app's windows read them.
	private static func store(_ response: HTTPURLResponse, for url: URL) async {
		let fields = response.allHeaderFields.reduce(into: [String: String]()) { result, pair in
			if let name = pair.key as? String, let value = pair.value as? String { result[name] = value }
		}
		let store = WKWebsiteDataStore.default().httpCookieStore
		for cookie in HTTPCookie.cookies(withResponseHeaderFields: fields, for: url) {
			await store.setCookie(cookie)
		}
	}
}

/// Hands every redirect back to the loader, which follows it with the cookies it carries.
private final class RedirectRefusal: NSObject, URLSessionTaskDelegate {
	func urlSession(
		_ session: URLSession,
		task: URLSessionTask,
		willPerformHTTPRedirection response: HTTPURLResponse,
		newRequest request: URLRequest
	) async -> URLRequest? {
		nil
	}
}

/// A page as a tab or a row: its view tree, its web page, or why it could not load.
struct SettingsPageView: View {
	let page: SettingsPageSpec
	let isRow: Bool
	@StateObject private var model: SettingsPageModel
	@StateObject private var settings = SettingsModel()
	@State private var webHeight: CGFloat = 44

	init(page: SettingsPageSpec, isRow: Bool) {
		self.page = page
		self.isRow = isRow
		_model = StateObject(wrappedValue: SettingsPageModel(href: page.href))
	}

	var body: some View {
		switch model.state {
		case .loading:
			ProgressView().controlSize(.small).frame(maxWidth: .infinity, minHeight: 44)
		case .failed(let message):
			Text(message).foregroundStyle(.secondary).frame(maxWidth: .infinity, minHeight: 44)
		case .tree(let tree):
			treeView(tree)
		case .web(let path):
			SettingsWebView(path: path, height: $webHeight)
				.frame(height: isRow ? page.height.map { CGFloat($0) } ?? webHeight : nil)
		}
	}

	@ViewBuilder
	private func treeView(_ tree: [String: Any]) -> some View {
		let view = ViewNodeView(node: tree, context: SettingsPageInputs.context(model: model, settings: settings, form: nil))
			.environment(\.openURL, OpenURLAction { url in
				let loopback = Host.shared.loopback
				guard loopback.isAppURL(url) else { return .systemAction }
				model.load(loopback.appPath(url))
				return .handled
			})
		if isRow {
			view.frame(maxWidth: .infinity, alignment: .leading)
		} else {
			ScrollView { view.padding(20).frame(maxWidth: .infinity, alignment: .topLeading) }
		}
	}
}

/// The input nodes a page's tree draws, which widgets never show.
@MainActor
enum SettingsPageInputs {
	/// The tree context of a page: links to app paths, and inputs that post to `form`, the
	/// innermost form around them.
	static func context(model: SettingsPageModel, settings: SettingsModel, form: [String: Any]?) -> ViewTreeContext {
		ViewTreeContext(
			link: { Host.shared.loopback.port == nil ? nil : URL(string: Host.shared.loopback.origin + $0) },
			custom: { node, _ in
				AnyView(SettingsPageInput(node: node, model: model, settings: settings, form: form))
			}
		)
	}
}

/// One input node, bound to the page's field values.
struct SettingsPageInput: View {
	let node: [String: Any]
	@ObservedObject var model: SettingsPageModel
	@ObservedObject var settings: SettingsModel
	let form: [String: Any]?

	private var name: String { node["name"] as? String ?? "" }
	private var label: String { node["label"] as? String ?? "" }

	var body: some View {
		switch node["type"] as? String {
		case "form":
			let inner = SettingsPageInputs.context(model: model, settings: settings, form: node)
			VStack(alignment: .leading, spacing: (node["spacing"] as? NSNumber).map { CGFloat(truncating: $0) } ?? 12) {
				ForEach(Array((node["children"] as? [[String: Any]] ?? []).enumerated()), id: \.offset) { _, child in
					ViewNodeView(node: child, context: inner)
				}
			}
		case "field":
			if node["secure"] as? Bool == true {
				SecureField(label, text: text, prompt: Text(node["placeholder"] as? String ?? ""))
			} else {
				TextField(label, text: text, prompt: Text(node["placeholder"] as? String ?? ""))
			}
		case "toggle":
			Toggle(label, isOn: Binding(
				get: { model.values[name] as? Bool ?? node["value"] as? Bool ?? false },
				set: { model.values[name] = $0 }
			))
		case "picker":
			Picker(label, selection: text) {
				ForEach(node["options"] as? [[String: Any]] ?? [], id: \.description) { option in
					Text(option["label"] as? String ?? "").tag(option["value"] as? String ?? "")
				}
			}
		case "button":
			button
		case "setting":
			if let key = node["key"] as? String, let spec = SettingsStore.spec(key) {
				SettingControl(key: key, spec: spec, model: settings)
			}
		default:
			EmptyView()
		}
	}

	private var text: Binding<String> {
		Binding(
			get: { model.values[name] as? String ?? node["value"] as? String ?? "" },
			set: { model.values[name] = $0 }
		)
	}

	@ViewBuilder
	private var button: some View {
		let role: ButtonRole? = switch node["role"] as? String {
		case "destructive": .destructive
		case "cancel": .cancel
		default: nil
		}
		let control = Button(node["label"] as? String ?? "", role: role, action: press)
		if node["prominent"] as? Bool == true {
			control.buttonStyle(.borderedProminent)
		} else {
			control
		}
	}

	/// Sends the command, else posts the form around the button, else shows its `href`.
	private func press() {
		if let command = node["command"] as? String {
			Host.shared.emit("command", ["command": command, "source": "settings"])
		} else if let form {
			model.submit(form, button: node)
		} else if let href = node["href"] as? String {
			model.load(href)
		}
	}
}

/// A page the router answered with HTML, on the app's origin with the windows' cookies and
/// native modules; links off the app open in the default browser.
struct SettingsWebView: NSViewRepresentable {
	let path: String
	@Binding var height: CGFloat

	func makeCoordinator() -> Coordinator { Coordinator(height: $height) }

	func makeNSView(context: Context) -> WKWebView {
		let view = WKWebView(frame: .zero, configuration: Host.shared.pageConfiguration())
		view.navigationDelegate = context.coordinator
		view.setValue(false, forKey: "drawsBackground")
		if let url = Host.shared.loopback.entryURL(path) { view.load(URLRequest(url: url)) }
		return view
	}

	func updateNSView(_ view: WKWebView, context: Context) {}

	@MainActor
	final class Coordinator: NSObject, WKNavigationDelegate {
		@Binding var height: CGFloat

		init(height: Binding<CGFloat>) { _height = height }

		func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
			guard let url = action.request.url else { return .cancel }
			if Host.shared.loopback.isAppURL(url) || url.scheme == "about" { return .allow }
			NSWorkspace.shared.open(url)
			return .cancel
		}

		/// Sizes a row to the page's content once it loads.
		func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
			webView.evaluateJavaScript("document.documentElement.scrollHeight") { [weak self] value, _ in
				guard let number = value as? NSNumber else { return }
				Task { @MainActor in self?.height = CGFloat(truncating: number) }
			}
		}
	}
}
