/**
 * A headline whose last word changes: twice through the list before it settles on the first, and
 * without end beside its pause button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";

import { displayHeading } from "../styles/landing.js";

import { MotionLoop } from "./motion-loop.js";
import { RotatingText } from "./rotating-text.js";

/** Who the product is for. */
const AUDIENCES = ["startups", "agencies", "platform teams"];

export default {
	settlesOnTheFirst: () => (
		<h1 mix={displayHeading(2)}>
			Status pages for{" "}
			<RotatingText items={AUDIENCES} mix={fg("brand")}>
				{(audience) => audience}
			</RotatingText>
		</h1>
	),
	endless: () => (
		<MotionLoop placement="inline" pauseLabel="Pause the changing word">
			<h1 mix={displayHeading(2)}>
				Status pages for{" "}
				<RotatingText items={AUDIENCES} iterations="infinite" interval={1.5} mix={fg("brand")}>
					{(audience) => audience}
				</RotatingText>
			</h1>
		</MotionLoop>
	),
} satisfies Stories;
