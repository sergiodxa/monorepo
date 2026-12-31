/**
 * What the new maintenance window page holds: a form in three parts, for what the window covers, when it
 * runs and what it does meanwhile, or what was typed when the app refused it.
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
import { TEAM_WIDE_MONITOR_SCOPE } from "~/app/services/monitor-scope";
import { withPrefix } from "~/app/services/prefixed-translate";
import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import MonitorScopeField from "~/resources/components/monitor-scope-field";
import SettingsSection, { SETTINGS_SWITCH_GAP } from "~/resources/components/settings-section";
import routes from "~/routes/web";

export namespace NewMaintenanceWindowView {
	export interface Props {
		/** The team's monitors grouped by kind, offered as the window's coverage. */
		scopeGroups: ScopeMonitorGroup[];
		/** The submission the create action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form, whose labels both maintenance window pages share. */
export default function NewMaintenanceWindowView(handle: Handle<NewMaintenanceWindowView.Props>) {
	return () => {
		let { scopeGroups, submission, team, intl } = handle.props;
		let t = withPrefix(intl.t, "page.maintenanceWindows.form.fields");
		let startsIssue = fieldIssue(submission, "starts_at");
		let endsIssue = fieldIssue(submission, "ends_at");

		return (
			<FormPage>
				<Form
					method="post"
					action={routes.actions.maintenanceWindow.create.href({ team: team.slug })}
					issues={submission?.issues}
				>
					<div mix={[vstack({ gap: 12 })]}>
						<SettingsSection
							id="coverage"
							title={intl.t("page.createMaintenance.form.sections.coverage.title")}
							description={intl.t("page.createMaintenance.form.sections.coverage.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<TextField
										type="text"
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
							id="schedule"
							title={intl.t("page.createMaintenance.form.sections.schedule.title")}
							description={intl.t("page.createMaintenance.form.sections.schedule.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<Field
										label={t("startsAt.label")}
										error={startsIssue}
										errorId="maintenance-window-starts-at-error"
									>
										<Input
											id="maintenance-window-starts-at"
											type="datetime-local"
											name="starts_at"
											required
											defaultValue={submittedText(submission, "starts_at", "")}
											aria-invalid={startsIssue ? "true" : undefined}
											aria-describedby={
												startsIssue ? "maintenance-window-starts-at-error" : undefined
											}
										/>
									</Field>

									<Field
										label={t("endsAt.label")}
										error={endsIssue}
										errorId="maintenance-window-ends-at-error"
									>
										<Input
											id="maintenance-window-ends-at"
											type="datetime-local"
											name="ends_at"
											required
											defaultValue={submittedText(submission, "ends_at", "")}
											aria-invalid={endsIssue ? "true" : undefined}
											aria-describedby={endsIssue ? "maintenance-window-ends-at-error" : undefined}
										/>
									</Field>
								</SettingsSection.Body>
							</SettingsSection.Card>
						</SettingsSection>

						<SettingsSection
							id="behavior"
							title={intl.t("page.createMaintenance.form.sections.behavior.title")}
							description={intl.t("page.createMaintenance.form.sections.behavior.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<div mix={[vstack({ gap: SETTINGS_SWITCH_GAP })]}>
										<Switch
											name="suppress_alerts"
											value="true"
											defaultChecked={submittedChecked(submission, "suppress_alerts", true)}
										>
											{t("suppressAlerts.label")}
										</Switch>

										<Switch
											name="show_on_status_page"
											value="true"
											defaultChecked={submittedChecked(submission, "show_on_status_page", true)}
										>
											{t("showOnStatusPage.label")}
										</Switch>

										<Switch
											name="is_recurring"
											value="true"
											defaultChecked={submittedChecked(submission, "is_recurring", false)}
										>
											{t("recurring.label")}
										</Switch>
									</div>

									<TextField
										name="recurring_pattern"
										defaultValue={submittedText(submission, "recurring_pattern", "")}
										placeholder={t("recurringPattern.placeholder")}
									>
										<TextField.Label>{t("recurringPattern.label")}</TextField.Label>
										<TextField.Description>
											{t("recurringPattern.description")}
										</TextField.Description>
									</TextField>
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<Button type="submit">{intl.t("page.createMaintenance.form.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</div>
				</Form>
			</FormPage>
		);
	};
}
