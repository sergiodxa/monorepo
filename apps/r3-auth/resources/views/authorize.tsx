/**
 * The sign-in page for an authorization request needing a person to authenticate: one
 * column naming the app they are on their way to, then the step they are at. Everyone
 * starts by giving an address, and the next step takes its place in the same card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { fg } from "@sdxc/u/color";
import { flex, flexCol, flexWrap, gap, grow, items, justify, relative } from "@sdxc/u/layout";
import { is, m } from "@sdxc/u/size";
import { balance, text, whiteSpace } from "@sdxc/u/typography";
import { Button, Card, Form, Link, Separator, Text, TextField } from "@sdxc/ui";

import type { SignInWay } from "~/app/http/responses/last-sign-in";
import type { BotCheck as BotCheckTypes } from "~/resources/components/bot-check";
import type { PasskeySignalMessage } from "~/resources/components/passkey-signal";

import { BotCheck } from "~/resources/components/bot-check";
import CodeField from "~/resources/components/code-field";
import { FlowCard } from "~/resources/components/flow-card";
import LastUsedBadge from "~/resources/components/last-used-badge";
import PasskeyNotice from "~/resources/components/passkey-notice";
import PasskeySignIn from "~/resources/components/passkey-sign-in";
import PasskeySignal from "~/resources/components/passkey-signal";
import PasswordField from "~/resources/components/password-field";
import { ProviderMark } from "~/resources/components/provider-mark";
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
		/** Writes the sentence whose words link to the legal documents. */
		intl: I18n;
		/** Copy for every form on the page. */
		labels: {
			github: string;
			/** Marks the button this browser used last. */
			lastUsed: string;
			separator: string;
			/** Submit label every step shares. */
			next: string;
			/** Abandons this address and returns to the first step. */
			changeEmail: string;
			password: { label: string; show: string; emailCode: string; forgot: string };
			/** The way to recovery, for someone whose code goes to an inbox they lost. */
			recover: string;
			emailCode: EmailCodeLabels;
			passkey: { cta: string; failed: string };
		};
		/**
		 * Sign-in options for the passkey island, as JSON, issued with this render's
		 * challenge; `null` past the first step, which is the one offering a passkey.
		 */
		passkeyOptions: string | null;
		/** The check for bots on the first step, or `null` while it is off or past that step. */
		botCheck: BotCheckTypes.Props | null;
		/** What to tell the browser about the passkey just refused, or `null`. */
		passkeySignal: PasskeySignalMessage | null;
		step: SignInStep;
		/** The way this browser signed in last, or `null` when it never did. */
		lastUsed: SignInWay | null;
		/** Why what was typed was refused, shown under its field, or `null`. */
		error: string | null;
		/** Why the passkey was refused, shown at the top of the card, or `null`. */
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
		Pick<
			AuthorizeView.Setup,
			"labels" | "lastUsed" | "passkeyOptions" | "passkeyError" | "botCheck" | "error"
		> & {
			address: string;
		}
	>,
) {
	return () => {
		let { labels, lastUsed, address, passkeyOptions, passkeyError, error } = handle.props;
		let { botCheck } = handle.props;

		return (
			<>
				<PasskeyNotice error={passkeyError} />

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

					{botCheck && <BotCheck {...botCheck} />}

					<Button type="submit" color="brand" mix={[relative(), is("100%")]}>
						{labels.next}
						<LastUsedBadge label={lastUsed === "email" ? labels.lastUsed : null} />
					</Button>
				</Form>

				<Divider label={labels.separator} />

				<div mix={[flex(), flexCol(), gap(4)]}>
					{passkeyOptions && (
						<PasskeySignIn
							action={routes.passkeySignIn.href()}
							options={passkeyOptions}
							label={labels.passkey.cta}
							failed={labels.passkey.failed}
							badge={lastUsed === "passkey" ? labels.lastUsed : null}
						/>
					)}

					<Form
						method="post"
						action={routes.auth.provider.href({ provider: "github" })}
						data-rmx-document=""
					>
						<Button type="submit" color="neutral" variant="surface" mix={[relative(), is("100%")]}>
							<ProviderMark provider="github" />
							{labels.github}
							<LastUsedBadge label={lastUsed === "github" ? labels.lastUsed : null} />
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
		let { passkeySignal } = handle.props;

		return (
			<FlowLayout
				app={{ name: clientName, logoUrl: clientLogoUrl }}
				title={title}
				description={description}
				corner={
					step.kind === "email" && (
						<Trans
							intl={handle.props.intl}
							i18nKey="authorize.forms.agreement"
							components={{
								terms: <Link href={routes.legal.terms.href()} color="neutral" />,
								privacy: <Link href={routes.legal.privacy.href()} color="neutral" />,
							}}
						/>
					)
				}
			>
				<FlowCard>
					<Card.Content mix={[flex(), flexCol(), gap(5)]}>
						{step.kind === "email" && (
							<EmailStep
								labels={labels}
								lastUsed={handle.props.lastUsed}
								address={step.address ?? ""}
								passkeyOptions={handle.props.passkeyOptions}
								passkeyError={handle.props.passkeyError}
								botCheck={handle.props.botCheck}
								error={error}
							/>
						)}
						{passkeySignal && <PasskeySignal message={passkeySignal} />}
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
						<Link href={routes.password.forgot.index.href()} color="neutral" data-rmx-document="">
							{labels.password.forgot}
						</Link>
					)}
					{step.kind === "code" && (
						<Link href={routes.recover.index.href()} color="neutral" data-rmx-document="">
							{labels.recover}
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
