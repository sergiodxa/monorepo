/**
 * What the edit TCP monitor page holds: the form with the monitor's saved values, or with what was
 * typed when the app refused it, and the section that deletes the monitor behind a confirmation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { Alert, Button, Confirm, LinkButton } from "@sdxc/ui";
import { DangerZone } from "@sdxc/ui/app";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { SelectTcpMonitor } from "~/database/schema";

import FormPage from "~/resources/components/form-page";
import SettingsSection from "~/resources/components/settings-section";
import TcpMonitorFormFields from "~/resources/views/tcp-monitors/form";
import routes from "~/routes/web";

export namespace EditTcpMonitorView {
	export interface Props {
		monitor: SelectTcpMonitor;
		/** Whether the viewer may delete monitors, which decides whether the danger zone renders. */
		canDelete: boolean;
		/** The submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form and, for who may use it, the danger zone with its dialog. */
export default function EditTcpMonitorView(handle: Handle<EditTcpMonitorView.Props>) {
	return () => {
		let { monitor, canDelete, submission, team, intl } = handle.props;
		let showHref = routes.app.team.tcpMonitors.show.href({
			team: team.slug,
			monitorId: monitor.id,
		});

		return (
			<FormPage>
				<div mix={[vstack({ gap: 12 })]}>
					<form
						method="post"
						action={routes.actions.monitor.tcp.update.href({ team: team.slug })}
						mix={[vstack({ gap: 6 })]}
					>
						<input type="hidden" name="monitor_id" value={monitor.id} />

						{submission && (
							<Alert id="tcp-monitor-form-issues" color="danger">
								<Alert.Content>
									<Alert.Description>
										{intl.t("page.tcpMonitors.form.issues.summary")}
									</Alert.Description>
								</Alert.Content>
							</Alert>
						)}

						<SettingsSection
							id="settings"
							title={intl.t("page.editTcpMonitor.form.sections.settings.title")}
							description={intl.t("page.editTcpMonitor.form.sections.settings.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<TcpMonitorFormFields
										monitor={monitor}
										submission={submission}
										intl={intl}
										page="editTcpMonitor"
									/>
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<LinkButton variant="outline" href={showHref}>
										{intl.t("page.editTcpMonitor.form.cancel")}
									</LinkButton>
									<Button type="submit">{intl.t("page.editTcpMonitor.form.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</form>

					{canDelete && (
						<DangerZone id="danger">
							<DangerZone.Title>{intl.t("page.editTcpMonitor.danger.title")}</DangerZone.Title>
							<DangerZone.Description>
								{intl.t("page.editTcpMonitor.danger.sectionDescription")}
							</DangerZone.Description>
							<DangerZone.Card>
								<DangerZone.Action>
									<DangerZone.ActionTitle>
										{intl.t("page.editTcpMonitor.danger.cta")}
									</DangerZone.ActionTitle>
									<DangerZone.ActionDescription>
										{intl.t("page.editTcpMonitor.danger.warning")}
									</DangerZone.ActionDescription>
									<DangerZone.Trigger commandfor="delete-tcp-monitor">
										{intl.t("page.editTcpMonitor.danger.cta")}
									</DangerZone.Trigger>
									<Confirm id="delete-tcp-monitor">
										<Confirm.Form
											action={routes.actions.monitor.tcp.delete.href({ team: team.slug })}
											method="post"
										>
											<input type="hidden" name="_method" value="DELETE" />
											<input type="hidden" name="monitor_id" value={monitor.id} />
											<Confirm.Header>
												<Confirm.Title>
													{intl.t("app.confirm.deleteTcpMonitor.title", {
														name: monitor.name,
													})}
												</Confirm.Title>
												<Confirm.Description>
													{intl.t("page.editTcpMonitor.danger.description")}
												</Confirm.Description>
											</Confirm.Header>
											<Confirm.Footer>
												<Confirm.Cancel>{intl.t("page.editTcpMonitor.form.cancel")}</Confirm.Cancel>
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
