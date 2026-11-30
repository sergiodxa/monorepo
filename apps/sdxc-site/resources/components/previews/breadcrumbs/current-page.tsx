/**
 * Live example for `Breadcrumbs.Current`: a trail whose last segment is the page being read,
 * set as plain text marked current and spaced from its separator like the links before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Breadcrumbs } from "@sdxc/ui";

/** The source the page shows, matching the markup below. */
const CODE = `<Breadcrumbs aria-label="Breadcrumb">
	<Breadcrumbs.List>
		<Breadcrumbs.Item>
			<Breadcrumbs.Link href="/">Home</Breadcrumbs.Link>
		</Breadcrumbs.Item>
		<Breadcrumbs.Item>
			<Breadcrumbs.Link href="/garden">Garden</Breadcrumbs.Link>
		</Breadcrumbs.Item>
		<Breadcrumbs.Item>
			<Breadcrumbs.Current>Index cards</Breadcrumbs.Current>
		</Breadcrumbs.Item>
	</Breadcrumbs.List>
</Breadcrumbs>`;

/** What the preview registry reads: the title, the source to show, and the trail to draw. */
export default {
	title: "Ending on the current page",
	code: CODE,
	render: () => (
		<Breadcrumbs aria-label="Breadcrumb">
			<Breadcrumbs.List>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="#home">Home</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="#garden">Garden</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Current>Index cards</Breadcrumbs.Current>
				</Breadcrumbs.Item>
			</Breadcrumbs.List>
		</Breadcrumbs>
	),
};
