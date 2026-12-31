/**
 * One color out of a few: a label's color with its preview, large circles, and a choice that is
 * locked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Description } from "../components/description.js";
import { Label } from "../components/label.js";

import { ColorSwatchPicker } from "./color-swatch-picker.js";
import { ColorSwatch } from "./color-swatch.js";

/** The colors a label can take, each named for assistive technology. */
const LABEL_COLORS = [
	{ value: "#ef4444", name: "Red" },
	{ value: "#f97316", name: "Orange" },
	{ value: "#f59e0b", name: "Amber" },
	{ value: "#16a34a", name: "Green" },
	{ value: "#06b6d4", name: "Cyan" },
	{ value: "#3b82f6", name: "Blue" },
	{ value: "#8b5cf6", name: "Violet" },
	{ value: "#ec4899", name: "Pink" },
	{ value: "#64748b", name: "Slate" },
];

/** The picker as an island, so the label under it takes the picked color. */
export const LabelColor = clientEntry(import.meta.url, function LabelColor(handle: Handle) {
	let picked = { value: "#3b82f6", name: "Blue" };

	return () => (
		<div mix={[vstack({ gap: 2, align: "start" }), maxIs("22rem")]}>
			<Label id="label-color">Label color</Label>

			<ColorSwatchPicker
				aria-labelledby="label-color"
				name="labelColor"
				mix={[
					flexWrap(),
					on<HTMLDivElement, "change">("change", (event) => {
						let input = event.target;
						if (!(input instanceof HTMLInputElement)) return;

						picked = LABEL_COLORS.find((color) => color.value === input.value) ?? picked;
						void handle.update();
					}),
				]}
			>
				{LABEL_COLORS.map((color) => (
					<ColorSwatchPicker.Swatch
						key={color.value}
						value={color.value}
						aria-label={color.name}
						shape="rounded"
						checked={color.value === picked.value}
					/>
				))}
			</ColorSwatchPicker>

			<Description id="label-color-hint">Shown on every issue carrying this label.</Description>

			<div mix={[hstack({ gap: 2, align: "center" })]}>
				<ColorSwatch value={picked.value} shape="rounded" size="sm" />
				<span mix={[text("sm")]}>
					<span mix={[weight("medium")]}>needs-triage</span>{" "}
					<span mix={[fg("neutral")]}>· {picked.name}</span>
				</span>
			</div>
		</div>
	);
});

export default {
	labelColor: () => <LabelColor />,
	largeCircles: () => (
		<ColorSwatchPicker aria-label="Brand color" name="brandColor">
			<ColorSwatchPicker.Swatch
				value="#f97316"
				aria-label="Orange"
				shape="circle"
				size="lg"
				defaultChecked
			/>
			<ColorSwatchPicker.Swatch value="#a855f7" aria-label="Purple" shape="circle" size="lg" />
			<ColorSwatchPicker.Swatch value="#16a34a" aria-label="Green" shape="circle" size="lg" />
		</ColorSwatchPicker>
	),
	disabled: () => (
		<ColorSwatchPicker aria-label="Workspace color" name="workspaceColor">
			<ColorSwatchPicker.Swatch value="#3b82f6" aria-label="Blue" defaultChecked disabled />
			<ColorSwatchPicker.Swatch value="#16a34a" aria-label="Green" disabled />
			<ColorSwatchPicker.Swatch value="#ef4444" aria-label="Red" disabled />
		</ColorSwatchPicker>
	),
} satisfies Stories;
