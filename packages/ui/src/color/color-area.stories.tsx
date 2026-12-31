/**
 * A square that picks saturation and brightness together, by drag or with the arrow keys, over
 * the color it reads as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { font, text, weight } from "@sdxc/u/typography";

import { formatHex, hsvToRgb } from "../utils/index.js";

import { ColorArea } from "./color-area.js";
import { ColorSwatch } from "./color-swatch.js";
import { colorAreaDrag } from "./mixins/color-area-drag.js";

/** The hue the square paints for, the one channel it leaves alone. */
const HUE = 210;

/** The square as an island, so a drag moves both channels and the swatch follows. */
export const SaturationAndBrightness = clientEntry(
	import.meta.url,
	function SaturationAndBrightness(handle: Handle) {
		let saturation = 80;
		let brightness = 70;

		return () => {
			let hex = formatHex({ ...hsvToRgb({ h: HUE, s: saturation, v: brightness }), a: 1 });

			return (
				<div mix={[vstack({ gap: 3, align: "start" })]}>
					<ColorArea
						aria-label="Saturation and brightness"
						hue={HUE}
						saturation={saturation}
						value={brightness}
						mix={[
							colorAreaDrag(),
							on<HTMLDivElement, "ui:color-area-change">("ui:color-area-change", (event) => {
								saturation = event.x;
								brightness = event.y;
								void handle.update();
							}),
						]}
					>
						<ColorArea.SaturationThumb data-color-area-axis="x" aria-label="Saturation" />
						<ColorArea.ValueThumb data-color-area-axis="y" aria-label="Brightness" />
					</ColorArea>

					<div mix={[hstack({ gap: 3, align: "center" })]}>
						<ColorSwatch size="lg" shape="rounded" value={hex} />
						<div mix={[vstack({ gap: 0, align: "start" })]}>
							<span mix={[font("mono"), text("sm"), weight("medium")]}>{hex}</span>
							<span mix={[text("xs"), fg("neutral")]}>
								hue {HUE}° · saturation {Math.round(saturation)}% · brightness{" "}
								{Math.round(brightness)}%
							</span>
						</div>
					</div>
				</div>
			);
		};
	},
);

export default {
	saturationAndBrightness: () => <SaturationAndBrightness />,
} satisfies Stories;
