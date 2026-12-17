/**
 * The frame of every admin form: the sections the page puts inside, and one Save for all of
 * them beside the way out. A refusal is said there too, since the field that caused it may be
 * off the screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { m, mis } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Button, Checkbox, Description, Form, LinkButton, Text } from "@sdxc/ui";
import { SaveShortcut, SettingsSection } from "@sdxc/ui/app";

export namespace AdminForm {
	export interface Labels {
		submit: string;
		cancel: string;
		/** Says the submission was refused, beside the button that was pressed. */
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
		/** Set by a form with a file in it, which a plain form would post as its name alone. */
		encType?: "multipart/form-data";
		children: RemixNode;
	}
}

/** Renders the form; ⌘S saves it while focus is inside. */
export function AdminForm(handle: Handle<AdminForm.Props>) {
	return () => {
		let { labels, cancelHref, issues, encType, children } = handle.props;

		return (
			<Form
				method="post"
				encType={encType}
				issues={issues}
				data-rmx-document=""
				mix={[vstack({ gap: 8, align: "stretch" })]}
			>
				{children}

				<div mix={[hstack({ gap: 3, align: "center" }), flexWrap("wrap")]}>
					<Button type="submit" color="brand">
						{labels.submit}
					</Button>
					<LinkButton href={cancelHref} color="neutral" variant="ghost">
						{labels.cancel}
					</LinkButton>
					{issues && issues.length > 0 && (
						<Text role="alert" mix={[m(0), fg("danger"), text("sm")]}>
							{labels.invalid}
						</Text>
					)}
				</div>
				<SaveShortcut />
			</Form>
		);
	};
}

/** One yes-or-no choice on a row of its own, its words the size of the form's other text. */
export function CheckboxRow(
	handle: Handle<{
		name: string;
		checked?: boolean;
		/** What choosing it does, under the words. */
		description?: string;
		children: RemixNode;
	}>,
) {
	return () => {
		let { name, checked, description, children } = handle.props;
		let helpId = `${name}-help`;

		return (
			<SettingsSection.Row layout="stacked">
				<Checkbox
					name={name}
					color="brand"
					defaultChecked={checked}
					aria-describedby={description ? helpId : undefined}
				>
					<span mix={[text("sm")]}>{children}</span>
				</Checkbox>
				{description && (
					<Description id={helpId} mix={[mis(7)]}>
						{description}
					</Description>
				)}
			</SettingsSection.Row>
		);
	};
}
