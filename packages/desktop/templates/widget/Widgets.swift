/**
 * The widget extension: one static widget per kind the config declares, each showing the
 * latest data the host stored for it. `sdxc-desktop build` compiles this file with a
 * generated `Kinds.swift` that lists the kinds and holds the `@main` widget bundle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import SwiftUI
import WidgetKit

/// One configured widget, as the generated `Kinds.swift` declares it.
struct WidgetKindSpec {
	let kind: String
	let title: String
	let description: String
	let families: [WidgetFamily]
}

struct WidgetRow: Decodable, Hashable {
	let title: String
	let detail: String?
}

/// What the server sent through `widgets.set()`; every field is optional.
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
	/// `nil` until the host stores data for the kind.
	let content: WidgetContent?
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
		WidgetEntry(date: Date(), content: WidgetContent(title: spec.title, caption: spec.description))
	}

	func getSnapshot(in context: Context, completion: @escaping (WidgetEntry) -> Void) {
		completion(entry())
	}

	func getTimeline(in context: Context, completion: @escaping (Timeline<WidgetEntry>) -> Void) {
		completion(Timeline(entries: [entry()], policy: .never))
	}

	private func entry() -> WidgetEntry {
		let content = (try? Data(contentsOf: widgetDataFile(kind: spec.kind))).flatMap {
			try? JSONDecoder().decode(WidgetContent.self, from: $0)
		}
		return WidgetEntry(date: Date(), content: content)
	}
}

/// Lays out what it is given, top to bottom, fitting the rows to the family; a widget with
/// no data yet shows its gallery name and description.
struct WidgetContentView: View {
	@Environment(\.widgetFamily) private var family
	let spec: WidgetKindSpec
	let entry: WidgetEntry

	var body: some View {
		let content = entry.content ?? WidgetContent(title: spec.title, caption: spec.description)
		Group {
			if family == .systemMedium, content.value != nil, !(content.rows ?? []).isEmpty {
				HStack(alignment: .top, spacing: 12) {
					heading(content, rows: false)
					rows(content.rows ?? [], limit: 4)
				}
			} else {
				VStack(alignment: .leading, spacing: 4) {
					heading(content, rows: true)
				}
			}
		}
		.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
		.containerBackground(.fill.tertiary, for: .widget)
		.widgetURL(openURL(content.href))
	}

	@ViewBuilder
	private func heading(_ content: WidgetContent, rows includeRows: Bool) -> some View {
		VStack(alignment: .leading, spacing: 4) {
			if let title = content.title {
				Text(title).font(.headline).lineLimit(1)
			}
			if let subtitle = content.subtitle {
				Text(subtitle).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
			}
			if let value = content.value {
				Text(value)
					.font(.system(size: family == .systemSmall ? 34 : 44, weight: .semibold, design: .rounded))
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

	/// `<scheme>://open?path=<href>`, which macOS hands to the host app; `nil` lets a click
	/// open the app where it was.
	private func openURL(_ href: String?) -> URL? {
		guard let href, !href.isEmpty else { return nil }
		var components = URLComponents()
		components.scheme = widgetScheme
		components.host = "open"
		components.queryItems = [URLQueryItem(name: "path", value: href)]
		return components.url
	}
}

/// The configuration every generated widget returns for its spec.
func widgetConfiguration(_ spec: WidgetKindSpec) -> some WidgetConfiguration {
	StaticConfiguration(kind: spec.kind, provider: WidgetProvider(spec: spec)) { entry in
		WidgetContentView(spec: spec, entry: entry)
	}
	.configurationDisplayName(spec.title)
	.description(spec.description)
	.supportedFamilies(spec.families)
}
