/**
 * The passkeys page's list: every passkey on the account with when it was added and last
 * used, renamed in a dialog and removed behind a confirmation. With none yet, it leads with
 * the control that adds the first one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { KeyRoundIcon } from "@sdxc/icons";
import { bg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { Alert, Badge, Button, Confirm, Dialog, Logo, TextField } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import { PageNotice } from "~/resources/components/page-notice";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

namespace PasskeysView {
	/** One passkey as the page lists it, dates already composed into sentences. */
	export interface Row {
		id: string;
		name: string;
		addedOn: string;
		lastUsed: string;
		suspended: boolean;
		/** The removal confirmation, naming this passkey. */
		removeDescription: string;
	}

	export interface Labels {
		suspended: string;
		rename: { action: string; title: string; field: string; submit: string };
		remove: { action: string; title: string; submit: string };
		cancel: string;
	}

	export interface Props {
		empty: { title: string; description: string };
		/** Why the last submission was refused, already translated. */
		error: string | null;
		labels: Labels;
		passkeys: Row[];
		/** The enrol control, shown here only while there is no passkey to list. */
		children: RemixNode;
	}
}

/** The dialog that renames one passkey, starting from its current name. */
function RenameDialog(
	handle: Handle<{ id: string; passkey: PasskeysView.Row; labels: PasskeysView.Labels }>,
) {
	return () => {
		let { id, passkey, labels } = handle.props;

		return (
			<Dialog id={id} aria-labelledby={`${id}-title`}>
				<form
					method="post"
					action={routes.account.passkeys.action.href()}
					mix={[vstack({ gap: 5, align: "stretch" })]}
				>
					<input type="hidden" name="intent" value="rename" />
					<input type="hidden" name="passkeyId" value={passkey.id} />
					<Dialog.Header>
						<Dialog.Title id={`${id}-title`}>{labels.rename.title}</Dialog.Title>
					</Dialog.Header>
					<TextField name="name" required maxLength={64} defaultValue={passkey.name}>
						<TextField.Label>{labels.rename.field}</TextField.Label>
					</TextField>
					<Dialog.Footer>
						<Button type="button" commandfor={id} command="close" color="neutral" variant="surface">
							{labels.cancel}
						</Button>
						<Button type="submit" color="brand">
							{labels.rename.submit}
						</Button>
					</Dialog.Footer>
				</form>
			</Dialog>
		);
	};
}

/** The confirmation that removes one passkey from the account. */
function RemoveDialog(
	handle: Handle<{ id: string; passkey: PasskeysView.Row; labels: PasskeysView.Labels }>,
) {
	return () => {
		let { id, passkey, labels } = handle.props;

		return (
			<Confirm id={id} color="danger">
				<Confirm.Form action={routes.account.passkeys.action.href()}>
					<input type="hidden" name="intent" value="remove" />
					<input type="hidden" name="passkeyId" value={passkey.id} />
					<Confirm.Header>
						<Confirm.Title>{labels.remove.title}</Confirm.Title>
						<Confirm.Description>{passkey.removeDescription}</Confirm.Description>
					</Confirm.Header>
					<Confirm.Footer>
						<Confirm.Cancel>{labels.cancel}</Confirm.Cancel>
						<Confirm.Action>{labels.remove.submit}</Confirm.Action>
					</Confirm.Footer>
				</Confirm.Form>
			</Confirm>
		);
	};
}

/** One passkey: its name, when it was added and used, and its two controls. */
function PasskeyItem(handle: Handle<{ passkey: PasskeysView.Row; labels: PasskeysView.Labels }>) {
	return () => {
		let { passkey, labels } = handle.props;
		let renameId = `rename-${passkey.id}`;
		let removeId = `remove-${passkey.id}`;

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
					{passkey.name}{" "}
					{passkey.suspended && (
						<Badge color="danger" variant="secondary">
							{labels.suspended}
						</Badge>
					)}
				</SettingsSection.Label>
				<SettingsSection.Help>{`${passkey.addedOn}\u00a0· ${passkey.lastUsed}`}</SettingsSection.Help>
				<SettingsSection.Control>
					<div mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
						<Button
							commandfor={renameId}
							command="show-modal"
							color="neutral"
							variant="surface"
							size="sm"
						>
							{labels.rename.action}
						</Button>
						<Button
							commandfor={removeId}
							command="show-modal"
							color="neutral"
							variant="surface"
							size="sm"
						>
							{labels.remove.action}
						</Button>
					</div>
					<RenameDialog id={renameId} passkey={passkey} labels={labels} />
					<RemoveDialog id={removeId} passkey={passkey} labels={labels} />
				</SettingsSection.Control>
			</SettingsSection.Row>
		);
	};
}

/** Renders the passkey list, or the first-run state around the enrol control it is given. */
export default function PasskeysView(handle: Handle<PasskeysView.Props>) {
	return () => {
		let { empty, error, labels, passkeys, children } = handle.props;

		return (
			<>
				{error && (
					<PageNotice color="danger" role="alert">
						<Alert.Content>
							<Alert.Description>{error}</Alert.Description>
						</Alert.Content>
					</PageNotice>
				)}

				{passkeys.length === 0 ? (
					<Empty kind="first-run" mix={[bg("var(--ui-surface-raised)")]}>
						<Empty.Icon>
							<KeyRoundIcon size={20} />
						</Empty.Icon>
						<Empty.Title>{empty.title}</Empty.Title>
						<Empty.Description>{empty.description}</Empty.Description>
						<Empty.Action>{children}</Empty.Action>
					</Empty>
				) : (
					<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
						<SettingsSection.Card role="list">
							{passkeys.map((passkey) => (
								<PasskeyItem key={passkey.id} passkey={passkey} labels={labels} />
							))}
						</SettingsSection.Card>
					</SettingsSection>
				)}
			</>
		);
	};
}
