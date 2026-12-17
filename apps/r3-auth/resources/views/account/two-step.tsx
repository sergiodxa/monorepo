/**
 * The account page for two-step sign-in: the offer to turn it on, the recovery codes just
 * issued, or the authenticator app and codes in use, each with the change it allows behind a
 * dialog asking for a code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { KeyRoundIcon, ShieldCheckIcon } from "@sdxc/icons";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { Alert, Button, Dialog, LinkButton, Logo, TextField } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import type { RecoveryCodeList as CodeListTypes } from "~/resources/components/recovery-code-list";

import { PageNotice } from "~/resources/components/page-notice";
import RecoveryCodeList from "~/resources/components/recovery-code-list";
import ReopenDialog from "~/resources/components/reopen-dialog";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

export namespace TwoStepAccountView {
	/** One change and the dialog that asks for a code before making it. */
	export interface Change {
		action: string;
		title: string;
		description: string;
		submit: string;
	}

	/** The changes a dialog asks a code for, as its form posts them. */
	export type Intent = "replace" | "new-codes" | "turn-off";

	/** A change whose code was refused, and the sentence that says why. */
	export interface Refusal {
		intent: Intent;
		message: string;
	}

	/** What the page shows below any notice. */
	export type State =
		| { kind: "off"; title: string; description: string; action: string }
		| {
				kind: "codes";
				title: string;
				description: string;
				codes: string[];
				labels: CodeListTypes.Labels & { submit: string };
		  }
		| {
				kind: "on";
				app: { name: string; help: string };
				codes: { name: string; help: string };
				changes: { replace: Change; newCodes: Change; turnOff: Change };
				/** Caption of the code field every dialog has. */
				code: string;
				cancel: string;
		  };

	export interface Props {
		/** The change just refused, which shows its dialog again with why, or `null`. */
		refusal: Refusal | null;
		/** The reset waiting on this account, with the button that stops it, or `null`. */
		reset: { message: string; cancel: string } | null;
		state: State;
	}
}

/** The button and dialog for one change. */
function ChangeDialog(
	handle: Handle<{
		intent: TwoStepAccountView.Intent;
		refusal: TwoStepAccountView.Refusal | null;
		change: TwoStepAccountView.Change;
		code: string;
		cancel: string;
	}>,
) {
	return () => {
		let { intent, refusal, change, code, cancel } = handle.props;
		let error = refusal?.intent === intent ? refusal.message : null;
		let id = `two-step-${intent}`;

		return (
			<>
				<Button commandfor={id} command="show-modal" color="neutral" variant="surface" size="sm">
					{change.action}
				</Button>
				<Dialog id={id} open={error !== null} aria-labelledby={`${id}-title`}>
					<form
						method="post"
						action={routes.account.twoStep.action.href()}
						mix={[vstack({ gap: 5, align: "stretch" })]}
					>
						<input type="hidden" name="intent" value={intent} />
						<Dialog.Header>
							<Dialog.Title id={`${id}-title`}>{change.title}</Dialog.Title>
							<Dialog.Description>{change.description}</Dialog.Description>
						</Dialog.Header>
						<TextField
							name="code"
							required
							autoComplete="one-time-code"
							autoCapitalize="none"
							// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only after a refused code, in the dialog that came back for it.
							autoFocus={error !== null}
						>
							<TextField.Label>{code}</TextField.Label>
							{error && <TextField.Error>{error}</TextField.Error>}
						</TextField>
						<Dialog.Footer>
							<Button
								type="button"
								commandfor={id}
								command="close"
								color="neutral"
								variant="surface"
							>
								{cancel}
							</Button>
							<Button type="submit" color={intent === "turn-off" ? "danger" : "brand"}>
								{change.submit}
							</Button>
						</Dialog.Footer>
					</form>
				</Dialog>
				{error && <ReopenDialog id={id} />}
			</>
		);
	};
}

/** Two-step sign-in in use: its app and its codes, one row each. */
function InUse(
	handle: Handle<{
		state: Extract<TwoStepAccountView.State, { kind: "on" }>;
		refusal: TwoStepAccountView.Refusal | null;
	}>,
) {
	return () => {
		let { refusal } = handle.props;
		let { app, codes, changes, code, cancel } = handle.props.state;

		return (
			<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
				<SettingsSection.Card>
					<SettingsSection.Row layout="action">
						<SettingsSection.Media>
							<Logo>
								<Logo.Fallback>
									<ShieldCheckIcon size={18} aria-hidden="true" />
								</Logo.Fallback>
							</Logo>
						</SettingsSection.Media>
						<SettingsSection.Label>{app.name}</SettingsSection.Label>
						<SettingsSection.Help>{app.help}</SettingsSection.Help>
						<SettingsSection.Control>
							<div mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
								<ChangeDialog
									intent="replace"
									refusal={refusal}
									change={changes.replace}
									code={code}
									cancel={cancel}
								/>
								<ChangeDialog
									intent="turn-off"
									refusal={refusal}
									change={changes.turnOff}
									code={code}
									cancel={cancel}
								/>
							</div>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Row layout="action">
						<SettingsSection.Media>
							<Logo>
								<Logo.Fallback>
									<KeyRoundIcon size={18} aria-hidden="true" />
								</Logo.Fallback>
							</Logo>
						</SettingsSection.Media>
						<SettingsSection.Label>{codes.name}</SettingsSection.Label>
						<SettingsSection.Help>{codes.help}</SettingsSection.Help>
						<SettingsSection.Control>
							<ChangeDialog
								intent="new-codes"
								refusal={refusal}
								change={changes.newCodes}
								code={code}
								cancel={cancel}
							/>
						</SettingsSection.Control>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}

/** The codes just issued, until the person says they saved them. */
function NewCodes(handle: Handle<{ state: Extract<TwoStepAccountView.State, { kind: "codes" }> }>) {
	return () => {
		let { title, description, codes, labels } = handle.props.state;

		return (
			<SettingsSection save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>{title}</SettingsSection.Title>
					<SettingsSection.Description>{description}</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Card>
					<SettingsSection.Row layout="stacked">
						<form
							method="post"
							action={routes.account.twoStep.action.href()}
							mix={[vstack({ gap: 5, align: "stretch" })]}
						>
							<input type="hidden" name="intent" value="codes-saved" />
							<RecoveryCodeList codes={codes} labels={labels} />
							<div>
								<Button type="submit" color="brand">
									{labels.submit}
								</Button>
							</div>
						</form>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}

/** Renders any notice, then the state the account is in. */
export default function TwoStepAccountView(handle: Handle<TwoStepAccountView.Props>) {
	return () => {
		let { refusal, reset, state } = handle.props;

		return (
			<>
				{reset && (
					<PageNotice color="warning">
						<Alert.Content mix={[vstack({ gap: 3, align: "start" })]}>
							<Alert.Description>{reset.message}</Alert.Description>
							<form method="post" action={routes.account.twoStep.action.href()}>
								<input type="hidden" name="intent" value="cancel-reset" />
								<Button type="submit" color="warning" size="sm">
									{reset.cancel}
								</Button>
							</form>
						</Alert.Content>
					</PageNotice>
				)}

				{state.kind === "off" && (
					<Empty kind="first-run">
						<Empty.Icon>
							<ShieldCheckIcon size={20} />
						</Empty.Icon>
						<Empty.Title>{state.title}</Empty.Title>
						<Empty.Description>{state.description}</Empty.Description>
						<Empty.Action>
							<LinkButton href={routes.account.twoStepSetup.index.href()} color="brand">
								{state.action}
							</LinkButton>
						</Empty.Action>
					</Empty>
				)}
				{state.kind === "codes" && <NewCodes state={state} />}
				{state.kind === "on" && <InUse state={state} refusal={refusal} />}
			</>
		);
	};
}
