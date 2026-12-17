/**
 * The profile edit form: a picture, two names, a language and a time zone, posted to the same URL that rendered them, and
 * re-rendered server-side with the submitted values and each field's own message when
 * something is wrong, so a rejected submission never loses what was typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LinkButton, TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { PictureFieldProps } from "~/resources/components/picture-field";

import { ChoiceField } from "~/resources/components/choice-field";
import { PictureField } from "~/resources/components/picture-field";
import { splitField } from "~/resources/components/split-field";
import { UsernameField } from "~/resources/components/username-field";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

namespace ProfileEditView {
	/** A field's caption, hint text, the value it starts with, and its own failure. */
	export interface Field {
		label: string;
		placeholder: string;
		/** A line under the caption saying what the value should be. */
		description: string;
		value: string;
		/** The validator's message for this field, or `null` when it is fine. */
		error: string | null;
	}

	export interface Props {
		/** The account's picture and what its control says. */
		picture: Omit<PictureFieldProps, "layout">;
		/** The two names, keyed by the name each posts under. */
		fields: { displayName: Field; username: Field };
		/** The answers picked from a list, keyed by the name each posts under. */
		choices: {
			locale: Omit<ChoiceField.Props, "name">;
			timezone: Omit<ChoiceField.Props, "name">;
		};
		/** The stored username, where another is checked while typed, and what each answer says. */
		usernameCheck: {
			current: string;
			href: string;
			available: string;
			taken: string;
			invalid: string;
		};
		/** Submit and cancel labels. */
		labels: { submit: string; cancel: string };
	}
}

/** Renders the profile edit form, pre-filled and with any validation feedback. */
export default function ProfileEditView(handle: Handle<ProfileEditView.Props>) {
	return () => {
		let { picture, fields, choices, usernameCheck, labels } = handle.props;
		let refused = (["displayName", "username"] as const).find((name) => fields[name].error);

		return (
			<>
				<SettingsSection save="explicit" aria-labelledby={PAGE_TITLE_ID}>
					<SettingsSection.Form
						action={routes.account.profileEdit.action.href()}
						encType="multipart/form-data"
						data-rmx-document=""
					>
						<SettingsSection.Row layout="stacked">
							<PictureField {...picture} layout="field" />
						</SettingsSection.Row>
						<SettingsSection.Row layout="stacked">
							<TextField
								name="displayName"
								required
								placeholder={fields.displayName.placeholder}
								defaultValue={fields.displayName.value}
								// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only the first refused field after a failed save, so the person lands on the problem.
								autoFocus={refused === "displayName"}
								autoComplete="name"
								mix={[splitField()]}
							>
								<TextField.Label>{fields.displayName.label}</TextField.Label>
								<TextField.Description data-caption="">
									{fields.displayName.description}
								</TextField.Description>
								<TextField.Error>{fields.displayName.error}</TextField.Error>
							</TextField>
						</SettingsSection.Row>
						<SettingsSection.Row layout="stacked">
							<UsernameField
								label={fields.username.label}
								description={fields.username.description}
								placeholder={fields.username.placeholder}
								value={fields.username.value}
								current={usernameCheck.current}
								checkHref={usernameCheck.href}
								required
								autoComplete="username"
								labels={usernameCheck}
								error={fields.username.error}
								focusOnLoad={refused === "username"}
							/>
						</SettingsSection.Row>
						<SettingsSection.Row layout="stacked">
							<ChoiceField name="locale" {...choices.locale} />
						</SettingsSection.Row>
						<SettingsSection.Row layout="stacked">
							<ChoiceField name="timezone" {...choices.timezone} />
						</SettingsSection.Row>
						<SettingsSection.Footer>
							<SettingsSection.Save>{labels.submit}</SettingsSection.Save>
							<LinkButton
								href={routes.account.profile.href()}
								color="neutral"
								variant="ghost"
								size="sm"
							>
								{labels.cancel}
							</LinkButton>
						</SettingsSection.Footer>
					</SettingsSection.Form>
				</SettingsSection>
			</>
		);
	};
}
