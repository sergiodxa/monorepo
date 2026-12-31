/**
 * A bordered, tinted panel that groups a set of interactive controls —
 * buttons, toggles, menus — along a single axis. The host renders as a
 * `toolbar` landmark and lays its children out as a row by default,
 * switching to a column when its orientation flips to vertical.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { attrs } from "@remix-run/component";
import { bg, border } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix } from "@sdxc/u/general";
import { flexCol, flexWrap, hstack, items } from "@sdxc/u/layout";
import { is, pb, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";

/**
 * `role="toolbar"` applied through {@link attrs} unless a consumer supplies
 * its own `role`, announcing the host as a toolbar landmark for the controls
 * grouped inside it.
 */
const DEFAULT_ROLE = "toolbar";

/**
 * Default {@link Toolbar.Props} orientation, applied through {@link attrs}
 * unless a consumer sets `aria-orientation` directly, so one attribute flips
 * both the accessibility contract and the CSS layout variant.
 */
const DEFAULT_ORIENTATION: Toolbar.Orientation = "horizontal";

/**
 * Prop types for {@link Toolbar}.
 */
export namespace Toolbar {
	/**
	 * Axis the toolbar's controls lay out along: a single row, or a single
	 * column.
	 */
	export type Orientation = "horizontal" | "vertical";

	/**
	 * Every native `<div>` attribute, unchanged, plus the `mix` passthrough.
	 * Setting `aria-orientation="vertical"` switches both the accessibility
	 * contract and rendered layout to a column; leaving it unset keeps the row.
	 */
	export interface Props extends TagProps<"div"> {}
}

/**
 * Renders a bordered, tinted panel grouping a set of interactive controls
 * along one axis. The host carries the `toolbar` role and lays its children
 * out as a row that wraps, flipping to a column when `aria-orientation="vertical"`. In the
 * row a `Select` is as wide as its longest option unless its `mix` sets a width.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the toolbar's markup.
 * @example
 * <Toolbar aria-label={t("editor.toolbar")}>
 * 	<Button variant="ghost"><ScissorsIcon /></Button>
 * 	<Button variant="ghost"><CopyIcon /></Button>
 * 	<Button variant="ghost"><ClipboardIcon /></Button>
 * </Toolbar>
 * @example
 * <Toolbar aria-label={t("editor.toolbar")} aria-orientation="vertical">
 * 	<Button variant="ghost"><BoldIcon /></Button>
 * 	<Button variant="ghost"><ItalicIcon /></Button>
 * </Toolbar>
 */
export function Toolbar(handle: Handle<Toolbar.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div
				{...rest}
				mix={mergeMix(
					[
						attrs({ role: DEFAULT_ROLE, "aria-orientation": DEFAULT_ORIENTATION }),
						hstack({ gap: 2, align: "center" }),
						rounded("lg"),
						border({ color: "neutral.border", width: 1 }),
						bg("neutral.tint"),
						pb(2),
						pi(2),
						when('&[aria-orientation="horizontal"]', [
							flexWrap("wrap"),
							when("& > select", is("auto")),
						]),
						when('&[aria-orientation="vertical"]', [flexCol(), items("start")]),
					],
					mix,
				)}
			/>
		);
	};
}
