/**
 * An inbox to select with the pointer or the keyboard, whose actions wait for a selection, and a
 * list laid out as tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, ref } from "@remix-run/component";
import { ArchiveIcon, ImageIcon, MailIcon, TrashIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { basis, grow, hstack, shrink, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { text, truncate, weight } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";

import { SelectionModel } from "./behaviors/selection-model.js";
import { GridList } from "./grid-list.js";
import { gridListKeys } from "./mixins/grid-list-keys.js";

/** The thread rows the list holds, grouped the way an inbox groups by arrival. */
const THREADS = [
	{
		id: "thread-1",
		section: "Today",
		from: "Marta Ruiz",
		subject: "Q3 invoice is ready",
		preview: "Attached, due the 30th.",
	},
	{
		id: "thread-2",
		section: "Today",
		from: "Deploy bot",
		subject: "api-gateway deployed to production",
		preview: "12 commits, 4 minutes.",
	},
	{
		id: "thread-3",
		section: "Earlier this week",
		from: "Tomás Oliveira",
		subject: "Re: onboarding copy",
		preview: "Two notes on the second screen.",
	},
	{
		id: "thread-4",
		section: "Earlier this week",
		from: "Security",
		subject: "New sign-in from Lisbon",
		preview: "Chrome on macOS, 14:02.",
	},
];

/** The section headings, in the order the list shows them. */
const SECTIONS = ["Today", "Earlier this week"];

/** An inbox list, hydrated so arrows, Space, Shift-arrow and clicks all reach the model. */
export const Inbox = clientEntry(import.meta.url, function Inbox(handle: Handle) {
	let model = new SelectionModel({ keys: THREADS.map((thread) => thread.id) });

	let followSelection = ref((_node, signal) => {
		model.addEventListener("change", () => void handle.update(), { signal });
	});

	return () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), is("100%"), maxIs("28rem"), followSelection]}>
			<div mix={[hstack({ gap: 2, align: "center" })]}>
				<Button variant="outline" color="neutral" size="sm" disabled={model.isEmpty}>
					<ArchiveIcon />
					Archive
				</Button>
				<Button variant="outline" color="danger" size="sm" disabled={model.isEmpty}>
					<TrashIcon />
					Delete
				</Button>
				<Badge color="neutral">{String(model.size)} selected</Badge>
			</div>

			<GridList aria-label="Inbox" mix={[gridListKeys(model)]}>
				{SECTIONS.map((section) => (
					<GridList.Section key={section} aria-labelledby={`inbox-${section}`}>
						<GridList.Header id={`inbox-${section}`}>{section}</GridList.Header>
						{THREADS.filter((thread) => thread.section === section).map((thread) => (
							<GridList.Item key={thread.id} id={thread.id}>
								<MailIcon aria-hidden="true" />
								<span mix={[text("sm"), weight("medium"), is("7rem"), shrink(), truncate()]}>
									{thread.from}
								</span>
								<span mix={[text("sm"), weight("medium"), basis(0), grow(), truncate()]}>
									{thread.subject}
								</span>
								<span mix={[text("sm"), fg("neutral"), basis(0), grow(), truncate()]}>
									{thread.preview}
								</span>
							</GridList.Item>
						))}
					</GridList.Section>
				))}
			</GridList>
		</div>
	);
});

export default {
	inbox: () => <Inbox />,
	gridLayout: () => (
		<GridList aria-label="Gallery" layout="grid" mix={[is("100%"), maxIs("24rem")]}>
			<GridList.Item id="photo-1">
				<ImageIcon />
				Sunset
			</GridList.Item>
			<GridList.Item id="photo-2">
				<ImageIcon />
				Harbor
			</GridList.Item>
			<GridList.Item id="photo-3">
				<ImageIcon />
				Lighthouse
			</GridList.Item>
			<GridList.Item id="photo-4">
				<ImageIcon />
				Old town
			</GridList.Item>
		</GridList>
	),
} satisfies Stories;
