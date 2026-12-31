/**
 * Buttons that stay pressed: every weight and size, map layers that switch on and off, and a filter
 * where one is pressed at a time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { BoldIcon, CloudIcon, ItalicIcon, MapPinIcon, RouteIcon, UnderlineIcon } from "@sdxc/icons";
import { hstack, vstack } from "@sdxc/u/layout";

import { pressToggle } from "../mixins/index.js";

import { Text } from "./text.js";
import { ToggleButton, ToggleButtonGroup } from "./toggle-button.js";

/** The layers a map draws, each switched by its own button. */
const LAYERS = [
	{ label: "Places", icon: MapPinIcon },
	{ label: "Routes", icon: RouteIcon },
	{ label: "Weather", icon: CloudIcon },
];

/** The filters a task list offers, with how many tasks each one shows. */
const FILTERS = [
	{ value: "all", label: "All", count: 12 },
	{ value: "active", label: "Active", count: 7 },
	{ value: "done", label: "Completed", count: 5 },
];

/** Every weight, each shown released and pressed. */
const VARIANTS = ["solid", "outline", "ghost"] as const;

/** Every size. */
const SIZES = ["sm", "md", "lg"] as const;

/** Layers that switch one by one, named under the buttons. */
export const MapLayers = clientEntry(import.meta.url, function MapLayers(handle: Handle) {
	let drawn = new Set(["Places", "Routes"]);

	/** Reads the pressed button after {@link pressToggle} flipped it, since the click bubbles here. */
	function readPressed(event: Event) {
		if (!(event.target instanceof Element)) return;
		let button = event.target.closest("button");
		let label = button?.getAttribute("aria-label");
		if (!label) return;
		if (button?.getAttribute("aria-pressed") === "true") drawn.add(label);
		else drawn.delete(label);
		void handle.update();
	}

	return () => (
		<div mix={vstack({ gap: 3, align: "start" })}>
			<ToggleButtonGroup
				aria-label="Map layers"
				mix={on<HTMLDivElement, "click">("click", readPressed)}
			>
				{LAYERS.map((layer) => (
					<ToggleButton
						key={layer.label}
						aria-pressed={drawn.has(layer.label) ? "true" : "false"}
						aria-label={layer.label}
						variant="outline"
						mix={pressToggle()}
					>
						<layer.icon />
					</ToggleButton>
				))}
			</ToggleButtonGroup>
			<Text>{drawn.size === 0 ? "No layers drawn" : `Drawing: ${[...drawn].join(", ")}`}</Text>
		</div>
	);
});

/** A form whose buttons pick one filter. */
export const TaskFilter = clientEntry(import.meta.url, function TaskFilter(handle: Handle) {
	let filter = "active";

	/** Takes the filter from the button that sent the form. */
	function applyFilter(event: SubmitEvent) {
		event.preventDefault();
		if (!(event.submitter instanceof HTMLButtonElement)) return;
		filter = event.submitter.value;
		void handle.update();
	}

	return () => {
		let current = FILTERS.find((option) => option.value === filter);

		return (
			<div mix={vstack({ gap: 3, align: "start" })}>
				<form
					method="get"
					action="/tasks"
					mix={[
						hstack({ gap: 2, align: "center" }),
						on<HTMLFormElement, "submit">("submit", applyFilter),
					]}
				>
					{FILTERS.map((option) => (
						<ToggleButton
							key={option.value}
							aria-pressed={filter === option.value}
							color="brand"
							name="filter"
							value={option.value}
						>
							{option.label}
						</ToggleButton>
					))}
				</form>
				<Text>Showing {current?.count} tasks</Text>
			</div>
		);
	};
});

export default {
	variants: () => (
		<div mix={vstack({ gap: 3, align: "start" })}>
			{VARIANTS.map((variant) => (
				<div key={variant} mix={hstack({ gap: 3, align: "center" })}>
					<ToggleButton variant={variant} aria-pressed="false">
						Watch
					</ToggleButton>
					<ToggleButton variant={variant} aria-pressed="true">
						Watching
					</ToggleButton>
					<ToggleButton variant={variant} aria-pressed="false" disabled>
						Locked
					</ToggleButton>
				</div>
			))}
		</div>
	),
	sizes: () => (
		<div mix={hstack({ gap: 3, align: "center" })}>
			{SIZES.map((size) => (
				<ToggleButton key={size} size={size} aria-pressed="true" aria-label={`Bold, ${size}`}>
					<BoldIcon />
				</ToggleButton>
			))}
		</div>
	),
	group: () => (
		<ToggleButtonGroup aria-label="Text style">
			<ToggleButton aria-pressed="true" aria-label="Bold">
				<BoldIcon />
			</ToggleButton>
			<ToggleButton aria-pressed="false" aria-label="Italic">
				<ItalicIcon />
			</ToggleButton>
			<ToggleButton aria-pressed="false" aria-label="Underline">
				<UnderlineIcon />
			</ToggleButton>
		</ToggleButtonGroup>
	),
	mapLayers: () => <MapLayers />,
	filter: () => <TaskFilter />,
} satisfies Stories;
