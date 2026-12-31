/**
 * Colors drawn as chips: a ramp, the roles of a theme with a translucent one, and every shape
 * in every size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { font, text } from "@sdxc/u/typography";

import { ColorSwatch } from "./color-swatch.js";

/** A brand ramp, from the lightest tint to the darkest shade. */
const RAMP = [
	{ step: "100", value: "#dbeafe" },
	{ step: "300", value: "#93c5fd" },
	{ step: "500", value: "#3b82f6" },
	{ step: "700", value: "#1d4ed8" },
	{ step: "900", value: "#1e3a8a" },
];

/** The roles a page reads a state from; the overlay lets the checkerboard under it show. */
const ROLES = [
	{ name: "success", value: "#16a34a" },
	{ name: "warning", value: "#f59e0b" },
	{ name: "danger", value: "#ef4444" },
	{ name: "overlay", value: "rgb(16 185 129 / 0.4)" },
];

/** Every shape. */
const SHAPES = ["square", "rounded", "circle"] as const;

/** Every size. */
const SIZES = ["sm", "md", "lg"] as const;

export default {
	ramp: () => (
		<div mix={[hstack({ gap: 2, align: "center" })]}>
			{RAMP.map((stop) => (
				<div key={stop.step} mix={[vstack({ gap: 1, align: "center" })]}>
					<ColorSwatch value={stop.value} shape="rounded" size="lg" />
					<span mix={[font("mono"), text("xs"), fg("neutral")]}>{stop.step}</span>
				</div>
			))}
		</div>
	),
	roles: () => (
		<div mix={[hstack({ gap: 4, align: "center" }), flexWrap()]}>
			{ROLES.map((role) => (
				<div key={role.name} mix={[hstack({ gap: 2, align: "center" })]}>
					<ColorSwatch value={role.value} shape="circle" size="md" />
					<span mix={[font("mono"), text("xs"), fg("neutral")]}>{role.name}</span>
				</div>
			))}
		</div>
	),
	shapesAndSizes: () => (
		<div mix={[vstack({ gap: 3, align: "start" })]}>
			{SHAPES.map((shape) => (
				<div key={shape} mix={[hstack({ gap: 3, align: "center" })]}>
					{SIZES.map((size) => (
						<ColorSwatch key={size} value="#8b5cf6" shape={shape} size={size} />
					))}
				</div>
			))}
		</div>
	),
} satisfies Stories;
