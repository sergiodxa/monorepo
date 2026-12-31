/**
 * What the edit DNS monitor page holds: the form with the monitor's settings, the one that takes a zone
 * file again, and the section that deletes the monitor behind a confirmation. Importing keeps whatever
 * was decided about each record already tracked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import {
	Alert,
	Button,
	Confirm,
	Description,
	FieldError,
	LinkButton,
	RelativeTime,
	TextArea,
} from "@sdxc/ui";
import { DangerZone } from "@sdxc/ui/app";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { SelectDnsMonitor } from "~/database/schema";

import { fieldIssue, submittedText } from "~/app/http/validators/form-submission";
import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import SettingsSection from "~/resources/components/settings-section";
import StepperField from "~/resources/components/stepper-field";
import DnsMonitorFormFields from "~/resources/views/dns-monitors/form";
import routes from "~/routes/web";

/** A marker no translation contains, standing in for the date while a sentence is split around it. */
const DATE_SLOT = "\u{E000}";

/** `id` linking the warning-window input to its label and its step buttons. */
const REGISTRATION_WARNING_DAYS_INPUT_ID = "dns-monitor-registration-warning-days";

/**
 * The warning window a stepper starts on: the submitted text when it reads as a number, else
 * the saved window, since a stepper needs a number to step from.
 */
function warningDays(submitted: string, saved: number): number {
	if (submitted.trim() === "") return saved;
	let parsed = Number(submitted);
	return Number.isFinite(parsed) ? parsed : saved;
}

export namespace EditDnsMonitorView {
	export interface Props {
		monitor: SelectDnsMonitor;
		/** Whether the viewer may delete monitors, which decides whether the danger zone renders. */
		canDelete: boolean;
		/** The settings submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
		/** The zone-file paste the import action refused, kept so the paste is never lost. */
		zoneFileSubmission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders both forms and, for who may use it, the danger zone with its dialog. */
export default function EditDnsMonitorView(handle: Handle<EditDnsMonitorView.Props>) {
	return () => {
		let { monitor, canDelete, submission, zoneFileSubmission, team, intl, locale, now } =
			handle.props;
		let showHref = routes.app.team.dnsMonitors.show.href({
			team: team.slug,
			monitorId: monitor.id,
		});
		let warningDaysIssue = fieldIssue(submission, "registration_warning_days");
		/**
		 * The sentence around the import date, split where the date goes so the date renders as
		 * a live relative time while each language keeps its own word order.
		 */
		let lastImported = intl
			.t("page.editDnsMonitor.zoneFileImport.lastImported", { date: DATE_SLOT })
			.split(DATE_SLOT);

		return (
			<FormPage>
				<div mix={[vstack({ gap: 12 })]}>
					{(submission || zoneFileSubmission) && (
						<Alert id="dns-monitor-form-issues" color="danger">
							<Alert.Content>
								<Alert.Description>
									{intl.t("page.dnsMonitors.form.issues.summary")}
								</Alert.Description>
							</Alert.Content>
						</Alert>
					)}

					<form method="post" action={routes.actions.monitor.dns.update.href({ team: team.slug })}>
						<input type="hidden" name="monitor_id" value={monitor.id} />

						<SettingsSection
							id="basics"
							title={intl.t("page.editDnsMonitor.form.sections.basics.title")}
							description={intl.t("page.editDnsMonitor.form.sections.basics.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<DnsMonitorFormFields
										monitor={monitor}
										submission={submission}
										intl={intl}
										page="editDnsMonitor"
									/>
									<div>
										<StepperField
											id={REGISTRATION_WARNING_DAYS_INPUT_ID}
											name="registration_warning_days"
											label={intl.t(
												"page.editDnsMonitor.form.fields.registrationWarningDays.label",
											)}
											description={intl.t(
												"page.editDnsMonitor.form.fields.registrationWarningDays.description",
											)}
											decrementLabel={intl.t(
												"page.editDnsMonitor.form.fields.registrationWarningDays.decrement",
											)}
											incrementLabel={intl.t(
												"page.editDnsMonitor.form.fields.registrationWarningDays.increment",
											)}
											min={1}
											max={365}
											defaultValue={warningDays(
												submittedText(submission, "registration_warning_days", ""),
												monitor.registration_warning_days,
											)}
										/>
										{warningDaysIssue && <FieldError>{warningDaysIssue}</FieldError>}
									</div>
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<LinkButton variant="outline" href={showHref}>
										{intl.t("page.editDnsMonitor.form.cancel")}
									</LinkButton>
									<Button type="submit">{intl.t("page.editDnsMonitor.form.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</form>

					<form
						method="post"
						action={routes.actions.monitor.dns.importZoneFile.href({ team: team.slug })}
					>
						<input type="hidden" name="monitor_id" value={monitor.id} />

						<SettingsSection
							id="zone-file"
							title={intl.t("page.editDnsMonitor.zoneFileImport.title")}
							description={intl.t("page.editDnsMonitor.zoneFileImport.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<Field
										label={intl.t("page.editDnsMonitor.form.fields.zoneFile.label")}
										description={intl.t("page.editDnsMonitor.form.fields.zoneFile.description")}
										error={fieldIssue(zoneFileSubmission, "zone_file")}
										errorId="dns-monitor-zone-file-error"
									>
										<TextArea
											name="zone_file"
											aria-invalid={
												fieldIssue(zoneFileSubmission, "zone_file") ? "true" : undefined
											}
											aria-describedby={
												fieldIssue(zoneFileSubmission, "zone_file")
													? "dns-monitor-zone-file-error"
													: undefined
											}
											required
											placeholder={intl.t("page.editDnsMonitor.form.fields.zoneFile.placeholder")}
											defaultValue={submittedText(zoneFileSubmission, "zone_file", "")}
										/>
									</Field>

									<Description>
										{monitor.zone_file_imported_at === null ? (
											intl.t("page.editDnsMonitor.zoneFileImport.neverImported")
										) : (
											<>
												{lastImported[0]}
												<RelativeTime
													date={monitor.zone_file_imported_at}
													locale={locale}
													now={now}
													local
												/>
												{lastImported[1]}
											</>
										)}
									</Description>
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<Button type="submit">{intl.t("page.editDnsMonitor.zoneFileImport.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</form>

					{canDelete && (
						<DangerZone id="danger">
							<DangerZone.Title>{intl.t("page.editDnsMonitor.dangerZone.title")}</DangerZone.Title>
							<DangerZone.Description>
								{intl.t("page.editDnsMonitor.dangerZone.description")}
							</DangerZone.Description>
							<DangerZone.Card>
								<DangerZone.Action>
									<DangerZone.ActionTitle>
										{intl.t("page.editDnsMonitor.dangerZone.deleteMonitor")}
									</DangerZone.ActionTitle>
									<DangerZone.ActionDescription>
										{intl.t("page.editDnsMonitor.dangerZone.warning")}
									</DangerZone.ActionDescription>
									<DangerZone.Trigger commandfor="delete-dns-monitor">
										{intl.t("page.editDnsMonitor.dangerZone.deleteMonitor")}
									</DangerZone.Trigger>
									<Confirm id="delete-dns-monitor">
										<Confirm.Form
											action={routes.actions.monitor.dns.delete.href({ team: team.slug })}
											method="post"
										>
											<input type="hidden" name="_method" value="DELETE" />
											<input type="hidden" name="monitor_id" value={monitor.id} />
											<Confirm.Header>
												<Confirm.Title>
													{intl.t("app.confirm.deleteDnsMonitor.title", {
														name: monitor.name,
													})}
												</Confirm.Title>
												<Confirm.Description>
													{intl.t("page.editDnsMonitor.dangerZone.deleteDescription")}
												</Confirm.Description>
											</Confirm.Header>
											<Confirm.Footer>
												<Confirm.Cancel>{intl.t("page.editDnsMonitor.form.cancel")}</Confirm.Cancel>
												<Confirm.Action>
													{intl.t("app.confirm.deleteMonitor.action")}
												</Confirm.Action>
											</Confirm.Footer>
										</Confirm.Form>
									</Confirm>
								</DangerZone.Action>
							</DangerZone.Card>
						</DangerZone>
					)}
				</div>
			</FormPage>
		);
	};
}
