/**
 * The form that describes a cron job: empty for a new one, and refused with what was typed and
 * an issue beside each field to fix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";

import type { FormSubmission } from "~/app/http/validators/form-submission";

import { refused, STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import FormPage from "~/resources/components/form-page";
import CronJobForm, { NEW_CRON_JOB_VALUES } from "~/resources/views/cron-jobs/form";
import routes from "~/routes/web";

const { t } = STORY_INTL;

/** The form as the page of a new job holds it. */
function NewJob(handle: Handle<{ submission?: FormSubmission }>) {
	return () => (
		<FormPage>
			<CronJobForm
				action={routes.actions.cronJob.create.href({ team: STORY_TEAM.slug })}
				values={NEW_CRON_JOB_VALUES}
				submission={handle.props.submission}
				page="createCronJob"
				intl={STORY_INTL}
				footer={<Button type="submit">{t("page.createCronJob.form.cta")}</Button>}
			/>
		</FormPage>
	);
}

export default {
	newJob: () => <NewJob />,
	refused: () => (
		<NewJob
			submission={refused(
				{
					name: "",
					cron_expression: "every hour",
					grace_period_seconds: "60",
					timezone: "Mars/Olympus_Mons",
					alert_on_late: "true",
				},
				{
					name: t("page.cronJobs.form.errors.name"),
					cron_expression: t("page.cronJobs.form.errors.cronExpression"),
					timezone: t("page.cronJobs.form.errors.timezone"),
				},
			)}
		/>
	),
} satisfies Stories;
