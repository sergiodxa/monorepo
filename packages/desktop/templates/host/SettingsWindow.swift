/**
 * The native Settings window: one grouped form of the config's settings, or a toolbar of
 * tabs, each a form or one of the app's pages, that resizes the window to fit and returns to
 * the tab last shown. Controls write through `SettingsStore`, so a change from the server shows at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import Combine
import SwiftUI

@MainActor
enum SettingsWindow {
	private static var window: NSWindow?
	private static var tabs: SettingsTabsController?
	/// The user defaults key of the tab last shown.
	private static let lastTabKey = "desktop.settings.tab"
	/// The width every pane lays out in.
	static let width: CGFloat = 480

	/// Brings the Settings window forward on `tab`, or on the tab last shown, creating the window
	/// the first time.
	static func show(tab: String? = nil) {
		let window = self.window ?? make()
		if let tabs, let name = tab ?? UserDefaults.standard.string(forKey: lastTabKey) {
			tabs.select(name)
		}
		window.makeKeyAndOrderFront(nil)
		NSApp.activate()
	}

	/// Brings the Settings window forward on the page tab whose `href` is `href`'s pathname, else
	/// on the tab last shown; a path rule sends a link here with `open: "settings"`.
	static func show(href: String) {
		let pathname = URLComponents(string: href)?.path ?? href
		guard case .tabs(let items) = SettingsLayout.current else { return show() }
		let match = items.first { item in
			if case .page(let page) = item.content { return page.href == pathname || page.href == href }
			return false
		}
		show(tab: match?.name)
	}

	private static func make() -> NSWindow {
		let controller: NSViewController
		switch SettingsLayout.current {
		case .pane(let rows):
			let hosting = NSHostingController(rootView: SettingsForm(rows: rows, model: SettingsModel()))
			hosting.sizingOptions = .preferredContentSize
			controller = hosting
		case .tabs(let items):
			let tabs = SettingsTabsController(items, onSelect: { name in
				UserDefaults.standard.set(name, forKey: lastTabKey)
			})
			self.tabs = tabs
			controller = tabs
		}
		let window = NSWindow(contentViewController: controller)
		window.title = hostText("%@ Settings", appConfig?.name ?? appName)
		window.styleMask = [.titled, .closable]
		window.isReleasedWhenClosed = false
		window.center()
		window.setFrameAutosaveName("\(appName) Settings")
		self.window = window
		tabs?.fitWindow(animate: false)
		Log.write("settings window opened")
		return window
	}
}

/// The toolbar of tabs: each one's label and SF Symbol, the window titled after the tab
/// shown and sized to its content, keeping its top edge in place.
@MainActor
final class SettingsTabsController: NSTabViewController {
	private let names: [String]
	private let onSelect: (String) -> Void

	init(_ tabs: [SettingsTab], onSelect: @escaping (String) -> Void) {
		names = tabs.map(\.name)
		self.onSelect = onSelect
		super.init(nibName: nil, bundle: nil)
		tabStyle = .toolbar
		let model = SettingsModel()
		for tab in tabs {
			let item = NSTabViewItem(viewController: Self.controller(tab.content, model: model))
			item.label = tab.label
			item.image = tab.symbol.flatMap { NSImage(systemSymbolName: $0, accessibilityDescription: tab.label) }
			item.identifier = tab.name
			addTabViewItem(item)
		}
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { nil }

	private static func controller(_ content: SettingsTab.Content, model: SettingsModel) -> NSViewController {
		let hosting: NSHostingController<AnyView>
		switch content {
		case .form(let rows):
			hosting = NSHostingController(rootView: AnyView(SettingsForm(rows: rows, model: model)))
		case .page(let page):
			hosting = NSHostingController(rootView: AnyView(
				SettingsPageView(page: page, isRow: false)
					.frame(width: SettingsWindow.width, height: page.height.map { CGFloat($0) } ?? 400)
			))
		}
		hosting.sizingOptions = .preferredContentSize
		return hosting
	}

	/// Shows the tab named `name`; an unknown name keeps the tab shown.
	func select(_ name: String) {
		guard let index = names.firstIndex(of: name) else { return }
		selectedTabViewItemIndex = index
	}

	override func tabView(_ tabView: NSTabView, didSelect item: NSTabViewItem?) {
		super.tabView(tabView, didSelect: item)
		if let name = item?.identifier as? String { onSelect(name) }
		fitWindow(animate: true)
	}

	/// Titles the window after the tab shown and resizes it to that tab's content.
	func fitWindow(animate: Bool) {
		guard let window = view.window, let item = tabView.selectedTabViewItem, let content = item.viewController?.view else { return }
		window.title = item.label
		let size = content.fittingSize
		guard size.height > 0 else { return }
		let frame = window.frameRect(forContentRect: NSRect(origin: .zero, size: NSSize(width: SettingsWindow.width, height: size.height)))
		let top = window.frame.maxY
		window.setFrame(NSRect(x: window.frame.minX, y: top - frame.height, width: frame.width, height: frame.height), display: true, animate: animate)
	}
}

/// Redraws the forms whenever a setting changes, wherever the change came from.
@MainActor
final class SettingsModel: ObservableObject {
	private var subscription: AnyCancellable?

	init() {
		subscription = SettingsStore.changed.sink { [weak self] _ in self?.objectWillChange.send() }
	}

	func bool(_ key: String) -> Binding<Bool> {
		Binding(
			get: { SettingsStore.value(key) as? Bool ?? false },
			set: { SettingsStore.set(key, $0) }
		)
	}

	func string(_ key: String) -> Binding<String> {
		Binding(
			get: { SettingsStore.value(key) as? String ?? "" },
			set: { SettingsStore.set(key, $0) }
		)
	}

	func number(_ key: String) -> Double { SettingsStore.value(key) as? Double ?? 0 }

	/// Stores a number kept inside the setting's range and on its step.
	func setNumber(_ key: String, _ spec: SettingSpec, _ value: Double) {
		var fitted = value
		if let step = spec.step, step > 0 {
			let base = spec.min ?? 0
			fitted = base + ((fitted - base) / step).rounded() * step
		}
		if let min = spec.min { fitted = Swift.max(min, fitted) }
		if let max = spec.max { fitted = Swift.min(max, fitted) }
		SettingsStore.set(key, fitted)
	}
}

/// A grouped form of rows: controls, sections with their label as header, and page rows.
struct SettingsForm: View {
	let rows: [SettingsRow]
	@ObservedObject var model: SettingsModel

	var body: some View {
		Form {
			ForEach(Array(rows.enumerated()), id: \.offset) { _, row in
				switch row {
				case .section(let label, let rows):
					Section(label) {
						ForEach(Array(rows.enumerated()), id: \.offset) { _, row in SettingsRowView(row: row, model: model) }
					}
				default:
					SettingsRowView(row: row, model: model)
				}
			}
		}
		.formStyle(.grouped)
		.frame(width: SettingsWindow.width)
		.fixedSize(horizontal: false, vertical: true)
	}
}

/// One row outside a section header: a control or a page.
struct SettingsRowView: View {
	let row: SettingsRow
	@ObservedObject var model: SettingsModel

	var body: some View {
		switch row {
		case .setting(let key, let spec): SettingControl(key: key, spec: spec, model: model)
		case .page(let page): SettingsPageView(page: page, isRow: true)
		case .section: EmptyView()
		}
	}
}

/// The control of one declared setting, also drawn by a page's `setting` node.
struct SettingControl: View {
	let key: String
	let spec: SettingSpec
	@ObservedObject var model: SettingsModel

	var body: some View {
		switch spec.type {
		case "toggle":
			Toggle(isOn: model.bool(key)) { SettingLabel(spec: spec) }
		case "select":
			Picker(selection: model.string(key)) {
				ForEach(spec.options ?? [], id: \.value) { option in
					Text(option.label).tag(option.value)
				}
			} label: {
				SettingLabel(spec: spec)
			}
		case "number":
			NumberControl(key: key, spec: spec, model: model)
		default:
			TextControl(key: key, spec: spec, model: model)
		}
	}
}

/// A setting's label with its description under it.
struct SettingLabel: View {
	let spec: SettingSpec

	var body: some View {
		VStack(alignment: .leading, spacing: 2) {
			Text(spec.label)
			if let description = spec.description {
				Text(description).font(.callout).foregroundStyle(.secondary)
			}
		}
	}
}

/// A text field that stores its text on Return or when it loses focus, so one edit sends
/// one `setting` event rather than one per keystroke.
struct TextControl: View {
	let key: String
	let spec: SettingSpec
	@ObservedObject var model: SettingsModel
	@State private var draft: String?
	@FocusState private var focused: Bool

	var body: some View {
		TextField(text: Binding(
			get: { draft ?? model.string(key).wrappedValue },
			set: { draft = $0 }
		), prompt: Text(spec.placeholder ?? "")) {
			SettingLabel(spec: spec)
		}
		.focused($focused)
		.onSubmit(commit)
		.onChange(of: focused) { _, isFocused in if !isFocused { commit() } }
	}

	private func commit() {
		guard let draft else { return }
		SettingsStore.set(key, draft)
		self.draft = nil
	}
}

/// A slider when the setting has both a minimum and a maximum, storing its value when the
/// drag ends; else a field with a stepper.
struct NumberControl: View {
	let key: String
	let spec: SettingSpec
	@ObservedObject var model: SettingsModel
	@State private var dragging: Double?

	var body: some View {
		LabeledContent {
			if let min = spec.min, let max = spec.max, min < max {
				HStack {
					slider(min...max)
					Text(dragging ?? model.number(key), format: .number.precision(.fractionLength(0...2)))
						.monospacedDigit()
						.frame(minWidth: 36, alignment: .trailing)
				}
			} else {
				HStack {
					TextField("", value: Binding(
						get: { model.number(key) },
						set: { model.setNumber(key, spec, $0) }
					), format: .number)
						.multilineTextAlignment(.trailing)
						.frame(width: 80)
					Stepper("", value: Binding(
						get: { model.number(key) },
						set: { model.setNumber(key, spec, $0) }
					), step: spec.step ?? 1).labelsHidden()
				}
			}
		} label: {
			SettingLabel(spec: spec)
		}
	}

	@ViewBuilder
	private func slider(_ range: ClosedRange<Double>) -> some View {
		let value = Binding(get: { dragging ?? model.number(key) }, set: { dragging = $0 })
		let ended = { (editing: Bool) in
			guard !editing, let dragging else { return }
			model.setNumber(key, spec, dragging)
			self.dragging = nil
		}
		if let step = spec.step {
			Slider(value: value, in: range, step: step, onEditingChanged: ended)
		} else {
			Slider(value: value, in: range, onEditingChanged: ended)
		}
	}
}
