/**
 * Widgets drawn by the app's own SwiftUI view: the protocol a view declared with
 * `widgets.view()` adopts, and the configuration that decodes the stored JSON into the
 * view's `Content` on every timeline request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import SwiftUI
import WidgetKit

/// A widget's own view, named after its Swift file. `content` is what `widgets.set()`
/// stored, `nil` before the first set or when the data no longer decodes; the view sets its
/// own `.containerBackground(for: .widget)` and opens app paths with `widgetLink(_:)`.
protocol DesktopWidgetView: View {
	associatedtype Content: Decodable
	init(content: Content?)
}

/// The configuration a generated widget with its own view returns for its spec.
func customWidgetConfiguration<V: DesktopWidgetView>(_ spec: WidgetKindSpec, _ view: V.Type) -> some WidgetConfiguration {
	StaticConfiguration(kind: spec.kind, provider: WidgetProvider(spec: spec)) { entry in
		V(content: entry.data.flatMap { try? JSONDecoder().decode(V.Content.self, from: $0) })
	}
	.configurationDisplayName(spec.localizedTitle)
	.description(spec.localizedDescription)
	.supportedFamilies(spec.families)
}
