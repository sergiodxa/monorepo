/**
 * A volume slider with its value beside it, a five-band equalizer of vertical ones, and one that is
 * locked. The fill follows the thumb.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Card } from "./card.js";
import { Slider } from "./slider.js";
import { Text } from "./text.js";

/** The bands the equalizer offers, each its own slider, with its gain in decibels. */
const BANDS = [
	{ id: "60", label: "60Hz", gain: 4 },
	{ id: "250", label: "250Hz", gain: 1 },
	{ id: "1k", label: "1kHz", gain: -2 },
	{ id: "4k", label: "4kHz", gain: 2 },
	{ id: "12k", label: "12kHz", gain: 5 },
];

/** One horizontal slider whose readout and fill follow the drag. */
export const Volume = clientEntry(import.meta.url, function Volume(handle: Handle) {
	let volume = 40;

	/** Takes the dragged value from the event bubbling out of the thumb. */
	function readVolume(event: Event) {
		if (!(event.target instanceof HTMLInputElement)) return;
		volume = Number(event.target.value);
		void handle.update();
	}

	return () => (
		<Slider
			value={volume}
			mix={[
				vstack({ gap: 2, align: "stretch" }),
				is("full"),
				maxIs("20rem"),
				on<HTMLDivElement, "input">("input", readVolume),
			]}
		>
			<div mix={[hstack({ gap: 2, justify: "between" }), text("sm")]}>
				<span mix={weight("medium")}>Volume</span>
				<Slider.Output>{volume}%</Slider.Output>
			</div>
			<Slider.Track>
				<Slider.Thumb aria-label="Volume" />
			</Slider.Track>
		</Slider>
	);
});

/** Five vertical sliders, each with its own readout. */
export const Equalizer = clientEntry(import.meta.url, function Equalizer(handle: Handle) {
	let gains = new Map(BANDS.map((band) => [band.id, band.gain]));

	/** Takes one band's dragged gain. */
	function readGain(id: string, event: Event) {
		if (!(event.target instanceof HTMLInputElement)) return;
		gains.set(id, Number(event.target.value));
		void handle.update();
	}

	return () => (
		<Card mix={[is("full"), maxIs("24rem")]}>
			<Card.Header>
				<Card.Title>Equalizer</Card.Title>
				<Card.Description>Gain in decibels, −12 to +12.</Card.Description>
			</Card.Header>
			<Card.Content mix={hstack({ gap: 5, align: "end", justify: "center" })}>
				{BANDS.map((band) => {
					let gain = gains.get(band.id) ?? 0;
					return (
						<Slider
							key={band.id}
							orientation="vertical"
							min={-12}
							max={12}
							value={gain}
							mix={[
								vstack({ gap: 2, align: "center" }),
								on<HTMLDivElement, "input">("input", (event) => readGain(band.id, event)),
							]}
						>
							<Slider.Output mix={[text("xs"), weight("medium")]}>
								{gain > 0 ? `+${gain}` : gain}
							</Slider.Output>
							<Slider.Track>
								<Slider.Thumb aria-label={`Gain at ${band.label}`} />
							</Slider.Track>
							<Text mix={text("xs")}>{band.label}</Text>
						</Slider>
					);
				})}
			</Card.Content>
		</Card>
	);
});

export default {
	volume: () => <Volume />,
	equalizer: () => <Equalizer />,
	disabled: () => (
		<Slider defaultValue={70} mix={[is("full"), maxIs("20rem")]}>
			<Slider.Track>
				<Slider.Thumb aria-label="Brightness" disabled />
			</Slider.Track>
		</Slider>
	),
} satisfies Stories;
