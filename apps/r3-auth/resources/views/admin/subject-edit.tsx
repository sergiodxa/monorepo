/**
 * The user edit form: how the account appears, and what it may do. The email address is shown
 * read-only, because it is what a social identity is matched against, so the admin area
 * keeps it as the person registered it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Form } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { block } from "@sdxc/u/layout";
import { mbe } from "@sdxc/u/size";
import { Description, Label, Select, TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";

import { splitField } from "~/resources/components/split-field";
import AdminLayout from "~/resources/layouts/admin";
import { AdminForm, CheckboxRow } from "~/resources/views/admin/admin-form";
import { UrlRow } from "~/resources/views/admin/client-fields";

namespace SubjectEditView {
	/** A field's caption, the line under it, and the hint shown while it is empty. */
	export interface Field {
		label: string;
		placeholder: string;
		help: string;
	}

	export interface Labels {
		sections: { profile: string; access: string };
		fields: { displayName: Field; username: Field; avatar: Field };
		email: { label: string; help: string };
		role: { label: string; help: string };
		roles: { user: string; admin: string };
		emailVerified: string;
		form: AdminForm.Labels;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		subject: AdminView.SubjectDetail;
		/** Where cancel returns to. */
		detailHref: string;
		/** Why the previous submission was refused. */
		issues?: Form.Issue[];
	}
}

/**
 * Renders the user edit form. The role select marks the current value with `selected` on
 * the option, since the browser resolves the initial control state from server-rendered
 * HTML.
 */
export default function SubjectEditView(handle: Handle<SubjectEditView.Props>) {
	return () => {
		let { chrome, assets, labels, subject, detailHref, issues } = handle.props;
		let { sections, fields } = labels;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<AdminForm labels={labels.form} cancelHref={detailHref} issues={issues}>
					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{sections.profile}</SettingsSection.Title>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<SettingsSection.Row layout="stacked">
								<TextField
									name="displayName"
									required
									defaultValue={subject.displayName}
									placeholder={fields.displayName.placeholder}
									mix={[splitField()]}
								>
									<TextField.Label>{fields.displayName.label}</TextField.Label>
									<TextField.Description data-caption="">
										{fields.displayName.help}
									</TextField.Description>
								</TextField>
							</SettingsSection.Row>
							<SettingsSection.Row layout="stacked">
								<TextField
									name="username"
									required
									defaultValue={subject.username}
									placeholder={fields.username.placeholder}
									mix={[splitField()]}
								>
									<TextField.Label>{fields.username.label}</TextField.Label>
									<TextField.Description data-caption="">
										{fields.username.help}
									</TextField.Description>
								</TextField>
							</SettingsSection.Row>
							<UrlRow name="avatar" field={fields.avatar} value={subject.avatar} />
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{sections.access}</SettingsSection.Title>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<SettingsSection.Row layout="stacked">
								<div mix={[splitField()]}>
									<Label htmlFor="subject-role" mix={[block(), mbe(1.5)]}>
										{labels.role.label}
									</Label>
									<Description id="subject-role-help" data-caption="">
										{labels.role.help}
									</Description>
									<Select id="subject-role" name="role" aria-describedby="subject-role-help">
										<Select.Option value="user" selected={subject.role === "user"}>
											{labels.roles.user}
										</Select.Option>
										<Select.Option value="admin" selected={subject.role === "admin"}>
											{labels.roles.admin}
										</Select.Option>
									</Select>
								</div>
							</SettingsSection.Row>
							<SettingsSection.Row layout="stacked">
								<TextField readOnly defaultValue={subject.emailAddress} mix={[splitField()]}>
									<TextField.Label>{labels.email.label}</TextField.Label>
									<TextField.Description data-caption="">{labels.email.help}</TextField.Description>
								</TextField>
							</SettingsSection.Row>
							<CheckboxRow name="emailVerified" checked={subject.emailVerified}>
								{labels.emailVerified}
							</CheckboxRow>
						</SettingsSection.Card>
					</SettingsSection>
				</AdminForm>
			</AdminLayout>
		);
	};
}
