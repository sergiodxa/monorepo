/**
 * The frame of every admin form: the refusal notice, the sections the page puts inside, and
 * one Save for all of them beside the way out. Sections save together, since a record is
 * edited as a whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { hstack, vstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";
import { Alert, Button, Checkbox, Form, LinkButton } from "@sdxc/ui";
import { SaveShortcut, SettingsSection } from "@sdxc/ui/app";

/** Width of a field, long enough for a URL and short enough to read as a form. */
export const FIELD_MEASURE = "30rem";

export namespace AdminForm {
	export interface Labels {
		submit: string;
		cancel: string;
		/** Says the submission was refused, above the fields that say why. */
		invalid: string;
	}

	export interface Props {
		labels: Labels;
		/** Where leaving without saving goes. */
		cancelHref: string;
		/**
		 * Validation failures from the previous submission. `Form` routes each one to the
		 * field its path names, so a field needs no message threaded to it by hand.
		 */
		issues?: Form.Issue[];
		children: RemixNode;
	}
}

/** Renders the form; ⌘S saves it while focus is inside. */
export function AdminForm(handle: Handle<AdminForm.Props>) {
	return () => {
		let { labels, cancelHref, issues, children } = handle.props;

		return (
			<Form
				method="post"
				issues={issues}
				data-rmx-document=""
				mix={[vstack({ gap: 8, align: "stretch" })]}
			>
				{issues && issues.length > 0 && (
					<Alert color="danger" role="alert">
						<Alert.Content>
							<Alert.Description>{labels.invalid}</Alert.Description>
						</Alert.Content>
					</Alert>
				)}

				{children}

				<div mix={[hstack({ gap: 3, align: "center" })]}>
					<Button type="submit" color="brand">
						{labels.submit}
					</Button>
					<LinkButton href={cancelHref} color="neutral" variant="ghost">
						{labels.cancel}
					</LinkButton>
				</div>
				<SaveShortcut />
			</Form>
		);
	};
}

/** One yes-or-no choice on a row of its own, its words the size of the form's other text. */
export function CheckboxRow(
	handle: Handle<{ name: string; checked?: boolean; children: RemixNode }>,
) {
	return () => {
		let { name, checked, children } = handle.props;

		return (
			<SettingsSection.Row layout="stacked">
				<Checkbox name={name} color="brand" defaultChecked={checked}>
					<span mix={[text("sm")]}>{children}</span>
				</Checkbox>
			</SettingsSection.Row>
		);
	};
}
