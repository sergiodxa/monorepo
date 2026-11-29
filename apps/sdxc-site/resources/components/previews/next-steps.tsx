/**
 * Live preview for `NextSteps`: the hand-written path closing a quickstart, once as cards
 * and once as a ruled list, each link saying what it gets the reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { NextSteps } from "@sdxc/ui/docs";

/** One destination a block links to, and the line on what it gets the reader. */
interface Destination {
	title: string;
	href: string;
	description: string;
}

/** The three destinations both variants list. */
const ITEMS: Destination[] = [
	{
		title: "Route alerts",
		href: "#alerts",
		description: "Page the person on call instead of the whole team.",
	},
	{
		title: "Publish a status page",
		href: "#status-pages",
		description: "Tell customers what is down before they ask.",
	},
	{ title: "Invite your team", href: "#team", description: "Share monitors and on-call duty." },
];

/** The source the page shows, matching the markup below. */
const CODE = `<NextSteps aria-labelledby="next-steps">
	<NextSteps.Title id="next-steps">Next steps</NextSteps.Title>
	<NextSteps.List>
		<NextSteps.Item>
			<NextSteps.Link href="/docs/alerts">
				<NextSteps.LinkTitle>Route alerts</NextSteps.LinkTitle>
				<NextSteps.Description>
					Page the person on call instead of the whole team.
				</NextSteps.Description>
			</NextSteps.Link>
		</NextSteps.Item>
		{/* …one Item per destination */}
	</NextSteps.List>
</NextSteps>

<NextSteps variant="list">
	<NextSteps.Title>Related</NextSteps.Title>
	<NextSteps.List>{/* the same Items */}</NextSteps.List>
</NextSteps>`;

namespace Preview {
	export interface Props {
		variant: NextSteps.Variant;
		title: string;
		id?: string;
	}
}

/** One block listing {@link ITEMS} in the given variant. */
function Preview(handle: Handle<Preview.Props>) {
	return () => {
		let { variant, title, id } = handle.props;
		return (
			<NextSteps variant={variant} aria-labelledby={id}>
				<NextSteps.Title id={id}>{title}</NextSteps.Title>
				<NextSteps.List>
					{ITEMS.map((item) => (
						<NextSteps.Item key={item.href}>
							<NextSteps.Link href={item.href}>
								<NextSteps.LinkTitle>{item.title}</NextSteps.LinkTitle>
								<NextSteps.Description>{item.description}</NextSteps.Description>
							</NextSteps.Link>
						</NextSteps.Item>
					))}
				</NextSteps.List>
			</NextSteps>
		);
	};
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full"), vstack({ gap: 12, align: "stretch" })]}>
			<Preview variant="cards" title="Next steps" id="preview-next-steps" />
			<Preview variant="list" title="Related" />
		</div>
	),
};
