/**
 * Picks the view tree `widgets.set()` stored for the size being drawn; the shared view tree
 * renderer draws it. The host checks a tree when it is set, so a node of an unknown type
 * draws nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import SwiftUI
import WidgetKit

/// The families from smallest to largest, by the names a per-size tree uses.
private let familyOrder: [(WidgetFamily, String)] = [
	(.systemSmall, "small"),
	(.systemMedium, "medium"),
	(.systemLarge, "large"),
]

/// The tree `stored` holds for `family`: one tree for every size, or the size's own, else the
/// nearest smaller size's, else the nearest larger's; `nil` when `stored` holds fields.
func treeFor(_ family: WidgetFamily, in stored: [String: Any]) -> [String: Any]? {
	if stored["type"] is String { return stored }
	let trees = familyOrder.map { (family: $0.0, tree: stored[$0.1] as? [String: Any]) }
	guard trees.contains(where: { $0.tree != nil }) else { return nil }
	let index = trees.firstIndex { $0.family == family } ?? 0
	if let own = trees[index].tree { return own }
	if let smaller = trees[..<index].reversed().first(where: { $0.tree != nil })?.tree { return smaller }
	return trees[(index + 1)...].first { $0.tree != nil }?.tree
}
