/**
 * The user edit form: for somebody with a picture to remove, for an admin without one, and given
 * back with what to fix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import { SUBJECT } from "~/resources/views/admin/subject-detail.stories";
import SubjectEditView from "~/resources/views/admin/subject-edit";

const { t } = STORY_CONTEXT.intl;

/** The props every state of the form shares. */
const FORM = {
	detailHref: `/admin/subjects/${SUBJECT.id}`,
	labels: {
		sections: {
			profile: t("admin.subjects.sections.profile"),
			access: t("admin.subjects.sections.access"),
		},
		fields: {
			displayName: {
				label: t("admin.subjects.form.displayName.label"),
				placeholder: t("admin.subjects.form.displayName.placeholder"),
				help: t("admin.subjects.form.displayName.help"),
			},
			username: {
				label: t("admin.subjects.form.username.label"),
				placeholder: t("admin.subjects.form.username.placeholder"),
				help: t("admin.subjects.form.username.help"),
			},
		},
		email: {
			label: t("admin.subjects.form.email.label"),
			help: t("admin.subjects.form.email.help"),
		},
		role: {
			label: t("admin.subjects.form.role.label"),
			help: t("admin.subjects.form.role.help"),
		},
		roles: { user: t("admin.subjects.roles.user"), admin: t("admin.subjects.roles.admin") },
		removePicture: t("admin.subjects.form.removePicture.label"),
		emailVerified: t("admin.subjects.form.emailVerified.label"),
		form: {
			submit: t("admin.subjects.form.submit"),
			cancel: t("admin.subjects.form.cancel"),
			invalid: t("admin.subjects.form.invalid"),
		},
	},
};

export default {
	withPicture: () => <SubjectEditView {...FORM} subject={SUBJECT} hasPicture />,
	admin: () => (
		<SubjectEditView
			{...FORM}
			subject={{ ...SUBJECT, role: "admin", emailVerified: false }}
			hasPicture={false}
		/>
	),
	refused: () => (
		<SubjectEditView
			{...FORM}
			subject={{ ...SUBJECT, displayName: "", username: "grace" }}
			hasPicture
			issues={[
				{ message: t("admin.subjects.form.errors.displayName"), path: ["displayName"] },
				{ message: t("admin.subjects.form.errors.usernameTaken"), path: ["username"] },
			]}
		/>
	),
} satisfies Stories;
