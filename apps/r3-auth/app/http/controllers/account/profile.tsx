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

import type { AppContext } from "~/app/initializers/router";
import type { PictureNotice } from "~/resources/views/account/profile";

import subjectAccess from "~/app/http/middleware/access";
import requireSubject from "~/app/http/middleware/require-subject";
import { accountChrome } from "~/app/http/view-models/account-chrome";
import EmailVerificationViewModel, {
	RESEND_OUTCOME_PARAM,
} from "~/app/http/view-models/email-verification";
import { currentDetails } from "~/app/http/view-models/passkey-signal";
import { toSupportNotice } from "~/app/http/view-models/support-request";
import { isRecovering } from "~/app/models/backup-emails";
import { accountNumber } from "~/app/services/account-number";
import { personLetter } from "~/app/services/person-letter";
import { ownPictureSrc } from "~/app/services/picture-url";
import { describeLocale, describeTimeZone } from "~/app/services/regional-preferences";
import PasskeySignal from "~/resources/components/passkey-signal";
import AccountLayout from "~/resources/layouts/account";
import ProfileView from "~/resources/views/account/profile";
import routes from "~/routes/web";

/** What to say about a picture nobody else sees yet, or that its check refused. */
function pictureNotice({ intl, subject }: AppContext): PictureNotice | null {
	if (subject.avatar_waiting_at !== null) {
		return {
			title: intl.t("picture.waiting.title"),
			description: intl.t("picture.waiting.description"),
			action: null,
		};
	}
	if (subject.avatar_refused_at === null) return null;
	return {
		title: intl.t("picture.refused.title"),
		description: intl.t("picture.refused.description"),
		action: intl.t("picture.change"),
	};
}

export default createAction(routes.account.profile, {
	middleware: [requireSubject, subjectAccess],
	handler: async (ctx) => {
		let subject = ctx.subject;
		let backup = await ctx.models.backupEmails.findBySubjectId(subject.id);

		let emailVerification = EmailVerificationViewModel.default(
			ctx.intl,
			subject.email_verified_at,
			ctx.url.searchParams.get(RESEND_OUTCOME_PARAM),
			routes.account.verifyEmailResend.href(),
		);

		return await ctx.render(
			<AccountLayout
				assets={ctx.assets}
				{...await accountChrome(ctx, {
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
					support={toSupportNotice(ctx, await ctx.models.supportRequests.findWaiting(subject.id))}
					displayName={subject.display_name}
					username={subject.username}
					avatar={ownPictureSrc(subject)}
					picture={pictureNotice(ctx)}
					letter={personLetter(subject)}
					email={subject.email_address}
					backupEmail={{
						address: backup?.address ?? null,
						recovering: backup !== null && isRecovering(backup, Date.now()),
					}}
					adminBadge={subject.role === "admin" ? ctx.intl.t("profile.view.admin") : null}
					accountNumber={accountNumber(subject.id)}
					locale={describeLocale(subject.locale)}
					timezone={describeTimeZone(subject.timezone)}
					labels={{
						email: ctx.intl.t("profile.view.email"),
						changeEmail: {
							label: ctx.intl.t("profile.view.actions.changeEmail"),
							name: ctx.intl.t("profile.view.actions.changeEmailName"),
						},
						backupEmail: {
							label: ctx.intl.t("profile.view.backupEmail.label"),
							none: ctx.intl.t("profile.view.backupEmail.none"),
							recovering: ctx.intl.t("profile.view.backupEmail.recovering"),
							add: ctx.intl.t("profile.view.backupEmail.add"),
							addName: ctx.intl.t("profile.view.backupEmail.addName"),
							manage: ctx.intl.t("profile.view.backupEmail.manage"),
							manageName: ctx.intl.t("profile.view.backupEmail.manageName"),
						},
						locale: ctx.intl.t("profile.view.locale"),
						timezone: ctx.intl.t("profile.view.timezone"),
						notSet: ctx.intl.t("profile.view.notSet"),
						download: {
							title: ctx.intl.t("profile.view.download.title"),
							description: ctx.intl.t("profile.view.download.description"),
							action: ctx.intl.t("profile.view.download.action"),
						},
						delete: {
							title: ctx.intl.t("profile.view.delete.title"),
							description: ctx.intl.t("profile.view.delete.description"),
							action: ctx.intl.t("profile.view.delete.action"),
						},
						accountNumber: {
							label: ctx.intl.t("profile.view.accountNumber.label"),
							copy: ctx.intl.t("profile.view.accountNumber.copy"),
							copied: ctx.intl.t("profile.view.accountNumber.copied"),
						},
					}}
					emailVerification={emailVerification}
				/>
			</AccountLayout>,
		);
	},
});
