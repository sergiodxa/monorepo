/**
 * The check for bots inside the form it guards, and as a refused form gives it back. The widget is
 * Cloudflare's, under its public test key that always asks for a click; sending the form before that
 * click shows the sentence said while the form waits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { Button, Form } from "@sdxc/ui";

import { STORY_CONTEXT } from "~/app/test/stories";
import { BotCheck } from "~/resources/components/bot-check";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The check over the button it holds back. */
function GuardedForm(handle: Handle<{ error: string | null }>) {
	return () => (
		<Form
			method="post"
			action={routes.recover.action.href()}
			mix={[vstack({ gap: 4, align: "stretch" }), maxIs("24rem")]}
		>
			<BotCheck
				siteKey="3x00000000000000000000FF"
				nonce={undefined}
				language="en"
				error={handle.props.error}
				waiting={t("botCheck.waiting")}
				noscript={t("botCheck.noscript.form")}
			/>
			<Button type="submit" color="brand">
				{t("recover.send")}
			</Button>
		</Form>
	);
}

export default {
	ready: () => <GuardedForm error={null} />,
	missing: () => <GuardedForm error={t("botCheck.errors.missing")} />,
	refused: () => <GuardedForm error={t("botCheck.errors.refused")} />,
} satisfies Stories;
