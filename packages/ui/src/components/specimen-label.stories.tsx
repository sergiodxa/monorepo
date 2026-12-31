/**
 * The labels of a cabinet of found objects, each keyed to its collection's color, and one on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { SpecimenLabel } from "./specimen-label.js";

/** The objects the cabinet holds, with the tone of the collection each belongs to. */
const SPECIMENS = [
	{
		number: "KY·004",
		title: "The diary key",
		meta: "Brass · c. 1960 · 38 mm",
		note: "Found in a sewing tin. The diary is still missing.",
		tone: "success",
	},
	{
		number: "RC·011",
		title: "Harbour Lights, side B",
		meta: "12″ LP · 1978",
		note: "Bought for the sleeve. Stayed for the second song.",
		tone: "danger",
	},
	{
		number: "PH·027",
		title: "Stage door, 19:10",
		meta: "Half-frame · Lisbon · 2019",
		note: null,
		tone: "brand",
	},
] as const;

export default {
	cabinet: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 14rem), 1fr))",
				gap: "1.25rem",
				alignItems: "start",
				maxInlineSize: "48rem",
			})}
		>
			{SPECIMENS.map((specimen) => (
				<SpecimenLabel key={specimen.number} tone={specimen.tone}>
					<SpecimenLabel.Number>{specimen.number}</SpecimenLabel.Number>
					<SpecimenLabel.Title>{specimen.title}</SpecimenLabel.Title>
					<SpecimenLabel.Meta>{specimen.meta}</SpecimenLabel.Meta>
					{specimen.note === null ? null : <SpecimenLabel.Note>{specimen.note}</SpecimenLabel.Note>}
				</SpecimenLabel>
			))}
		</div>
	),
	titleOnly: () => (
		<div style={{ maxInlineSize: "14rem" }}>
			<SpecimenLabel>
				<SpecimenLabel.Number>UN·001</SpecimenLabel.Number>
				<SpecimenLabel.Title>Unidentified</SpecimenLabel.Title>
			</SpecimenLabel>
		</div>
	),
} satisfies Stories;
