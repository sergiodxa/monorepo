/**
 * The last step for a new account: a picture and what to be called, all of it optional.
 * Placeholders show what a blank field keeps, so one button serves the person who fills them
 * in and the person who moves on.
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

import type { PictureFieldProps } from "~/resources/components/picture-field";

import { DetectedTimeZone } from "~/resources/components/detected-time-zone";
import { FlowCard } from "~/resources/components/flow-card";
import { PictureField } from "~/resources/components/picture-field";
import { UsernameField } from "~/resources/components/username-field";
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
		/** The account's picture and what its control says. */
		picture: Omit<PictureFieldProps, "layout">;
		fields: { displayName: Field; username: Field };
		/** Where a username is checked while typed, and what each answer says. */
		usernameCheck: { href: string; available: string; taken: string; invalid: string };
		submit: string;
	}
}

/** Renders the optional picture, name and username form. */
export default function OnboardingView(handle: Handle<OnboardingView.Props>) {
	return () => {
		let { app, title, description, returnsTo, values, issues, fields, submit } = handle.props;
		let { usernameCheck, picture } = handle.props;
		let usernameIssue = issues.find((issue) => issue.path?.[0] === "username");

		return (
			<FlowLayout app={app} title={title} description={description}>
				<FlowCard>
					<Card.Content>
						<Form
							method="post"
							action={routes.onboarding.action.href()}
							encType="multipart/form-data"
							issues={issues.filter((issue) => issue !== usernameIssue)}
							data-rmx-document=""
						>
							<PictureField {...picture} layout="centered" />
							<DetectedTimeZone name="timezone" />
							<TextField
								name="displayName"
								defaultValue={values.displayName}
								placeholder={fields.displayName.placeholder}
								autoComplete="name"
							>
								<TextField.Label>{fields.displayName.label}</TextField.Label>
							</TextField>
							<UsernameField
								label={fields.username.label}
								placeholder={fields.username.placeholder}
								value={values.username}
								current={fields.username.placeholder}
								checkHref={usernameCheck.href}
								required={false}
								autoComplete="off"
								labels={usernameCheck}
								error={usernameIssue?.message ?? null}
								focusOnLoad={usernameIssue !== undefined && usernameIssue === issues[0]}
							/>
							<Button type="submit" color="brand" mix={[is("100%")]}>
								{submit}
							</Button>
						</Form>
					</Card.Content>
				</FlowCard>

				{returnsTo && (
					<FlowFooter>
						<Text mix={[m(0), text("sm"), fg("neutral.muted"), balance()]}>{returnsTo}</Text>
					</FlowFooter>
				)}
			</FlowLayout>
		);
	};
}
