/**
 * The passkeys page's list: every passkey on the account with when it was added and last
 * used, renamed in a dialog and removed behind a confirmation, under why one could not be added.
 * With none yet, it leads with the control that adds the first one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { KeyRoundIcon } from "@sdxc/icons";
import { bg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { Badge, Button, Confirm, Dialog, Logo, TextField } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import PasskeyEnrol from "~/resources/components/passkey-enrol";
import PasskeyNotice from "~/resources/components/passkey-notice";
import ReopenDialog from "~/resources/components/reopen-dialog";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

/** A new name that was refused, kept so it can be corrected. */
export interface RefusedRename {
	passkeyId: string;
	name: string;
	message: string;
}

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

	/** The options the server issued for a new passkey, and what the control says. */
	export interface Enrol {
		action: string;
		options: string;
		label: string;
		unsupported: string;
		failed: string;
	}

	export interface Props {
		empty: { title: string; description: string };
		/** The rename just refused, which shows its dialog again with why, or `null`. */
		refusedRename: RefusedRename | null;
		labels: Labels;
		passkeys: Row[];
		/** The control that adds a passkey, shown here only while there is none to list. */
		enrol: Enrol;
		/** Why the last passkey was refused, or `null`. */
		error: string | null;
	}
}

/** The dialog that renames one passkey, starting from its current name. */
function RenameDialog(
	handle: Handle<{
		id: string;
		passkey: PasskeysView.Row;
		refused: RefusedRename | null;
		labels: PasskeysView.Labels;
	}>,
) {
	return () => {
		let { id, passkey, refused, labels } = handle.props;

		return (
			<>
				<Dialog id={id} open={refused !== null} aria-labelledby={`${id}-title`}>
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
						<TextField
							name="name"
							required
							maxLength={64}
							defaultValue={refused?.name ?? passkey.name}
						>
							<TextField.Label>{labels.rename.field}</TextField.Label>
							{refused && <TextField.Error>{refused.message}</TextField.Error>}
						</TextField>
						<Dialog.Footer>
							<Button
								type="button"
								commandfor={id}
								command="close"
								color="neutral"
								variant="surface"
							>
								{labels.cancel}
							</Button>
							<Button type="submit" color="brand">
								{labels.rename.submit}
							</Button>
						</Dialog.Footer>
					</form>
				</Dialog>
				{refused && <ReopenDialog id={id} />}
			</>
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
function PasskeyItem(
	handle: Handle<{
		passkey: PasskeysView.Row;
		refused: RefusedRename | null;
		labels: PasskeysView.Labels;
	}>,
) {
	return () => {
		let { passkey, refused, labels } = handle.props;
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
				<SettingsSection.Label
					mix={[
						hstack({ gap: 2, align: "center" }),
						flexWrap("wrap"),
						raw({ overflowWrap: "anywhere" }),
					]}
				>
					{passkey.name}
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
					<RenameDialog id={renameId} passkey={passkey} refused={refused} labels={labels} />
					<RemoveDialog id={removeId} passkey={passkey} labels={labels} />
				</SettingsSection.Control>
			</SettingsSection.Row>
		);
	};
}

/** Renders why a passkey was refused, then the list or the first-run state with the enrol control. */
export default function PasskeysView(handle: Handle<PasskeysView.Props>) {
	return () => {
		let { empty, refusedRename, labels, passkeys, enrol, error } = handle.props;

		return (
			<>
				<PasskeyNotice error={error} />
				{passkeys.length === 0 ? (
					<Empty kind="first-run" mix={[bg("var(--ui-surface-raised)")]}>
						<Empty.Icon>
							<KeyRoundIcon size={20} />
						</Empty.Icon>
						<Empty.Title>{empty.title}</Empty.Title>
						<Empty.Description>{empty.description}</Empty.Description>
						<Empty.Action>
							<PasskeyEnrol {...enrol} />
						</Empty.Action>
					</Empty>
				) : (
					<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
						<SettingsSection.Card role="list">
							{passkeys.map((passkey) => (
								<PasskeyItem
									key={passkey.id}
									passkey={passkey}
									refused={refusedRename?.passkeyId === passkey.id ? refusedRename : null}
									labels={labels}
								/>
							))}
						</SettingsSection.Card>
					</SettingsSection>
				)}
			</>
		);
	};
}
