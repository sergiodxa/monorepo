/**
 * The sections registering and editing a client share: what people see of the app, and the
 * addresses this server sends them back to. Both forms post these fields under the same
 * names, so both validators read them alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { maxIs } from "@sdxc/u/size";
import { TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import ClientDescriptionField from "~/resources/components/client-description-field";
import { FIELD_MEASURE } from "~/resources/views/admin/admin-form";

export namespace ClientFields {
	/** A field's caption, the hint shown while it is empty, and what it is for. */
	export interface Field {
		label: string;
		placeholder: string;
		help?: string;
	}

	export interface Labels {
		/** Headings of the two sections. */
		sections: { app: string; addresses: string };
		fields: {
			name: Field;
			description: Field;
			logoUrl: Field;
			redirectUri: Field;
			logoutUri: Field;
		};
	}

	export interface Props {
		labels: Labels;
		/** What each field starts with: the stored client, or what a refused submission typed. */
		values?: Partial<Record<keyof Labels["fields"], string | null>>;
	}
}

/** One address field on a row of its own. */
export function UrlRow(
	handle: Handle<{
		name: string;
		field: ClientFields.Field;
		value?: string | null;
		required?: boolean;
	}>,
) {
	return () => {
		let { name, field, value, required } = handle.props;

		return (
			<SettingsSection.Row layout="stacked">
				<TextField
					type="url"
					name={name}
					required={required}
					defaultValue={value ?? ""}
					placeholder={field.placeholder}
					mix={[maxIs(FIELD_MEASURE)]}
				>
					<TextField.Label>{field.label}</TextField.Label>
					{field.help && <TextField.Description>{field.help}</TextField.Description>}
				</TextField>
			</SettingsSection.Row>
		);
	};
}

/** Renders both sections, filled from `values`. */
export function ClientFields(handle: Handle<ClientFields.Props>) {
	return () => {
		let { labels, values } = handle.props;
		let { sections, fields } = labels;

		return (
			<>
				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.app}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<SettingsSection.Row layout="stacked">
							<TextField
								name="name"
								required
								defaultValue={values?.name ?? ""}
								placeholder={fields.name.placeholder}
								mix={[maxIs(FIELD_MEASURE)]}
							>
								<TextField.Label>{fields.name.label}</TextField.Label>
							</TextField>
						</SettingsSection.Row>
						<SettingsSection.Row layout="stacked">
							<div mix={[maxIs(FIELD_MEASURE)]}>
								<ClientDescriptionField
									label={fields.description.label}
									placeholder={fields.description.placeholder}
									defaultValue={values?.description ?? undefined}
								/>
							</div>
						</SettingsSection.Row>
						<UrlRow name="logoUrl" field={fields.logoUrl} value={values?.logoUrl} />
					</SettingsSection.Card>
				</SettingsSection>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.addresses}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<UrlRow
							name="redirectUri"
							field={fields.redirectUri}
							value={values?.redirectUri}
							required
						/>
						<UrlRow name="logoutUri" field={fields.logoutUri} value={values?.logoutUri} required />
					</SettingsSection.Card>
				</SettingsSection>
			</>
		);
	};
}
