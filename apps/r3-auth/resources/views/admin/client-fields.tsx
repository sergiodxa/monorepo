/**
 * The sections registering and editing a client share: what people see of the app, and the
 * addresses this server sends them back to. Both forms post these fields under the same
 * names, so both validators read them alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { Description, Form, Label, Select, TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { LogoFieldProps } from "~/resources/components/logo-field";

import AddressListField from "~/resources/components/address-list-field";
import ClientDescriptionField from "~/resources/components/client-description-field";
import LogoField from "~/resources/components/logo-field";
import { splitField } from "~/resources/components/split-field";
import { CheckboxRow } from "~/resources/views/admin/admin-form";

export namespace ClientFields {
	/** A field's caption, the hint shown while it is empty, and what it is for. */
	export interface Field {
		label: string;
		placeholder: string;
		help?: string;
	}

	/** A field whose caption always has its help under it. */
	export interface DescribedField extends Field {
		help: string;
	}

	/** A field holding several addresses, with the words for each one and its controls. */
	export interface AddressField extends Field {
		itemLabel: string;
		help: string;
		addLabel: string;
		removeLabel: string;
	}

	export interface Labels {
		/** Headings of the two sections. */
		sections: { app: string; addresses: string; signIn: string };
		/** The setting that makes every sign-in to this app take two steps. */
		secondFactor: { label: string; description: string };
		/** How long a sign-in is accepted for: the caption, and the limits to choose from. */
		signInMaxAge: {
			label: string;
			help: string;
			options: { value: number | null; label: string }[];
		};
		fields: {
			name: DescribedField;
			description: DescribedField;
			websiteUrl: Field;
			logoUrl: Field;
			redirectUri: AddressField;
			logoutUri: AddressField;
		};
	}

	/** What the fields start with: the stored client, or what a refused submission typed. */
	export interface Values {
		name: string;
		description: string | null;
		websiteUrl: string | null;
		logoUrl: string | null;
		redirectUris: string[];
		logoutUris: string[];
		secondFactorRequired: boolean;
		/** Seconds, or `null` for no limit. */
		signInMaxAge: number | null;
	}

	export interface Props {
		labels: Labels;
		/** The logo control, filled for this client. */
		logo: LogoFieldProps;
		values?: Values;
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
					mix={[splitField()]}
				>
					<TextField.Label>{field.label}</TextField.Label>
					{field.help && (
						<TextField.Description data-caption="">{field.help}</TextField.Description>
					)}
				</TextField>
			</SettingsSection.Row>
		);
	};
}

/**
 * The addresses of one kind on a row of their own. The enclosing form's refusals are read
 * here, on the server, and handed to the island by position.
 */
function AddressesRow(
	handle: Handle<{ name: string; field: ClientFields.AddressField; values?: string[] }>,
) {
	return () => {
		let { name, field, values = [] } = handle.props;
		let form = handle.context.get(Form);
		let messages = [...values, ""].map(
			(_, index) =>
				form?.getIssues(`${name}.${index}`)[0]?.message ??
				(index === 0 ? form?.getIssues(name)[0]?.message : undefined) ??
				null,
		);
		let focusIndex = messages.findIndex(
			(_, index) =>
				form?.isFirstInvalid(`${name}.${index}`) || (index === 0 && form?.isFirstInvalid(name)),
		);

		return (
			<SettingsSection.Row layout="stacked">
				<AddressListField
					{...field}
					name={name}
					values={values}
					errors={messages}
					focusIndex={focusIndex === -1 ? null : focusIndex}
				/>
			</SettingsSection.Row>
		);
	};
}

/** Renders the three sections, filled from `values`. */
export function ClientFields(handle: Handle<ClientFields.Props>) {
	return () => {
		let { labels, logo, values } = handle.props;
		let { sections, fields, secondFactor, signInMaxAge } = labels;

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
								mix={[splitField()]}
							>
								<TextField.Label>{fields.name.label}</TextField.Label>
								<TextField.Description data-caption="">{fields.name.help}</TextField.Description>
							</TextField>
						</SettingsSection.Row>
						<SettingsSection.Row layout="stacked">
							<ClientDescriptionField
								label={fields.description.label}
								help={fields.description.help}
								placeholder={fields.description.placeholder}
								defaultValue={values?.description ?? undefined}
							/>
						</SettingsSection.Row>
						<UrlRow name="websiteUrl" field={fields.websiteUrl} value={values?.websiteUrl} />
						<SettingsSection.Row layout="stacked">
							<LogoField {...logo} />
						</SettingsSection.Row>
						<UrlRow name="logoUrl" field={fields.logoUrl} value={values?.logoUrl} />
					</SettingsSection.Card>
				</SettingsSection>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.addresses}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<AddressesRow
							name="redirectUri"
							field={fields.redirectUri}
							values={values?.redirectUris}
						/>
						<AddressesRow name="logoutUri" field={fields.logoutUri} values={values?.logoutUris} />
					</SettingsSection.Card>
				</SettingsSection>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.signIn}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<CheckboxRow
							name="secondFactorRequired"
							checked={values?.secondFactorRequired}
							description={secondFactor.description}
						>
							{secondFactor.label}
						</CheckboxRow>
						<SettingsSection.Row layout="stacked">
							<div mix={[vstack({ gap: "0.5rem" }), splitField()]}>
								<Label htmlFor="sign-in-max-age">{signInMaxAge.label}</Label>
								<Description id="sign-in-max-age-help" data-caption="">
									{signInMaxAge.help}
								</Description>
								<Select
									id="sign-in-max-age"
									name="signInMaxAge"
									aria-describedby="sign-in-max-age-help"
								>
									{signInMaxAge.options.map((option) => (
										<Select.Option
											key={option.label}
											value={option.value === null ? "" : String(option.value)}
											selected={option.value === (values?.signInMaxAge ?? null)}
										>
											{option.label}
										</Select.Option>
									))}
								</Select>
							</div>
						</SettingsSection.Row>
					</SettingsSection.Card>
				</SettingsSection>
			</>
		);
	};
}
