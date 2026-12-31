/**
 * The fields of every channel an alert goes out on, new, saved and refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { Form } from "@sdxc/ui";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { AlertChannelFields as FieldsTypes } from "~/resources/components/alert-channel-fields";

import { refused, STORY_INTL } from "~/app/test/stories";
import StoryIntl from "~/app/test/story-intl";
import AlertChannelFields from "~/resources/components/alert-channel-fields";

/** The fields as the alert forms draw them. */
function Fields(handle: Handle<Omit<FieldsTypes.Props, "intl">>) {
	return () => (
		<StoryIntl>
			<AlertChannelFields {...handle.props} intl={STORY_INTL} />
		</StoryIntl>
	);
}

/** The fields inside the form that marks each one the action refused. */
function RefusedFields(handle: Handle<{ submission: FormSubmission }>) {
	return () => (
		<Form issues={handle.props.submission.issues}>
			<Fields submission={handle.props.submission} />
		</Form>
	);
}

export default {
	newAlert: () => <Fields />,
	webhook: () => (
		<Fields
			config={{
				strategy: "webhook",
				config: {
					url: "https://hooks.example.com/uptime",
					secret: "example-secret",
					signature: "standard-webhooks",
				},
			}}
		/>
	),
	email: () => (
		<Fields
			config={{
				strategy: "email",
				config: { to: "oncall@acme.example.com", subjectPrefix: "[Uptime]" },
			}}
		/>
	),
	slack: () => (
		<Fields
			config={{
				strategy: "slack",
				config: { webhookUrl: "https://hooks.example.com/services/team/channel/example" },
			}}
		/>
	),
	discord: () => (
		<Fields
			config={{
				strategy: "discord",
				config: { webhookUrl: "https://hooks.example.com/api/webhooks/example" },
			}}
		/>
	),
	pagerDuty: () => (
		<Fields config={{ strategy: "pagerduty", config: { routingKey: "example-routing-key" } }} />
	),
	refused: () => (
		<RefusedFields
			submission={refused(
				{ strategy: "email", email_to: "oncall" },
				{ email_to: "Enter an email address, such as oncall@example.com." },
			)}
		/>
	),
} satisfies Stories;
