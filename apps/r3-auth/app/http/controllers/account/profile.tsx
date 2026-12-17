/**
 * `GET /account/profile` — the signed-in subject's own profile, read straight from the
 * subject the session guard resolved, so the page always shows the person the guard let
 * through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LinkButton } from "@sdxc/ui";
import { createAction } from "remix/router";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import EmailVerificationViewModel, {
	RESEND_OUTCOME_PARAM,
} from "~/app/http/view-models/email-verification";
import { currentDetails } from "~/app/http/view-models/passkey-signal";
import { personLetter } from "~/app/services/person-letter";
import { pictureSrc } from "~/app/services/picture-url";
import { describeLocale, describeTimeZone } from "~/app/services/regional-preferences";
import PasskeySignal from "~/resources/components/passkey-signal";
import AccountLayout from "~/resources/layouts/account";
import ProfileView from "~/resources/views/account/profile";
import routes from "~/routes/web";

export default createAction(routes.account.profile, {
	middleware: [requireSubject, subjectAccess],
	handler(ctx) {
		let subject = ctx.subject;

		let emailVerification = EmailVerificationViewModel.default(
			ctx.intl,
			subject.email_verified_at,
			ctx.url.searchParams.get(RESEND_OUTCOME_PARAM),
			routes.account.verifyEmailResend.href(),
		);

		return ctx.render(
			<AccountLayout
				assets={ctx.assets}
				{...accountChrome(ctx, {
					current: "profile",
					heading: ctx.intl.t("profile.title"),
					description: ctx.intl.t("profile.description"),
					documentTitle: ctx.intl.t("profile.title"),
				})}
				actions={
					<LinkButton
						href={routes.account.profileEdit.index.href()}
						color="neutral"
						variant="surface"
						size="sm"
					>
						{ctx.intl.t("profile.view.actions.edit")}
					</LinkButton>
				}
			>
				<PasskeySignal message={currentDetails(ctx, subject)} />
				<ProfileView
					displayName={subject.display_name}
					username={subject.username}
					avatar={pictureSrc(subject)}
					letter={personLetter(subject)}
					email={subject.email_address}
					adminBadge={subject.role === "admin" ? ctx.intl.t("profile.view.admin") : null}
					id={subject.id}
					locale={describeLocale(subject.locale)}
					timezone={describeTimeZone(subject.timezone)}
					labels={{
						email: ctx.intl.t("profile.view.email"),
						changeEmail: {
							label: ctx.intl.t("profile.view.actions.changeEmail"),
							name: ctx.intl.t("profile.view.actions.changeEmailName"),
						},
						locale: ctx.intl.t("profile.view.locale"),
						timezone: ctx.intl.t("profile.view.timezone"),
						notSet: ctx.intl.t("profile.view.notSet"),
						delete: {
							title: ctx.intl.t("profile.view.delete.title"),
							description: ctx.intl.t("profile.view.delete.description"),
							action: ctx.intl.t("profile.view.delete.action"),
						},
						id: {
							label: ctx.intl.t("profile.view.id.label"),
							copy: ctx.intl.t("profile.view.id.copy"),
							copied: ctx.intl.t("profile.view.id.copied"),
						},
					}}
					emailVerification={emailVerification}
				/>
			</AccountLayout>,
		);
	},
});
