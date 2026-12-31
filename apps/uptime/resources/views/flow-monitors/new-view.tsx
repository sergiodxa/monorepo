/**
 * What the new flow monitor page holds: the empty form, or what was typed with an issue beside each
 * field to fix when the app refused it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Button, Form } from "@sdxc/ui";

import type { FormSubmission } from "~/app/http/validators/form-submission";

import FormPage from "~/resources/components/form-page";
import SettingsSection from "~/resources/components/settings-section";
import FlowMonitorFormFields, {
	NEW_FLOW_MONITOR_VALUES,
} from "~/resources/views/flow-monitors/form";
import routes from "~/routes/web";

export namespace NewFlowMonitorView {
	export interface Props {
		/** The team's verified hostnames, which the form states as what a spec may reach. */
		verifiedDomains: readonly string[];
		/** The submission the create action refused; omitted on a first visit. */
		submission?: FormSubmission;
		team: { slug: string };
		intl: I18n;
	}
}

/** Renders the form, which posts to the action that creates the monitor. */
export default function NewFlowMonitorView(handle: Handle<NewFlowMonitorView.Props>) {
	return () => {
		let { verifiedDomains, submission, team, intl } = handle.props;

		return (
			<FormPage>
				<Form
					method="post"
					action={routes.actions.monitor.flow.create.href({ team: team.slug })}
					issues={submission?.issues}
				>
					<SettingsSection
						id="basics"
						title={intl.t("page.createFlowMonitor.form.sections.basics.title")}
						description={intl.t("page.createFlowMonitor.form.sections.basics.description")}
					>
						<SettingsSection.Card>
							<SettingsSection.Body>
								<FlowMonitorFormFields
									values={NEW_FLOW_MONITOR_VALUES}
									submission={submission}
									verifiedDomains={verifiedDomains}
									intl={intl}
									page="createFlowMonitor"
								/>
							</SettingsSection.Body>
							<SettingsSection.Footer>
								<Button type="submit">{intl.t("page.createFlowMonitor.form.cta")}</Button>
							</SettingsSection.Footer>
						</SettingsSection.Card>
					</SettingsSection>
				</Form>
			</FormPage>
		);
	};
}
