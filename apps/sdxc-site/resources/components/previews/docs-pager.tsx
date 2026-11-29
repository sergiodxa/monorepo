/**
 * Live preview for `DocsPager`: the foot of a guide whose previous page sits in the same
 * section and whose next page crosses into another, so the next card names its section.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { DocsPager } from "@sdxc/ui/docs";

/** The source the page shows, matching the markup below. */
const CODE = `let { previous, next } = findNeighbours(tree, "/docs/monitors/http");

<DocsPager aria-label="Pagination">
	<DocsPager.Link direction="previous" href={previous.href}>
		<DocsPager.Label>Previous</DocsPager.Label>
		<DocsPager.Title>{previous.title}</DocsPager.Title>
	</DocsPager.Link>
	<DocsPager.Link direction="next" href={next.href}>
		<DocsPager.Label>
			Next
			{next.section !== "Monitors" ? <DocsPager.Section>{next.section}</DocsPager.Section> : null}
		</DocsPager.Label>
		<DocsPager.Title>{next.title}</DocsPager.Title>
	</DocsPager.Link>
</DocsPager>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full")]}>
			<DocsPager aria-label="Pagination">
				<DocsPager.Link direction="previous" href="#add-a-monitor">
					<DocsPager.Label>Previous</DocsPager.Label>
					<DocsPager.Title>Add a monitor</DocsPager.Title>
				</DocsPager.Link>
				<DocsPager.Link direction="next" href="#alerts">
					<DocsPager.Label>
						Next
						<DocsPager.Section>Alerts</DocsPager.Section>
					</DocsPager.Label>
					<DocsPager.Title>Route alerts to the person on call</DocsPager.Title>
				</DocsPager.Link>
			</DocsPager>
		</div>
	),
};
