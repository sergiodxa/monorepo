/**
 * The last step for a new account: what to be called, both fields optional. Placeholders
 * show what a blank field keeps, so one button serves the person who fills them in and the
 * person who moves on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form as FormTypes } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { is, m } from "@sdxc/u/size";
import { balance, text } from "@sdxc/u/typography";
import { Button, Card, Form, Text, TextField } from "@sdxc/ui";

import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace OnboardingView {
	/** A field's caption and the value shown while it is blank. */
	export interface Field {
		label: string;
		placeholder: string;
	}

	export interface Props {
		/** The app waiting for this sign-in. */
		app: { name: string; logoUrl: string | null };
		title: string;
		description: string;
		/** Says which site comes next, or `null` when it is this one. */
		returnsTo: string | null;
		/** What the fields start with: blank, or what was just typed and refused. */
		values: { displayName: string; username: string };
		/** Why the previous submission was refused, beside the field to fix. */
		issues: FormTypes.Issue[];
		fields: { displayName: Field; username: Field };
		submit: string;
	}
}

/** Renders the optional name and username form. */
export default function OnboardingView(handle: Handle<OnboardingView.Props>) {
	return () => {
		let { app, title, description, returnsTo, values, issues, fields, submit } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<Card>
					<Card.Content>
						<Form
							method="post"
							action={routes.onboarding.action.href()}
							issues={issues}
							data-rmx-document=""
						>
							<TextField
								name="displayName"
								defaultValue={values.displayName}
								placeholder={fields.displayName.placeholder}
								autoComplete="name"
							>
								<TextField.Label>{fields.displayName.label}</TextField.Label>
							</TextField>
							<TextField
								name="username"
								defaultValue={values.username}
								placeholder={fields.username.placeholder}
								autoComplete="off"
								autoCapitalize="none"
								spellcheck={false}
							>
								<TextField.Label>{fields.username.label}</TextField.Label>
							</TextField>
							<Button type="submit" color="brand" mix={[is("100%")]}>
								{submit}
							</Button>
						</Form>
					</Card.Content>
				</Card>

				{returnsTo && (
					<FlowFooter>
						<Text mix={[m(0), text("sm"), fg("neutral.muted"), balance()]}>{returnsTo}</Text>
					</FlowFooter>
				)}
			</FlowLayout>
		);
	};
}
