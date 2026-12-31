/**
 * The form that reaches a person, on the support page: who is writing, what it is about and
 * what happened, or the thanks in its place once a message was sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Honeypot } from "@sdxc/honeypot";
import type { Handle } from "remix/component";

import { HoneypotFields } from "@sdxc/honeypot/ui";
import { iife } from "@sdxc/iife";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Alert, Button, FieldError, Form, Label, Select, TextArea, TextField } from "@sdxc/ui";

import type { SupportInput } from "~/app/http/validators/support";
import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";

import { SUPPORT_LIMITS, SUPPORT_MESSAGE_MIN, SUPPORT_TOPICS } from "~/app/http/validators/support";
import { hasMessage } from "~/app/services/message-keys";
import { findDocPage, pageTitle } from "~/resources/docs/registry";
import routes from "~/routes/web";

export namespace SupportForm {
	/** Where the form stands: a fresh form, a thank-you, or the form back with what went wrong. */
	export type State = "idle" | "sent" | "invalid" | "failed" | "rate-limited" | "resubmit";

	/** What a returned form keeps, so nobody retypes a message because of a check. */
	export type Values = Partial<Record<keyof SupportInput, string>>;

	/** One refusal from validation, its message a key under `support.errors`. */
	export interface Issue {
		message: string;
		path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
	}

	/** Everything the form is drawn from beyond its words. */
	export interface Model {
		state: State;
		values: Values;
		issues: Issue[];
		honeypot?: Honeypot.Fields;
	}

	export interface Props extends Model {
		t: LandingTranslate;
	}
}

/** The prefix every validation message is a key under. */
const ERROR_PREFIX = "support.errors.";

/**
 * A validation message in the reader's language. Every refinement names a key under
 * `support.errors`; a message from anywhere else, such as the schema's own, shows as written.
 */
function issueText(t: LandingTranslate, message: string): string {
	let name = message.startsWith(ERROR_PREFIX) ? message.slice(ERROR_PREFIX.length) : message;
	return hasMessage("support.errors", name) ? t(`support.errors.${name}`) : message;
}

/** The first issue a field has, translated, or `undefined` when it has none. */
function issueFor(
	t: LandingTranslate,
	issues: SupportForm.Issue[],
	name: string,
): string | undefined {
	let issue = issues.find((candidate) => {
		let head = candidate.path?.[0];
		let key = typeof head === "object" && head !== null ? head.key : head;
		return key === name;
	});
	return issue ? issueText(t, issue.message) : undefined;
}

/** The form itself, or the thanks in its place once a message was sent. */
export default function SupportForm(handle: Handle<SupportForm.Props>) {
	return () => {
		let { honeypot, issues, state, t, values } = handle.props;

		if (state === "sent") {
			return (
				<div mix={[raw({ display: "grid", gap: "1rem" })]}>
					<Alert color="success" live="polite">
						<Alert.Content>
							<Alert.Description>{t("support.states.sent")}</Alert.Description>
						</Alert.Content>
					</Alert>
					<p mix={[m(0)]}>
						<a href={routes.support.index.href()}>{t("support.states.another")}</a>
					</p>
				</div>
			);
		}

		let translated = issues.map((issue) => ({ ...issue, message: issueText(t, issue.message) }));
		let topicError = issueFor(t, issues, "topic");
		let messageError = issueFor(t, issues, "message");
		let notice = (
			{
				invalid: ["danger", "support.states.invalid"],
				failed: ["danger", "support.states.failed"],
				"rate-limited": ["warning", "support.states.rateLimited"],
				resubmit: ["warning", "support.states.resubmit"],
				idle: null,
			} as const
		)[state];

		return (
			<Form
				method="post"
				action={routes.support.action.href()}
				issues={translated}
				mix={[raw({ display: "grid", gap: "1.25rem", maxInlineSize: "36rem" })]}
			>
				{notice ? (
					<Alert color={notice[0]} live="assertive">
						<Alert.Content>
							<Alert.Description>{t(notice[1])}</Alert.Description>
						</Alert.Content>
					</Alert>
				) : null}

				{iife(() => {
					let page = values.page ? findDocPage(values.page) : undefined;
					if (!page) return null;
					return (
						<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
							{t("support.from", { page: pageTitle(t, page.slug) })}
						</p>
					);
				})}
				<input type="hidden" name="page" value={values.page ?? ""} />

				<TextField
					name="name"
					autoComplete="name"
					maxLength={SUPPORT_LIMITS.name}
					defaultValue={values.name}
				>
					<TextField.Label>{t("support.name")}</TextField.Label>
				</TextField>
				<TextField
					name="email"
					type="email"
					autoComplete="email"
					required
					maxLength={SUPPORT_LIMITS.email}
					defaultValue={values.email}
				>
					<TextField.Label>{t("support.email")}</TextField.Label>
					<TextField.Description>{t("support.emailHint")}</TextField.Description>
				</TextField>

				<div mix={[raw({ display: "grid", gap: "0.5rem" })]}>
					<Label htmlFor="support-topic">{t("support.topic")}</Label>
					<Select
						id="support-topic"
						name="topic"
						required
						color={topicError ? "danger" : undefined}
						aria-invalid={topicError ? "true" : undefined}
						aria-describedby={topicError ? "support-topic-error" : undefined}
					>
						<Select.Option value="" selected={!values.topic}>
							{t("support.topicPlaceholder")}
						</Select.Option>
						{SUPPORT_TOPICS.map((topic) => (
							<Select.Option key={topic} value={topic} selected={values.topic === topic}>
								{t(`support.topics.${topic}`)}
							</Select.Option>
						))}
					</Select>
					{topicError ? <FieldError id="support-topic-error">{topicError}</FieldError> : null}
				</div>

				<div mix={[raw({ display: "grid", gap: "0.5rem" })]}>
					<Label htmlFor="support-message">{t("support.message")}</Label>
					<TextArea
						id="support-message"
						name="message"
						required
						minLength={SUPPORT_MESSAGE_MIN}
						maxLength={SUPPORT_LIMITS.message}
						rows={8}
						placeholder={t("support.messagePlaceholder")}
						color={messageError ? "danger" : undefined}
						aria-invalid={messageError ? "true" : undefined}
						aria-describedby={messageError ? "support-message-error" : undefined}
						defaultValue={values.message}
					/>
					{messageError ? <FieldError id="support-message-error">{messageError}</FieldError> : null}
				</div>

				{honeypot ? <HoneypotFields {...honeypot} /> : null}

				<p mix={[m(0), text("sm"), fg("neutral.muted")]}>{t("support.privacy")}</p>
				<div>
					<Button type="submit">{t("support.send")}</Button>
				</div>
			</Form>
		);
	};
}
