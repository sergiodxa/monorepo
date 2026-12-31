/**
 * Seats and a budget to step by pressing or holding the buttons, and the field invalid and disabled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import {
	NUMBER_FIELD_STEP_DOWN_COMMAND,
	NUMBER_FIELD_STEP_UP_COMMAND,
	stepper,
} from "../mixins/index.js";

import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { Label } from "./label.js";
import { NumberField } from "./number-field.js";

/** What one seat costs a month. */
const PRICE_PER_SEAT = 12;

/** The two fields with their step buttons wired, and a subtotal that follows the seats. */
export const PlanForm = clientEntry(import.meta.url, function PlanForm(handle: Handle) {
	let seats = "3";

	return () => {
		let count = Number.parseInt(seats, 10);

		return (
			<div mix={[vstack({ gap: 5, align: "stretch" }), maxIs("20rem")]}>
				<NumberField>
					<Label htmlFor="seats">Seats</Label>
					<NumberField.Group mix={stepper()}>
						<NumberField.DecrementButton
							aria-label="One seat fewer"
							command={NUMBER_FIELD_STEP_DOWN_COMMAND}
							commandfor="seats"
						/>
						<NumberField.Input
							id="seats"
							name="seats"
							min={1}
							max={50}
							step={1}
							value={seats}
							aria-describedby="seats-hint"
							mix={on<HTMLInputElement, "input">("input", (event) => {
								seats = event.currentTarget.value;
								void handle.update();
							})}
						/>
						<NumberField.IncrementButton
							aria-label="One seat more"
							command={NUMBER_FIELD_STEP_UP_COMMAND}
							commandfor="seats"
						/>
					</NumberField.Group>
					<Description id="seats-hint">Hold a step button to run through the range.</Description>
				</NumberField>
				<NumberField>
					<Label htmlFor="budget">Monthly budget</Label>
					<NumberField.Group mix={stepper({ holdIntervalMs: 40 })}>
						<NumberField.DecrementButton
							aria-label="Lower the budget"
							command={NUMBER_FIELD_STEP_DOWN_COMMAND}
							commandfor="budget"
						/>
						<NumberField.Input
							id="budget"
							name="budget"
							min={0}
							max={10000}
							step={0.5}
							defaultValue={250}
							aria-describedby="budget-hint"
						/>
						<NumberField.IncrementButton
							aria-label="Raise the budget"
							command={NUMBER_FIELD_STEP_UP_COMMAND}
							commandfor="budget"
						/>
					</NumberField.Group>
					<Description id="budget-hint">Steps by 0.50.</Description>
				</NumberField>
				<div mix={hstack({ gap: 2, justify: "between" })}>
					<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>Subtotal</span>
					<span mix={[text("sm"), fg("neutral")]}>
						{Number.isNaN(count) ? "—" : `$${count * PRICE_PER_SEAT} / month`}
					</span>
				</div>
			</div>
		);
	};
});

export default {
	planForm: () => <PlanForm />,
	invalid: () => (
		<NumberField mix={maxIs("20rem")}>
			<Label htmlFor="guests">Guests</Label>
			<NumberField.Group>
				<NumberField.DecrementButton aria-label="One guest fewer" />
				<NumberField.Input
					id="guests"
					name="guests"
					max={8}
					defaultValue={12}
					aria-invalid="true"
					aria-describedby="guests-error"
				/>
				<NumberField.IncrementButton aria-label="One guest more" />
			</NumberField.Group>
			<FieldError id="guests-error">The cabin sleeps 8 at most.</FieldError>
		</NumberField>
	),
	disabled: () => (
		<NumberField mix={maxIs("20rem")}>
			<Label htmlFor="retries">Retries</Label>
			<NumberField.Group>
				<NumberField.DecrementButton aria-label="One retry fewer" disabled />
				<NumberField.Input id="retries" name="retries" defaultValue={3} disabled />
				<NumberField.IncrementButton aria-label="One retry more" disabled />
			</NumberField.Group>
		</NumberField>
	),
} satisfies Stories;
