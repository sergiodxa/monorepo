/**
 * The profile edit form. Three fields, posted to the same URL that rendered them, and
 * re-rendered server-side with the submitted values and each field's own message when
 * something is wrong, so a rejected submission never loses what was typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { maxIs } from "@sdxc/u/size";
import { Alert, LinkButton, TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { UsernameField } from "~/resources/components/username-field";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

/** Width of a field, long enough for a URL and short enough to read as a form. */
const FIELD_MEASURE = "30rem";

namespace ProfileEditView {
	/** A field's caption, hint text, the value it starts with, and its own failure. */
	export interface Field {
		label: string;
		placeholder: string;
		/** A line under the caption saying what the value should be. */
		description?: string;
		value: string;
		/** The validator's message for this field, or `null` when it is fine. */
		error: string | null;
	}

	export interface Props {
		/** The three editable fields, keyed by the name each posts under. */
		fields: {
			displayName: Field;
			username: Field;
			avatar: Field;
		};
		/** The stored username, where another is checked while typed, and what each answer says. */
		usernameCheck: { current: string; href: string; available: string; taken: string };
		/** Submit and cancel labels. */
		labels: { submit: string; cancel: string };
		/** Says that the submission was refused, above the fields that say why. */
		error: string | null;
	}
}

/** One field on a row of its own, with the message that refused it when there is one. */
function FieldRow(
	handle: Handle<{
		name: Exclude<keyof ProfileEditView.Props["fields"], "username">;
		field: ProfileEditView.Field;
		type?: "text" | "url";
		required?: boolean;
		autoComplete?: string;
	}>,
) {
	return () => {
		let { name, field, type = "text", required, autoComplete } = handle.props;

		return (
			<SettingsSection.Row layout="stacked">
				<TextField
					type={type}
					name={name}
					required={required}
					placeholder={field.placeholder}
					defaultValue={field.value}
					autoComplete={autoComplete}
					mix={[maxIs(FIELD_MEASURE)]}
				>
					<TextField.Label>{field.label}</TextField.Label>
					{field.description && <TextField.Description>{field.description}</TextField.Description>}
					<TextField.Error>{field.error}</TextField.Error>
				</TextField>
			</SettingsSection.Row>
		);
	};
}

/** Renders the profile edit form, pre-filled and with any validation feedback. */
export default function ProfileEditView(handle: Handle<ProfileEditView.Props>) {
	return () => {
		let { fields, usernameCheck, labels, error } = handle.props;

		return (
			<>
				{error && (
					<Alert color="danger" role="alert">
						<Alert.Content>
							<Alert.Description>{error}</Alert.Description>
						</Alert.Content>
					</Alert>
				)}

				<SettingsSection save="explicit" aria-labelledby={PAGE_TITLE_ID}>
					<SettingsSection.Form action={routes.account.profileEdit.action.href()}>
						<FieldRow name="displayName" field={fields.displayName} required autoComplete="name" />
						<SettingsSection.Row layout="stacked">
							<div mix={[maxIs(FIELD_MEASURE)]}>
								<UsernameField
									label={fields.username.label}
									placeholder={fields.username.placeholder}
									value={fields.username.value}
									current={usernameCheck.current}
									checkHref={usernameCheck.href}
									required
									autoComplete="username"
									labels={usernameCheck}
									error={fields.username.error}
									focusOnLoad={false}
								/>
							</div>
						</SettingsSection.Row>
						<FieldRow name="avatar" field={fields.avatar} type="url" />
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
