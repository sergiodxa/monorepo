/**
 * `/authorize/onboarding` — the last step for a new account: an optional picture, name and username.
 * A field left blank keeps what the account was created with, so submitting an empty form
 * is how a person moves on without choosing anything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";

import { addressKey } from "@sdxc/rate-limit";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { HeldSignIn } from "~/app/http/responses/held-sign-in";
import type { PictureRefusal } from "~/app/http/view-models/picture-field";
import type { AppContext } from "~/app/initializers/router";
import type { Subject } from "~/app/models/subjects";

import { getHeldSignIn, releaseSignIn, startOver } from "~/app/http/responses/held-sign-in";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { getReturnHost } from "~/app/http/responses/sign-in-page";
import { OnboardingSchema } from "~/app/http/validators/onboarding";
import { submittedPicture } from "~/app/http/validators/picture";
import { explainIssues, isTaken } from "~/app/http/view-models/form-issues";
import { pictureField, refusedPicture, unsavedPicture } from "~/app/http/view-models/picture-field";
import { submittedText } from "~/app/http/view-models/submitted";
import { changedFields } from "~/app/services/changed-fields";
import { forgetPicture } from "~/app/services/image-cache";
import { logoSrc } from "~/app/services/logo-url";
import {
	changedPicture,
	readPictureChange,
	savePictureChange,
} from "~/app/services/profile-picture";
import { spendRateLimit } from "~/app/services/rate-limit";
import DocumentLayout from "~/resources/layouts/document";
import OnboardingView from "~/resources/views/onboarding";
import routes from "~/routes/web";

/** What a refused form shows again: what was typed, and why it was refused. */
interface Refusal {
	values: { displayName: string; username: string };
	issues: Form.Issue[];
	picture: PictureRefusal;
}

/**
 * Renders the form. Each placeholder is the account's current value, showing what a blank
 * field keeps: the neutral username, or the name GitHub gave.
 */
async function onboardingPage(
	ctx: AppContext,
	held: HeldSignIn,
	subject: Subject,
	refusal?: Refusal,
) {
	let t = ctx.intl.t;
	let { client, authz } = held.parked;
	let returnHost = getReturnHost(ctx, authz.redirectUri);

	admitSignIn(ctx, {
		logoUrl: logoSrc(client),
		redirectUri: authz.redirectUri,
		pictureUrl: subject.avatar,
	});

	return await ctx.render(
		<DocumentLayout assets={ctx.assets} title={t("onboarding.title")}>
			<OnboardingView
				app={{ name: client.name, logoUrl: logoSrc(client) }}
				title={t("onboarding.title")}
				description={t("onboarding.description")}
				returnsTo={returnHost ? t("onboarding.returnsTo", { host: returnHost }) : null}
				values={refusal?.values ?? { displayName: "", username: "" }}
				issues={refusal?.issues ?? []}
				picture={await pictureField(ctx, subject, refusal?.picture)}
				fields={{
					displayName: {
						label: t("onboarding.displayName.label"),
						placeholder: subject.display_name,
					},
					username: { label: t("onboarding.username.label"), placeholder: subject.username },
				}}
				usernameCheck={{
					href: routes.usernameAvailability.href(),
					available: t("profile.usernameCheck.available"),
					taken: t("onboarding.errors.usernameTaken"),
					invalid: t("onboarding.errors.username"),
				}}
				submit={t("onboarding.submit")}
			/>
		</DocumentLayout>,
		{ status: refusal ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

export default createController(routes.onboarding, {
	actions: {
		/** Shows the form for the account this sign-in created. */
		index: async (ctx) => {
			let held = await getHeldSignIn(ctx, "onboarding");
			let subject = held && (await ctx.models.subjects.find(held.subjectId));
			if (!held || !subject) return startOver(ctx);
			return onboardingPage(ctx, held, subject);
		},

		/** Saves the fields that were filled in, then answers the relying party. */
		action: async (ctx) => {
			let held = await getHeldSignIn(ctx, "onboarding");
			let subject = held && (await ctx.models.subjects.find(held.subjectId));
			if (!held || !subject) return startOver(ctx);

			let t = ctx.intl.t;
			let values = submittedText(ctx.formData, ["displayName", "username"]);

			let picture = submittedPicture(ctx.formData);
			if (picture.type === "oversized") {
				ctx.log.note("onboarding.picture_refused", { problem: "size" });
				return onboardingPage(ctx, held, subject, {
					values,
					issues: [],
					picture: refusedPicture(ctx, "size"),
				});
			}

			let form = await validate(ctx.formData, OnboardingSchema);
			if (isFailure(form)) {
				ctx.log.note("onboarding.form_invalid");
				let tooLong = t("onboarding.errors.tooLong");
				let issues = explainIssues(
					form.error.issues,
					{ displayName: tooLong, username: t("onboarding.errors.username") },
					tooLong,
				);
				return onboardingPage(ctx, held, subject, {
					values,
					issues,
					picture: unsavedPicture(ctx),
				});
			}

			if (picture.type === "file") {
				let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
				if (limited) return limited;
			}

			let change = await readPictureChange(picture);
			if (isFailure(change)) {
				ctx.log.note("onboarding.picture_refused", { problem: change.error.problem });
				return onboardingPage(ctx, held, subject, {
					values,
					issues: [],
					picture: refusedPicture(ctx, change.error.problem),
				});
			}

			let username = form.data.username || subject.username;
			let unnamed = subject.display_name === subject.username;
			let changes = {
				username,
				display_name: form.data.displayName || (unnamed ? username : subject.display_name),
				timezone: form.data.timezone ?? subject.timezone,
			};

			/** Asks for another username, with the rest of the form as it was typed. */
			let refuseUsername = () => {
				ctx.log.note("onboarding.username_taken");
				let issues = [{ message: t("onboarding.errors.usernameTaken"), path: ["username"] }];
				return onboardingPage(ctx, held, subject, {
					values,
					issues,
					picture: unsavedPicture(ctx),
				});
			};

			if (await ctx.models.subjects.usernameTaken(username, subject.id)) return refuseUsername();

			try {
				unwrap(await ctx.models.subjects.update(subject.id, changes));
			} catch (error) {
				if (!isTaken(error, "username")) throw error;
				return refuseUsername();
			}

			await savePictureChange(ctx, subject.id, change.data);
			await forgetPicture(subject.id);

			ctx.log.note("onboarding.completed");
			let fields = [...changedFields(subject, changes), ...changedPicture(change.data)];
			if (fields.length > 0) {
				ctx.audit.person("profile.updated", subject.id, { details: { fields } });
			}
			return await releaseSignIn(ctx, held.parked.authz, held);
		},
	},
});
