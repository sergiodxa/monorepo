/**
 * The date picker composed from its label, its field and a hint, holding a day and still empty.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { DatePicker } from "./date-picker.js";
import { Description } from "./description.js";
import { Input } from "./input.js";
import { Label } from "./label.js";

export default {
	withADay: () => (
		<DatePicker mix={[vstack({ gap: 2, align: "stretch" }), maxIs("18rem")]}>
			<Label htmlFor="rotation-start">Start date</Label>
			<DatePicker.Group>
				<Input
					id="rotation-start"
					type="date"
					name="startDate"
					defaultValue="2026-09-15"
					aria-describedby="rotation-start-note"
				/>
			</DatePicker.Group>
			<Description id="rotation-start-note">
				Ana takes the pager at 09:00 UTC on this day.
			</Description>
		</DatePicker>
	),
	empty: () => (
		<DatePicker mix={maxIs("18rem")}>
			<Label htmlFor="contract-start">Contract start</Label>
			<DatePicker.Group>
				<Input id="contract-start" type="date" name="contractStart" />
			</DatePicker.Group>
		</DatePicker>
	),
} satisfies Stories;
