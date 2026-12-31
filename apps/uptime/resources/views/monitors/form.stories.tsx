/**
 * The fields that describe an HTTP monitor, as the page of a new one holds them: empty, started
 * from a URL a link handed over, and refused with an issue beside each field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";

import type { FormSubmission } from "~/app/http/validators/form-submission";

import { refused, STORY_INTL } from "~/app/test/stories";
import FormPage from "~/resources/components/form-page";
import MonitorFormFields from "~/resources/views/monitors/form";

const { t } = STORY_INTL;

/** Both groups of fields, one above the other. */
function NewMonitor(handle: Handle<{ defaultUrl?: string; submission?: FormSubmission }>) {
	return () => (
		<FormPage>
			<form mix={[vstack({ gap: 5, align: "stretch" })]}>
				{(["basics", "checks"] as const).map((group) => (
					<MonitorFormFields
						key={group}
						intl={STORY_INTL}
						page="createMonitor"
						group={group}
						defaultUrl={handle.props.defaultUrl}
						submission={handle.props.submission}
					/>
				))}
			</form>
		</FormPage>
	);
}

export default {
	empty: () => <NewMonitor />,
	fromLink: () => <NewMonitor defaultUrl="https://acme.example.com/pricing" />,
	refused: () => (
		<NewMonitor
			submission={refused(
				{
					name: "",
					url: "acme",
					interval_seconds: "900",
					expected_status: "999",
					location_hint: "",
				},
				{
					name: t("page.monitorForm.errors.name"),
					url: t("page.monitorForm.errors.url"),
					expected_status: t("page.monitorForm.errors.expectedStatus"),
					location_hint: t("page.monitorForm.errors.region"),
				},
			)}
		/>
	),
} satisfies Stories;
