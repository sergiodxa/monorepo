/**
 * The channel `<select>` and one fieldset per channel, shared by the create and
 * edit alert pages. `:has()` on the checked option shows only the chosen fieldset
 * in CSS alone, so the form works without JavaScript, and hidden fieldsets still
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";
import type { getContext } from "remix/middleware/async-context";

import { Trans } from "@sdxc/i18n/ui";
import { fg } from "@sdxc/u/color";
import { hidden, vstack } from "@sdxc/u/layout";
import { m, mbe } from "@sdxc/u/size";
import { has, when } from "@sdxc/u/state";
import { fontSize } from "@sdxc/u/typography";
import { Select, TextField } from "@sdxc/ui";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { AlertConfig } from "~/database/schema";

import { MAX_ROUTING_KEY_LENGTH, WEBHOOK_SIGNATURE_SCHEMES } from "~/app/http/validators/alert";
import { fieldIssue, submittedText } from "~/app/http/validators/form-submission";
import { withPrefix } from "~/app/services/prefixed-translate";
import { standardWebhooksSecret } from "~/app/services/uptime-webhook";
import Field from "~/resources/components/field";
import { SETTINGS_FIELD_GAP } from "~/resources/components/settings-section";

const CHANNELS = ["email", "webhook", "slack", "discord", "pagerduty"] as const;

export namespace AlertChannelFields {
	export interface Props {
		/** The alert's saved channel config when editing; omitted when creating. */
		config?: AlertConfig | null;
		/**
		 * A submission the action refused: every field shows what was posted, channels the
		 * person did not pick included, so switching back finds their typing intact.
		 */
		submission?: FormSubmission;
		/** The request's translator, used to read the shared `page.alerts.form.fields.*` copy. */
		intl: ReturnType<typeof getContext>["intl"];
	}
}

/** Renders the channel picker plus every channel's settings, revealing only the selected one. */
export default function AlertChannelFields(handle: Handle<AlertChannelFields.Props>) {
	return () => {
		let { config, intl, submission } = handle.props;

		/**
		 * Reads the shared `page.alerts.form.fields` namespace so the create
		 * and edit pages label these fields identically.
		 */
		let t = withPrefix(intl.t, "page.alerts.form.fields");

		let savedWebhook = config?.strategy === "webhook" ? config.config : null;
		let savedSecret = savedWebhook?.secret ?? "";

		/**
		 * A webhook saved before schemes existed signs `legacy`, so its edit form keeps
		 * that; a new alert, or one switching to webhook, starts on Standard Webhooks.
		 */
		let savedScheme = submittedText(
			submission,
			"webhook_signature",
			savedWebhook ? (savedWebhook.signature ?? "legacy") : "standard-webhooks",
		);
		let strategy = submittedText(submission, "strategy", config?.strategy ?? "email");
		let strategyIssue = fieldIssue(submission, "strategy");

		/**
		 * The saved channel's own `<option>` is marked `selected`, which is
		 * what determines a `<select>`'s initial choice and keeps that
		 * channel's fieldset the one revealed.
		 */
		return (
			<div
				mix={[
					/**
					 * A hidden flex item produces no gap, so the fieldsets stacking on the
					 * same rhythm as the picker above them cost nothing while every other
					 * one stays `display: none` — the usual case, since only one channel shows.
					 */
					vstack({ gap: SETTINGS_FIELD_GAP }),
					...CHANNELS.map((channel) =>
						has(
							`select[name="strategy"] option:checked:not([value="${channel}"])`,
							when(`& [data-channel="${channel}"]`, hidden()),
						),
					),
				]}
			>
				<Field label={t("channel.label")} error={strategyIssue} errorId="alert-strategy-error">
					<Select
						name="strategy"
						aria-invalid={strategyIssue ? "true" : undefined}
						aria-describedby={strategyIssue ? "alert-strategy-error" : undefined}
					>
						{CHANNELS.map((channel) => (
							<Select.Option key={channel} value={channel} selected={channel === strategy}>
								{t(`channel.options.${channel}`)}
							</Select.Option>
						))}
					</Select>
				</Field>

				<fieldset data-channel="email">
					<legend mix={mbe(4)}>{t("legends.email")}</legend>
					<div mix={[vstack({ gap: SETTINGS_FIELD_GAP })]}>
						<TextField
							type="email"
							name="email_to"
							defaultValue={submittedText(
								submission,
								"email_to",
								config?.strategy === "email" ? config.config.to : "",
							)}
						>
							<TextField.Label>{t("config.email.to.label")}</TextField.Label>
						</TextField>
						<TextField
							name="email_subject_prefix"
							defaultValue={submittedText(
								submission,
								"email_subject_prefix",
								config?.strategy === "email" ? config.config.subjectPrefix : "",
							)}
						>
							<TextField.Label>{t("config.email.subjectPrefix.label")}</TextField.Label>
						</TextField>
					</div>
				</fieldset>

				<fieldset data-channel="webhook">
					<legend mix={mbe(4)}>{t("legends.webhook")}</legend>
					<div mix={[vstack({ gap: SETTINGS_FIELD_GAP })]}>
						<TextField
							type="url"
							name="webhook_url"
							defaultValue={submittedText(
								submission,
								"webhook_url",
								config?.strategy === "webhook" ? config.config.url : "",
							)}
						>
							<TextField.Label>{t("config.webhook.url.label")}</TextField.Label>
						</TextField>
						<TextField
							name="webhook_secret"
							defaultValue={submittedText(
								submission,
								"webhook_secret",
								config?.strategy === "webhook" ? config.config.secret : "",
							)}
						>
							<TextField.Label>{t("config.webhook.secret.label")}</TextField.Label>
						</TextField>
						<Field label={t("config.webhook.signature.label")}>
							<Select name="webhook_signature">
								{WEBHOOK_SIGNATURE_SCHEMES.map((scheme) => (
									<Select.Option key={scheme} value={scheme} selected={scheme === savedScheme}>
										{t(`config.webhook.signature.options.${scheme}`)}
									</Select.Option>
								))}
							</Select>
						</Field>
						<p mix={[m(0), fontSize("0.8125rem"), fg("neutral.muted")]}>
							<Trans
								intl={intl}
								i18nKey="page.alerts.form.fields.config.webhook.signatureNote"
								components={{ code: <code /> }}
							/>
						</p>
						{savedSecret === "" ? null : (
							<p mix={[m(0), fontSize("0.8125rem"), fg("neutral.muted")]}>
								<Trans
									intl={intl}
									i18nKey="page.alerts.form.fields.config.webhook.standardSecret"
									values={{ secret: standardWebhooksSecret(savedSecret) }}
									components={{ code: <code /> }}
								/>
							</p>
						)}
					</div>
				</fieldset>

				<fieldset data-channel="slack">
					<legend mix={mbe(4)}>{t("legends.slack")}</legend>
					<div mix={[vstack({ gap: SETTINGS_FIELD_GAP })]}>
						<TextField
							type="url"
							name="slack_webhook_url"
							defaultValue={submittedText(
								submission,
								"slack_webhook_url",
								config?.strategy === "slack" ? config.config.webhookUrl : "",
							)}
						>
							<TextField.Label>{t("config.slack.webhookUrl.label")}</TextField.Label>
						</TextField>
					</div>
				</fieldset>

				<fieldset data-channel="discord">
					<legend mix={mbe(4)}>{t("legends.discord")}</legend>
					<div mix={[vstack({ gap: SETTINGS_FIELD_GAP })]}>
						<TextField
							type="url"
							name="discord_webhook_url"
							defaultValue={submittedText(
								submission,
								"discord_webhook_url",
								config?.strategy === "discord" ? config.config.webhookUrl : "",
							)}
						>
							<TextField.Label>{t("config.discord.webhookUrl.label")}</TextField.Label>
						</TextField>
					</div>
				</fieldset>

				<fieldset data-channel="pagerduty">
					<legend mix={mbe(4)}>{t("legends.pagerduty")}</legend>
					<div mix={[vstack({ gap: SETTINGS_FIELD_GAP })]}>
						<TextField
							name="pagerduty_routing_key"
							placeholder={t("config.pagerduty.routingKey.placeholder")}
							autoComplete="off"
							maxLength={MAX_ROUTING_KEY_LENGTH}
							defaultValue={submittedText(
								submission,
								"pagerduty_routing_key",
								config?.strategy === "pagerduty" ? config.config.routingKey : "",
							)}
						>
							<TextField.Label>{t("config.pagerduty.routingKey.label")}</TextField.Label>
							<TextField.Description>
								{t("config.pagerduty.routingKey.description")}
							</TextField.Description>
						</TextField>
					</div>
				</fieldset>
			</div>
		);
	};
}
