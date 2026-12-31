/**
 * The mark beside the chosen option, as a check in a sort menu and as the line under a tab. Pick
 * another and the mark moves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";
import { CheckIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg } from "@sdxc/u/color";
import { absolute, hstack, insBe, insIe, insIs, relative, vstack } from "@sdxc/u/layout";
import { bs, is, maxIs, p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { ariaChecked } from "../mixins/index.js";

import { Header } from "./header.js";
import { SelectionIndicator } from "./selection-indicator.js";
import { Tabs } from "./tabs.js";

/** The orders the sort menu offers. */
const ORDERS = [
	{ value: "recent", label: "Most recent" },
	{ value: "downloads", label: "Most downloaded" },
	{ value: "name", label: "Name, A to Z" },
	{ value: "size", label: "Smallest bundle" },
];

/** The tabs the strip offers. */
const SECTIONS = [
	{ id: "profile", label: "Profile" },
	{ id: "billing", label: "Billing" },
	{ id: "members", label: "Members" },
];

/** A sort menu whose check moves to the picked order. */
export const SortMenu = clientEntry(import.meta.url, function SortMenu(handle: Handle) {
	let selected = "downloads";

	/** Moves the mark to the row whose radio just changed. */
	function readOrder(event: Event) {
		let target = event.target;
		if (!(target instanceof HTMLInputElement)) return;
		selected = target.value;
		void handle.update();
	}

	return () => (
		<div
			role="group"
			aria-labelledby="sort-heading"
			mix={[
				vstack({ gap: 0, align: "stretch" }),
				is("full"),
				maxIs("16rem"),
				on<HTMLDivElement, "change">("change", readOrder),
			]}
		>
			<Header id="sort-heading">Sort packages by</Header>
			{ORDERS.map((order) => (
				<label
					key={order.value}
					mix={[
						hstack({ gap: 2, align: "center" }),
						p(2),
						text("sm"),
						css({ cursor: "pointer", borderRadius: "var(--ui-radius-md)" }),
					]}
				>
					<SelectionIndicator aria-selected={order.value === selected ? "true" : "false"}>
						<CheckIcon />
					</SelectionIndicator>
					<input
						type="radio"
						name="order"
						value={order.value}
						checked={order.value === selected}
						mix={[ariaChecked(), visuallyHidden()]}
					/>
					{order.label}
				</label>
			))}
		</div>
	);
});

/** A tab strip whose underline follows the pressed tab. */
export const TabUnderline = clientEntry(import.meta.url, function TabUnderline(handle: Handle) {
	let active = "billing";

	return () => (
		<Tabs mix={[is("full"), maxIs("24rem")]}>
			<Tabs.List aria-label="Settings sections">
				{SECTIONS.map((section) => (
					<Tabs.Tab
						key={section.id}
						href={`#${section.id}`}
						aria-selected={active === section.id ? "true" : "false"}
						mix={[
							relative(),
							on<HTMLAnchorElement, "click">("click", (event) => {
								event.preventDefault();
								active = section.id;
								void handle.update();
							}),
						]}
					>
						{section.label}
						<SelectionIndicator
							aria-selected={active === section.id ? "true" : "false"}
							mix={[
								absolute(),
								insIs(0),
								insIe(0),
								insBe("-0.125rem"),
								is("auto"),
								bs("0.125rem"),
								bg("brand.solid"),
							]}
						/>
					</Tabs.Tab>
				))}
			</Tabs.List>
		</Tabs>
	);
});

export default {
	sortMenu: () => <SortMenu />,
	tabUnderline: () => <TabUnderline />,
} satisfies Stories;
