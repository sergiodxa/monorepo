/**
 * A ring that picks a hue, by drag or with the arrow keys, over the accent it reads as; one
 * an administrator locked, with the switch that frees it; and a small one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { bs, is } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";

import { Label } from "../components/label.js";
import { Switch } from "../components/switch.js";
import { formatHex, hslToRgb } from "../utils/index.js";

import { ColorSwatch } from "./color-swatch.js";
import { ColorWheel } from "./color-wheel.js";
import { colorWheelDrag } from "./mixins/color-wheel-drag.js";

/** The ring as an island, so the accent follows the drag. */
export const AccentHue = clientEntry(import.meta.url, function AccentHue(handle: Handle) {
	let hue = 210;

	return () => {
		let tint = formatHex({ ...hslToRgb({ h: hue, s: 84, l: 56 }), a: 1 });

		return (
			<div mix={[hstack({ gap: 5, align: "center" }), flexWrap()]}>
				<ColorWheel
					aria-label="Accent hue"
					name="accentHue"
					value={hue}
					step={1}
					mix={[
						colorWheelDrag(),
						on<HTMLDivElement, "ui:color-wheel-change">("ui:color-wheel-change", (event) => {
							hue = event.hue;
							void handle.update();
						}),
					]}
				/>

				<div mix={[vstack({ gap: 3, align: "start" })]}>
					<Label>Accent hue</Label>
					<div mix={[hstack({ gap: 2, align: "center" })]}>
						<ColorSwatch size="lg" shape="circle" value={tint} />
						<div mix={[vstack({ gap: 0, align: "start" })]}>
							<span mix={[font("mono"), text("sm"), weight("medium")]}>{Math.round(hue)}°</span>
							<span mix={[font("mono"), text("xs"), fg("neutral")]}>{tint}</span>
						</div>
					</div>
				</div>
			</div>
		);
	};
});

/** The locked ring as an island, so the switch frees it. */
export const LockedHue = clientEntry(import.meta.url, function LockedHue(handle: Handle) {
	let hue = 210;
	let locked = true;

	return () => (
		<div mix={[hstack({ gap: 5, align: "center" }), flexWrap()]}>
			<ColorWheel
				aria-label="Accent hue"
				value={hue}
				name="hue"
				disabled={locked}
				mix={[
					colorWheelDrag(),
					on<HTMLDivElement, "ui:color-wheel-change">("ui:color-wheel-change", (event) => {
						hue = event.hue;
						void handle.update();
					}),
				]}
			/>

			<div mix={[vstack({ gap: 2, align: "start" })]}>
				<Label mix={[hstack({ gap: 3, align: "center" })]}>
					<Switch
						name="lockHue"
						checked={locked}
						mix={[
							on<HTMLInputElement, "change">("change", (event) => {
								locked = event.currentTarget.checked;
								void handle.update();
							}),
						]}
					/>
					Lock the accent hue
				</Label>
				<span mix={[font("mono"), text("sm"), fg("neutral")]}>{Math.round(hue)}°</span>
			</div>
		</div>
	);
});

/** A ring sized by its own width and height, as an island so it draws round. */
export const SmallHue = clientEntry(import.meta.url, function SmallHue() {
	return () => (
		<ColorWheel
			aria-label="Accent hue"
			defaultValue={300}
			mix={[is("6rem"), bs("6rem"), colorWheelDrag()]}
		/>
	);
});

export default {
	accentHue: () => <AccentHue />,
	locked: () => <LockedHue />,
	small: () => <SmallHue />,
} satisfies Stories;
