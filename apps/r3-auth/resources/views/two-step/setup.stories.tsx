/**
 * Setting two-step sign-in up from a QR code: because an app asks for it, from the account, and
 * after a code that did not match.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { totp } from "@sdxc/crypto";
import { QR } from "@sdxc/qr";
import { unwrap } from "@sdxc/result";
import { Link } from "@sdxc/ui";

import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";
import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import OtherAccount from "~/resources/components/other-account";
import TwoStepSetupView from "~/resources/views/two-step/setup";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** A key that spells out what it is, in the letters a real one is made of. */
const SAMPLE_KEY = "SAMPLEKEYNOTREALSAMPLEKEYNOTREAL";

/** What the QR code holds. */
const SETUP_URI = totp.uri(SAMPLE_KEY, { issuer: "Auth", account: "ada@example.com" });

/** The setup in the middle of signing in to an app that requires it. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	title: t("twoStep.setup.title"),
	description: t("twoStep.setup.required", { client: "Reader" }),
	setup: {
		qr: unwrap(QR.encode(SETUP_URI)).toSVGPath(),
		key: SAMPLE_KEY.replace(/.{4}(?=.)/g, "$& "),
		uri: SETUP_URI,
	},
	error: null,
	action: routes.twoStepSetup.action.href(),
	labels: {
		scan: t("twoStep.setup.scan"),
		qr: t("twoStep.setup.qr"),
		key: t("twoStep.setup.key"),
		open: t("twoStep.setup.open"),
		copy: t("twoStep.copy"),
		copied: t("twoStep.copied"),
		code: t("twoStep.setup.code"),
		digits: Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
			t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
		),
		submit: t("twoStep.setup.submit"),
	},
};

export default {
	requiredByApp: () => (
		<StoryPage>
			<TwoStepSetupView {...PAGE}>
				<OtherAccount>{t("twoStep.otherAccount")}</OtherAccount>
			</TwoStepSetupView>
		</StoryPage>
	),
	fromAccount: () => (
		<StoryPage>
			<TwoStepSetupView
				{...PAGE}
				app={undefined}
				description={t("twoStep.setup.description")}
				action={routes.account.twoStepSetup.action.href()}
			>
				<Link href={routes.account.twoStep.index.href()} color="neutral">
					{t("twoStep.setup.cancel")}
				</Link>
			</TwoStepSetupView>
		</StoryPage>
	),
	codeRefused: () => (
		<StoryPage>
			<TwoStepSetupView {...PAGE} error={t("twoStep.errors.invalid")}>
				<OtherAccount>{t("twoStep.otherAccount")}</OtherAccount>
			</TwoStepSetupView>
		</StoryPage>
	),
} satisfies Stories;
