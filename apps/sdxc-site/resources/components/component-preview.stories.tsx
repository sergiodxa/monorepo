/**
 * The canvas a component is shown on: alone, with its code closed and open, filled edge to edge,
 * and holding something wider than a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { bg } from "@sdxc/u/color";
import { p } from "@sdxc/u/size";
import { Button } from "@sdxc/ui";

import ComponentPreview from "~/resources/components/component-preview";

/** The markup printed under the canvas. */
const CODE =
	'<Button color="brand">Save changes</Button>\n<Button variant="outline">Cancel</Button>';

/** What the canvas shows. */
function buttons() {
	return (
		<>
			<Button color="brand">Save changes</Button>
			<Button variant="outline">Cancel</Button>
		</>
	);
}

export default {
	alone: () => <ComponentPreview>{buttons()}</ComponentPreview>,
	withCode: () => <ComponentPreview code={CODE}>{buttons()}</ComponentPreview>,
	codeOpen: () => (
		<div data-story-press="summary, [data-slot='disclosure-trigger']">
			<ComponentPreview code={CODE} label="View the markup">
				{buttons()}
			</ComponentPreview>
		</div>
	),
	flush: () => (
		<ComponentPreview flush>
			<div mix={[p(8), bg("brand.tint")]} style={{ inlineSize: "100%" }}>
				Edge to edge
			</div>
		</ComponentPreview>
	),
	wide: () => (
		<ComponentPreview>
			<div mix={[p(8), bg("brand.tint")]} style={{ inlineSize: "60rem", flexShrink: 0 }}>
				Wider than a phone, so the canvas scrolls
			</div>
		</ComponentPreview>
	),
} satisfies Stories;
