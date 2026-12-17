/**
 * The permissions an app offers whoever acts for a person in it: what each is called in a token, the words people read,
 * whether it takes a tick, and the dialog that adds one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";
import { Badge, Button, Checkbox, Dialog, TextField } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { InlineCode } from "~/resources/components/inline-code";
import ReopenDialog from "~/resources/components/reopen-dialog";
import { ConfirmDialog } from "~/resources/views/admin/confirm-dialog";

/** The dialog that adds a permission, unique on the page. */
const NEW_SCOPE_DIALOG_ID = "new-scope";

export namespace ClientScopesSection {
	/** A field of the dialog. */
	export interface Field {
		label: string;
		placeholder: string;
		help: string;
	}

	/** A permission that was refused, kept as typed so it can be corrected. */
	export interface Refused {
		name: string;
		label: string;
		description: string;
		makesChanges: boolean;
		/** The field the message is about. */
		field: "name" | "label";
		message: string;
	}

	/** One permission as its row shows it. */
	export interface Row {
		id: string;
		name: string;
		label: string;
		description: string | null;
		makesChanges: boolean;
		confirmation: ConfirmDialog.Copy;
	}

	export interface Props {
		labels: {
			title: string;
			description: string;
			/** Said in the card while the app lists none. */
			empty: string;
			makesChanges: string;
			remove: string;
			create: {
				action: string;
				title: string;
				name: Field;
				label: Field;
				description: Field;
				makesChanges: string;
				submit: string;
				cancel: string;
			};
		};
		scopes: Row[];
		/** Whether the viewer may add and remove them. */
		editable: boolean;
		textMaxLength: number;
		refused: Refused | null;
	}
}

/** The dialog that asks for the name in the token and the words for people. */
function NewScopeDialog(
	handle: Handle<Pick<ClientScopesSection.Props, "labels" | "textMaxLength" | "refused">>,
) {
	return () => {
		let { labels, textMaxLength, refused } = handle.props;
		let { create } = labels;
		let titleId = `${NEW_SCOPE_DIALOG_ID}-title`;

		return (
			<>
				<Dialog id={NEW_SCOPE_DIALOG_ID} open={refused !== null} aria-labelledby={titleId}>
					<form method="post" data-rmx-document="" mix={[vstack({ gap: 5, align: "stretch" })]}>
						<input type="hidden" name="intent" value="create-scope" />
						<Dialog.Header>
							<Dialog.Title id={titleId}>{create.title}</Dialog.Title>
						</Dialog.Header>
						<TextField
							name="name"
							required
							maxLength={64}
							autoCapitalize="none"
							spellCheck={false}
							placeholder={create.name.placeholder}
							defaultValue={refused?.name}
						>
							<TextField.Label>{create.name.label}</TextField.Label>
							<TextField.Description>{create.name.help}</TextField.Description>
							{refused?.field === "name" && <TextField.Error>{refused.message}</TextField.Error>}
						</TextField>
						<TextField
							name="label"
							required
							maxLength={textMaxLength}
							placeholder={create.label.placeholder}
							defaultValue={refused?.label}
						>
							<TextField.Label>{create.label.label}</TextField.Label>
							<TextField.Description>{create.label.help}</TextField.Description>
							{refused?.field === "label" && <TextField.Error>{refused.message}</TextField.Error>}
						</TextField>
						<TextField
							name="description"
							maxLength={textMaxLength}
							placeholder={create.description.placeholder}
							defaultValue={refused?.description}
						>
							<TextField.Label>{create.description.label}</TextField.Label>
							<TextField.Description>{create.description.help}</TextField.Description>
						</TextField>
						<Checkbox name="makesChanges" color="brand" defaultChecked={refused?.makesChanges}>
							<span mix={[text("sm")]}>{create.makesChanges}</span>
						</Checkbox>
						<Dialog.Footer>
							<Button
								type="button"
								commandfor={NEW_SCOPE_DIALOG_ID}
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
				{refused && <ReopenDialog id={NEW_SCOPE_DIALOG_ID} />}
			</>
		);
	};
}

/** Renders the section, with only the controls the viewer may use. */
export function ClientScopesSection(handle: Handle<ClientScopesSection.Props>) {
	return () => {
		let { labels, scopes, editable, textMaxLength, refused } = handle.props;

		return (
			<SettingsSection save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>{labels.title}</SettingsSection.Title>
					{editable && (
						<SettingsSection.Actions>
							<Button
								commandfor={NEW_SCOPE_DIALOG_ID}
								command="show-modal"
								color="neutral"
								variant="surface"
								size="sm"
							>
								{labels.create.action}
							</Button>
							<NewScopeDialog labels={labels} textMaxLength={textMaxLength} refused={refused} />
						</SettingsSection.Actions>
					)}
					<SettingsSection.Description>{labels.description}</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Card role={scopes.length > 0 ? "list" : undefined}>
					{scopes.length === 0 && (
						<SettingsSection.Row>
							<SettingsSection.Help>{labels.empty}</SettingsSection.Help>
						</SettingsSection.Row>
					)}
					{scopes.map((scope) => (
						<SettingsSection.Row key={scope.id} layout="action" role="listitem">
							<SettingsSection.Label mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
								{scope.label}
								{scope.makesChanges && (
									<Badge color="warning" variant="secondary">
										{labels.makesChanges}
									</Badge>
								)}
							</SettingsSection.Label>
							<SettingsSection.Help>
								<InlineCode>{scope.name}</InlineCode>
								{scope.description && ` · ${scope.description}`}
							</SettingsSection.Help>
							{editable && (
								<SettingsSection.Control>
									<Button
										commandfor={`remove-scope-${scope.id}`}
										command="show-modal"
										color="neutral"
										variant="surface"
										size="sm"
									>
										{labels.remove}
									</Button>
									<ConfirmDialog
										id={`remove-scope-${scope.id}`}
										copy={scope.confirmation}
										fields={{ intent: "remove-scope", scopeId: scope.id }}
									/>
								</SettingsSection.Control>
							)}
						</SettingsSection.Row>
					))}
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
