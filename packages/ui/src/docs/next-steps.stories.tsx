/**
 * Where a page sends its reader next, as cards that fill the width and as a ruled list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { NextSteps } from "./next-steps.js";

/** The three destinations both variants list. */
const ITEMS = [
	{
		title: "Route alerts",
		href: "/docs/alerts",
		description: "Page the person on call instead of the whole team.",
	},
	{
		title: "Publish a status page",
		href: "/docs/status-pages",
		description: "Tell customers what is down before they ask.",
	},
	{
		title: "Invite your team",
		href: "/docs/team",
		description: "Share monitors and on-call duty.",
	},
];

/** One block listing {@link ITEMS} in the given variant. */
function Destinations(handle: Handle<{ variant: NextSteps.Variant; title: string }>) {
	return () => (
		<NextSteps variant={handle.props.variant}>
			<NextSteps.Title>{handle.props.title}</NextSteps.Title>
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
}

export default {
	cards: () => <Destinations variant="cards" title="Next steps" />,
	list: () => <Destinations variant="list" title="Related" />,
} satisfies Stories;
