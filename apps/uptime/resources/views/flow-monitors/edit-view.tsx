/**
 * What the edit flow monitor page holds: the form with the monitor's saved values, or with what was
 * typed when the app refused it, and the section that deletes the monitor behind a confirmation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { fontSize } from "@sdxc/u/typography";
import { AlertDialog, Button, Form, LinkButton } from "@sdxc/ui";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { SelectFlowMonitor } from "~/database/schema";

import FormPage from "~/resources/components/form-page";
import SettingsSection from "~/resources/components/settings-section";
import FlowMonitorFormFields from "~/resources/views/flow-monitors/form";
import routes from "~/routes/web";

/** `id` shared between the danger-zone trigger and its confirmation `AlertDialog`. */
const DELETE_DIALOG_ID = "delete-flow-monitor";

export namespace EditFlowMonitorView {
	export interface Props {
		monitor: SelectFlowMonitor;
		/** Whether the viewer may delete monitors, which decides whether the danger zone renders. */
		canDelete: boolean;
		/** The team's verified hostnames, which the form states as what a spec may reach. */
		verifiedDomains: readonly string[];
		/** The submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form and, for who may use it, the danger zone with its dialog. */
export default function EditFlowMonitorView(handle: Handle<EditFlowMonitorView.Props>) {
	return () => {
		let { monitor, canDelete, verifiedDomains, submission, team, intl } = handle.props;
		let showHref = routes.app.team.flowMonitors.show.href({
			team: team.slug,
			monitorId: monitor.id,
		});
		let values = {
			name: monitor.name,
			source: monitor.source,
			interval_seconds: monitor.interval_seconds,
			is_enabled: monitor.is_enabled,
		};

		return (
			<FormPage>
				<div mix={[vstack({ gap: 12 })]}>
					<Form
						method="post"
						action={routes.actions.monitor.flow.update.href({ team: team.slug })}
						issues={submission?.issues}
					>
						<input type="hidden" name="monitor_id" value={monitor.id} />

						<SettingsSection
							id="settings"
							title={intl.t("page.editFlowMonitor.form.sections.settings.title")}
							description={intl.t("page.editFlowMonitor.form.sections.settings.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<FlowMonitorFormFields
										values={values}
										submission={submission}
										showEnabled
										verifiedDomains={verifiedDomains}
										intl={intl}
										page="editFlowMonitor"
									/>
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<LinkButton variant="outline" href={showHref}>
										{intl.t("page.editFlowMonitor.form.cancel")}
									</LinkButton>
									<Button type="submit">{intl.t("page.editFlowMonitor.form.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</Form>

					{canDelete ? (
						<>
							<SettingsSection
								id="danger"
								tone="danger"
								title={intl.t("page.editFlowMonitor.danger.title")}
								description={intl.t("page.editFlowMonitor.danger.sectionDescription")}
							>
								<SettingsSection.Card tone="danger">
									<SettingsSection.Body>
										<p mix={[m(0), fontSize("sm"), fg("danger")]}>
											{intl.t("page.editFlowMonitor.danger.warning")}
										</p>
									</SettingsSection.Body>
									<SettingsSection.Footer tone="danger">
										<Button
											type="button"
											color="danger"
											commandfor={DELETE_DIALOG_ID}
											command="show-modal"
										>
											{intl.t("page.editFlowMonitor.danger.cta")}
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
										{intl.t("app.confirm.deleteFlowMonitor.title", {
											name: monitor.name,
										})}
									</AlertDialog.Title>
									<AlertDialog.Description id={`${DELETE_DIALOG_ID}-description`}>
										{intl.t("page.editFlowMonitor.danger.description")}
									</AlertDialog.Description>
								</AlertDialog.Header>
								<form
									method="post"
									action={routes.actions.monitor.flow.delete.href({ team: team.slug })}
								>
									<input type="hidden" name="_method" value="DELETE" />
									<input type="hidden" name="monitor_id" value={monitor.id} />
									<AlertDialog.Footer>
										<AlertDialog.Cancel type="button" commandfor={DELETE_DIALOG_ID}>
											{intl.t("page.editFlowMonitor.form.cancel")}
										</AlertDialog.Cancel>
										<Button type="submit" color="danger">
											{intl.t("app.confirm.deleteFlowMonitor.action")}
										</Button>
									</AlertDialog.Footer>
								</form>
							</AlertDialog>
						</>
					) : null}
				</div>
			</FormPage>
		);
	};
}
