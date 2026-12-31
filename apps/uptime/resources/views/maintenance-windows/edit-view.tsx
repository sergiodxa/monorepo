/**
 * What the edit maintenance window page holds: the form with the window as saved, or with what was typed
 * when the app refused it, a way to end a window under way, and the section that deletes it behind a
 * confirmation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { toDateTimeLocal } from "@sdxc/dates";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { fontSize } from "@sdxc/u/typography";
import { AlertDialog, Button, Form, Input, LinkButton, Switch, TextField } from "@sdxc/ui";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";
import type { SelectMaintenanceWindow } from "~/database/schema";

import { fieldIssue, submittedChecked, submittedText } from "~/app/http/validators/form-submission";
import { MAINTENANCE_TIME_ZONE } from "~/app/http/validators/maintenance-window";
import { storedMonitorScope } from "~/app/services/monitor-scope";
import { withPrefix } from "~/app/services/prefixed-translate";
import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import MonitorScopeField from "~/resources/components/monitor-scope-field";
import SettingsSection, { SETTINGS_SWITCH_GAP } from "~/resources/components/settings-section";
import routes from "~/routes/web";

/** `id` shared by the delete-confirmation trigger and its {@link AlertDialog}. */
const DELETE_DIALOG_ID = "delete-maintenance-window";

export namespace EditMaintenanceWindowView {
	export interface Props {
		window: SelectMaintenanceWindow;
		/** Whether the window is under way, which adds the section that ends it. */
		isActive: boolean;
		/** The team's monitors grouped by kind, offered as the window's coverage. */
		scopeGroups: ScopeMonitorGroup[];
		/** The submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form and, after it, what can be done to the window at once. */
export default function EditMaintenanceWindowView(handle: Handle<EditMaintenanceWindowView.Props>) {
	return () => {
		let { window, isActive, scopeGroups, submission, team, intl } = handle.props;
		let fields = withPrefix(intl.t, "page.maintenanceWindows.form.fields");
		let indexHref = routes.app.team.maintenanceWindows.index.href({ team: team.slug });
		let startsIssue = fieldIssue(submission, "starts_at");
		let endsIssue = fieldIssue(submission, "ends_at");

		return (
			<FormPage>
				<div mix={[vstack({ gap: 12 })]}>
					<Form
						method="post"
						action={routes.actions.maintenanceWindow.update.href({ team: team.slug })}
						issues={submission?.issues}
					>
						<input type="hidden" name="window_id" value={window.id} />
						<div mix={[vstack({ gap: 12 })]}>
							<SettingsSection
								id="coverage"
								title={intl.t("page.editMaintenance.form.sections.coverage.title")}
								description={intl.t("page.editMaintenance.form.sections.coverage.description")}
							>
								<SettingsSection.Card>
									<SettingsSection.Body>
										<TextField
											type="text"
											name="name"
											required
											defaultValue={submittedText(submission, "name", window.name)}
										>
											<TextField.Label>{fields("name.label")}</TextField.Label>
										</TextField>

										<MonitorScopeField
											groups={scopeGroups}
											selected={storedMonitorScope(window)}
											description={fields("scope.description")}
											intl={intl}
											submission={submission}
										/>
									</SettingsSection.Body>
								</SettingsSection.Card>
							</SettingsSection>

							<SettingsSection
								id="schedule"
								title={intl.t("page.editMaintenance.form.sections.schedule.title")}
								description={intl.t("page.editMaintenance.form.sections.schedule.description")}
							>
								<SettingsSection.Card>
									<SettingsSection.Body>
										<Field
											label={fields("startsAt.label")}
											error={startsIssue}
											errorId="maintenance-window-starts-at-error"
										>
											<Input
												id="maintenance-window-starts-at"
												type="datetime-local"
												name="starts_at"
												required
												defaultValue={submittedText(
													submission,
													"starts_at",
													toDateTimeLocal(new Date(window.starts_at), MAINTENANCE_TIME_ZONE),
												)}
												aria-invalid={startsIssue ? "true" : undefined}
												aria-describedby={
													startsIssue ? "maintenance-window-starts-at-error" : undefined
												}
											/>
										</Field>

										<Field
											label={fields("endsAt.label")}
											error={endsIssue}
											errorId="maintenance-window-ends-at-error"
										>
											<Input
												id="maintenance-window-ends-at"
												type="datetime-local"
												name="ends_at"
												required
												defaultValue={submittedText(
													submission,
													"ends_at",
													toDateTimeLocal(new Date(window.ends_at), MAINTENANCE_TIME_ZONE),
												)}
												aria-invalid={endsIssue ? "true" : undefined}
												aria-describedby={
													endsIssue ? "maintenance-window-ends-at-error" : undefined
												}
											/>
										</Field>
									</SettingsSection.Body>
								</SettingsSection.Card>
							</SettingsSection>

							<SettingsSection
								id="behavior"
								title={intl.t("page.editMaintenance.form.sections.behavior.title")}
								description={intl.t("page.editMaintenance.form.sections.behavior.description")}
							>
								<SettingsSection.Card>
									<SettingsSection.Body>
										<div mix={[vstack({ gap: SETTINGS_SWITCH_GAP })]}>
											<Switch
												name="suppress_alerts"
												value="true"
												defaultChecked={submittedChecked(
													submission,
													"suppress_alerts",
													window.suppress_alerts ?? true,
												)}
											>
												{fields("suppressAlerts.label")}
											</Switch>

											<Switch
												name="show_on_status_page"
												value="true"
												defaultChecked={submittedChecked(
													submission,
													"show_on_status_page",
													window.show_on_status_page ?? true,
												)}
											>
												{fields("showOnStatusPage.label")}
											</Switch>
										</div>
									</SettingsSection.Body>
								</SettingsSection.Card>
							</SettingsSection>

							<SettingsSection
								id="recurrence"
								title={intl.t("page.editMaintenance.form.sections.recurrence.title")}
								description={intl.t("page.editMaintenance.form.sections.recurrence.description")}
							>
								<SettingsSection.Card>
									<SettingsSection.Body>
										<Switch
											name="is_recurring"
											value="true"
											defaultChecked={submittedChecked(
												submission,
												"is_recurring",
												window.is_recurring ?? false,
											)}
										>
											{fields("recurring.label")}
										</Switch>

										<TextField
											name="recurring_pattern"
											defaultValue={submittedText(
												submission,
												"recurring_pattern",
												window.recurring_pattern ?? "",
											)}
											placeholder={fields("recurringPattern.placeholder")}
										>
											<TextField.Label>{fields("recurringPattern.label")}</TextField.Label>
											<TextField.Description>
												{fields("recurringPattern.description")}
											</TextField.Description>
										</TextField>
									</SettingsSection.Body>
									<SettingsSection.Footer>
										<LinkButton variant="outline" href={indexHref}>
											{intl.t("page.editMaintenance.form.cancel")}
										</LinkButton>
										<Button type="submit">{intl.t("page.editMaintenance.form.cta")}</Button>
									</SettingsSection.Footer>
								</SettingsSection.Card>
							</SettingsSection>
						</div>
					</Form>

					{isActive && (
						<SettingsSection
							id="end-now"
							title={intl.t("page.editMaintenance.endNow.title")}
							description={intl.t("page.editMaintenance.endNow.description")}
						>
							<SettingsSection.Card>
								<form
									method="post"
									action={routes.actions.maintenanceWindow.end.href({ team: team.slug })}
								>
									<input type="hidden" name="window_id" value={window.id} />
									<SettingsSection.Body>
										<p mix={[m(0), fontSize("sm"), fg("neutral.muted")]}>
											{intl.t("page.editMaintenance.endNow.warning")}
										</p>
									</SettingsSection.Body>
									<SettingsSection.Footer>
										<Button type="submit" variant="outline">
											{intl.t("page.editMaintenance.endNow.cta")}
										</Button>
									</SettingsSection.Footer>
								</form>
							</SettingsSection.Card>
						</SettingsSection>
					)}

					<SettingsSection
						id="danger"
						tone="danger"
						title={intl.t("page.editMaintenance.danger.title")}
						description={intl.t("page.editMaintenance.danger.description")}
					>
						<SettingsSection.Card tone="danger">
							<SettingsSection.Body>
								<p mix={[m(0), fontSize("sm"), fg("danger")]}>
									{intl.t("page.editMaintenance.danger.warning")}
								</p>
							</SettingsSection.Body>
							<SettingsSection.Footer tone="danger">
								<Button
									type="button"
									color="danger"
									commandfor={DELETE_DIALOG_ID}
									command="show-modal"
								>
									{intl.t("page.editMaintenance.danger.delete.trigger")}
								</Button>
							</SettingsSection.Footer>
						</SettingsSection.Card>
					</SettingsSection>

					<AlertDialog
						id={DELETE_DIALOG_ID}
						aria-labelledby={`${DELETE_DIALOG_ID}-title`}
						aria-describedby={`${DELETE_DIALOG_ID}-description`}
					>
						<AlertDialog.Header>
							<AlertDialog.Title id={`${DELETE_DIALOG_ID}-title`}>
								{intl.t("app.confirm.deleteMaintenance.title", { name: window.name })}
							</AlertDialog.Title>
							<AlertDialog.Description id={`${DELETE_DIALOG_ID}-description`}>
								{intl.t("page.editMaintenance.danger.warning")}
							</AlertDialog.Description>
						</AlertDialog.Header>
						<form
							method="post"
							action={routes.actions.maintenanceWindow.delete.href({ team: team.slug })}
						>
							<input type="hidden" name="_method" value="DELETE" />
							<input type="hidden" name="window_id" value={window.id} />
							<AlertDialog.Footer>
								<AlertDialog.Cancel commandfor={DELETE_DIALOG_ID}>
									{intl.t("page.editMaintenance.form.cancel")}
								</AlertDialog.Cancel>
								<AlertDialog.Action commandfor={DELETE_DIALOG_ID} type="submit">
									{intl.t("page.editMaintenance.danger.delete.trigger")}
								</AlertDialog.Action>
							</AlertDialog.Footer>
						</form>
					</AlertDialog>
				</div>
			</FormPage>
		);
	};
}
