/**
 * The sign-in page for an authorization request needing a person to authenticate: one
 * column naming the app they are on their way to, then the step they are at. Everyone
 * starts by giving an address, and the next step takes its place in the same card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, flexWrap, gap, grow, items, justify } from "@sdxc/u/layout";
import { bs, is, m } from "@sdxc/u/size";
import { balance, text, whiteSpace } from "@sdxc/u/typography";
import { Button, Card, Form, Link, Separator, Text, TextField } from "@sdxc/ui";
import { css } from "remix/component";

import CodeField from "~/resources/components/code-field";
import { FlowCard } from "~/resources/components/flow-card";
import PasskeySignIn from "~/resources/components/passkey-sign-in";
import PasswordField from "~/resources/components/password-field";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

/**
 * Which step the card shows: the address with the providers under it, the password for an
 * address whose account has one, or the code mailed to any other.
 */
export type SignInStep =
	| { kind: "email"; address?: string }
	| { kind: "password"; address: string }
	| { kind: "code"; address: string };

namespace AuthorizeView {
	/** A field's visible caption and the hint shown while it is empty. */
	export interface Field {
		label: string;
		placeholder: string;
	}

	/** Copy for both steps of sign-in by email code. */
	export interface EmailCodeLabels {
		email: Field;
		/** The code field's caption and the name of each of its boxes. */
		code: { label: string; digits: string[] };
		/** Asks for a fresh code to the same address. */
		resend: string;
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
			github: string;
			separator: string;
			/** Submit label every step shares. */
			next: string;
			/** Abandons this address and returns to the first step. */
			changeEmail: string;
			password: { label: string; show: string; emailCode: string; forgot: string };
			emailCode: EmailCodeLabels;
			passkey: { cta: string; failed: string };
		};
		/**
		 * Sign-in options for the passkey island, as JSON, issued with this render's
		 * challenge; `null` past the first step, which is the one offering a passkey.
		 */
		passkeyOptions: string | null;
		step: SignInStep;
		/** Why what was typed was refused, shown under its field, or `null`. */
		error: string | null;
		/** Why the passkey was refused, shown under its button, or `null`. */
		passkeyError: string | null;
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

/** The quiet button back to the first step, for a mistyped address or another way in. */
function ChangeEmail(handle: Handle<{ children: string }>) {
	return () => (
		<Form method="post" action={routes.emailCode.cancel.href()} data-rmx-document="">
			<Button type="submit" color="neutral" variant="ghost" size="sm">
				{handle.props.children}
			</Button>
		</Form>
	);
}

/** The quiet button that mails a code to an address already given, password or not. */
function SendCode(handle: Handle<{ address: string; children: string }>) {
	return () => (
		<Form method="post" action={routes.emailCode.request.href()} data-rmx-document="">
			<input type="hidden" name="email" value={handle.props.address} />
			<input type="hidden" name="method" value="code" />
			<Button type="submit" color="neutral" variant="ghost" size="sm">
				{handle.props.children}
			</Button>
		</Form>
	);
}

/**
 * The password step. The address rides along as the hidden username a password manager
 * fills the pair by, and a code by email is one click away for a forgotten password.
 */
function PasswordStep(
	handle: Handle<{ address: string; labels: AuthorizeView.Setup["labels"]; error: string | null }>,
) {
	return () => {
		let { address, labels, error } = handle.props;

		return (
			<>
				<Form
					method="post"
					action={routes.passwordSignIn.action.href()}
					data-rmx-document=""
					mix={[flex(), flexCol(), gap(4)]}
				>
					<input
						type="email"
						name="email"
						value={address}
						autoComplete="username"
						hidden
						readOnly
					/>
					<PasswordField
						name="password"
						label={labels.password.label}
						showLabel={labels.password.show}
						autoComplete="current-password"
						error={error}
						focusOnLoad
					/>
					<Button type="submit" color="brand" mix={[is("100%")]}>
						{labels.next}
					</Button>
				</Form>

				<div mix={[flex(), flexWrap(), justify("center"), gap(1)]}>
					<SendCode address={address}>{labels.password.emailCode}</SendCode>
					<ChangeEmail>{labels.changeEmail}</ChangeEmail>
				</div>
			</>
		);
	};
}

/**
 * The code step: the code field, a fresh code to the same address, and a way back to the
 * first step for a mistyped one. The field takes the browser's one-time-code autofill,
 * which offers the code straight from the message.
 */
function CodeStep(
	handle: Handle<{ address: string; labels: AuthorizeView.Setup["labels"]; error: string | null }>,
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
					<CodeField
						id="sign-in-code"
						label={labels.emailCode.code.label}
						digits={labels.emailCode.code.digits}
						error={error}
						focusOnLoad
					/>

					<Button type="submit" color="brand" mix={[is("100%")]}>
						{labels.next}
					</Button>
				</Form>

				<div mix={[flex(), flexWrap(), justify("center"), gap(1)]}>
					<SendCode address={address}>{labels.emailCode.resend}</SendCode>
					<ChangeEmail>{labels.changeEmail}</ChangeEmail>
				</div>
			</>
		);
	};
}

/**
 * The first step: an address, or a passkey or provider under it. It serves new people and
 * returning ones alike, since the server knows from the address what to ask for next.
 */
function EmailStep(
	handle: Handle<
		Pick<AuthorizeView.Setup, "labels" | "passkeyOptions" | "passkeyError" | "error"> & {
			address: string;
		}
	>,
) {
	return () => {
		let { labels, address, passkeyOptions, passkeyError, error } = handle.props;

		return (
			<>
				<Form
					method="post"
					action={routes.emailCode.request.href()}
					issues={error ? [{ message: error, path: ["email"] }] : []}
					data-rmx-document=""
					mix={[flex(), flexCol(), gap(4)]}
				>
					<TextField
						type="email"
						name="email"
						required
						defaultValue={address}
						placeholder={labels.emailCode.email.placeholder}
						autoComplete="username webauthn"
					>
						<TextField.Label>{labels.emailCode.email.label}</TextField.Label>
					</TextField>

					<Button type="submit" color="brand" mix={[is("100%")]}>
						{labels.next}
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
							error={passkeyError}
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
			</>
		);
	};
}

/** Renders the step of the sign-in a parked authorization request is at. */
export default function AuthorizeView(handle: Handle<AuthorizeView.Setup>) {
	return () => {
		let { clientName, clientLogoUrl, title, description, returnsTo, labels, error, step } =
			handle.props;

		return (
			<FlowLayout
				app={{ name: clientName, logoUrl: clientLogoUrl }}
				title={title}
				description={description}
			>
				<FlowCard>
					<Card.Content mix={[flex(), flexCol(), gap(5)]}>
						{step.kind === "email" && (
							<EmailStep
								labels={labels}
								address={step.address ?? ""}
								passkeyOptions={handle.props.passkeyOptions}
								passkeyError={handle.props.passkeyError}
								error={error}
							/>
						)}
						{step.kind === "password" && (
							<PasswordStep address={step.address} labels={labels} error={error} />
						)}
						{step.kind === "code" && (
							<CodeStep address={step.address} labels={labels} error={error} />
						)}
					</Card.Content>
				</FlowCard>

				<FlowFooter>
					{step.kind === "password" && (
						<Link href={routes.password.forgot.index.href()} color="neutral">
							{labels.password.forgot}
						</Link>
					)}
					{returnsTo && (
						<Text mix={[m(0), text("sm"), fg("neutral.muted"), balance()]}>{returnsTo}</Text>
					)}
				</FlowFooter>
			</FlowLayout>
		);
	};
}
