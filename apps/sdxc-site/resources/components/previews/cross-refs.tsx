/**
 * Live preview for `CrossRefs`: three objects from other collections kept near this one, each
 * a label that links to it with the owner's reason, leaning as if pinned up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { CrossRefs } from "@sdxc/ui/personal/cross-refs";

/** The source the page shows, matching the markup below. */
const CODE = `import { CrossRefs } from "@sdxc/ui/personal";

<h2 id="kept-near">Kept near it</h2>
<CrossRefs items={related} tilt={1} aria-labelledby="kept-near">
	{(ref) => (
		<CrossRefs.Item href={ref.href}>
			<CrossRefs.Kind style={\`--ui-cross-refs-kind-color: \${ref.color}\`}>
				{ref.number} · {ref.collection}
			</CrossRefs.Kind>
			<CrossRefs.Title>{ref.title}</CrossRefs.Title>
			<CrossRefs.Reason>{ref.because}</CrossRefs.Reason>
		</CrossRefs.Item>
	)}
</CrossRefs>`;

/** Three related objects from other collections. */
const RELATED = [
	{
		number: "C.0412",
		collection: "Records",
		hue: 25,
		title: "Saudade for machines",
		because: "Recorded the same foggy week the photograph was taken.",
	},
	{
		number: "F.0031",
		collection: "Keys",
		hue: 145,
		title: "The ferry locker key",
		because: "Found two lockers down from where this film was shot.",
	},
	{
		number: "B.0207",
		collection: "Films",
		hue: 280,
		title: "Night Ferry, 1958",
		because: "The same crossing, sixty years earlier.",
	},
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "52rem", paddingBlock: "1.5rem" })]}>
			<CrossRefs items={RELATED} tilt={1} aria-label="Kept near it">
				{(ref) => (
					<CrossRefs.Item href="#">
						<CrossRefs.Kind style={`--ui-cross-refs-kind-color: oklch(0.62 0.14 ${ref.hue})`}>
							{ref.number} · {ref.collection}
						</CrossRefs.Kind>
						<CrossRefs.Title>{ref.title}</CrossRefs.Title>
						<CrossRefs.Reason>{ref.because}</CrossRefs.Reason>
					</CrossRefs.Item>
				)}
			</CrossRefs>
		</div>
	),
};
