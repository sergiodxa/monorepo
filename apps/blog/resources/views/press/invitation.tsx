/**
 * The press kit's invitation: a panel holding the form an organizer writes with, the answer to a
 * refused one, and the confirmation of a sent one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Honeypot } from "@sdxc/honeypot";
import type { Handle } from "remix/component";

import { HoneypotFields } from "@sdxc/honeypot/ui";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import {
	basis,
	container,
	flexWrap,
	gap,
	grid,
	gridTemplate,
	grow,
	hstack,
	repeat,
	vstack,
} from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { bleed, m, minIs, p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import {
	Alert,
	FieldError,
	Form,
	Heading,
	Label,
	Link,
	Select,
	TextArea,
	TextField,
} from "@sdxc/ui";

import type { PressKit } from "~/app/services/press-kit";

import { PRESS_KINDS, PRESS_LIMITS, PRESS_MESSAGE_MIN } from "~/app/http/validators/press-contact";
import { SubmitButton } from "~/resources/components/submit-button";
import { kitHref } from "~/resources/views/press/cover";
import routes from "~/routes/web";

/** What the form shows, and the state it answers a submission with. */
export namespace Invitation {
	/**
	 * `sent` replaces the form with the confirmation; the others render the form, with the
	 * matching alert above it for `rate-limited`, `failed`, `invalid` and `resubmit`.
	 */
	export type State = "idle" | "sent" | "invalid" | "rate-limited" | "failed" | "resubmit";

	/** The form's values as the organizer typed them, keyed by field name. */
	export type Values = Partial<Record<"name" | "email" | "kind" | "event" | "message", string>>;

	/** Props of the invitation form. */
	export interface Props {
		kit: PressKit;
		state: State;
		values: Values;
		issues: ReadonlyArray<Form.Issue>;
		honeypot?: Honeypot.Fields;
	}
}

/** The first issue reported for `name`, matched on the issue's one-segment path. */
function issueFor(issues: ReadonlyArray<Form.Issue>, name: string): string | undefined {
	return issues.find((issue) => {
		let segment = issue.path?.[0];
		let key = typeof segment === "object" ? segment.key : segment;
		return key === name;
	})?.message;
}

/**
 * The invitation form, or its confirmation. Each failure keeps what the organizer typed and
 * says what to do in the kit's language; the action carries the language, so a re-rendered
 * form and the confirmation stay in it.
 */
function Contact(handle: Handle<Invitation.Props>) {
	return () => {
		let { kit, state, values, issues, honeypot } = handle.props;
		let copy = kit.contact;
		let kindError = issueFor(issues, "kind");
		let messageError = issueFor(issues, "message");
		let firstInvalid = firstIssueKey(issues);

		if (state === "sent") {
			return (
				<div mix={[grid(), gap(4)]}>
					<Alert color="success" live="polite">
						<Alert.Content>
							<Alert.Description>{copy.sent}</Alert.Description>
						</Alert.Content>
					</Alert>
					<p mix={[m(0)]}>
						<Link href={kitHref(kit.locale, "#contact")}>{copy.sendAnother}</Link>
					</p>
				</div>
			);
		}

		let alert = {
			failed: { color: "danger", text: copy.failed },
			"rate-limited": { color: "warning", text: copy.rateLimited },
			resubmit: { color: "warning", text: copy.resubmit },
			invalid: { color: "danger", text: copy.invalid },
			idle: undefined,
		}[state] as { color: "danger" | "warning"; text: string } | undefined;

		return (
			<Form
				method="post"
				action={`${routes.press.action.href()}?lang=${kit.locale}`}
				issues={issues}
			>
				{alert ? (
					<Alert color={alert.color} live="assertive">
						<Alert.Content>
							<Alert.Description>{alert.text}</Alert.Description>
						</Alert.Content>
					</Alert>
				) : null}

				<div
					mix={[grid(), gap(4), at("md", gridTemplate({ columns: repeat(2, "minmax(0, 1fr)") }))]}
				>
					<TextField
						name="name"
						autoComplete="name"
						required
						maxLength={PRESS_LIMITS.name}
						defaultValue={values.name}
					>
						<TextField.Label>{copy.fields.name}</TextField.Label>
					</TextField>
					<TextField
						name="email"
						type="email"
						autoComplete="email"
						required
						maxLength={PRESS_LIMITS.email}
						defaultValue={values.email}
					>
						<TextField.Label>{copy.fields.email}</TextField.Label>
					</TextField>
					<div mix={[grid(), gap(2)]}>
						<Label htmlFor="press-kind">{copy.fields.kind}</Label>
						<Select
							id="press-kind"
							name="kind"
							required
							color={kindError ? "danger" : undefined}
							aria-invalid={kindError ? "true" : undefined}
							aria-describedby={kindError ? "press-kind-error" : undefined}
							// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only the first invalid field after a failed submit, so the organizer lands on the problem.
							autoFocus={firstInvalid === "kind" || undefined}
						>
							<Select.Option value="" selected={!values.kind}>
								{copy.fields.kindPlaceholder}
							</Select.Option>
							{PRESS_KINDS.map((kind) => (
								<Select.Option key={kind} value={kind} selected={values.kind === kind}>
									{copy.kinds[kind]}
								</Select.Option>
							))}
						</Select>
						{kindError ? <FieldError id="press-kind-error">{kindError}</FieldError> : null}
					</div>
					<TextField
						name="event"
						autoComplete="off"
						placeholder={copy.fields.eventPlaceholder}
						maxLength={PRESS_LIMITS.event}
						defaultValue={values.event}
					>
						<TextField.Label>{copy.fields.event}</TextField.Label>
					</TextField>
				</div>

				<div mix={[grid(), gap(2)]}>
					<Label htmlFor="press-message">{copy.fields.message}</Label>
					<TextArea
						id="press-message"
						name="message"
						required
						minLength={PRESS_MESSAGE_MIN}
						maxLength={PRESS_LIMITS.message}
						rows={7}
						placeholder={copy.fields.messagePlaceholder}
						color={messageError ? "danger" : undefined}
						aria-invalid={messageError ? "true" : undefined}
						aria-describedby={messageError ? "press-message-error" : undefined}
						// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only the first invalid field after a failed submit, so the organizer lands on the problem.
						autoFocus={firstInvalid === "message" || undefined}
						defaultValue={values.message}
					/>
					{messageError ? <FieldError id="press-message-error">{messageError}</FieldError> : null}
				</div>

				{honeypot ? <HoneypotFields {...honeypot} /> : null}

				<div mix={[hstack({ gap: 4, align: "center", justify: "between" }), flexWrap("wrap")]}>
					<p mix={[m(0), text("sm"), fg("neutral.muted"), grow(), basis("20rem")]}>
						{copy.privacy}
					</p>
					<SubmitButton label={copy.submit} pendingLabel={copy.sending} />
				</div>
			</Form>
		);
	};
}

/** The key of the first field with an issue, which takes focus after a failed submit. */
function firstIssueKey(issues: ReadonlyArray<Form.Issue>): string | undefined {
	let first = issues[0]?.path?.[0];
	if (first === undefined) return undefined;
	return typeof first === "object" ? String(first.key) : String(first);
}

/** The invitation form under its own heading, set apart from the kit above it. */
export function Invitation(handle: Handle<Invitation.Props>) {
	return () => {
		let { kit, state, values, issues, honeypot } = handle.props;
		return (
			<section
				aria-labelledby="contact"
				mix={[
					container("press-contact"),
					grid(),
					gap(4),
					p(5),
					bleed(4),
					minIs(0),
					border({ width: 1, color: "neutral" }),
					rounded("xl"),
					bg("neutral.bg-tint-hover"),
				]}
			>
				<div mix={[vstack({ gap: 1 })]}>
					<Heading level={2} id="contact" mix={[m(0), text("2xl")]}>
						{kit.labels.contact}
					</Heading>
					<p mix={[m(0), fg("neutral.muted")]}>{kit.contact.intro}</p>
				</div>
				<Contact kit={kit} state={state} values={values} issues={issues} honeypot={honeypot} />
			</section>
		);
	};
}
