/**
 * Panes with a divider to drag: one pane beside a stacked pair, and an editor
 * over a terminal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { center } from "@sdxc/u/layout";
import { bs, is, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { ResizeSession } from "./behaviors/resize-session.js";
import { resizeHandle } from "./mixins/resize-handle.js";
import { Resizable } from "./resizable.js";

/** A pane beside a stacked pair; each group drags along its own axis, with its own session. */
export const NestedPanes = clientEntry(import.meta.url, function NestedPanes(_handle: Handle) {
	let rows = new ResizeSession();
	let columns = new ResizeSession();

	return () => (
		<Resizable
			aria-label="Layout panes"
			data-resizable-group
			mix={[is("100%"), maxIs("32rem"), bs("12.5rem")]}
		>
			<Resizable.Panel
				id="pane-one"
				defaultSize={50}
				minSize={25}
				data-resizable-panel
				data-resizable-min="25"
				mix={[center(), text("sm"), weight("semibold")]}
			>
				One
			</Resizable.Panel>
			<Resizable.Handle
				aria-label="Resize the first pane"
				aria-controls="pane-one pane-stack"
				data-resizable-handle
				mix={resizeHandle("horizontal", rows)}
			/>
			<Resizable.Panel
				id="pane-stack"
				defaultSize={50}
				minSize={25}
				data-resizable-panel
				data-resizable-min="25"
			>
				<Resizable
					orientation="vertical"
					aria-label="Stacked panes"
					data-resizable-group
					style={{ border: "none", borderRadius: "0" }}
					mix={bs("100%")}
				>
					<Resizable.Panel
						id="pane-two"
						defaultSize={25}
						minSize={15}
						data-resizable-panel
						data-resizable-min="15"
						mix={[center(), text("sm"), weight("semibold")]}
					>
						Two
					</Resizable.Panel>
					<Resizable.Handle
						aria-label="Resize the upper pane"
						aria-controls="pane-two pane-three"
						data-resizable-handle
						mix={resizeHandle("vertical", columns)}
					/>
					<Resizable.Panel
						id="pane-three"
						defaultSize={75}
						minSize={15}
						data-resizable-panel
						data-resizable-min="15"
						mix={[center(), text("sm"), weight("semibold")]}
					>
						Three
					</Resizable.Panel>
				</Resizable>
			</Resizable.Panel>
		</Resizable>
	);
});

/** An editor over a terminal. */
export const StackedPanes = clientEntry(import.meta.url, function StackedPanes(_handle: Handle) {
	let session = new ResizeSession();

	return () => (
		<Resizable
			orientation="vertical"
			aria-label="Editor panes"
			data-resizable-group
			mix={[is("100%"), maxIs("28rem"), bs("16rem")]}
		>
			<Resizable.Panel
				id="pane-editor"
				defaultSize={60}
				minSize={20}
				data-resizable-panel
				data-resizable-min="20"
				mix={[center(), text("sm"), weight("semibold")]}
			>
				Editor
			</Resizable.Panel>
			<Resizable.Handle
				aria-label="Resize the terminal"
				aria-controls="pane-editor pane-terminal"
				data-resizable-handle
				mix={resizeHandle("vertical", session)}
			/>
			<Resizable.Panel
				id="pane-terminal"
				defaultSize={40}
				minSize={20}
				data-resizable-panel
				data-resizable-min="20"
				mix={[center(), text("sm"), weight("semibold")]}
			>
				Terminal
			</Resizable.Panel>
		</Resizable>
	);
});

export default {
	nested: () => <NestedPanes />,
	vertical: () => <StackedPanes />,
} satisfies Stories;
