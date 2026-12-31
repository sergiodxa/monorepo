/**
 * A record half out of its printed sleeve, alone and as a row of cards: under the pointer or focus
 * of the link around it, the disc slides further out and turns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { SleeveStack } from "./sleeve-stack.js";

/** The grooves' radii on the drawn disc. */
const GROOVES = [44, 40, 36, 32, 28, 24];

/** Three records, each printed in its own paper, ink and mark. */
const RECORDS = [
	{
		slug: "saudade-for-machines",
		title: "Saudade for Machines",
		artist: "Tram Bell",
		lines: ["SAUDADE", "FOR MACHINES"],
		paper: "#f2e3c4",
		ink: "#1d1a16",
		mark: "#d4682f",
	},
	{
		slug: "harbour-fog",
		title: "Harbour Fog",
		artist: "Night Ferry",
		lines: ["HARBOUR", "FOG"],
		paper: "#1f3b57",
		ink: "#f4efe4",
		mark: "#8fc1e3",
	},
	{
		slug: "felt-hammers",
		title: "Felt Hammers",
		artist: "Achterberg Trio",
		lines: ["FELT", "HAMMERS"],
		paper: "#d9e7dc",
		ink: "#18322a",
		mark: "#c8352b",
	},
];

/** One record as a link: its sleeve and disc over its title. */
function RecordCard(handle: Handle<{ record: (typeof RECORDS)[number] }>) {
	return () => {
		let { artist, ink, lines, mark, paper, slug, title } = handle.props.record;
		return (
			<a
				href={`/records/${slug}`}
				mix={css({
					display: "grid",
					gap: "0.75rem",
					color: "var(--ui-neutral-fg-emphasis)",
					textDecoration: "none",
					fontWeight: "600",
				})}
			>
				<SleeveStack>
					<SleeveStack.Disc>
						<svg viewBox="0 0 100 100" aria-hidden="true">
							<circle cx="50" cy="50" r="49" fill="#141414" stroke="#5a5a5a" stroke-width="0.8" />
							{GROOVES.map((radius) => (
								<circle
									key={radius}
									cx="50"
									cy="50"
									r={radius}
									fill="none"
									stroke="#2c2c2c"
									stroke-width="0.6"
								/>
							))}
							<circle cx="50" cy="50" r="16" fill={mark} />
							<circle cx="50" cy="38" r="2.4" fill={paper} />
							<circle cx="50" cy="50" r="1.8" fill="#141414" />
						</svg>
					</SleeveStack.Disc>
					<SleeveStack.Sleeve>
						<svg viewBox="0 0 100 100" role="img" aria-label={`Sleeve of ${title} by ${artist}`}>
							<rect width="100" height="100" fill={paper} />
							<circle cx="66" cy="62" r="30" fill={mark} />
							<path d="M0 78 H100 V100 H0Z" fill={ink} />
							<path d="M8 70 H60" stroke={ink} stroke-width="2.5" />
							{lines.map((line, index) => (
								<text
									key={line}
									x="8"
									y={16 + index * 8}
									font-size="7"
									font-weight="800"
									fill={ink}
									font-family="Helvetica, Arial, sans-serif"
								>
									{line}
								</text>
							))}
						</svg>
					</SleeveStack.Sleeve>
				</SleeveStack>
				<span>{title}</span>
			</a>
		);
	};
}

export default {
	record: () => (
		<div mix={css({ maxInlineSize: "18rem" })}>
			{RECORDS.slice(0, 1).map((record) => (
				<RecordCard key={record.slug} record={record} />
			))}
		</div>
	),
	newArrivals: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fit, minmax(9rem, 1fr))",
				gap: "2rem 1rem",
				maxInlineSize: "48rem",
			})}
		>
			{RECORDS.map((record) => (
				<RecordCard key={record.slug} record={record} />
			))}
		</div>
	),
} satisfies Stories;
