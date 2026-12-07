/**
 * A window's native sections for `window.navigation`: a source list or toolbar tabs, one web
 * view per tab loaded the first time it is selected, Back and Forward in the toolbar, badges,
 * and idle background tabs unloaded to their saved history until they are selected again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import WebKit

@MainActor
final class NavigationShell: NSObject, NSToolbarDelegate {
	/// One tab: its web view while loaded, else the path and history it reloads with.
	final class Slot {
		let spec: NavigationTabSpec
		var view: PageView?
		/// The history `WKWebView.interactionState` saved when the view was freed.
		var state: Data?
		/// The origin `state` was saved on; a launch on another port cannot reuse it.
		var origin: String?
		var path: String
		var lastActive = Date()

		init(spec: NavigationTabSpec) {
			self.spec = spec
			path = spec.href
		}
	}

	/// Badges by tab key, shared by every window's shell.
	private static var badges: [String: String] = [:]
	private static var memoryPressure: DispatchSourceMemoryPressure?
	private static let badgesChanged = Notification.Name("desktop.navigation.badges")
	private static let backItem = NSToolbarItem.Identifier("desktop.back")
	private static let forwardItem = NSToolbarItem.Identifier("desktop.forward")
	private static let tabsItem = NSToolbarItem.Identifier("desktop.tabs")

	private unowned let page: PageWindow
	let spec: NavigationSpec
	private(set) var slots: [Slot]
	private(set) var selectedIndex = 0
	/// The view the selected tab's page fills; the main window's also holds the hidden server view.
	let contentHost: NSView
	private let material: NSVisualEffectView.Material?
	private var sidebar: NavigationSidebar?
	private var segmented: NSSegmentedControl?
	private var toolbarItems: [NSToolbarItem.Identifier: NSToolbarItem] = [:]
	private var unloadTimer: Timer?
	private var badgeObserver: NSObjectProtocol?

	init(page: PageWindow, spec: NavigationSpec, size: NSSize, material: NSVisualEffectView.Material?) {
		self.page = page
		self.spec = spec
		self.material = material
		slots = spec.tabs.map(Slot.init)
		contentHost = NSView(frame: NSRect(origin: .zero, size: size))
		super.init()
		contentHost.autoresizingMask = [.width, .height]
		let window = page.window
		if spec.style == "tabs" {
			window.contentView = contentHost
		} else {
			let split = NSSplitViewController()
			let sidebar = NavigationSidebar(shell: self)
			self.sidebar = sidebar
			let side = NSSplitViewItem(sidebarWithViewController: sidebar)
			side.minimumThickness = 160
			side.maximumThickness = 320
			split.addSplitViewItem(side)
			let content = NSViewController()
			content.view = contentHost
			split.addSplitViewItem(NSSplitViewItem(viewController: content))
			split.view.frame = NSRect(origin: .zero, size: size)
			window.contentViewController = split
		}
		let toolbar = NSToolbar(identifier: "\(appName).navigation.\(spec.style)")
		toolbar.delegate = self
		toolbar.displayMode = .iconOnly
		toolbar.allowsUserCustomization = false
		if spec.style == "tabs" { toolbar.centeredItemIdentifiers = [Self.tabsItem] }
		window.toolbar = toolbar
		window.toolbarStyle = .unified
		if spec.unloadAfter > 0 {
			let interval = max(5, min(60, spec.unloadAfter / 2000))
			unloadTimer = Timer.scheduledTimer(withTimeInterval: interval, repeats: true) { [weak self] _ in
				MainActor.assumeIsolated { self?.unloadIdle(force: false) }
			}
		}
		badgeObserver = NotificationCenter.default.addObserver(forName: Self.badgesChanged, object: nil, queue: .main) { [weak self] _ in
			MainActor.assumeIsolated { self?.showBadges() }
		}
		Self.watchMemoryPressure()
	}

	/// The selected tab's view, which is always loaded.
	var selectedView: PageView { slots[selectedIndex].view! }

	/// The tabs whose web views are loaded.
	var loadedViews: [PageView] { slots.compactMap(\.view) }

	/// Opens the window's first tab: the saved tabs when `restoring` holds them, else the tab
	/// whose `href` is `path`, else the tab a `tab:` rule sends `path` to, else the first tab on
	/// `path`; the app's root `/` opens the first tab on its own `href`.
	func open(path: String, restoring: [String: Any]?) {
		if let restoring, restore(restoring) { return }
		if let index = slots.firstIndex(where: { $0.spec.href == path }) {
			return select(index)
		}
		var index = 0
		var ruled = false
		if case .tab(let key) = NavigationRules.shared?.target(for: path),
			let match = slots.firstIndex(where: { $0.spec.key == key })
		{
			index = match
			ruled = true
		}
		if path == "/", !ruled { return select(0) }
		slots[index].path = path
		select(index)
	}

	/// Shows tab `key` on `path`: a tab loading for the first time opens on it, a loaded one
	/// navigates there unless it already shows it. Answers `false` for an unknown key.
	@discardableResult
	func open(_ key: String, path: String, replace: Bool = false, form: FormSubmission? = nil) -> Bool {
		guard let index = slots.firstIndex(where: { $0.spec.key == key }) else { return false }
		let slot = slots[index]
		if slot.view == nil, form == nil {
			slot.path = path
			slot.state = nil
			select(index)
			return true
		}
		select(index)
		if form != nil || path != selectedView.currentPath {
			selectedView.navigate(path, replace: replace, form: form)
		}
		return true
	}

	/// Shows tab `key`; answers `false` for an unknown key.
	@discardableResult
	func select(key: String) -> Bool {
		guard let index = slots.firstIndex(where: { $0.spec.key == key }) else { return false }
		select(index)
		return true
	}

	/// Shows tab `index`, loading its view first when it has none, and reports `select`.
	func select(_ index: Int, emit: Bool = true) {
		guard slots.indices.contains(index) else { return }
		let slot = slots[index]
		let view = slot.view ?? load(slot)
		let previous = slots[selectedIndex]
		previous.lastActive = Date()
		if previous !== slot { previous.view?.container.removeFromSuperview() }
		selectedIndex = index
		slot.lastActive = Date()
		if view.container.superview !== contentHost {
			view.container.frame = contentHost.bounds
			contentHost.addSubview(view.container, positioned: .above, relativeTo: nil)
		}
		sidebar?.showSelection(index)
		segmented?.selectedSegment = index
		page.updateTitle()
		updateHistoryButtons()
		page.window.makeFirstResponder(view.webView)
		if emit { page.emitNavigation("select", view: view) }
	}

	/// Builds the view of `slot`, on its saved history when it was unloaded, else on its path.
	private func load(_ slot: Slot) -> PageView {
		let view = PageView(role: .tab(slot.spec.key), owner: page, window: page.window, path: slot.path, material: material)
		slot.view = view
		if let state = slot.state {
			view.restore(state, origin: slot.origin, fallback: slot.path)
		} else {
			view.load(path: slot.path)
		}
		slot.state = nil
		slot.origin = nil
		return view
	}

	/// The tab of `view` remembers where it is, for `tabs()` and for unloading.
	func viewVisited(_ view: PageView) {
		guard let slot = slots.first(where: { $0.view === view }) else { return }
		slot.path = view.currentPath
		slot.lastActive = Date()
	}

	/// The tab `view` belongs to, if it is one of this window's tabs.
	func slot(of view: PageView) -> Slot? {
		slots.first { $0.view === view }
	}

	/// What `navigation.tab()` reports about `slot`.
	func info(_ slot: Slot) -> [String: Any] {
		let view = slot.view
		return [
			"window": page.id,
			"key": slot.spec.key,
			"path": view?.currentPath ?? slot.path,
			"title": view?.title ?? slot.spec.label,
			"canGoBack": view?.webView.canGoBack ?? false,
			"canGoForward": view?.webView.canGoForward ?? false,
			"loaded": view != nil,
		]
	}

	/// Frees every background tab idle for `unloadAfter`, or every background tab when `force`.
	func unloadIdle(force: Bool) {
		let now = Date()
		for (index, slot) in slots.enumerated() where index != selectedIndex && slot.view != nil {
			let idle = now.timeIntervalSince(slot.lastActive) * 1000
			if force || (spec.unloadAfter > 0 && idle >= spec.unloadAfter) { unload(slot) }
		}
	}

	/// Saves the tab's history and path, frees its web view and reports `unload`.
	private func unload(_ slot: Slot) {
		guard let view = slot.view else { return }
		slot.path = view.currentPath
		slot.state = view.webView.interactionState as? Data
		slot.origin = Host.shared.loopback.origin
		slot.view = nil
		view.close()
		Log.write("navigation: unloaded \(slot.spec.key)")
		Host.shared.emit(
			"navigation",
			["state": "unload", "window": page.id, "tab": slot.spec.key, "path": slot.path]
		)
	}

	/// Each tab's path and history, and the selected tab, for window restoration.
	func savedState() -> [String: Any] {
		var tabs: [String: Any] = [:]
		for slot in slots {
			var entry: [String: Any] = ["path": slot.view?.currentPath ?? slot.path]
			let state = (slot.view?.webView.interactionState as? Data) ?? slot.state
			if let state {
				entry["state"] = state.base64EncodedString()
				entry["origin"] = slot.view == nil ? (slot.origin ?? "") : Host.shared.loopback.origin
			}
			tabs[slot.spec.key] = entry
		}
		return ["selected": slots[selectedIndex].spec.key, "tabs": tabs]
	}

	/// Puts back what {@link savedState} saved; answers `false` when it names no known tab.
	private func restore(_ saved: [String: Any]) -> Bool {
		guard let tabs = saved["tabs"] as? [String: [String: Any]] else { return false }
		for slot in slots {
			guard let entry = tabs[slot.spec.key] else { continue }
			if let path = entry["path"] as? String, path.hasPrefix("/") { slot.path = path }
			slot.state = (entry["state"] as? String).flatMap { Data(base64Encoded: $0) }
			slot.origin = entry["origin"] as? String
		}
		let key = saved["selected"] as? String
		select(slots.firstIndex { $0.spec.key == key } ?? 0, emit: false)
		return true
	}

	/// Frees every tab's view when the window closes.
	func close() {
		unloadTimer?.invalidate()
		unloadTimer = nil
		if let badgeObserver { NotificationCenter.default.removeObserver(badgeObserver) }
		slots.forEach { slot in
			slot.view?.close()
			slot.view = nil
		}
	}

	/// The badge on tab `key` in every window, or none for `nil`.
	static func setBadge(_ key: String, _ value: String?) {
		badges[key] = value
		NotificationCenter.default.post(name: badgesChanged, object: nil)
	}

	/// The badge on tab `key`, if any.
	static func badge(_ key: String) -> String? { badges[key] }

	/// Frees every background tab in every window when macOS reports memory pressure.
	private static func watchMemoryPressure() {
		guard memoryPressure == nil else { return }
		let source = DispatchSource.makeMemoryPressureSource(eventMask: [.warning, .critical], queue: .main)
		source.setEventHandler {
			MainActor.assumeIsolated {
				Log.write("navigation: memory pressure, unloading background tabs")
				Host.shared.windows.forEach { $0.shell?.unloadIdle(force: true) }
			}
		}
		source.resume()
		memoryPressure = source
	}

	private func showBadges() {
		sidebar?.reload()
		guard let segmented else { return }
		for (index, slot) in slots.enumerated() {
			segmented.setLabel(Self.label(slot.spec), forSegment: index)
		}
	}

	/// A toolbar tab's text: its label, and its badge in parentheses.
	private static func label(_ spec: NavigationTabSpec) -> String {
		guard let badge = badges[spec.key] else { return spec.label }
		return "\(spec.label) (\(badge))"
	}

	/// Back and Forward follow the selected tab's history.
	func updateHistoryButtons() {
		let webView = selectedView.webView
		toolbarItems[Self.backItem]?.isEnabled = webView.canGoBack
		toolbarItems[Self.forwardItem]?.isEnabled = webView.canGoForward
	}

	@objc private func goBack(_ sender: Any?) { selectedView.webView.goBack() }
	@objc private func goForward(_ sender: Any?) { selectedView.webView.goForward() }

	@objc private func segmentChanged(_ sender: NSSegmentedControl) {
		select(sender.selectedSegment)
	}

	func toolbarDefaultItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
		if spec.style == "tabs" {
			return [Self.backItem, Self.forwardItem, .flexibleSpace, Self.tabsItem, .flexibleSpace]
		}
		return [.toggleSidebar, .sidebarTrackingSeparator, Self.backItem, Self.forwardItem, .flexibleSpace]
	}

	func toolbarAllowedItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
		toolbarDefaultItemIdentifiers(toolbar)
	}

	func toolbar(
		_ toolbar: NSToolbar,
		itemForItemIdentifier identifier: NSToolbarItem.Identifier,
		willBeInsertedIntoToolbar flag: Bool
	) -> NSToolbarItem? {
		let item = NSToolbarItem(itemIdentifier: identifier)
		switch identifier {
		case Self.backItem, Self.forwardItem:
			let back = identifier == Self.backItem
			item.label = back ? "Back" : "Forward"
			item.image = NSImage(systemSymbolName: back ? "chevron.left" : "chevron.right", accessibilityDescription: item.label)
			item.target = self
			item.action = back ? #selector(goBack(_:)) : #selector(goForward(_:))
			item.isNavigational = true
			item.autovalidates = false
			item.isEnabled = false
		case Self.tabsItem:
			let control = NSSegmentedControl()
			control.segmentCount = slots.count
			control.trackingMode = .selectOne
			for (index, slot) in slots.enumerated() {
				control.setLabel(Self.label(slot.spec), forSegment: index)
				control.setImage(NSImage(systemSymbolName: slot.spec.symbol, accessibilityDescription: slot.spec.label), forSegment: index)
				control.setImageScaling(.scaleProportionallyDown, forSegment: index)
			}
			control.selectedSegment = selectedIndex
			control.target = self
			control.action = #selector(segmentChanged(_:))
			segmented = control
			item.view = control
			item.label = "Sections"
		default:
			return nil
		}
		toolbarItems[identifier] = item
		return item
	}
}

/// The source list of a sidebar shell: one row per tab with its symbol, label and badge.
@MainActor
final class NavigationSidebar: NSViewController, NSTableViewDataSource, NSTableViewDelegate {
	private unowned let shell: NavigationShell
	private let table = NSTableView()
	/// Set while the shell moves the selection, so the table does not select back.
	private var showing = false

	init(shell: NavigationShell) {
		self.shell = shell
		super.init(nibName: nil, bundle: nil)
	}

	@available(*, unavailable)
	required init?(coder: NSCoder) { nil }

	override func loadView() {
		let column = NSTableColumn(identifier: NSUserInterfaceItemIdentifier("tab"))
		table.addTableColumn(column)
		table.headerView = nil
		table.style = .sourceList
		table.rowHeight = 28
		table.dataSource = self
		table.delegate = self
		let scroll = NSScrollView()
		scroll.documentView = table
		scroll.hasVerticalScroller = true
		scroll.drawsBackground = false
		view = scroll
		table.reloadData()
		showSelection(shell.selectedIndex)
	}

	/// Selects row `index` without reporting it back to the shell.
	func showSelection(_ index: Int) {
		guard isViewLoaded, table.selectedRow != index else { return }
		showing = true
		table.selectRowIndexes(IndexSet(integer: index), byExtendingSelection: false)
		showing = false
	}

	/// Redraws the rows, badges included, keeping the selection.
	func reload() {
		guard isViewLoaded else { return }
		showing = true
		table.reloadData()
		table.selectRowIndexes(IndexSet(integer: shell.selectedIndex), byExtendingSelection: false)
		showing = false
	}

	func numberOfRows(in tableView: NSTableView) -> Int { shell.slots.count }

	func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
		let spec = shell.slots[row].spec
		let cell = NSTableCellView()
		let image = NSImageView(image: NSImage(systemSymbolName: spec.symbol, accessibilityDescription: spec.label) ?? NSImage())
		let label = NSTextField(labelWithString: spec.label)
		let badge = NSTextField(labelWithString: NavigationShell.badge(spec.key) ?? "")
		badge.textColor = .secondaryLabelColor
		badge.font = .systemFont(ofSize: NSFont.smallSystemFontSize)
		badge.alignment = .right
		for subview in [image, label, badge] {
			subview.translatesAutoresizingMaskIntoConstraints = false
			cell.addSubview(subview)
		}
		cell.imageView = image
		cell.textField = label
		NSLayoutConstraint.activate([
			image.leadingAnchor.constraint(equalTo: cell.leadingAnchor, constant: 4),
			image.centerYAnchor.constraint(equalTo: cell.centerYAnchor),
			image.widthAnchor.constraint(equalToConstant: 18),
			label.leadingAnchor.constraint(equalTo: image.trailingAnchor, constant: 6),
			label.centerYAnchor.constraint(equalTo: cell.centerYAnchor),
			badge.leadingAnchor.constraint(greaterThanOrEqualTo: label.trailingAnchor, constant: 6),
			badge.trailingAnchor.constraint(equalTo: cell.trailingAnchor, constant: -6),
			badge.centerYAnchor.constraint(equalTo: cell.centerYAnchor),
		])
		return cell
	}

	func tableViewSelectionDidChange(_ notification: Notification) {
		guard !showing, table.selectedRow >= 0 else { return }
		shell.select(table.selectedRow)
	}
}
