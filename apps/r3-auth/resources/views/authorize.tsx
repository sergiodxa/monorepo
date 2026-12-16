/**
 * The sign-in page for an authorization request needing a person to authenticate: one
 * column naming the app they are signing in to, then the ways in, led by a code sent by
 * email. A person who asked for a code gets the code field in the same place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, flexWrap, gap, grow, items, justify } from "@sdxc/u/layout";
import { bs, is, m, maxIs, minBs, p } from "@sdxc/u/size";
import { balance, text, textAlign, tracking, whiteSpace } from "@sdxc/u/typography";
import {
	Alert,
	Button,
	Card,
	FieldError,
	Form,
	Heading,
	Label,
	Link,
	Logo,
	OtpField,
	Separator,
	Text,
	TextField,
} from "@sdxc/ui";
import { css } from "remix/component";

import PasskeySignIn from "~/resources/components/passkey-sign-in";
import routes from "~/routes/web";

/** Width of the column, the measure the rest of the sign-in flow's cards share. */
const COLUMN_MEASURE = "24rem";

/**
 * Which step of the sign-in the card shows: the first screen, with the email-code form
 * and the providers, or the code form for the address a code was just sent to.
 */
export type SignInStep = { kind: "email" } | { kind: "code"; address: string };

namespace AuthorizeView {
	/** A credential field's visible caption and the hint shown while it is empty. */
	export interface Field {
		label: string;
		placeholder: string;
	}

	/** Copy for both steps of sign-in by email code. */
	export interface EmailCodeLabels {
		email: Field;
		/** Submit label of the form that mails a code. */
		send: string;
		code: Field;
		/** Submit label of the form that checks a code. */
		verify: string;
		/** Asks for a fresh code to the same address. */
		resend: string;
		/** Abandons this address and returns to the first step. */
		changeEmail: string;
	}

	export interface Setup {
		/** Name of the client the person is signing in to; its initial stands in for a logo. */
		clientName: string;
		/** The client's logo, above the heading. */
		clientLogoUrl: string | null;
		/** Page heading: which app this signs in to, or that a code was sent. */
		title: string;
		/** Sentence under the heading: where the code went, or the client's own description. */
		description: string | null;
		/**
		 * Says which site the person lands on afterwards, so a request from an unexpected one
		 * stands out. `null` when they stay on this one.
		 */
		returnsTo: string | null;
		/** Copy for every form on the page. */
		labels: {
			name: Field;
			username: Field;
			email: Field;
			password: Field;
			submit: string;
			github: string;
			separator: string;
			/** Divider above the credential form. */
			passwordSeparator: string;
			/** Label of the link to the password-recovery form. */
			forgotPassword: string;
			emailCode: EmailCodeLabels;
			passkey: { cta: string; failed: string };
		};
		/**
		 * Sign-in options for the passkey island, as JSON, issued with this render's
		 * challenge; `null` on the code step, which offers no passkey.
		 */
		passkeyOptions: string | null;
		step: SignInStep;
		/**
		 * Whether the credential form is offered at all, which `prompt=create` asks for.
		 * The same form registers and signs in — the server decides from the email — and
		 * every field is required either way, so it is shown whole or not shown.
		 */
		showRegistration: boolean;
		/** Why the previous attempt was refused, when there was one. */
		error: string | null;
	}
}

/** A hairline with a word in the middle, between one way in and the next. */
function Divider(handle: Handle<{ label: string }>) {
	return () => (
		<div mix={[flex(), items("center"), gap(3)]}>
			<Separator mix={[grow()]} />
			<Text mix={[m(0), text("sm"), fg("neutral.muted"), whiteSpace("nowrap")]}>
				{handle.props.label}
			</Text>
			<Separator mix={[grow()]} />
		</div>
	);
}

/** GitHub's mark, drawn in the button's own ink. */
function GitHubMark() {
	return () => (
		<svg
			viewBox="0 0 24 24"
			aria-hidden="true"
			mix={[is("1rem"), bs("1rem"), css({ fill: "currentColor" })]}
		>
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
			/>
		</svg>
	);
}

/**
 * The second step of sign-in by email code: the code field, a fresh code to the same
 * address, and a way back to the first step for a mistyped address. The field takes the
 * browser's one-time-code autofill, which offers the code straight from the message.
 */
function CodeStep(
	handle: Handle<{ address: string; labels: AuthorizeView.EmailCodeLabels; error: string | null }>,
) {
	return () => {
		let { address, labels, error } = handle.props;

		return (
			<>
				<Form
					method="post"
					action={routes.emailCode.verify.action.href()}
					data-rmx-document=""
					mix={[flex(), flexCol(), gap(4)]}
				>
					<div mix={[flex(), flexCol(), gap(2)]}>
						<Label htmlFor="sign-in-code">{labels.code.label}</Label>
						<OtpField
							id="sign-in-code"
							name="code"
							required
							// oxlint-disable-next-line jsx-a11y/no-autofocus -- The page exists to take this one code, and the person has just been told to type it.
							autoFocus
							pattern="[0-9]{6}"
							placeholder={labels.code.placeholder}
							aria-invalid={error ? "true" : undefined}
							aria-describedby={error ? "sign-in-code-error" : undefined}
							mix={[bs("3.25rem"), text("2xl"), tracking("0.3em")]}
						/>
						{error && (
							<FieldError id="sign-in-code-error" role="alert">
								{error}
							</FieldError>
						)}
					</div>

					<Button type="submit" color="brand" mix={[is("100%")]}>
						{labels.verify}
					</Button>
				</Form>

				<div mix={[flex(), flexWrap(), justify("center"), gap(1)]}>
					<Form method="post" action={routes.emailCode.request.href()} data-rmx-document="">
						<input type="hidden" name="email" value={address} />
						<Button type="submit" color="neutral" variant="ghost" size="sm">
							{labels.resend}
						</Button>
					</Form>

					<Form method="post" action={routes.emailCode.cancel.href()} data-rmx-document="">
						<Button type="submit" color="neutral" variant="ghost" size="sm">
							{labels.changeEmail}
						</Button>
					</Form>
				</div>
			</>
		);
	};
}

/**
 * The first step: a code by email, then the passkey and provider buttons, then the
 * credential form when the request asked for it. Only the email form's button is filled,
 * so the page recommends one way in and offers the rest.
 */
function EmailStep(
	handle: Handle<
		Pick<AuthorizeView.Setup, "labels" | "passkeyOptions" | "showRegistration" | "error">
	>,
) {
	return () => {
		let { labels, passkeyOptions, showRegistration, error } = handle.props;

		return (
			<>
				{error && (
					<Alert color="danger" role="alert">
						<Alert.Content>
							<Alert.Description>{error}</Alert.Description>
						</Alert.Content>
					</Alert>
				)}

				<Form
					method="post"
					action={routes.emailCode.request.href()}
					data-rmx-document=""
					mix={[flex(), flexCol(), gap(4)]}
				>
					<TextField
						type="email"
						name="email"
						required
						placeholder={labels.emailCode.email.placeholder}
						autoComplete="username webauthn"
					>
						<TextField.Label>{labels.emailCode.email.label}</TextField.Label>
					</TextField>

					<Button type="submit" color="brand" mix={[is("100%")]}>
						{labels.emailCode.send}
					</Button>
				</Form>

				<Divider label={labels.separator} />

				<div mix={[flex(), flexCol(), gap(2)]}>
					{passkeyOptions && (
						<PasskeySignIn
							action={routes.passkeySignIn.href()}
							options={passkeyOptions}
							label={labels.passkey.cta}
							failed={labels.passkey.failed}
						/>
					)}

					<Form
						method="post"
						action={routes.auth.provider.href({ provider: "github" })}
						data-rmx-document=""
					>
						<Button type="submit" color="neutral" variant="surface" mix={[is("100%")]}>
							<GitHubMark />
							{labels.github}
						</Button>
					</Form>
				</div>

				{showRegistration && (
					<>
						<Divider label={labels.passwordSeparator} />
						<CredentialForm labels={labels} />
					</>
				)}
			</>
		);
	};
}

/** The form that registers an unknown address or signs a known one in, by password. */
function CredentialForm(handle: Handle<Pick<AuthorizeView.Setup, "labels">>) {
	return () => {
		let { labels } = handle.props;

		return (
			<Form
				method="post"
				action={routes.authorize.action.href()}
				data-rmx-document=""
				mix={[flex(), flexCol(), gap(4)]}
			>
				<TextField name="name" required placeholder={labels.name.placeholder} autoComplete="name">
					<TextField.Label>{labels.name.label}</TextField.Label>
				</TextField>

				<TextField
					name="username"
					required
					placeholder={labels.username.placeholder}
					autoComplete="username"
				>
					<TextField.Label>{labels.username.label}</TextField.Label>
				</TextField>

				<TextField
					type="email"
					name="email"
					required
					placeholder={labels.email.placeholder}
					autoComplete="email"
				>
					<TextField.Label>{labels.email.label}</TextField.Label>
				</TextField>

				<TextField
					type="password"
					name="password"
					required
					placeholder={labels.password.placeholder}
					autoComplete="current-password"
					minLength={8}
				>
					<TextField.Label>{labels.password.label}</TextField.Label>
				</TextField>

				<Button type="submit" color="neutral" variant="surface" mix={[is("100%")]}>
					{labels.submit}
				</Button>
			</Form>
		);
	};
}

/**
 * Renders the sign-in page for an authorization request. The password-recovery link stays
 * on the first step whether or not the credential form shows, since a person may hold a
 * password from an earlier sign-up.
 */
export default function AuthorizeView(handle: Handle<AuthorizeView.Setup>) {
	return () => {
		let { clientName, clientLogoUrl, title, description, returnsTo, labels, error, step } =
			handle.props;

		return (
			<main
				mix={[flex(), flexCol(), items("center"), justify("center"), minBs("100dvh"), p(10, 4)]}
			>
				<div mix={[flex(), flexCol(), gap(6), is("100%"), maxIs(COLUMN_MEASURE)]}>
					<header mix={[flex(), flexCol(), items("center"), gap(4), textAlign("center")]}>
						<Logo size="lg">
							{clientLogoUrl ? (
								<Logo.Image src={clientLogoUrl} alt="" />
							) : (
								<Logo.Fallback aria-hidden="true">{clientName.charAt(0)}</Logo.Fallback>
							)}
						</Logo>

						<div mix={[flex(), flexCol(), gap(2)]}>
							<Heading level={1} mix={[m(0), text("2xl"), balance()]}>
								{title}
							</Heading>
							{description && (
								<Text mix={[m(0), fg("neutral.muted"), css({ overflowWrap: "anywhere" })]}>
									{description}
								</Text>
							)}
						</div>
					</header>

					<Card>
						<Card.Content mix={[flex(), flexCol(), gap(5)]}>
							{step.kind === "code" ? (
								<CodeStep address={step.address} labels={labels.emailCode} error={error} />
							) : (
								<EmailStep
									labels={labels}
									passkeyOptions={handle.props.passkeyOptions}
									showRegistration={handle.props.showRegistration}
									error={error}
								/>
							)}
						</Card.Content>
					</Card>

					<footer
						mix={[flex(), flexCol(), items("center"), gap(2), textAlign("center"), text("sm")]}
					>
						{step.kind === "email" && (
							<Link href={routes.password.forgot.index.href()} color="neutral">
								{labels.forgotPassword}
							</Link>
						)}
						{returnsTo && (
							<Text mix={[m(0), text("sm"), fg("neutral.muted"), balance()]}>{returnsTo}</Text>
						)}
					</footer>
				</div>
			</main>
		);
	};
}
