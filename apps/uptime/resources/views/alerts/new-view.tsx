/**
 * What the new alert page holds: a form in three parts, for what the alert watches, the channel it goes
 * out on and how often it may repeat, or what was typed when the app refused it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { Button, Form, Input, Switch, TextField } from "@sdxc/ui";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";

import { fieldIssue, submittedChecked, submittedText } from "~/app/http/validators/form-submission";
import {
	DEFAULT_COOLDOWN_MINUTES,
	MIN_REPEAT_COOLDOWN_MINUTES,
} from "~/app/services/alerts/policy";
import { TEAM_WIDE_MONITOR_SCOPE } from "~/app/services/monitor-scope";
import { withPrefix } from "~/app/services/prefixed-translate";
import AlertChannelFields from "~/resources/components/alert-channel-fields";
import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import MonitorScopeField from "~/resources/components/monitor-scope-field";
import SettingsSection from "~/resources/components/settings-section";
import routes from "~/routes/web";

/** `id` of the cooldown's error, which the input names in `aria-describedby`. */
const COOLDOWN_ERROR_ID = "alert-cooldown-error";

export namespace NewAlertView {
	export interface Props {
		/** The team's monitors grouped by kind, offered as the alert's scope. */
		scopeGroups: ScopeMonitorGroup[];
		/** The submission the create action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form, whose labels both alert pages share. */
export default function NewAlertView(handle: Handle<NewAlertView.Props>) {
	return () => {
		let { scopeGroups, submission, team, intl } = handle.props;
		let t = withPrefix(intl.t, "page.alerts.form.fields");
		let cooldownIssue = fieldIssue(submission, "cooldown_minutes");

		return (
			<FormPage>
				<Form
					method="post"
					action={routes.actions.alert.create.href({ team: team.slug })}
					issues={submission?.issues}
				>
					<div mix={[vstack({ gap: 12 })]}>
						<SettingsSection
							id="basics"
							title={intl.t("page.createAlert.form.sections.basics.title")}
							description={intl.t("page.createAlert.form.sections.basics.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<TextField
										name="name"
										required
										defaultValue={submittedText(submission, "name", "")}
									>
										<TextField.Label>{t("name.label")}</TextField.Label>
									</TextField>

									<MonitorScopeField
										groups={scopeGroups}
										selected={TEAM_WIDE_MONITOR_SCOPE}
										description={t("scope.description")}
										intl={intl}
										submission={submission}
									/>
								</SettingsSection.Body>
							</SettingsSection.Card>
						</SettingsSection>

						<SettingsSection
							id="channel"
							title={intl.t("page.createAlert.form.sections.channel.title")}
							description={intl.t("page.createAlert.form.sections.channel.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<AlertChannelFields intl={intl} submission={submission} />
								</SettingsSection.Body>
							</SettingsSection.Card>
						</SettingsSection>

						<SettingsSection
							id="delivery"
							title={intl.t("page.createAlert.form.sections.delivery.title")}
							description={intl.t("page.createAlert.form.sections.delivery.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<Switch
										name="notify_on_recovery"
										value="true"
										defaultChecked={submittedChecked(submission, "notify_on_recovery", true)}
									>
										{t("notifyOnRecovery.label")}
									</Switch>

									<Field
										label={t("cooldownMinutes.label")}
										description={t("cooldownMinutes.description", {
											floor: MIN_REPEAT_COOLDOWN_MINUTES,
										})}
										error={cooldownIssue}
										errorId={COOLDOWN_ERROR_ID}
									>
										<Input
											type="number"
											name="cooldown_minutes"
											/**
											 * Raising `min` above 0 would block saving any alert already stored below
											 * {@link MIN_REPEAT_COOLDOWN_MINUTES}, since this field is prefilled from the
											 * row; dispatch enforces the real floor on every stored value regardless.
											 */
											min={0}
											max={1440}
											defaultValue={submittedText(
												submission,
												"cooldown_minutes",
												String(DEFAULT_COOLDOWN_MINUTES),
											)}
											aria-invalid={cooldownIssue ? "true" : undefined}
											aria-describedby={cooldownIssue ? COOLDOWN_ERROR_ID : undefined}
										/>
									</Field>
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<Button type="submit">{intl.t("page.alerts.form.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</div>
				</Form>
			</FormPage>
		);
	};
}
