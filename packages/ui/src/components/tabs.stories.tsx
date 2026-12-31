/**
 * Tabs over the panel each one opens, across the top and down the side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";
import { bs, is, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Tabs } from "./tabs.js";
import { Text } from "./text.js";

/** The tabs and what each one's panel says. */
const SECTIONS = [
	{
		id: "profile",
		label: "Profile",
		heading: "Public profile",
		body: "Your name, avatar and bio as everyone else sees them.",
	},
	{
		id: "billing",
		label: "Billing",
		heading: "Billing",
		body: "Pro plan, billed yearly. The next invoice is due on 1 October.",
	},
	{
		id: "members",
		label: "Members",
		heading: "Members",
		body: "Five people, two of them administrators. Invites expire after a week.",
	},
];

/** Every tab is this size along the list, which is what lets the list place its own marker. */
const TAB_SIZE = { horizontal: "6rem", vertical: "2.25rem" };

/** A tab strip whose marker and panel follow the pressed tab. */
export const SettingsTabs = clientEntry(
	import.meta.url,
	function SettingsTabs(handle: Handle<{ orientation: Tabs.Orientation }>) {
		let activeIndex = 0;

		return () => {
			let { orientation } = handle.props;
			let size = TAB_SIZE[orientation];
			let active = SECTIONS[activeIndex];

			return (
				<Tabs orientation={orientation} mix={[is("full"), maxIs("28rem")]}>
					<Tabs.List aria-label="Settings sections" activeIndex={activeIndex} tabSize={size}>
						{SECTIONS.map((section, index) => (
							<Tabs.Tab
								key={section.id}
								href={`#${section.id}`}
								aria-selected={index === activeIndex ? "true" : "false"}
								mix={[
									orientation === "vertical" ? bs(size) : is(size),
									on<HTMLAnchorElement, "click">("click", (event) => {
										event.preventDefault();
										activeIndex = index;
										void handle.update();
									}),
								]}
							>
								{section.label}
							</Tabs.Tab>
						))}
					</Tabs.List>
					<Tabs.Panels>
						<Tabs.Panel aria-label={active?.heading} mix={vstack({ gap: 2, align: "start" })}>
							<span mix={[text("base"), weight("semibold")]}>{active?.heading}</span>
							<Text>{active?.body}</Text>
						</Tabs.Panel>
					</Tabs.Panels>
				</Tabs>
			);
		};
	},
);

export default {
	horizontal: () => <SettingsTabs orientation="horizontal" />,
	vertical: () => <SettingsTabs orientation="vertical" />,
} satisfies Stories;
