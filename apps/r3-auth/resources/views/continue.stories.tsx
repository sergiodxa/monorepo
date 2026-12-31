/**
 * The page between an app and someone already signed in who has never opened it: a typical app, and
 * a long name and address without a picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, STORY_PICTURE, StoryPage } from "~/app/test/stories";
import ContinueView from "~/resources/views/continue";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** The question for an app with a sentence about itself. */
const PAGE = {
	app: { id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55", name: "Reader", logoUrl: null },
	account: { name: "Ada Lovelace", email: "ada@example.com", picture: STORY_PICTURE, letter: "A" },
	action: routes.continueTo.href(),
	otherAccountHref: routes.authorize.href(null, { searchParams: { prompt: "login" } }),
	title: t("continueTo.title", { client: "Reader" }),
	description: "Save articles from any site and read them later.",
	returnsTo: t("continueTo.returnsTo", { host: "reader.example.com" }),
	labels: {
		signedInAs: t("continueTo.signedInAs"),
		submit: t("continueTo.submit"),
		otherAccount: t("continueTo.otherAccount"),
	},
};

export default {
	typical: () => (
		<StoryPage>
			<ContinueView {...PAGE} />
		</StoryPage>
	),
	longNames: () => (
		<StoryPage>
			<ContinueView
				{...PAGE}
				app={{ ...PAGE.app, name: "The Analytical Engine Reading Room" }}
				account={{
					name: "Augusta Ada King, Countess of Lovelace",
					email: "augusta.ada.king.countess.of.lovelace@correspondence.example.com",
					picture: "",
					letter: "A",
				}}
				title={t("continueTo.title", { client: "The Analytical Engine Reading Room" })}
				description={null}
				returnsTo={t("continueTo.returnsTo", { host: "reading-room.engine.example.com" })}
			/>
		</StoryPage>
	),
} satisfies Stories;
