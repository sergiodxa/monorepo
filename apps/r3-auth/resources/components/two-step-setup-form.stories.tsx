/**
 * Adding an authenticator app: the QR code with its key and the code that confirms them, and the same
 * steps after a wrong code. A touch screen also gets the link that opens the app on the device.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { QR } from "@sdxc/qr";
import { unwrap } from "@sdxc/result";
import { maxIs } from "@sdxc/u/size";

import { STORY_CONTEXT } from "~/app/test/stories";
import TwoStepSetupForm from "~/resources/components/two-step-setup-form";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The name of each box, as the page's controller words them. */
const DIGITS = Array.from({ length: 6 }, (_, index) =>
	t("codeField.digit", { position: index + 1, length: 6 }),
);

/** The address a scanned code adds, with a key that spells what it is. */
const URI = "otpauth://totp/Auth:ada%40example.com?secret=SAMPLEKEYSAMPLEKEYSAMPLE&issuer=Auth";

/** The props both stories share. */
const FORM = {
	action: routes.account.twoStepSetup.action.href(),
	setup: {
		qr: unwrap(QR.encode(URI)).toSVGPath(),
		key: "SAMP LEKE YSAM PLEK EYSA MPLE",
		uri: URI,
	},
	error: null,
	labels: {
		scan: t("twoStep.setup.scan"),
		qr: t("twoStep.setup.qr"),
		key: t("twoStep.setup.key"),
		open: t("twoStep.setup.open"),
		copy: t("twoStep.copy"),
		copied: t("twoStep.copied"),
		code: t("twoStep.setup.code"),
		digits: DIGITS,
		submit: t("twoStep.setup.submit"),
	},
};

export default {
	empty: () => (
		<div mix={maxIs("24rem")}>
			<TwoStepSetupForm {...FORM} />
		</div>
	),
	refused: () => (
		<div mix={maxIs("24rem")}>
			<TwoStepSetupForm {...FORM} error={t("twoStep.errors.invalid")} />
		</div>
	),
} satisfies Stories;
