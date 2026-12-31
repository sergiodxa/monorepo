/**
 * The time field bounded to a working day, refused, and locked, plus a shift that takes two of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { Button } from "./button.js";
import { Card } from "./card.js";
import { TimeField } from "./time-field.js";

/** A quarter of an hour in seconds, the step the shifts are planned in. */
const QUARTER_HOUR = 900;

export default {
	withHint: () => (
		<TimeField name="reminderTime" min="09:00" max="18:00">
			<TimeField.Label>Reminder time</TimeField.Label>
			<TimeField.Description>Acme sends reminders between 09:00 and 18:00.</TimeField.Description>
		</TimeField>
	),
	refused: () => (
		<TimeField name="endTime" defaultValue="09:00">
			<TimeField.Label>End time</TimeField.Label>
			<TimeField.Error>The meeting ends before it starts at 10:00.</TimeField.Error>
		</TimeField>
	),
	disabled: () => (
		<TimeField name="cutoff" defaultValue="17:00" disabled>
			<TimeField.Label>Order cutoff</TimeField.Label>
			<TimeField.Description>Set by the warehouse.</TimeField.Description>
		</TimeField>
	),
	shift: () => (
		<form method="post" action="/rota" mix={[is("full"), maxIs("26rem")]}>
			<Card>
				<Card.Header>
					<Card.Title>Thursday 24 September</Card.Title>
					<Card.Description>Front desk · Ana Ruiz</Card.Description>
				</Card.Header>
				<Card.Content mix={vstack({ gap: 4, align: "stretch" })}>
					<TimeField
						name="startTime"
						required
						min="09:00"
						max="17:00"
						step={QUARTER_HOUR}
						defaultValue="09:30"
					>
						<TimeField.Label>Shift starts</TimeField.Label>
						<TimeField.Description>
							Between 09:00 and 17:00, in quarter-hour steps.
						</TimeField.Description>
					</TimeField>
					<TimeField
						name="endTime"
						required
						min="09:00"
						max="17:00"
						step={QUARTER_HOUR}
						defaultValue="13:45"
					>
						<TimeField.Label>Shift ends</TimeField.Label>
					</TimeField>
				</Card.Content>
				<Card.Footer mix={hstack({ gap: 2, align: "center", justify: "end" })}>
					<Button type="submit">Save the shift</Button>
				</Card.Footer>
			</Card>
		</form>
	),
} satisfies Stories;
