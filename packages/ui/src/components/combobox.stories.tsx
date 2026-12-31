/**
 * A time zone field that opens its list from the button and narrows it as you type a city, a country
 * or an offset.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import * as combobox from "@remix-run/ui/combobox";
import { rounded } from "@sdxc/u/effects";
import { cursor } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { overflowY } from "@sdxc/u/overflow";
import { maxBs, maxIs } from "@sdxc/u/size";

import { comboboxFilter } from "../mixins/index.js";
import { floatingSurface, surfaceInset } from "../styles/index.js";

import { ComboBox } from "./combobox.js";
import { Description } from "./description.js";
import { Item } from "./item.js";
import { Label } from "./label.js";

/** The zones a scheduling form offers, each found by city, country or offset. */
const ZONES = [
	{
		value: "Europe/Madrid",
		label: "Madrid",
		detail: "CEST · UTC+2",
		search: ["madrid", "spain", "utc+2", "cest"],
	},
	{
		value: "Europe/London",
		label: "London",
		detail: "BST · UTC+1",
		search: ["london", "uk", "utc+1", "bst"],
	},
	{
		value: "America/New_York",
		label: "New York",
		detail: "EDT · UTC−4",
		search: ["new york", "nyc", "usa", "utc-4", "edt"],
	},
	{
		value: "America/Sao_Paulo",
		label: "São Paulo",
		detail: "BRT · UTC−3",
		search: ["sao paulo", "brazil", "utc-3", "brt"],
	},
	{
		value: "Asia/Tokyo",
		label: "Tokyo",
		detail: "JST · UTC+9",
		search: ["tokyo", "japan", "utc+9", "jst"],
	},
	{
		value: "Asia/Kolkata",
		label: "Kolkata",
		detail: "IST · UTC+5:30",
		search: ["kolkata", "india", "utc+5:30", "ist"],
	},
	{
		value: "Australia/Sydney",
		label: "Sydney",
		detail: "AEST · UTC+10",
		search: ["sydney", "australia", "utc+10", "aest"],
	},
	{
		value: "Africa/Lagos",
		label: "Lagos",
		detail: "WAT · UTC+1",
		search: ["lagos", "nigeria", "utc+1", "wat"],
	},
];

/**
 * A time zone field hydrated so the draft text drives the list and the pick shows beneath it. Its
 * button sends the field the arrow key that opens the list, and `open` presses it as the story loads.
 */
export const TimeZoneField = clientEntry(
	import.meta.url,
	function TimeZoneField(handle: Handle<{ open?: boolean }>) {
		let committed: string | null = null;

		return () => (
			<combobox.Context name="timezone">
				<ComboBox
					mix={[
						maxIs("24rem"),
						combobox.onComboboxChange<HTMLDivElement>((event) => {
							committed = event.value;
							void handle.update();
						}),
					]}
				>
					<Label htmlFor="timezone">Time zone</Label>
					<ComboBox.Group>
						<ComboBox.Input
							id="timezone"
							placeholder="Search a city, country or offset"
							mix={comboboxFilter()}
						/>
						<ComboBox.Button
							aria-label="Show every time zone"
							data-story-press={handle.props.open ? "" : undefined}
							mix={on<HTMLButtonElement, "click">("click", (event) => {
								let input = event.currentTarget.ownerDocument.getElementById("timezone");
								input?.focus();
								input?.dispatchEvent(
									new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
								);
							})}
						/>
					</ComboBox.Group>
					<combobox.PopoverContext>
						<div
							mix={[
								floatingSurface(),
								surfaceInset(),
								combobox.popover(),
								maxBs("13rem"),
								overflowY("auto"),
							]}
						>
							<div mix={[vstack({ gap: 0, align: "stretch" }), combobox.list()]}>
								{ZONES.map((zone) => (
									<Item
										key={zone.value}
										mix={[
											rounded("md"),
											cursor("pointer"),
											combobox.option({
												label: zone.label,
												value: zone.value,
												searchValue: zone.search,
											}),
										]}
									>
										<Item.Content>
											<Item.Title>{zone.label}</Item.Title>
											<Item.Description>{zone.detail}</Item.Description>
										</Item.Content>
									</Item>
								))}
							</div>
						</div>
					</combobox.PopoverContext>
					<input type="hidden" mix={combobox.hiddenInput()} />
					<Description>
						Meeting invitations are sent in this zone. Submitted value: {committed ?? "none yet"}
					</Description>
				</ComboBox>
			</combobox.Context>
		);
	},
);

export default {
	timeZones: () => <TimeZoneField />,
	open: () => <TimeZoneField open />,
} satisfies Stories;
