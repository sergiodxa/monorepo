/**
 * A workspace form that shows its own issues when sent, and the page a failed submission comes back
 * to, with every value kept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import * as s from "@remix-run/data-schema";
import * as checks from "@remix-run/data-schema/checks";
import * as f from "@remix-run/data-schema/form-data";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { Alert } from "./alert.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { FieldError } from "./field-error.js";
import { Form } from "./form.js";
import { Label } from "./label.js";
import { NumberField } from "./number-field.js";
import { Select } from "./select.js";
import { TextField } from "./text-field.js";

/** The submission a new workspace is created from. */
const NewWorkspace = f.object({
	name: f.field(
		s
			.string()
			.refine(
				(value) => value.trim().length >= 2,
				"Give the workspace a name of at least two characters.",
			),
	),
	slug: f.field(
		s
			.string()
			.refine((value) => value.length > 0, "Pick the address teammates will use.")
			.refine(
				(value) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
				"Use lowercase letters, numbers and dashes.",
			),
	),
	ownerEmail: f.field(
		s.string().pipe({ ...checks.email(), message: "Enter the email address that owns billing." }),
	),
	terms: f.field(
		s
			.defaulted(s.string(), "")
			.refine((value) => value === "accepted", "Accept the terms to continue."),
	),
});

/** What a failed parse of a monitor's form reports. */
const MONITOR_ISSUES: readonly Form.Issue[] = [
	{ message: "Use a full URL, starting with https://.", path: ["url"] },
	{ message: "Check no more often than every 30 seconds.", path: ["interval"] },
];

/** A workspace form hydrated so sending it parses the values and shows the issues in place. */
export const CreateWorkspace = clientEntry(
	import.meta.url,
	function CreateWorkspace(handle: Handle) {
		let issues: readonly s.Issue[] = [];
		let created = false;

		return () => {
			let termsIssue = issues.find((issue) => issue.path?.[0] === "terms")?.message;

			return (
				<Form
					action="/workspaces"
					method="post"
					issues={issues}
					noValidate
					mix={[
						maxIs("26rem"),
						on<HTMLFormElement, "submit">("submit", (event) => {
							event.preventDefault();
							let result = s.parseSafe(NewWorkspace, new FormData(event.currentTarget));
							issues = result.success ? [] : result.issues;
							created = result.success;
							void handle.update();
						}),
					]}
				>
					{created ? <Alert color="success">Workspace created.</Alert> : null}
					<TextField name="name" required>
						<TextField.Label>Workspace name</TextField.Label>
						<TextField.Description>Shown in the sidebar and on invitations.</TextField.Description>
					</TextField>
					<TextField name="slug" required>
						<TextField.Label>Address</TextField.Label>
						<TextField.Description>
							Teammates reach the workspace at this.acme.dev.
						</TextField.Description>
					</TextField>
					<TextField name="ownerEmail" type="email" required>
						<TextField.Label>Billing owner</TextField.Label>
						<TextField.Description>Invoices and renewal notices go here.</TextField.Description>
					</TextField>
					<div mix={vstack({ gap: 2, align: "stretch" })}>
						<Label htmlFor="region">Data region</Label>
						<Select id="region" name="region">
							<Select.Option value="eu" selected>
								Europe — Frankfurt
							</Select.Option>
							<Select.Option value="us">United States — Iowa</Select.Option>
							<Select.Option value="ap">Asia Pacific — Sydney</Select.Option>
						</Select>
					</div>
					<NumberField>
						<Label htmlFor="seats">Seats to reserve</Label>
						<NumberField.Group>
							<NumberField.DecrementButton aria-label="One fewer seat" />
							<NumberField.Input id="seats" name="seats" min={1} max={200} defaultValue={10} />
							<NumberField.IncrementButton aria-label="One more seat" />
						</NumberField.Group>
					</NumberField>
					<div mix={vstack({ gap: 2, align: "stretch" })}>
						<Checkbox
							name="terms"
							value="accepted"
							required
							aria-describedby="terms-error"
							aria-invalid={termsIssue ? "true" : undefined}
						>
							I accept the data processing agreement
						</Checkbox>
						<FieldError id="terms-error" hidden={!termsIssue}>
							{termsIssue}
						</FieldError>
					</div>
					<Button type="submit">Create workspace</Button>
				</Form>
			);
		};
	},
);

export default {
	createAWorkspace: () => <CreateWorkspace />,
	afterAFailedSubmission: () => (
		<Form method="post" action="/monitors/api" issues={MONITOR_ISSUES} mix={maxIs("26rem")}>
			<TextField name="name" defaultValue="API" required>
				<TextField.Label>Name</TextField.Label>
			</TextField>
			<TextField name="url" defaultValue="api.acme.dev/health" required>
				<TextField.Label>URL</TextField.Label>
			</TextField>
			<TextField name="interval" type="number" defaultValue="5">
				<TextField.Label>Check every (seconds)</TextField.Label>
			</TextField>
			<Button type="submit">Save monitor</Button>
		</Form>
	),
} satisfies Stories;
