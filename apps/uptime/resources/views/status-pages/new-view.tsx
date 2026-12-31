/**
 * What the new status page page holds: a form in three parts, for how the page looks, who sees it and the
 * services it lists, or what was typed when the app refused it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { IntlProvider } from "@sdxc/i18n/ui";
import { vstack } from "@sdxc/u/layout";
import { fontSize, weight } from "@sdxc/u/typography";
import {
	Button,
	Checkbox,
	CheckboxGroup,
	Description,
	Form,
	Label,
	Switch,
	TextArea,
	TextField,
} from "@sdxc/ui";
import { fieldStackLayout } from "@sdxc/ui/styles";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";

import {
	submittedChecked,
	submittedList,
	submittedText,
} from "~/app/http/validators/form-submission";
import { withPrefix } from "~/app/services/prefixed-translate";
import CheckboxGroupSelectAll from "~/resources/components/checkbox-group-select-all";
import Field from "~/resources/components/field";
import FormPage from "~/resources/components/form-page";
import SettingsSection, { SETTINGS_SWITCH_GAP } from "~/resources/components/settings-section";
import { statusPageServices } from "~/resources/views/status-pages/services";
import routes from "~/routes/web";

/**
 * The page renders once per request, so the checkbox groups label themselves
 * through fixed ids: each id stays unique since only one instance of the page
 * ever exists at a time.
 */
const MONITORS_LABEL_ID = "status-page-monitors-label";

const CRON_JOBS_LABEL_ID = "status-page-cron-jobs-label";

/** `id` of each checkbox list, so its own select-all control can find the boxes it drives. */
const MONITORS_GROUP_ID = "status-page-monitors-group";

const CRON_JOBS_GROUP_ID = "status-page-cron-jobs-group";

export namespace NewStatusPageView {
	export interface Props {
		/** The team's monitors and cron jobs grouped by kind, offered as the page's services. */
		scopeGroups: ScopeMonitorGroup[];
		/** The submission the create action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form. A team with nothing to list still gets the card its button sits in. */
export default function NewStatusPageView(handle: Handle<NewStatusPageView.Props>) {
	return () => {
		let { scopeGroups, submission, team, intl } = handle.props;
		let t = withPrefix(intl.t, "page.statusPages.form.fields");
		let { monitors: selectableMonitors, cronJobs } = statusPageServices(scopeGroups);

		let hasSomethingToList = selectableMonitors.length > 0 || cronJobs.length > 0;

		return (
			<FormPage>
				<Form
					method="post"
					action={routes.actions.statusPage.create.href({ team: team.slug })}
					issues={submission?.issues}
				>
					<div mix={[vstack({ gap: 12 })]}>
						<SettingsSection
							id="branding"
							title={intl.t("page.createStatusPage.form.sections.branding.title")}
							description={intl.t("page.createStatusPage.form.sections.branding.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									<TextField
										type="text"
										name="name"
										required
										placeholder={t("name.placeholder")}
										defaultValue={submittedText(submission, "name", "")}
									>
										<TextField.Label>{t("name.label")}</TextField.Label>
										<TextField.Description>{t("name.description")}</TextField.Description>
									</TextField>

									<TextField
										type="text"
										name="slug"
										required
										placeholder={t("slug.placeholder")}
										defaultValue={submittedText(submission, "slug", "")}
									>
										<TextField.Label>{t("slug.label")}</TextField.Label>
										<TextField.Description>{t("slug.description")}</TextField.Description>
									</TextField>

									<TextField
										type="text"
										name="title"
										required
										placeholder={t("title.placeholder")}
										defaultValue={submittedText(submission, "title", "")}
									>
										<TextField.Label>{t("title.label")}</TextField.Label>
										<TextField.Description>{t("title.description")}</TextField.Description>
									</TextField>

									<Field label={t("description.label")} description={t("description.description")}>
										<TextArea
											name="description"
											placeholder={t("description.placeholder")}
											defaultValue={submittedText(submission, "description", "")}
										/>
									</Field>

									<TextField
										type="url"
										name="logo_url"
										placeholder={t("logoUrl.placeholder")}
										defaultValue={submittedText(submission, "logo_url", "")}
									>
										<TextField.Label>{t("logoUrl.label")}</TextField.Label>
										<TextField.Description>{t("logoUrl.description")}</TextField.Description>
									</TextField>
								</SettingsSection.Body>
							</SettingsSection.Card>
						</SettingsSection>

						<SettingsSection
							id="visibility"
							title={intl.t("page.createStatusPage.form.sections.visibility.title")}
							description={intl.t("page.createStatusPage.form.sections.visibility.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									{/**
									 * Both toggles answer "who sees this page," so they share the tighter
									 * within-group rhythm as a single group.
									 */}
									<div mix={[vstack({ gap: SETTINGS_SWITCH_GAP })]}>
										<div mix={[fieldStackLayout()]}>
											<Switch
												name="is_public"
												value="true"
												defaultChecked={submittedChecked(submission, "is_public", true)}
											>
												{t("isPublic.label")}
											</Switch>
											<Description>{t("isPublic.description")}</Description>
										</div>

										<div mix={[fieldStackLayout()]}>
											<Switch
												name="show_overall_status"
												value="true"
												defaultChecked={submittedChecked(submission, "show_overall_status", true)}
											>
												{t("showOverallStatus.label")}
											</Switch>
											<Description>{t("showOverallStatus.description")}</Description>
										</div>
									</div>
								</SettingsSection.Body>
							</SettingsSection.Card>
						</SettingsSection>

						<SettingsSection
							id="services"
							title={intl.t("page.createStatusPage.form.sections.services.title")}
							description={intl.t("page.createStatusPage.form.sections.services.description")}
						>
							<SettingsSection.Card>
								<SettingsSection.Body>
									{selectableMonitors.length > 0 && (
										<div mix={[vstack({ gap: "8px" })]}>
											{/**
											 * The group's caption stands as a heading above the list, with its
											 * description directly beneath, matching every other field on this page.
											 */}
											<div mix={[fieldStackLayout()]}>
												<Label id={MONITORS_LABEL_ID} mix={[fontSize("base"), weight("semibold")]}>
													{t("monitors.label")}
												</Label>
												<Description>{t("monitors.description")}</Description>
											</div>

											{/**
											 * The island resolves copy through `intl(handle)`, which has no
											 * module-scoped `setIntl()` default on the server, so it needs an
											 * `IntlProvider` ancestor to resolve against.
											 */}
											<IntlProvider intl={intl}>
												<CheckboxGroupSelectAll groupId={MONITORS_GROUP_ID} />
											</IntlProvider>

											<CheckboxGroup id={MONITORS_GROUP_ID} aria-labelledby={MONITORS_LABEL_ID}>
												{selectableMonitors.map((monitor) => (
													<Checkbox
														key={`${monitor.field}-${monitor.id}`}
														name={monitor.field}
														value={monitor.id}
														defaultChecked={submittedList(submission, monitor.field, []).includes(
															monitor.id,
														)}
													>
														{monitor.name}
													</Checkbox>
												))}
											</CheckboxGroup>
										</div>
									)}

									{cronJobs.length > 0 && (
										<div mix={[vstack({ gap: "8px" })]}>
											<div mix={[fieldStackLayout()]}>
												<Label id={CRON_JOBS_LABEL_ID} mix={[fontSize("base"), weight("semibold")]}>
													{t("cronJobs.label")}
												</Label>
												<Description>{t("cronJobs.description")}</Description>
											</div>

											<IntlProvider intl={intl}>
												<CheckboxGroupSelectAll groupId={CRON_JOBS_GROUP_ID} />
											</IntlProvider>

											<CheckboxGroup id={CRON_JOBS_GROUP_ID} aria-labelledby={CRON_JOBS_LABEL_ID}>
												{cronJobs.map((cronJob) => (
													<Checkbox
														key={cronJob.id}
														name="cron_job_ids"
														value={cronJob.id}
														defaultChecked={submittedList(submission, "cron_job_ids", []).includes(
															cronJob.id,
														)}
													>
														{cronJob.name}
													</Checkbox>
												))}
											</CheckboxGroup>
										</div>
									)}

									{/** A team with nothing to list still gets the card, so the submit control keeps its place. */}
									{!hasSomethingToList && (
										<Description>
											{intl.t("page.createStatusPage.form.sections.services.empty")}
										</Description>
									)}
								</SettingsSection.Body>
								<SettingsSection.Footer>
									<Button type="submit">{intl.t("page.statusPages.form.cta")}</Button>
								</SettingsSection.Footer>
							</SettingsSection.Card>
						</SettingsSection>
					</div>
				</Form>
			</FormPage>
		);
	};
}
