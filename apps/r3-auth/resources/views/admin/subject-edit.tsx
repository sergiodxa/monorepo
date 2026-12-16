/**
 * The subject edit form: display name, username, avatar, role, and whether the address
 * counts as verified. The email address itself is shown read-only — it is what a social
 * identity is matched against, so an admin screen must not be able to re-point it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import {
	Alert,
	Button,
	Card,
	Checkbox,
	Form,
	Label,
	LinkButton,
	Select,
	TextField,
} from "@sdxc/ui";

import type { AdminView } from "~/app/http/view-models/admin";

import AdminLayout from "~/resources/layouts/admin";

namespace SubjectEditView {
	/** A field's caption and the hint shown while it is empty. */
	export interface Field {
		label: string;
		placeholder: string;
	}

	export interface Labels {
		title: string;
		description: string;
		fields: { displayName: Field; username: Field; avatar: Field; email: Field };
		role: string;
		roles: { user: string; admin: string };
		emailVerified: string;
		submit: string;
		cancel: string;
		invalid: string;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		subject: AdminView.SubjectDetail;
		/** Where cancel returns to. */
		detailHref: string;
		/**
		 * Validation failures from the previous submission. `Form` routes each one to the
		 * field its path names, so a field needs no message threaded to it by hand.
		 */
		issues?: Form.Issue[];
	}
}

/**
 * Renders the subject edit form. The role select marks the current value with
 * `selected` on the option, since the browser resolves the initial control state
 * from server-rendered HTML.
 */
export default function SubjectEditView(handle: Handle<SubjectEditView.Props>) {
	return () => {
		let { chrome, assets, labels, subject, detailHref, issues } = handle.props;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<Card>
					<Card.Header>
						<Card.Title>{labels.title}</Card.Title>
						<Card.Description>{labels.description}</Card.Description>
					</Card.Header>

					<Form method="post" issues={issues} data-rmx-document="">
						<Card.Content mix={[flex(), flexCol(), gap(4)]}>
							{issues && issues.length > 0 && (
								<Alert color="danger">
									<Alert.Content>
										<Alert.Title>{labels.invalid}</Alert.Title>
									</Alert.Content>
								</Alert>
							)}

							<TextField
								name="displayName"
								required
								defaultValue={subject.displayName}
								placeholder={labels.fields.displayName.placeholder}
							>
								<TextField.Label>{labels.fields.displayName.label}</TextField.Label>
							</TextField>

							<TextField
								name="username"
								required
								defaultValue={subject.username}
								placeholder={labels.fields.username.placeholder}
							>
								<TextField.Label>{labels.fields.username.label}</TextField.Label>
							</TextField>

							<TextField
								type="url"
								name="avatar"
								required
								defaultValue={subject.avatar}
								placeholder={labels.fields.avatar.placeholder}
							>
								<TextField.Label>{labels.fields.avatar.label}</TextField.Label>
							</TextField>

							<div mix={[flex(), flexCol(), gap(1)]}>
								<Label htmlFor="subject-role">{labels.role}</Label>
								<Select id="subject-role" name="role">
									<Select.Option value="user" selected={subject.role === "user"}>
										{labels.roles.user}
									</Select.Option>
									<Select.Option value="admin" selected={subject.role === "admin"}>
										{labels.roles.admin}
									</Select.Option>
								</Select>
							</div>

							<TextField readOnly defaultValue={subject.emailAddress}>
								<TextField.Label>{labels.fields.email.label}</TextField.Label>
							</TextField>

							<Checkbox name="emailVerified" defaultChecked={subject.emailVerified}>
								{labels.emailVerified}
							</Checkbox>
						</Card.Content>

						<Card.Footer mix={[flex(), gap(2)]}>
							<Button type="submit">{labels.submit}</Button>
							<LinkButton href={detailHref} color="neutral" variant="ghost">
								{labels.cancel}
							</LinkButton>
						</Card.Footer>
					</Form>
				</Card>
			</AdminLayout>
		);
	};
}
