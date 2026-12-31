/**
 * A grouped list to pick one project from with the arrow keys and typing, and one that takes several
 * choices and submits them without a script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import * as listbox from "@remix-run/ui/listbox";
import { vstack } from "@sdxc/u/layout";
import { m, maxIs } from "@sdxc/u/size";

import { listboxKeys } from "../mixins/index.js";

import { Header } from "./header.js";
import { ListBox } from "./listbox.js";
import { Section } from "./section.js";

/** The projects an issue can move to. */
const GROUPS = [
	{
		id: "active",
		label: "Active",
		options: [
			{ value: "design-system", label: "Design system" },
			{ value: "docs-site", label: "Documentation site" },
			{ value: "billing", label: "Billing" },
			{ value: "mobile", label: "Mobile app" },
		],
	},
	{
		id: "archived",
		label: "Archived",
		options: [
			{ value: "marketing-2025", label: "Marketing 2025" },
			{ value: "legacy-api", label: "Legacy API", disabled: true },
			{ value: "prototypes", label: "Prototypes" },
		],
	},
];

/** Holds the picked and the active project, which the keyboard moves apart. */
export const ProjectPicker = clientEntry(import.meta.url, function ProjectPicker(handle: Handle) {
	let value = "docs-site";
	let activeValue: listbox.ListboxValue = "docs-site";

	return () => (
		<listbox.Context
			value={value}
			activeValue={activeValue}
			onSelect={(next) => {
				value = next ?? value;
				void handle.update();
			}}
			onHighlight={(next) => {
				activeValue = next;
				void handle.update();
			}}
		>
			<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("20rem")]}>
				<Header mix={m(0)}>Move issue to</Header>
				<ListBox
					role="listbox"
					tabIndex={0}
					aria-label="Move issue to"
					name="projectId"
					mix={listboxKeys()}
				>
					{GROUPS.map((group) => (
						<Section key={group.id} aria-labelledby={`${group.id}-heading`}>
							<Header id={`${group.id}-heading`}>{group.label}</Header>
							{group.options.map((option) => (
								<ListBox.Item
									key={option.value}
									value={option.value}
									checked={value === option.value}
									disabled={option.disabled}
									mix={listbox.option({
										value: option.value,
										label: option.label,
										disabled: option.disabled,
									})}
								>
									{option.label}
								</ListBox.Item>
							))}
						</Section>
					))}
				</ListBox>
			</div>
		</listbox.Context>
	);
});

export default {
	pickOne: () => <ProjectPicker />,
	pickSeveral: () => (
		<ListBox aria-label="Notifications" multiple mix={maxIs("20rem")}>
			<Section aria-labelledby="channels-heading">
				<Header id="channels-heading">Channels</Header>
				<ListBox.Item value="email" defaultChecked>
					Email
				</ListBox.Item>
				<ListBox.Item value="sms">SMS</ListBox.Item>
				<ListBox.Item value="push" defaultChecked>
					Push notifications
				</ListBox.Item>
			</Section>
		</ListBox>
	),
} satisfies Stories;
