/**
 * The widget extension: one static widget per kind the config declares, each showing the
 * latest data the host stored for it, in the built-in layout or the app's own view.
 * `sdxc-desktop build` compiles these files with a generated `Kinds.swift`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import SwiftUI
import WidgetKit

/// One configured widget, as the generated `Kinds.swift` declares it; `style` is the
/// built-in layout's styles as JSON.
struct WidgetKindSpec {
	let kind: String
	let title: String
	let description: String
	let families: [WidgetFamily]
	let style: String
}

extension WidgetKindSpec {
	/// The title in the reader's language, from the extension's `Localizable.strings`, which a
	/// localized app writes for every language it ships; otherwise the title as declared.
	var localizedTitle: String { Bundle.main.localizedString(forKey: title, value: title, table: nil) }

	/// The description in the reader's language, looked up the same way as the title.
	var localizedDescription: String {
		Bundle.main.localizedString(forKey: description, value: description, table: nil)
	}
}

struct WidgetRow: Decodable, Hashable {
	let title: String
	let detail: String?
}

/// The built-in layout's fields from `widgets.set()`; every field is optional.
struct WidgetContent: Decodable {
	var title: String?
	var subtitle: String?
	var value: String?
	var caption: String?
	var rows: [WidgetRow]?
	var href: String?
}

struct WidgetEntry: TimelineEntry {
	let date: Date
	/// The stored JSON, `nil` until the host stores data for the kind.
	let data: Data?
}

/// The file the host writes for `kind`. The path starts at the user's real home, because a
/// sandboxed extension's `NSHomeDirectory()` is its own container; the extension's
/// entitlements grant read access to exactly this folder.
func widgetDataFile(kind: String) -> URL {
	let home = getpwuid(getuid()).flatMap { String(validatingUTF8: $0.pointee.pw_dir) } ?? NSHomeDirectory()
	return URL(fileURLWithPath: home)
		.appendingPathComponent("Library/Application Support", isDirectory: true)
		.appendingPathComponent(widgetHost, isDirectory: true)
		.appendingPathComponent("Widgets", isDirectory: true)
		.appendingPathComponent("\(kind).json")
}

/// Reads the stored data on every timeline request and never schedules one itself: the host
/// asks WidgetKit for a new timeline each time it stores data.
struct WidgetProvider: TimelineProvider {
	let spec: WidgetKindSpec

	func placeholder(in context: Context) -> WidgetEntry {
		WidgetEntry(date: Date(), data: nil)
	}

	func getSnapshot(in context: Context, completion: @escaping (WidgetEntry) -> Void) {
		completion(entry())
	}

	func getTimeline(in context: Context, completion: @escaping (Timeline<WidgetEntry>) -> Void) {
		completion(Timeline(entries: [entry()], policy: .never))
	}

	private func entry() -> WidgetEntry {
		WidgetEntry(date: Date(), data: try? Data(contentsOf: widgetDataFile(kind: spec.kind)))
	}
}

/// The built-in layout: a view tree when the server sent one, else the fields laid out top
/// to bottom and fitted to the family; a widget with no data shows its title and description.
struct WidgetContentView: View {
	@Environment(\.widgetFamily) private var family
	let spec: WidgetKindSpec
	let entry: WidgetEntry

	var body: some View {
		let style = WidgetStyleSpec(json: spec.style)
		let stored = entry.data.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
		Group {
			if let stored, let tree = treeFor(family, in: stored) {
				ViewNodeView(node: tree, context: ViewTreeContext(
					image: { widgetImage($0, in: style.images) },
					link: { family == .systemSmall ? nil : widgetLink($0) }
				))
			} else {
				fields(stored.flatMap { decodeContent($0) } ?? WidgetContent(title: spec.localizedTitle, caption: spec.localizedDescription), style: style)
			}
		}
		.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
		.tint(style.tint)
		.containerBackground(for: .widget) { style.backgroundView }
	}

	private func decodeContent(_ stored: [String: Any]) -> WidgetContent? {
		(try? JSONSerialization.data(withJSONObject: stored)).flatMap {
			try? JSONDecoder().decode(WidgetContent.self, from: $0)
		}
	}

	@ViewBuilder
	private func fields(_ content: WidgetContent, style: WidgetStyleSpec) -> some View {
		Group {
			if family == .systemMedium, content.value != nil, !(content.rows ?? []).isEmpty {
				HStack(alignment: .top, spacing: 12) {
					heading(content, style: style, rows: false)
					rows(content.rows ?? [], limit: 4)
				}
			} else {
				VStack(alignment: .leading, spacing: 4) {
					heading(content, style: style, rows: true)
				}
			}
		}
		.widgetURL(widgetLink(content.href))
	}

	@ViewBuilder
	private func heading(_ content: WidgetContent, style: WidgetStyleSpec, rows includeRows: Bool) -> some View {
		VStack(alignment: .leading, spacing: 4) {
			if content.title != nil || style.symbol != nil {
				HStack(spacing: 4) {
					if let symbol = style.symbol {
						Image(systemName: symbol).foregroundStyle(.tint).widgetAccentable()
					}
					if let title = content.title {
						Text(title).font(.headline).lineLimit(1)
					}
				}
			}
			if let subtitle = content.subtitle {
				Text(subtitle).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
			}
			if let value = content.value {
				Text(value)
					.font(.system(size: family == .systemSmall ? 34 : 44, weight: .semibold, design: .rounded))
					.foregroundStyle(style.tint == nil ? AnyShapeStyle(.primary) : AnyShapeStyle(.tint))
					.widgetAccentable()
					.minimumScaleFactor(0.5)
					.lineLimit(1)
			}
			if let caption = content.caption {
				Text(caption).font(.caption).foregroundStyle(.secondary).lineLimit(2)
			}
			if includeRows {
				rows(content.rows ?? [], limit: rowLimit(hasValue: content.value != nil))
			}
			Spacer(minLength: 0)
		}
		.frame(maxWidth: .infinity, alignment: .leading)
	}

	@ViewBuilder
	private func rows(_ rows: [WidgetRow], limit: Int) -> some View {
		if !rows.isEmpty, limit > 0 {
			VStack(alignment: .leading, spacing: 3) {
				ForEach(Array(rows.prefix(limit).enumerated()), id: \.offset) { _, row in
					HStack(alignment: .firstTextBaseline) {
						Text(row.title).font(.callout).lineLimit(1)
						Spacer(minLength: 4)
						if let detail = row.detail {
							Text(detail).font(.caption).foregroundStyle(.secondary).lineLimit(1)
						}
					}
				}
			}
			.padding(.top, 2)
		}
	}

	/// A large figure leaves room for one row in the small size.
	private func rowLimit(hasValue: Bool) -> Int {
		switch family {
		case .systemSmall: hasValue ? 1 : 3
		case .systemMedium: 3
		default: 8
		}
	}
}

/// `<scheme>://open?path=<href>`, which macOS hands to the host app; `nil` for no path, so
/// a click opens the app where it was.
func widgetLink(_ href: String?) -> URL? {
	guard let href, !href.isEmpty else { return nil }
	var components = URLComponents()
	components.scheme = widgetScheme
	components.host = "open"
	components.queryItems = [URLQueryItem(name: "path", value: href)]
	return components.url
}

/// The configuration every generated widget of the built-in layout returns for its spec.
func widgetConfiguration(_ spec: WidgetKindSpec) -> some WidgetConfiguration {
	StaticConfiguration(kind: spec.kind, provider: WidgetProvider(spec: spec)) { entry in
		WidgetContentView(spec: spec, entry: entry)
	}
	.configurationDisplayName(spec.localizedTitle)
	.description(spec.localizedDescription)
	.supportedFamilies(spec.families)
}
