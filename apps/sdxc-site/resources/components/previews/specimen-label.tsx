/**
 * Live preview for `SpecimenLabel`: three labels from one cabinet, each keyed by its own
 * collection's colour through `--ui-specimen-label-key`, with a number, a title, a line of
 * facts and the keeper's note.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { SpecimenLabel } from "@sdxc/ui";

/** The source the page shows, matching the markup below. */
const CODE = `import { SpecimenLabel } from "@sdxc/ui";

<SpecimenLabel tone="success">
	<SpecimenLabel.Number>KY·004</SpecimenLabel.Number>
	<SpecimenLabel.Title>The diary key</SpecimenLabel.Title>
	<SpecimenLabel.Meta>Brass · c. 1960 · 38 mm</SpecimenLabel.Meta>
	<SpecimenLabel.Note>Found in a sewing tin. The diary is still missing.</SpecimenLabel.Note>
</SpecimenLabel>

<SpecimenLabel style={{ "--ui-specimen-label-key": "var(--records)" }}>
	<SpecimenLabel.Number>RC·011</SpecimenLabel.Number>
	<SpecimenLabel.Title>Harbour Lights, side B</SpecimenLabel.Title>
	<SpecimenLabel.Meta>12″ LP · 1978</SpecimenLabel.Meta>
</SpecimenLabel>`;

/** One object a cabinet holds, keyed by its collection's colour. */
interface Specimen {
	number: string;
	title: string;
	meta: string;
	note?: string;
	key: string;
}

const SPECIMENS: Specimen[] = [
	{
		number: "KY·004",
		title: "The diary key",
		meta: "Brass · c. 1960 · 38 mm",
		note: "Found in a sewing tin. The diary is still missing.",
		key: "var(--ui-success-bg-solid)",
	},
	{
		number: "RC·011",
		title: "Harbour Lights, side B",
		meta: "12″ LP · 1978",
		note: "Bought for the sleeve. Stayed for the second song.",
		key: "var(--ui-danger-bg-solid)",
	},
	{
		number: "PH·027",
		title: "Stage door, 19:10",
		meta: "Half-frame · Lisbon · 2019",
		key: "var(--ui-brand-bg-solid)",
	},
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 14rem), 1fr))",
					gap: "1.25rem",
					inlineSize: "100%",
					maxInlineSize: "48rem",
					paddingBlock: "1.5rem",
					alignItems: "start",
				}),
			]}
		>
			{SPECIMENS.map((specimen) => (
				<SpecimenLabel style={{ "--ui-specimen-label-key": specimen.key }}>
					<SpecimenLabel.Number>{specimen.number}</SpecimenLabel.Number>
					<SpecimenLabel.Title>{specimen.title}</SpecimenLabel.Title>
					<SpecimenLabel.Meta>{specimen.meta}</SpecimenLabel.Meta>
					{specimen.note ? <SpecimenLabel.Note>{specimen.note}</SpecimenLabel.Note> : null}
				</SpecimenLabel>
			))}
		</div>
	),
};
