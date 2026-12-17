/**
 * The two fields of a support request that read their own refusal from the form around them:
 * which app, and why.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { Description, FieldError, Form, Label, Select, TextArea } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { SUPPORT_REASON_MAX_LENGTH } from "~/config/support";
import { splitField } from "~/resources/components/split-field";

/** The app to open, among the ones of this person that can be. */
export function SupportAppRow(
	handle: Handle<{
		label: { label: string; help: string };
		apps: { id: string; name: string }[];
		value?: string;
	}>,
) {
	return () => {
		let { label, apps, value } = handle.props;
		let issue = handle.context.get(Form)?.getIssues("clientId")[0];

		return (
			<SettingsSection.Row layout="stacked">
				<div mix={[vstack({ gap: "0.5rem" }), splitField()]}>
					<Label htmlFor="support-app">{label.label}</Label>
					<Description id="support-app-help" data-caption="">
						{label.help}
					</Description>
					<Select
						id="support-app"
						name="clientId"
						aria-invalid={issue ? "true" : undefined}
						aria-describedby={issue ? "support-app-help support-app-error" : "support-app-help"}
					>
						{apps.map((app) => (
							<Select.Option key={app.id} value={app.id} selected={app.id === value}>
								{app.name}
							</Select.Option>
						))}
					</Select>
					{issue && <FieldError id="support-app-error">{issue.message}</FieldError>}
				</div>
			</SettingsSection.Row>
		);
	};
}

/** Why the administrator asks, which the person reads before they answer. */
export function SupportReasonRow(
	handle: Handle<{
		label: { label: string; help: string; placeholder: string };
		value?: string;
	}>,
) {
	return () => {
		let { label, value } = handle.props;
		let issue = handle.context.get(Form)?.getIssues("reason")[0];

		return (
			<SettingsSection.Row layout="stacked">
				<div mix={[vstack({ gap: "0.5rem" }), splitField()]}>
					<Label htmlFor="support-reason">{label.label}</Label>
					<Description id="support-reason-help" data-caption="">
						{label.help}
					</Description>
					<TextArea
						id="support-reason"
						name="reason"
						rows={3}
						required
						maxLength={SUPPORT_REASON_MAX_LENGTH}
						defaultValue={value}
						placeholder={label.placeholder}
						aria-invalid={issue ? "true" : undefined}
						aria-describedby={
							issue ? "support-reason-help support-reason-error" : "support-reason-help"
						}
					/>
					{issue && <FieldError id="support-reason-error">{issue.message}</FieldError>}
				</div>
			</SettingsSection.Row>
		);
	};
}
