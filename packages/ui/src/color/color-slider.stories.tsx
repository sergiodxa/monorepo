/**
 * One slider per channel of a color, each track repainting as the others move, and an opacity
 * slider on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { font, text, weight } from "@sdxc/u/typography";

import { Label } from "../components/label.js";
import { formatHsl, hslToRgb } from "../utils/index.js";

import { ColorSlider } from "./color-slider.js";
import { ColorSwatch } from "./color-swatch.js";
import { channelSync } from "./mixins/color-channel-sync.js";

/** Where the four channels start. */
const OPENING = { hue: 210, saturation: 84, lightness: 56, alpha: 1 };

/** The four channels, in the order they stack; opacity runs from 0 to 1 and reads as a percentage. */
const CHANNELS = [
	{ name: "hue", label: "Hue", unit: "°", scale: 1 },
	{ name: "saturation", label: "Saturation", unit: "%", scale: 1 },
	{ name: "lightness", label: "Lightness", unit: "%", scale: 1 },
	{ name: "alpha", label: "Opacity", unit: "%", scale: 100 },
] as const;

/** The stack as an island, so every track and the swatch follow each other. */
export const ChannelStack = clientEntry(import.meta.url, function ChannelStack(handle: Handle) {
	let channels = { ...OPENING };

	return () => {
		let rgb = hslToRgb({ h: channels.hue, s: channels.saturation, l: channels.lightness });
		let swatch = formatHsl({ ...rgb, a: channels.alpha });

		return (
			<div
				mix={[
					vstack({ gap: 4, align: "stretch" }),
					maxIs("24rem"),
					channelSync(),
					on<HTMLDivElement, "ui:color-channel-change">("ui:color-channel-change", (event) => {
						channels = { ...channels, ...event.values };
						void handle.update();
					}),
				]}
			>
				{CHANNELS.map((channel) => (
					<div key={channel.name} mix={[vstack({ gap: 1, align: "stretch" })]}>
						<div mix={[hstack({ gap: 2, align: "center" })]}>
							<Label htmlFor={`channel-${channel.name}`} mix={[is("100%")]}>
								{channel.label}
							</Label>
							<output
								htmlFor={`channel-${channel.name}`}
								mix={[font("mono"), text("xs"), fg("neutral")]}
							>
								{Math.round(channels[channel.name] * channel.scale)}
								{channel.unit}
							</output>
						</div>
						<ColorSlider channel={channel.name} value={channels[channel.name]}>
							<ColorSlider.Track hue={channels.hue}>
								<ColorSlider.Thumb
									id={`channel-${channel.name}`}
									data-channel={channel.name}
									aria-label={channel.label}
								/>
							</ColorSlider.Track>
						</ColorSlider>
					</div>
				))}

				<div mix={[hstack({ gap: 3, align: "center" })]}>
					<ColorSwatch size="lg" shape="rounded" value={swatch} />
					<span mix={[font("mono"), text("sm"), weight("medium")]}>{swatch}</span>
				</div>
			</div>
		);
	};
});

export default {
	everyChannel: () => <ChannelStack />,
	opacity: () => (
		<ColorSlider channel="alpha" min={0} max={1} defaultValue={0.6} mix={[maxIs("20rem")]}>
			<ColorSlider.Track hue={210}>
				<ColorSlider.Thumb aria-label="Overlay opacity" />
			</ColorSlider.Track>
		</ColorSlider>
	),
} satisfies Stories;
