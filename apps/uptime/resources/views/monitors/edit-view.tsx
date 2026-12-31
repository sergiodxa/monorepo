/**
 * What the edit HTTP monitor page holds: general settings, content checks, SSL monitoring and the
 * section that deletes the monitor. Each saves on its own, so a refused general form comes back as
 * typed while the others show what is saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { toDayKey } from "@sdxc/dates";
import { bg, border, borderEdge, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, gap, items, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { font, fontSize } from "@sdxc/u/typography";
import { AlertDialog, Button, LinkButton, Select } from "@sdxc/ui";
import { Table } from "@sdxc/ui/app";
import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { SelectMonitor, SelectMonitorContentCheck } from "~/database/schema";

import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import SettingsSection from "~/resources/components/settings-section";
import WrappingCode from "~/resources/components/wrapping-code";
import MonitorFormFields from "~/resources/views/monitors/form";
import routes from "~/routes/web";

function contentCheckTypeLabel(
	intl: ReturnType<typeof getContext>["intl"],
	type: SelectMonitorContentCheck["type"],
): string {
	return intl.t(`contentMonitoring.types.${type === "not_contains" ? "notContains" : type}`);
}

namespace ContentChecksSection {
	export interface Props {
		team: { slug: string };
		monitorId: string;
		contentChecks: SelectMonitorContentCheck[];
		intl: ReturnType<typeof getContext>["intl"];
	}
}

/**
 * Renders the monitor's content checks, each with its own delete-confirmation
 * dialog, plus a form to add one (capped at 10). The type select marks its
 * default via `selected` since `<select>` carries no `defaultValue` attribute.
 */
function ContentChecksSection(handle: Handle<ContentChecksSection.Props>) {
	return () => {
		let { team, monitorId, contentChecks, intl } = handle.props;
		let deleteAction = routes.actions.monitor.http.deleteContentCheck.href({ team: team.slug });

		return (
			<SettingsSection
				id="content-monitoring"
				title={intl.t("contentMonitoring.title")}
				description={intl.t("contentMonitoring.description")}
			>
				<SettingsSection.Card>
					{contentChecks.length > 0 && (
						<div mix={[borderEdge("block-end", { color: "neutral", width: 1 })]}>
							<Table.Container>
								<Table aria-label={intl.t("contentMonitoring.title")}>
									<Table.Header>
										<Table.Row>
											<Table.Column>{intl.t("contentMonitoring.item.type")}</Table.Column>
											<Table.Column>{intl.t("contentMonitoring.form.value.label")}</Table.Column>
											<Table.Column>{intl.t("contentMonitoring.item.caseSensitive")}</Table.Column>
											<Table.Column>{intl.t("contentMonitoring.item.status")}</Table.Column>
											<Table.Column></Table.Column>
										</Table.Row>
									</Table.Header>
									<Table.Body>
										{contentChecks.map((check) => {
											let dialogId = `delete-content-check-${check.id}`;
											let titleId = `${dialogId}-title`;
											let descriptionId = `${dialogId}-description`;

											return (
												<Table.Row key={check.id}>
													<Table.Cell>{contentCheckTypeLabel(intl, check.type)}</Table.Cell>
													<Table.Cell>
														<WrappingCode text={check.value} />
													</Table.Cell>
													<Table.Cell>
														{check.case_sensitive
															? intl.t("contentMonitoring.item.yes")
															: intl.t("contentMonitoring.item.no")}
													</Table.Cell>
													<Table.Cell>
														{check.is_enabled
															? intl.t("contentMonitoring.item.enabled")
															: intl.t("contentMonitoring.item.disabled")}
													</Table.Cell>
													<Table.Cell>
														<Button
															type="button"
															color="danger"
															commandfor={dialogId}
															command="show-modal"
														>
															{intl.t("contentMonitoring.item.delete")}
														</Button>

														<AlertDialog
															id={dialogId}
															aria-labelledby={titleId}
															aria-describedby={descriptionId}
														>
															<AlertDialog.Header>
																<AlertDialog.Title id={titleId}>
																	{intl.t("app.confirm.deleteContentCheck.title", {
																		value: check.value,
																	})}
																</AlertDialog.Title>
																<AlertDialog.Description id={descriptionId}>
																	{intl.t("app.confirm.deleteContentCheck.description")}
																</AlertDialog.Description>
															</AlertDialog.Header>
															<form method="post" action={deleteAction}>
																<input type="hidden" name="_method" value="DELETE" />
																<input type="hidden" name="content_check_id" value={check.id} />
																<input type="hidden" name="monitor_id" value={monitorId} />
																<AlertDialog.Footer>
																	<AlertDialog.Cancel type="button" commandfor={dialogId}>
																		{intl.t("contentMonitoring.form.cancel")}
																	</AlertDialog.Cancel>
																	<Button type="submit" color="danger">
																		{intl.t("app.confirm.deleteContentCheck.action")}
																	</Button>
																</AlertDialog.Footer>
															</form>
														</AlertDialog>
													</Table.Cell>
												</Table.Row>
											);
										})}
									</Table.Body>
								</Table>
							</Table.Container>
						</div>
					)}

					<form
						method="post"
						action={routes.actions.monitor.http.createContentCheck.href({ team: team.slug })}
					>
						<input type="hidden" name="monitor_id" value={monitorId} />

						<SettingsSection.Header
							title={intl.t("contentMonitoring.form.title")}
							description={intl.t("contentMonitoring.form.description")}
						/>

						<SettingsSection.Body>
							<Field label={intl.t("contentMonitoring.form.checkType.label")}>
								<Select name="type">
									<Select.Option value="contains" selected>
										{intl.t("contentMonitoring.form.checkType.options.contains")}
									</Select.Option>
									<Select.Option value="not_contains">
										{intl.t("contentMonitoring.form.checkType.options.notContains")}
									</Select.Option>
									<Select.Option value="regex">
										{intl.t("contentMonitoring.form.checkType.options.regex")}
									</Select.Option>
								</Select>
							</Field>

							<Field label={intl.t("contentMonitoring.form.value.label")}>
								<input
									type="text"
									name="value"
									required
									mix={[
										p("8px", "12px"),
										rounded("6px"),
										border({ color: "neutral.border", width: 1 }),
										fontSize("0.875rem"),
										font("inherit"),
										bg("neutral.tint"),
										fg("inherit"),
									]}
								/>
							</Field>

							<label mix={[flex(), items("center"), gap("8px"), fontSize("0.875rem")]}>
								<input type="checkbox" name="case_sensitive" value="true" />
								<span>{intl.t("contentMonitoring.form.caseSensitive")}</span>
							</label>
						</SettingsSection.Body>

						<SettingsSection.Footer>
							<Button type="submit" variant="outline">
								{intl.t("contentMonitoring.form.add")}
							</Button>
						</SettingsSection.Footer>
					</form>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}

namespace SslSettingsSection {
	export interface Props {
		team: { slug: string };
		monitor: SelectMonitor;
		intl: ReturnType<typeof getContext>["intl"];
	}
}

/**
 * Renders the SSL monitoring toggle, the expiry date and issuer override, and the warning
 * threshold. The date and issuer are pre-filled only when typed, so saving a monitor that
 * reads its certificate from the logs keeps reading it from there.
 */
function SslSettingsSection(handle: Handle<SslSettingsSection.Props>) {
	return () => {
		let { team, monitor, intl } = handle.props;
		let typed = monitor.ssl_expiry_source === "manual";
		let expiresAtValue =
			typed && monitor.ssl_expires_at ? toDayKey(new Date(monitor.ssl_expires_at), "UTC") : "";

		return (
			<SettingsSection
				id="ssl"
				title={intl.t("page.editMonitor.ssl.title")}
				description={intl.t("page.editMonitor.ssl.description")}
			>
				<SettingsSection.Card>
					<form
						method="post"
						action={routes.actions.monitor.http.updateSsl.href({ team: team.slug })}
					>
						<input type="hidden" name="monitor_id" value={monitor.id} />

						<SettingsSection.Body>
							<label mix={[flex(), items("center"), gap("8px"), fontSize("0.875rem")]}>
								<input
									type="checkbox"
									name="ssl_monitoring_enabled"
									value="true"
									defaultChecked={monitor.ssl_monitoring_enabled}
								/>
								<span>{intl.t("page.editMonitor.form.fields.ssl.enabled.label")}</span>
							</label>

							<Field
								label={intl.t("page.editMonitor.form.fields.ssl.expiresAt.label")}
								description={intl.t("page.editMonitor.form.fields.ssl.expiresAt.description")}
							>
								<input
									type="date"
									name="ssl_expires_at"
									defaultValue={expiresAtValue}
									mix={[
										p("8px", "12px"),
										rounded("6px"),
										border({ color: "neutral.border", width: 1 }),
										fontSize("0.875rem"),
										font("inherit"),
										bg("neutral.tint"),
										fg("inherit"),
									]}
								/>
							</Field>

							<Field
								label={intl.t("page.editMonitor.form.fields.ssl.issuer.label")}
								description={intl.t("page.editMonitor.form.fields.ssl.issuer.description")}
							>
								<input
									type="text"
									name="ssl_issuer"
									defaultValue={typed ? (monitor.ssl_issuer ?? "") : ""}
									mix={[
										p("8px", "12px"),
										rounded("6px"),
										border({ color: "neutral.border", width: 1 }),
										fontSize("0.875rem"),
										font("inherit"),
										bg("neutral.tint"),
										fg("inherit"),
									]}
								/>
							</Field>

							<Field
								label={intl.t("page.editMonitor.form.fields.ssl.warningDays.label")}
								description={intl.t("page.editMonitor.form.fields.ssl.warningDays.description")}
							>
								<input
									type="number"
									name="ssl_expiry_warning_days"
									min={1}
									max={365}
									defaultValue={monitor.ssl_expiry_warning_days}
									mix={[
										p("8px", "12px"),
										rounded("6px"),
										border({ color: "neutral.border", width: 1 }),
										fontSize("0.875rem"),
										font("inherit"),
										bg("neutral.tint"),
										fg("inherit"),
									]}
								/>
							</Field>
						</SettingsSection.Body>

						<SettingsSection.Footer>
							<Button type="submit">{intl.t("page.editMonitor.ssl.cta")}</Button>
						</SettingsSection.Footer>
					</form>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}

export namespace EditMonitorView {
	export interface Props {
		monitor: SelectMonitor;
		/** Whether the viewer may delete monitors, which decides whether the danger zone renders. */
		canDelete: boolean;
		contentChecks: SelectMonitorContentCheck[];
		/** The general-settings submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the sections and, for who may use it, the danger zone with its dialog. */
export default function EditMonitorView(handle: Handle<EditMonitorView.Props>) {
	return () => {
		let { monitor, canDelete, contentChecks, submission, team, intl } = handle.props;
		let deleteMonitorTitleId = "delete-monitor-title";
		let deleteMonitorDescriptionId = "delete-monitor-description";

		return (
			<FormPage>
				<div mix={[vstack({ gap: 12 })]}>
					<form
						method="post"
						action={routes.actions.monitor.http.update.href({ team: team.slug })}
						mix={[vstack({ gap: 12 })]}
					>
						<input type="hidden" name="monitor_id" value={monitor.id} />

						<SettingsSection
							id="basics"
							title={intl.t("page.editMonitor.form.sections.basics.title")}
							description={intl.t("page.editMonitor.form.sections.basics.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<MonitorFormFields
										monitor={monitor}
										intl={intl}
										page="editMonitor"
										group="basics"
										submission={submission}
									/>
								</SettingsSection.Body>
							</SettingsSection.Card>
						</SettingsSection>

						<SettingsSection
							id="checks"
							title={intl.t("page.editMonitor.form.sections.checks.title")}
							description={intl.t("page.editMonitor.form.sections.checks.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<MonitorFormFields
										monitor={monitor}
										intl={intl}
										page="editMonitor"
										group="checks"
										submission={submission}
									/>
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<LinkButton
										variant="outline"
										href={routes.app.team.monitors.show.href({
											team: team.slug,
											monitorId: monitor.id,
										})}
									>
										{intl.t("page.editMonitor.form.cancel")}
									</LinkButton>
									<Button type="submit">{intl.t("page.editMonitor.form.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</form>

					<ContentChecksSection
						team={team}
						monitorId={monitor.id}
						contentChecks={contentChecks}
						intl={intl}
					/>

					<SslSettingsSection team={team} monitor={monitor} intl={intl} />

					{canDelete ? (
						<>
							<SettingsSection
								id="danger"
								tone="danger"
								title={intl.t("page.editMonitor.dangerZone.title")}
								description={intl.t("page.editMonitor.dangerZone.description")}
							>
								<SettingsSection.Card tone="danger">
									<SettingsSection.Body>
										<p mix={[m(0), fontSize("sm"), fg("danger")]}>
											{intl.t("page.editMonitor.dangerZone.warning")}
										</p>
									</SettingsSection.Body>
									<SettingsSection.Footer tone="danger">
										<Button
											type="button"
											color="danger"
											commandfor="delete-monitor"
											command="show-modal"
										>
											{intl.t("page.editMonitor.dangerZone.delete")}
										</Button>
									</SettingsSection.Footer>
								</SettingsSection.Card>
							</SettingsSection>

							<AlertDialog
								id="delete-monitor"
								aria-labelledby={deleteMonitorTitleId}
								aria-describedby={deleteMonitorDescriptionId}
							>
								<AlertDialog.Header>
									<AlertDialog.Title id={deleteMonitorTitleId}>
										{intl.t("app.confirm.deleteMonitor.title", {
											name: monitor.name,
										})}
									</AlertDialog.Title>
									<AlertDialog.Description id={deleteMonitorDescriptionId}>
										{intl.t("page.httpMonitors.table.confirmation.deleteDescription")}
									</AlertDialog.Description>
								</AlertDialog.Header>
								<form
									method="post"
									action={routes.actions.monitor.http.delete.href({ team: team.slug })}
								>
									<input type="hidden" name="_method" value="DELETE" />
									<input type="hidden" name="monitor_id" value={monitor.id} />
									<AlertDialog.Footer>
										<AlertDialog.Cancel type="button" commandfor="delete-monitor">
											{intl.t("page.editMonitor.form.cancel")}
										</AlertDialog.Cancel>
										<Button type="submit" color="danger">
											{intl.t("app.confirm.deleteMonitor.action")}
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
