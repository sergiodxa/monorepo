/**
 * The account page for the password: the form that changes it, the confirmation once it changed,
 * or, for someone who signs in without one, the button that mails the link to create it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CheckIcon, RectangleEllipsisIcon } from "@sdxc/icons";
import { Button, LinkButton } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import type { NewPasswordFieldProps } from "~/resources/components/new-password-field";

import { NewPasswordField } from "~/resources/components/new-password-field";
import PasswordField from "~/resources/components/password-field";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

export namespace AccountPasswordView {
	/** What the page shows. */
	export type State =
		| {
				kind: "form";
				/** The account's address, which tells a password manager which entry to update. */
				email: string;
				current: { label: string; showLabel: string; error: string | null };
				next: NewPasswordFieldProps;
				submit: string;
				/** The link for someone who no longer knows the current password. */
				forgot: string;
		  }
		| { kind: "changed"; title: string; description: string; action: string }
		| { kind: "none"; title: string; description: string; submit: string; email: string };

	export interface Props {
		state: State;
	}
}

/** The two fields, with the address beside them for a password manager to match. */
function ChangeForm(
	handle: Handle<{ state: Extract<AccountPasswordView.State, { kind: "form" }> }>,
) {
	return () => {
		let { email, current, next, submit, forgot } = handle.props.state;

		return (
			<SettingsSection save="explicit" aria-labelledby={PAGE_TITLE_ID}>
				<SettingsSection.Form action={routes.account.password.action.href()} data-rmx-document="">
					<input type="email" name="email" value={email} autoComplete="username" hidden readOnly />
					<SettingsSection.Row layout="stacked">
						<PasswordField name="currentPassword" autoComplete="current-password" {...current} />
					</SettingsSection.Row>
					<SettingsSection.Row layout="stacked">
						<NewPasswordField {...next} />
					</SettingsSection.Row>
					<SettingsSection.Footer>
						<SettingsSection.Save>{submit}</SettingsSection.Save>
						<LinkButton
							href={routes.password.forgot.index.href()}
							color="neutral"
							variant="ghost"
							size="sm"
						>
							{forgot}
						</LinkButton>
					</SettingsSection.Footer>
				</SettingsSection.Form>
			</SettingsSection>
		);
	};
}

/** Renders the state the account's password is in. */
export default function AccountPasswordView(handle: Handle<AccountPasswordView.Props>) {
	return () => {
		let { state } = handle.props;

		if (state.kind === "form") return <ChangeForm state={state} />;

		if (state.kind === "changed") {
			return (
				<Empty color="success" role="status">
					<Empty.Icon>
						<CheckIcon size={20} />
					</Empty.Icon>
					<Empty.Title>{state.title}</Empty.Title>
					<Empty.Description>{state.description}</Empty.Description>
					<Empty.Action>
						<LinkButton
							href={routes.account.sessions.index.href()}
							color="neutral"
							variant="surface"
						>
							{state.action}
						</LinkButton>
					</Empty.Action>
				</Empty>
			);
		}

		return (
			<Empty kind="first-run">
				<Empty.Icon>
					<RectangleEllipsisIcon size={20} />
				</Empty.Icon>
				<Empty.Title>{state.title}</Empty.Title>
				<Empty.Description>{state.description}</Empty.Description>
				<Empty.Action>
					<form method="post" action={routes.password.forgot.action.href()} data-rmx-document="">
						<input type="hidden" name="email" value={state.email} />
						<Button type="submit" color="brand">
							{state.submit}
						</Button>
					</form>
				</Empty.Action>
			</Empty>
		);
	};
}
