/**
 * The optional questions a new account is asked: as they open, as a taken username gives them back,
 * and as a refused picture does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, STORY_PICTURE, StoryPage } from "~/app/test/stories";
import OnboardingView from "~/resources/views/onboarding";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** The picture's control, for an account without one of its own. */
const PICTURE = {
	src: STORY_PICTURE,
	fallback: STORY_PICTURE,
	removable: false,
	removing: false,
	labels: {
		caption: t("picture.label"),
		hint: t("picture.hint"),
		add: t("picture.add"),
		change: t("picture.change"),
		remove: t("picture.remove"),
		keep: t("picture.keep"),
		camera: {
			title: t("picture.camera.title"),
			stages: {
				starting: t("picture.camera.starting"),
				live: t("picture.camera.live"),
				taken: t("picture.camera.taken"),
				blocked: t("picture.camera.blocked"),
				unavailable: t("picture.camera.unavailable"),
			},
			take: t("picture.camera.take"),
			use: t("picture.camera.use"),
			retake: t("picture.camera.retake"),
			tryAgain: t("picture.camera.tryAgain"),
			cancel: t("picture.camera.cancel"),
		},
		problems: { type: t("picture.errors.type"), damaged: t("picture.errors.damaged") },
	},
	error: null,
	focusOnLoad: false,
};

/** The form for an account that came from an email code, so it only has a neutral username. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	title: t("onboarding.title"),
	description: t("onboarding.description"),
	returnsTo: t("onboarding.returnsTo", { host: "reader.example.com" }),
	values: { displayName: "", username: "" },
	issues: [],
	picture: PICTURE,
	fields: {
		displayName: { label: t("onboarding.displayName.label"), placeholder: "user-7f3a9c21" },
		username: { label: t("onboarding.username.label"), placeholder: "user-7f3a9c21" },
	},
	usernameCheck: {
		href: routes.usernameAvailability.href(),
		available: t("profile.usernameCheck.available"),
		taken: t("onboarding.errors.usernameTaken"),
		invalid: t("onboarding.errors.username"),
	},
	submit: t("onboarding.submit"),
};

export default {
	empty: () => (
		<StoryPage>
			<OnboardingView {...PAGE} />
		</StoryPage>
	),
	usernameTaken: () => (
		<StoryPage>
			<OnboardingView
				{...PAGE}
				values={{ displayName: "Ada Lovelace", username: "ada" }}
				issues={[{ message: t("onboarding.errors.usernameTaken"), path: ["username"] }]}
			/>
		</StoryPage>
	),
	pictureRefused: () => (
		<StoryPage>
			<OnboardingView
				{...PAGE}
				values={{ displayName: "Ada Lovelace", username: "ada" }}
				picture={{ ...PICTURE, error: t("picture.errors.size"), focusOnLoad: true }}
			/>
		</StoryPage>
	),
} satisfies Stories;
