/**
 * Live preview for `SleeveStack`: a record in a printed sleeve with the disc showing at its
 * open edge. Hover or focus the card's link and the disc slides further out and turns; with
 * reduced motion it moves without the slide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { SleeveStack } from "@sdxc/ui/audio";

/** The source the page shows, matching the markup below. */
const CODE = `import { SleeveStack } from "@sdxc/ui/audio";

<a href="/records/saudade-for-machines">
	<SleeveStack>
		<SleeveStack.Disc>
			<VinylArt label="#d4682f" />
		</SleeveStack.Disc>
		<SleeveStack.Sleeve>
			<img src={cover} alt="Sleeve of Saudade for Machines by Tram Bell" />
		</SleeveStack.Sleeve>
	</SleeveStack>
	<span>Saudade for Machines</span>
</a>`;

/** The grooves' radii on the drawn disc. */
const GROOVES = [44, 40, 36, 32, 28, 24];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<a
			href="#saudade"
			mix={[
				raw({
					display: "grid",
					gap: "0.75rem",
					inlineSize: "min(100%, 18rem)",
					color: "var(--ui-neutral-fg-emphasis)",
					textDecoration: "none",
					fontWeight: "600",
				}),
			]}
		>
			<SleeveStack>
				<SleeveStack.Disc>
					<svg viewBox="0 0 100 100" aria-hidden="true">
						<circle cx="50" cy="50" r="49" fill="#141414" stroke="#5a5a5a" stroke-width="0.8" />
						{GROOVES.map((radius) => (
							<circle cx="50" cy="50" r={radius} fill="none" stroke="#2c2c2c" stroke-width="0.6" />
						))}
						<circle cx="50" cy="50" r="16" fill="#d4682f" />
						<circle cx="50" cy="38" r="2.4" fill="#f2e3c4" />
						<circle cx="50" cy="50" r="1.8" fill="#141414" />
					</svg>
				</SleeveStack.Disc>
				<SleeveStack.Sleeve>
					<svg
						viewBox="0 0 100 100"
						role="img"
						aria-label="Sleeve of Saudade for Machines by Tram Bell"
					>
						<rect width="100" height="100" fill="#f2e3c4" />
						<circle cx="66" cy="62" r="30" fill="#d4682f" />
						<path d="M0 78 H100 V100 H0Z" fill="#1d1a16" />
						<path d="M8 70 H60" stroke="#1d1a16" stroke-width="2.5" />
						<text
							x="8"
							y="16"
							font-size="7"
							font-weight="800"
							fill="#1d1a16"
							font-family="Helvetica, Arial, sans-serif"
						>
							SAUDADE
						</text>
						<text
							x="8"
							y="24"
							font-size="7"
							font-weight="800"
							fill="#1d1a16"
							font-family="Helvetica, Arial, sans-serif"
						>
							FOR MACHINES
						</text>
					</svg>
				</SleeveStack.Sleeve>
			</SleeveStack>
			<span>Saudade for Machines</span>
		</a>
	),
};
