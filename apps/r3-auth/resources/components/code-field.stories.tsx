/**
 * The six boxes a mailed or authenticator code is typed in: with their caption, under a caption the
 * page brings itself, and after a wrong code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";
import { Label } from "@sdxc/ui";

import { STORY_CONTEXT } from "~/app/test/stories";
import CodeField from "~/resources/components/code-field";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The name of each box, as the page's controller words them. */
const DIGITS = Array.from({ length: 6 }, (_, index) =>
	t("codeField.digit", { position: index + 1, length: 6 }),
);

/** The props every story of this field shares. */
const FIELD = {
	id: "sign-in-code",
	label: t("authorize.forms.emailCode.code.label"),
	digits: DIGITS,
	error: null,
};

export default {
	empty: () => <CodeField {...FIELD} />,
	captionOnPage: () => (
		<div mix={vstack({ gap: 4, align: "stretch" })}>
			<Label id="two-step-code-label" htmlFor="two-step-code">
				{t("twoStep.setup.code")}
			</Label>
			<CodeField id="two-step-code" digits={DIGITS} error={null} />
		</div>
	),
	refused: () => (
		<CodeField {...FIELD} error={t("authorize.errors.codeInvalid", { attempts: 3 })} focusOnLoad />
	),
} satisfies Stories;
