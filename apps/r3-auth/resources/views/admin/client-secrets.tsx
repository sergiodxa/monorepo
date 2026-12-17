/**
 * A client's secrets: one row each with how it ends, when it was created and when it was last
 * used, the confirmation that revokes it, and the dialog that names a new one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { KeyRoundIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { Button, Dialog, Logo, TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";
import type { AppContext } from "~/app/initializers/router";

import { InlineCode } from "~/resources/components/inline-code";
import ReopenDialog from "~/resources/components/reopen-dialog";
import { ConfirmDialog } from "~/resources/views/admin/confirm-dialog";

/** The dialog that names a new secret, unique on the page. */
const NEW_SECRET_DIALOG_ID = "new-secret";

export namespace ClientSecretsSection {
	/** A name that was refused, kept so it can be corrected. */
	export interface Refused {
		name: string;
		message: string;
	}

	export interface Labels {
		title: string;
		/** How to change a secret without stopping the app. */
		description: string;
		revoke: string;
		create: {
			action: string;
			title: string;
			name: string;
			placeholder: string;
			help: string;
			submit: string;
			cancel: string;
		};
	}

	export interface Props {
		labels: Labels;
		secrets: AdminView.ClientSecretRow[];
		/** Words how each secret ends around its characters. */
		intl: AppContext["intl"];
		actions: AdminView.ClientActions;
		/** Longest name the field takes. */
		nameMaxLength: number;
		/** The name just refused, which shows its dialog again with why, or `null`. */
		refused: Refused | null;
	}
}

/** The dialog that asks what to call a new secret. */
function NewSecretDialog(
	handle: Handle<Pick<ClientSecretsSection.Props, "labels" | "nameMaxLength" | "refused">>,
) {
	return () => {
		let { labels, nameMaxLength, refused } = handle.props;
		let { create } = labels;
		let titleId = `${NEW_SECRET_DIALOG_ID}-title`;

		return (
			<>
				<Dialog id={NEW_SECRET_DIALOG_ID} open={refused !== null} aria-labelledby={titleId}>
					<form method="post" data-rmx-document="" mix={[vstack({ gap: 5, align: "stretch" })]}>
						<input type="hidden" name="intent" value="create-secret" />
						<Dialog.Header>
							<Dialog.Title id={titleId}>{create.title}</Dialog.Title>
						</Dialog.Header>
						<TextField
							name="name"
							required
							maxLength={nameMaxLength}
							placeholder={create.placeholder}
							defaultValue={refused?.name}
						>
							<TextField.Label>{create.name}</TextField.Label>
							<TextField.Description>{create.help}</TextField.Description>
							{refused && <TextField.Error>{refused.message}</TextField.Error>}
						</TextField>
						<Dialog.Footer>
							<Button
								type="button"
								commandfor={NEW_SECRET_DIALOG_ID}
								command="close"
								color="neutral"
								variant="surface"
							>
								{create.cancel}
							</Button>
							<Button type="submit" color="brand">
								{create.submit}
							</Button>
						</Dialog.Footer>
					</form>
				</Dialog>
				{refused && <ReopenDialog id={NEW_SECRET_DIALOG_ID} />}
			</>
		);
	};
}

/** One secret; revoking is offered only while the client would keep another. */
function SecretItem(
	handle: Handle<{
		secret: AdminView.ClientSecretRow;
		intl: ClientSecretsSection.Props["intl"];
		revocable: boolean;
		revoke: string;
	}>,
) {
	return () => {
		let { secret, intl, revocable, revoke } = handle.props;
		let dialogId = `revoke-secret-${secret.id}`;

		return (
			<SettingsSection.Row layout="action" role="listitem">
				<SettingsSection.Media>
					<Logo>
						<Logo.Fallback>
							<KeyRoundIcon size={18} aria-hidden="true" />
						</Logo.Fallback>
					</Logo>
				</SettingsSection.Media>
				<SettingsSection.Label mix={[raw({ overflowWrap: "anywhere" })]}>
					{secret.name}
				</SettingsSection.Label>
				<SettingsSection.Help>
					<Trans
						intl={intl}
						i18nKey="admin.clients.secrets.endsIn"
						values={{ ending: secret.ending }}
						components={{ code: <InlineCode>{""}</InlineCode> }}
					/>
					{["", ...secret.facts].join(" · ")}
				</SettingsSection.Help>
				{revocable && (
					<SettingsSection.Control>
						<Button
							commandfor={dialogId}
							command="show-modal"
							color="neutral"
							variant="surface"
							size="sm"
						>
							{revoke}
						</Button>
						<ConfirmDialog
							id={dialogId}
							copy={secret.confirmation}
							fields={{ intent: "revoke-secret", secretId: secret.id }}
						/>
					</SettingsSection.Control>
				)}
			</SettingsSection.Row>
		);
	};
}

/** Renders the section, with only the controls the viewer may use. */
export function ClientSecretsSection(handle: Handle<ClientSecretsSection.Props>) {
	return () => {
		let { labels, secrets, intl, actions, nameMaxLength, refused } = handle.props;

		return (
			<SettingsSection save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>{labels.title}</SettingsSection.Title>
					{actions.update && (
						<SettingsSection.Actions>
							<Button
								commandfor={NEW_SECRET_DIALOG_ID}
								command="show-modal"
								color="neutral"
								variant="surface"
								size="sm"
							>
								{labels.create.action}
							</Button>
							<NewSecretDialog labels={labels} nameMaxLength={nameMaxLength} refused={refused} />
						</SettingsSection.Actions>
					)}
					{actions.update && (
						<SettingsSection.Description>{labels.description}</SettingsSection.Description>
					)}
				</SettingsSection.Header>
				<SettingsSection.Card role="list">
					{secrets.map((secret) => (
						<SecretItem
							intl={intl}
							key={secret.id}
							secret={secret}
							revocable={actions.delete && secrets.length > 1}
							revoke={labels.revoke}
						/>
					))}
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
