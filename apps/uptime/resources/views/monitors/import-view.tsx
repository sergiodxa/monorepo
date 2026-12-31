/**
 * What the bulk import page holds: the report of the last import, when some lines were left out, and
 * the form that takes one URL per line.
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
import { Button, TextArea } from "@sdxc/ui";
import { Table } from "@sdxc/ui/app";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { MonitorImportReport } from "~/app/http/validators/monitor-import";

import { fieldIssue, submittedText } from "~/app/http/validators/form-submission";
import { IMPORT_INTERVAL, MAX_IMPORT_LINES } from "~/app/http/validators/monitor-import";
import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import { RangeSlider } from "~/resources/components/range-slider";
import SettingsSection from "~/resources/components/settings-section";
import WrappingCode from "~/resources/components/wrapping-code";
import routes from "~/routes/web";

export namespace MonitorsImportView {
	export interface Props {
		/** The last import's report, carried once through the session. */
		report?: MonitorImportReport;
		/** The submission the import action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the report above the form, which comes back holding the list a refusal answered to. */
export default function MonitorsImportView(handle: Handle<MonitorsImportView.Props>) {
	return () => {
		let { report, submission, team, intl } = handle.props;
		let interval = Number(submittedText(submission, "interval_seconds", ""));
		let urlsIssue = fieldIssue(submission, "urls");

		return (
			<FormPage>
				<div mix={[vstack({ gap: 12 })]}>
					{report && (report.rejected.length > 0 || report.overflow > 0) && (
						<SettingsSection
							id="import-report"
							title={intl.t("page.monitorsImport.report.section.title")}
							description={intl.t("page.monitorsImport.report.title", {
								count: report.created,
							})}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<div mix={[vstack({ gap: "12px" })]}>
										{report.rejected.length > 0 && (
											<Table.Container>
												<Table aria-label={intl.t("page.monitorsImport.report.table.label")}>
													<Table.Header>
														<Table.Row>
															<Table.Column>
																{intl.t("page.monitorsImport.report.table.columns.line")}
															</Table.Column>
															<Table.Column>
																{intl.t("page.monitorsImport.report.table.columns.input")}
															</Table.Column>
															<Table.Column>
																{intl.t("page.monitorsImport.report.table.columns.reason")}
															</Table.Column>
														</Table.Row>
													</Table.Header>
													<Table.Body>
														{report.rejected.map((rejection) => (
															<Table.Row key={`${rejection.line}`}>
																<Table.Cell>{rejection.line}</Table.Cell>
																<Table.Cell>
																	<WrappingCode text={rejection.input} />
																</Table.Cell>
																<Table.Cell>
																	{intl.t(`page.monitorsImport.report.reasons.${rejection.reason}`)}
																</Table.Cell>
															</Table.Row>
														))}
													</Table.Body>
												</Table>
											</Table.Container>
										)}

										{report.overflow > 0 && (
											<p id="import-overflow" mix={[m(0), fg("neutral"), fontSize("sm")]}>
												{intl.t("page.monitorsImport.report.overflow", {
													count: report.overflow,
													limit: MAX_IMPORT_LINES,
												})}
											</p>
										)}
									</div>
								</SettingsSection.Body>
							</SettingsSection.Card>
						</SettingsSection>
					)}

					<form
						method="post"
						action={routes.actions.monitor.http.import.href({ team: team.slug })}
						mix={[vstack({ gap: 12 })]}
					>
						<SettingsSection
							id="urls"
							title={intl.t("page.monitorsImport.form.sections.urls.title")}
							description={intl.t("page.monitorsImport.form.sections.urls.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<Field
										label={intl.t("page.monitorsImport.form.fields.urls.label")}
										description={intl.t("page.monitorsImport.form.fields.urls.description", {
											limit: MAX_IMPORT_LINES,
										})}
										error={urlsIssue}
										errorId="import-urls-error"
									>
										<TextArea
											name="urls"
											required
											defaultValue={submittedText(submission, "urls", "")}
											aria-invalid={urlsIssue ? "true" : undefined}
											aria-describedby={urlsIssue ? "import-urls-error" : undefined}
											spellcheck={false}
											placeholder={intl.t("page.monitorsImport.form.fields.urls.placeholder")}
										/>
									</Field>
								</SettingsSection.Body>
							</SettingsSection.Card>
						</SettingsSection>

						<SettingsSection
							id="schedule"
							title={intl.t("page.monitorsImport.form.sections.schedule.title")}
							description={intl.t("page.monitorsImport.form.sections.schedule.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<RangeSlider
										label={intl.t("page.monitorsImport.form.fields.interval.label")}
										description={intl.t("page.monitorsImport.form.fields.interval.description")}
										name="interval_seconds"
										min={IMPORT_INTERVAL.min}
										max={IMPORT_INTERVAL.max}
										step={60}
										scale={60}
										unit="m"
										defaultValue={
											Number.isFinite(interval) && interval > 0 ? interval : IMPORT_INTERVAL.default
										}
										rangeLabels={["1m", "60m"]}
									/>
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<Button type="submit">{intl.t("page.monitorsImport.form.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</form>
				</div>
			</FormPage>
		);
	};
}
