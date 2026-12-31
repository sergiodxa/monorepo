/**
 * What the new API key page holds: the key's name, the day it stops working and what it may do, or what
 * was typed, with every box as it was, when the app refused it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { gap, grid, gridTemplate, repeat, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { maxIs, p, pis } from "@sdxc/u/size";
import { fontSize, weight } from "@sdxc/u/typography";
import { Checkbox, CheckboxGroup, DateField, Description, FieldError, TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { ApiKeyScope } from "~/database/schema";

import { fieldIssue, submittedList, submittedText } from "~/app/http/validators/form-submission";
import { apiKeyScopes } from "~/database/schema";
import routes from "~/routes/web";

/**
 * Viewport width from which the scope list splits into two columns: below it a column of
 * scope entries (a scope string plus a sentence of prose) would wrap after a few words.
 */
const SCOPES_TWO_COLUMN_QUERY = "(min-width: 1024px)";

/** DOM id of the scopes error, which the scope group names through `aria-describedby`. */
const SCOPES_ERROR_ID = "api-key-scopes-error";

/**
 * DOM id for one scope's description, referenced by that scope's checkbox through
 * `aria-describedby`. The `:` in a scope string is a legal id character but needs
 * escaping in a CSS selector, so it is swapped out here.
 *
 * @param scope The scope the description belongs to.
 * @returns The description element's id.
 */
function descriptionId(scope: ApiKeyScope) {
	return `api-key-scope-${scope.replace(":", "-")}-description`;
}

export namespace NewApiKeyView {
	export interface Props {
		/** The submission the create action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form, with one box per scope beside a sentence saying what it allows. */
export default function NewApiKeyView(handle: Handle<NewApiKeyView.Props>) {
	return () => {
		let { submission, team, intl } = handle.props;
		let { t } = intl;
		let checked = new Set(submittedList(submission, "scopes", []));
		let scopesIssue = fieldIssue(submission, "scopes");

		return (
			<SettingsSection id="details" mix={[maxIs("56rem")]}>
				<SettingsSection.Header>
					<SettingsSection.Title>
						{t("page.apiKeys.form.sections.details.title")}
					</SettingsSection.Title>
					<SettingsSection.Description>
						{t("page.apiKeys.form.sections.details.description")}
					</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Form
					action={routes.teamAdminActions.apiKey.create.href({ team: team.slug })}
				>
					<div mix={[p(4), vstack({ gap: 5, align: "stretch" })]}>
						<TextField
							type="text"
							name="name"
							required
							defaultValue={submittedText(submission, "name", "")}
							placeholder={t("page.apiKeys.form.fields.name.placeholder")}
						>
							<TextField.Label>{t("page.apiKeys.form.fields.name.label")}</TextField.Label>
							<TextField.Description>
								{t("page.apiKeys.form.fields.name.description")}
							</TextField.Description>
							<TextField.Error>{fieldIssue(submission, "name")}</TextField.Error>
						</TextField>

						<DateField
							name="expires_at"
							defaultValue={submittedText(submission, "expires_at", "") || undefined}
						>
							<DateField.Label>{t("page.apiKeys.form.fields.expiresAt.label")}</DateField.Label>
							<DateField.Description>
								{t("page.apiKeys.form.fields.expiresAt.description")}
							</DateField.Description>
						</DateField>
					</div>

					<div mix={[p(4), vstack({ gap: 3, align: "stretch" })]}>
						<div mix={[vstack({ gap: 0.5, align: "stretch" })]}>
							<span id="api-key-scopes-label" mix={[fontSize("sm"), weight("medium")]}>
								{t("page.apiKeys.form.fields.scopes.label")}
							</span>
							<Description>{t("page.apiKeys.form.fields.scopes.description")}</Description>
						</div>
						<CheckboxGroup
							aria-labelledby="api-key-scopes-label"
							aria-describedby={scopesIssue ? SCOPES_ERROR_ID : undefined}
							aria-invalid={scopesIssue ? "true" : undefined}
						>
							<div
								mix={[
									grid(),
									gap(3),
									media(SCOPES_TWO_COLUMN_QUERY, gridTemplate({ columns: repeat(2, 1) })),
								]}
							>
								{apiKeyScopes.map((scope) => (
									<div key={scope} mix={[vstack({ gap: 1 })]}>
										<Checkbox
											name="scopes"
											value={scope}
											defaultChecked={checked.has(scope)}
											aria-describedby={descriptionId(scope)}
										>
											{scope}
										</Checkbox>
										<Description id={descriptionId(scope)} mix={pis("1.75rem")}>
											{t(`page.apiKeys.form.fields.scopes.descriptions.${scope}`)}
										</Description>
									</div>
								))}
							</div>
						</CheckboxGroup>
						{scopesIssue && <FieldError id={SCOPES_ERROR_ID}>{scopesIssue}</FieldError>}
					</div>
					<SettingsSection.Footer>
						<SettingsSection.Save>{t("page.apiKeys.form.actions.create")}</SettingsSection.Save>
					</SettingsSection.Footer>
				</SettingsSection.Form>
			</SettingsSection>
		);
	};
}
