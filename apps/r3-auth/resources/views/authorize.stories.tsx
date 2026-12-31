/**
 * Every step of signing in to an app: the address with the other ways in under it, the password of
 * an account that has one, and the code mailed to any other, each fresh and as a refusal shows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";
import { STORY_CONTEXT, STORY_PICTURE, StoryPage } from "~/app/test/stories";
import AuthorizeView from "~/resources/views/authorize";

const { t } = STORY_CONTEXT.intl;

/** The key Cloudflare publishes for tests, whose check passes for everyone. */
const TEST_SITE_KEY = "1x00000000000000000000AA";

/** The step the page opens on, for an app this browser has never signed in to. */
const PAGE = {
	clientName: "Reader",
	clientLogoUrl: null,
	title: t("authorize.header.title", { client: "Reader" }),
	description: "Save articles from any site and read them later.",
	returnsTo: t("authorize.header.returnsTo", { host: "reader.example.com" }),
	intl: STORY_CONTEXT.intl,
	labels: {
		github: t("authorize.forms.github.cta"),
		lastUsed: t("authorize.forms.lastUsed"),
		separator: t("authorize.forms.separator"),
		next: t("authorize.forms.next"),
		changeEmail: t("authorize.forms.changeEmail"),
		password: {
			label: t("authorize.forms.password.label"),
			show: t("passwordField.show"),
			emailCode: t("authorize.forms.password.emailCode"),
			forgot: t("password.forgot.link"),
		},
		recover: t("recover.link"),
		emailCode: {
			email: {
				label: t("authorize.forms.emailCode.email.label"),
				placeholder: t("authorize.forms.emailCode.email.placeholder"),
			},
			code: {
				label: t("authorize.forms.emailCode.code.label"),
				digits: Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
					t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
				),
			},
			resend: t("authorize.forms.emailCode.resend"),
		},
		passkey: { cta: t("authorize.forms.passkey.cta"), failed: t("authorize.forms.passkey.failed") },
	},
	passkeyOptions: JSON.stringify({ challenge: "c2FtcGxlLWNoYWxsZW5nZQ", rpId: "localhost" }),
	botCheck: null,
	passkeySignal: null,
	step: { kind: "email" as const },
	lastUsed: null,
	error: null,
	passkeyError: null,
};

/** The step after the address of an account with a password. */
const PASSWORD_PAGE = {
	...PAGE,
	title: t("authorize.header.passwordTitle"),
	description: "ada@example.com",
	passkeyOptions: null,
	step: { kind: "password" as const, address: "ada@example.com" },
};

/** The step after any other address. */
const CODE_PAGE = {
	...PAGE,
	title: t("authorize.header.codeTitle"),
	description: t("authorize.header.codeDescription", { address: "ada@example.com" }),
	passkeyOptions: null,
	step: { kind: "code" as const, address: "ada@example.com" },
};

export default {
	email: () => (
		<StoryPage>
			<AuthorizeView {...PAGE} />
		</StoryPage>
	),
	returning: () => (
		<StoryPage>
			<AuthorizeView {...PAGE} clientLogoUrl={STORY_PICTURE} lastUsed="passkey" />
		</StoryPage>
	),
	emailRefused: () => (
		<StoryPage>
			<AuthorizeView
				{...PAGE}
				step={{ kind: "email", address: "ada@example.com" }}
				error={t("authorize.errors.addressHeld")}
			/>
		</StoryPage>
	),
	passkeyRefused: () => (
		<StoryPage>
			<AuthorizeView {...PAGE} passkeyError={t("authorize.errors.passkeyRefused")} />
		</StoryPage>
	),
	botCheckRefused: () => (
		<StoryPage>
			<AuthorizeView
				{...PAGE}
				step={{ kind: "email", address: "ada@example.com" }}
				botCheck={{
					siteKey: TEST_SITE_KEY,
					nonce: undefined,
					language: "en",
					error: t("botCheck.errors.missing"),
					waiting: t("botCheck.waiting"),
					noscript: t("botCheck.noscript.signIn"),
				}}
			/>
		</StoryPage>
	),
	password: () => (
		<StoryPage>
			<AuthorizeView {...PASSWORD_PAGE} />
		</StoryPage>
	),
	passwordRefused: () => (
		<StoryPage>
			<AuthorizeView {...PASSWORD_PAGE} error={t("authorize.errors.accessDenied")} />
		</StoryPage>
	),
	code: () => (
		<StoryPage>
			<AuthorizeView {...CODE_PAGE} />
		</StoryPage>
	),
	codeRefused: () => (
		<StoryPage>
			<AuthorizeView {...CODE_PAGE} error={t("authorize.errors.codeInvalid", { attempts: 4 })} />
		</StoryPage>
	),
} satisfies Stories;
