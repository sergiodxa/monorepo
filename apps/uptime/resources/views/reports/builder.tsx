/**
 * The report builder: the days, the monitors and the format of a report, with a button per download. The
 * form is a plain `GET`, so each button downloads its file with no script on the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { fontSize } from "@sdxc/u/typography";
import { Alert, Button, DateField, LinkButton, RadioGroup, Select } from "@sdxc/ui";

import type { ReportRequestProblem } from "~/app/services/reports/request";

import { withPrefix } from "~/app/services/prefixed-translate";
import { REPORT_DIALECTS } from "~/app/services/reports/dialect";
import { presetRange, REPORT_PRESETS } from "~/app/services/reports/range";
import { REPORT_MONITOR_TYPES } from "~/app/services/reports/request";
import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import SettingsSection from "~/resources/components/settings-section";
import routes from "~/routes/web";

export namespace ReportBuilderView {
	export interface Props {
		/** What each field starts on: the last report asked for, or last month in the usual format. */
		values: { from: string; to: string; monitors: string; dialect: string };
		/** Why the last report asked for could not be made; null when it could, or none was. */
		problem: ReportRequestProblem | null;
		/** The team's status pages, each offered as the set of monitors it lists. */
		statusPages: { id: string; name: string }[];
		/** The last whole day, which no report can end after. */
		yesterday: string;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form. A preset is a link that keeps the monitors and the format already chosen. */
export default function ReportBuilderView(handle: Handle<ReportBuilderView.Props>) {
	return () => {
		let { values, problem, statusPages, yesterday, team, intl } = handle.props;
		let t = withPrefix(intl.t, "page.reports");
		let presetHref = (range: { from: string; to: string }) => {
			let query = new URLSearchParams({
				...range,
				monitors: values.monitors,
				dialect: values.dialect,
			});
			return `${routes.app.team.reports.index.href({ team: team.slug })}?${query}`;
		};

		return (
			<FormPage>
				<form
					method="get"
					action={routes.app.team.reports.download.href({
						team: team.slug,
						report: "uptime-summary",
					})}
					mix={[vstack({ gap: 12 })]}
				>
					{problem && (
						<Alert color="danger" live="polite">
							<Alert.Content>
								<Alert.Description>{t(`errors.${problem}`)}</Alert.Description>
							</Alert.Content>
						</Alert>
					)}

					<SettingsSection id="range" title={t("form.range.legend")}>
						<SettingsSection.Card>
							<SettingsSection.Body>
								<div mix={[hstack({ gap: 4, align: "end" }), flexWrap("wrap")]}>
									<DateField name="from" defaultValue={values.from} max={yesterday} required>
										<DateField.Label>{t("form.range.from")}</DateField.Label>
									</DateField>
									<DateField name="to" defaultValue={values.to} max={yesterday} required>
										<DateField.Label>{t("form.range.to")}</DateField.Label>
									</DateField>
								</div>
								<div mix={[vstack({ gap: 2 })]}>
									<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
										{t("form.range.presets")}
									</p>
									<div mix={[hstack({ gap: 2 }), flexWrap("wrap")]}>
										{REPORT_PRESETS.map((preset) => (
											<LinkButton
												key={preset}
												href={presetHref(presetRange(preset))}
												size="sm"
												variant="outline"
												color="neutral"
											>
												{t(`form.presets.${preset}`)}
											</LinkButton>
										))}
									</div>
								</div>
							</SettingsSection.Body>
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection id="monitors" title={t("form.monitors.label")}>
						<SettingsSection.Card>
							<SettingsSection.Body>
								<Field label={t("form.monitors.label")}>
									<Select name="monitors">
										<Select.Option value="all" selected={values.monitors === "all"}>
											{t("form.monitors.all")}
										</Select.Option>
										{statusPages.length > 0 && (
											<Select.Group label={t("form.monitors.statusPages")}>
												{statusPages.map((page) => (
													<Select.Option
														key={page.id}
														value={`status-page:${page.id}`}
														selected={values.monitors === `status-page:${page.id}`}
													>
														{page.name}
													</Select.Option>
												))}
											</Select.Group>
										)}
										<Select.Group label={t("form.monitors.types")}>
											{REPORT_MONITOR_TYPES.map((type) => (
												<Select.Option
													key={type}
													value={`type:${type}`}
													selected={values.monitors === `type:${type}`}
												>
													{t(`types.${type}`)}
												</Select.Option>
											))}
										</Select.Group>
									</Select>
								</Field>
							</SettingsSection.Body>
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection id="format" title={t("form.dialect.legend")}>
						<SettingsSection.Card>
							<SettingsSection.Body>
								<RadioGroup name="dialect" aria-label={t("form.dialect.legend")}>
									{REPORT_DIALECTS.map((dialect) => (
										<RadioGroup.Radio
											key={dialect}
											value={dialect}
											defaultChecked={values.dialect === dialect}
										>
											<span mix={[vstack({ gap: 1 })]}>
												<span>{t(`form.dialect.${dialect}.label`)}</span>
												<span mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>
													{t(`form.dialect.${dialect}.description`)}
												</span>
											</span>
										</RadioGroup.Radio>
									))}
								</RadioGroup>
							</SettingsSection.Body>
							<SettingsSection.Footer>
								<div mix={[hstack({ gap: 3 }), flexWrap("wrap")]}>
									<Button
										type="submit"
										formAction={routes.app.team.reports.download.href({
											team: team.slug,
											report: "uptime-summary",
										})}
										title={t("form.submit.summaryDescription")}
									>
										{t("form.submit.summary")}
									</Button>
									<Button
										type="submit"
										variant="outline"
										color="neutral"
										formAction={routes.app.team.reports.download.href({
											team: team.slug,
											report: "uptime-daily",
										})}
										title={t("form.submit.dailyDescription")}
									>
										{t("form.submit.daily")}
									</Button>
									<Button
										type="submit"
										variant="outline"
										color="neutral"
										formAction={routes.app.team.reports.archive.href({ team: team.slug })}
										title={t("form.submit.archiveDescription")}
									>
										{t("form.submit.archive")}
									</Button>
								</div>
							</SettingsSection.Footer>
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection id="about" title={t("about.title")}>
						<SettingsSection.Card>
							<SettingsSection.Body>
								<p>{t("about.uptime")}</p>
								<p>{t("about.days")}</p>
								<p>{t("about.maintenance")}</p>
							</SettingsSection.Body>
						</SettingsSection.Card>
					</SettingsSection>
				</form>
			</FormPage>
		);
	};
}
