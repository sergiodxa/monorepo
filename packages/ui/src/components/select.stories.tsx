/**
 * The select in a form, grouped with its value in the trigger, refused, and locked. Press one to see
 * its list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { FieldError } from "./field-error.js";
import { Label } from "./label.js";
import { Select } from "./select.js";
import { Text } from "./text.js";

/** Every region the picker offers, under the continent the list groups it by. */
const REGIONS = [
	{
		continent: "Americas",
		cities: [
			{ code: "iad", name: "Washington, D.C.", latency: "28 ms" },
			{ code: "sjc", name: "San José", latency: "64 ms" },
			{ code: "gru", name: "São Paulo", latency: "112 ms" },
		],
	},
	{
		continent: "Europe",
		cities: [
			{ code: "cdg", name: "Paris", latency: "91 ms" },
			{ code: "fra", name: "Frankfurt", latency: "96 ms" },
		],
	},
	{ continent: "Asia", cities: [{ code: "nrt", name: "Tokyo", latency: "148 ms" }] },
];

/** A region picker whose caption follows the choice. */
export const RegionPicker = clientEntry(import.meta.url, function RegionPicker(handle: Handle) {
	let code = "cdg";

	/** Takes the chosen region from the change, which bubbles out of the select. */
	function readRegion(event: Event) {
		let target = event.target;
		if (!(target instanceof HTMLSelectElement)) return;
		code = target.value;
		void handle.update();
	}

	return () => {
		let selected = REGIONS.flatMap((region) => region.cities).find((city) => city.code === code);

		return (
			<div
				mix={[
					vstack({ gap: 2, align: "stretch" }),
					is("full"),
					maxIs("20rem"),
					on<HTMLDivElement, "change">("change", readRegion),
				]}
			>
				<Label htmlFor="region">Primary region</Label>
				<Select id="region" name="region" color="brand">
					<Select.Trigger>
						<Select.Value />
					</Select.Trigger>
					{REGIONS.map((region) => (
						<Select.Group key={region.continent} label={region.continent}>
							{region.cities.map((city) => (
								<Select.Option key={city.code} value={city.code} selected={city.code === code}>
									{city.name}
								</Select.Option>
							))}
						</Select.Group>
					))}
				</Select>
				<Text>Median latency from Madrid: {selected?.latency}</Text>
			</div>
		);
	};
});

export default {
	regions: () => <RegionPicker />,
	plans: () => (
		<Select aria-label="Plan" name="plan" color="brand">
			<Select.Trigger />
			<Select.Group label="Personal">
				<Select.Option value="free">Free</Select.Option>
				<Select.Option value="pro" selected>
					Pro
				</Select.Option>
			</Select.Group>
			<Select.Group label="Business">
				<Select.Option value="team">Team</Select.Option>
				<Select.Option value="enterprise">Enterprise</Select.Option>
			</Select.Group>
		</Select>
	),
	refused: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), is("full"), maxIs("20rem")]}>
			<Label htmlFor="role">Role</Label>
			<Select id="role" name="role" aria-invalid="true" aria-describedby="role-error">
				<Select.Option value="">Choose a role</Select.Option>
				<Select.Option value="admin">Administrator</Select.Option>
				<Select.Option value="member">Member</Select.Option>
			</Select>
			<FieldError id="role-error">Choose what this person can do.</FieldError>
		</div>
	),
	disabled: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), is("full"), maxIs("20rem")]}>
			<Label htmlFor="currency">Billing currency</Label>
			<Select id="currency" name="currency" disabled>
				<Select.Option value="eur">Euro</Select.Option>
			</Select>
		</div>
	),
} satisfies Stories;
