/**
 * A brand color typed or picked: a panel with every way to choose a color, closed and open, and
 * a smaller one with saved colors alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { basis, grow, hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs, minIs } from "@sdxc/u/size";
import { font, text } from "@sdxc/u/typography";

import { Input } from "../components/input.js";
import { Label } from "../components/label.js";
import { Separator } from "../components/separator.js";
import { formatHex, hsvToRgb, parseColor, rgbToHsv } from "../utils/index.js";

import type { ColorChannelChangeEvent } from "./mixins/color-channel-sync.js";

import { ColorArea } from "./color-area.js";
import { ColorPicker } from "./color-picker.js";
import { ColorSlider } from "./color-slider.js";
import { ColorSwatchPicker } from "./color-swatch-picker.js";
import { ColorWheel } from "./color-wheel.js";
import { colorAreaDrag } from "./mixins/color-area-drag.js";
import { channelSync } from "./mixins/color-channel-sync.js";
import { colorWheelDrag } from "./mixins/color-wheel-drag.js";

/** The brand color the panel opens on. */
const OPENING_COLOR = { hue: 210, saturation: 80, brightness: 70 };

/** The colors a team keeps saved. */
const PRESETS = [
	{ value: "#3b82f6", label: "Brand blue" },
	{ value: "#8b5cf6", label: "Violet" },
	{ value: "#16a34a", label: "Green" },
	{ value: "#f97316", label: "Orange" },
	{ value: "#ef4444", label: "Red" },
];

/** The whole panel as an island: every control edits one color, and `open` presses the swatch. */
export const BrandColor = clientEntry(
	import.meta.url,
	function BrandColor(handle: Handle<{ open?: boolean }>) {
		let { hue, saturation, brightness } = OPENING_COLOR;
		let alpha = 1;

		/** Takes the sliders' channels, which arrive together. */
		function moveChannel(event: ColorChannelChangeEvent) {
			if (typeof event.values.saturation === "number") saturation = event.values.saturation;
			if (typeof event.values.alpha === "number") alpha = event.values.alpha;
			void handle.update();
		}

		/** Splits a saved color into the channels the rest of the panel draws from. */
		function choosePreset(event: Event) {
			if (!(event.target instanceof HTMLInputElement)) return;
			let rgb = parseColor(event.target.value);
			if (rgb === null) return;

			let hsv = rgbToHsv(rgb);
			hue = hsv.h;
			saturation = hsv.s;
			brightness = hsv.v;
			void handle.update();
		}

		return () => {
			let hex = formatHex({ ...hsvToRgb({ h: hue, s: saturation, v: brightness }), a: alpha });

			return (
				<ColorPicker mix={[maxIs("22rem")]}>
					<Label htmlFor="brand-color">Brand color</Label>

					<ColorPicker.Group>
						<Input
							id="brand-color"
							type="text"
							name="brandColor"
							value={hex}
							mix={[font("mono")]}
						/>
						<ColorPicker.Trigger
							commandfor="brand-color-panel"
							command="toggle-popover"
							aria-label="Open the color picker"
							value={hex}
							data-story-press={handle.props.open ? "" : undefined}
						/>
					</ColorPicker.Group>

					<ColorPicker.Dialog id="brand-color-panel" mix={[is("16rem")]}>
						<ColorArea
							aria-label="Saturation and brightness"
							hue={hue}
							saturation={saturation}
							value={brightness}
							style={{ "--ui-color-area-size": "12rem" }}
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
							<ColorWheel
								aria-label="Hue"
								value={hue}
								style={{ "--ui-color-wheel-size": "5rem", "--ui-color-wheel-thumb-size": "1rem" }}
								mix={[
									colorWheelDrag(),
									on<HTMLDivElement, "ui:color-wheel-change">("ui:color-wheel-change", (event) => {
										hue = event.hue;
										void handle.update();
									}),
								]}
							/>
							<div
								mix={[
									vstack({ gap: 2, align: "stretch" }),
									basis(0),
									grow(),
									minIs(0),
									channelSync(),
									on<HTMLDivElement, "ui:color-channel-change">(
										"ui:color-channel-change",
										moveChannel,
									),
								]}
							>
								<ColorSlider channel="saturation" value={saturation}>
									<ColorSlider.Track hue={hue}>
										<ColorSlider.Thumb data-channel="saturation" aria-label="Saturation" />
									</ColorSlider.Track>
								</ColorSlider>
								<ColorSlider channel="alpha" value={alpha}>
									<ColorSlider.Track hue={hue}>
										<ColorSlider.Thumb data-channel="alpha" aria-label="Opacity" />
									</ColorSlider.Track>
								</ColorSlider>
							</div>
						</div>

						<Separator />

						<ColorSwatchPicker
							aria-label="Saved colors"
							name="brandColorPreset"
							mix={[on<HTMLDivElement, "change">("change", choosePreset)]}
						>
							{PRESETS.map((preset) => (
								<ColorSwatchPicker.Swatch
									key={preset.value}
									value={preset.value}
									aria-label={preset.label}
								/>
							))}
						</ColorSwatchPicker>

						<span mix={[font("mono"), text("xs"), fg("neutral")]}>{hex}</span>
					</ColorPicker.Dialog>
				</ColorPicker>
			);
		};
	},
);

/** The saved colors alone as an island, opened by a press on the swatch. */
export const SavedColors = clientEntry(import.meta.url, function SavedColors(handle: Handle) {
	let color = "#3b82f6";

	/** Takes a typed or picked color once it parses, so the swatch always paints a real one. */
	function pick(event: Event) {
		if (!(event.target instanceof HTMLInputElement)) return;
		if (parseColor(event.target.value) === null) return;
		color = event.target.value;
		void handle.update();
	}

	return () => (
		<ColorPicker mix={[maxIs("22rem")]}>
			<Label htmlFor="saved-color">Brand color</Label>
			<ColorPicker.Group>
				<Input
					id="saved-color"
					type="text"
					name="brandColor"
					value={color}
					mix={[font("mono"), on<HTMLInputElement, "change">("change", pick)]}
				/>
				<ColorPicker.Trigger
					commandfor="saved-color-panel"
					command="toggle-popover"
					aria-label="Choose a saved brand color"
					value={color}
					data-story-press=""
				/>
			</ColorPicker.Group>
			<ColorPicker.Dialog id="saved-color-panel">
				<ColorSwatchPicker
					aria-label="Saved brand colors"
					name="savedBrandColor"
					mix={[on<HTMLDivElement, "change">("change", pick)]}
				>
					{PRESETS.map((preset) => (
						<ColorSwatchPicker.Swatch
							key={preset.value}
							value={preset.value}
							aria-label={preset.label}
							checked={preset.value === color}
						/>
					))}
				</ColorSwatchPicker>
			</ColorPicker.Dialog>
		</ColorPicker>
	);
});

export default {
	closed: () => <BrandColor />,
	open: () => <BrandColor open />,
	savedColors: () => <SavedColors />,
} satisfies Stories;
