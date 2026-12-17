/**
 * The fields of a support request that read their own refusal from the form around them: which
 * app, why, and which of its permissions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { mis } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Checkbox, Description, FieldError, Form, Label, Select, TextArea } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";
import { css } from "remix/component";

import type { AppScope } from "~/app/services/app-scopes";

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

/** Keeps an app's permissions in the form only while that app is the one chosen. */
function shownFor(appId: string) {
	let another = `form:has(#support-app option:not([value="${appId}"]):checked) &` as "&";
	return css({ [another]: { display: "none" } });
}

/**
 * The permissions to ask for. Every app's are in the page and only the chosen app's show, so
 * changing the app needs no script; each box names its app, and the rest are ignored.
 */
export function SupportScopesRow(
	handle: Handle<{
		label: { label: string; help: string };
		apps: { id: string; scopes: AppScope[] }[];
		/** What a refused form had ticked; without one, everything that changes nothing. */
		ticked?: string[];
	}>,
) {
	return () => {
		let { label, apps, ticked } = handle.props;
		let issue = handle.context.get(Form)?.getIssues("scope")[0];

		return (
			<SettingsSection.Row layout="stacked">
				<div
					role="group"
					aria-labelledby="support-scopes"
					aria-describedby={
						issue ? "support-scopes-help support-scopes-error" : "support-scopes-help"
					}
					mix={[vstack({ gap: "0.5rem" }), splitField()]}
				>
					<span id="support-scopes" data-caption="" mix={[text("sm"), weight("medium")]}>
						{label.label}
					</span>
					<Description id="support-scopes-help" data-caption="">
						{label.help}
					</Description>
					<div mix={[vstack({ gap: 3 })]}>
						{apps.map((app) => (
							<div key={app.id} mix={[vstack({ gap: 3 }), shownFor(app.id)]}>
								{app.scopes.map((scope) => (
									<SupportScope
										key={scope.name}
										scope={scope}
										value={`${app.id} ${scope.name}`}
										ticked={ticked?.includes(`${app.id} ${scope.name}`) ?? !scope.makesChanges}
									/>
								))}
							</div>
						))}
					</div>
					{issue && <FieldError id="support-scopes-error">{issue.message}</FieldError>}
				</div>
			</SettingsSection.Row>
		);
	};
}

/** One permission, in the words the person will read. */
function SupportScope(handle: Handle<{ scope: AppScope; value: string; ticked: boolean }>) {
	return () => {
		let { scope, value, ticked } = handle.props;
		let helpId = `support-scope-${value.replace(" ", "-")}`;

		return (
			<div mix={[vstack({ gap: 1 })]}>
				<Checkbox
					name="scope"
					value={value}
					color="brand"
					defaultChecked={ticked}
					aria-describedby={scope.description ? helpId : undefined}
				>
					<span mix={[text("sm")]}>{scope.label}</span>
				</Checkbox>
				{scope.description && (
					<Description id={helpId} mix={[mis(7)]}>
						{scope.description}
					</Description>
				)}
			</div>
		);
	};
}
