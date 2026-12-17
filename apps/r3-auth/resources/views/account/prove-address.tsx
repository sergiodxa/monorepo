/**
 * Proving an address from the account area, for it to become the account's own or its backup: the
 * form for it, the field for the code sent to it, and the confirmation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CheckIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { mbs } from "@sdxc/u/size";
import { Button, LinkButton, TextField } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import CodeField from "~/resources/components/code-field";
import { splitField } from "~/resources/components/split-field";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

export namespace ProveAddressView {
	/** What the page shows. */
	export type State =
		| {
				kind: "address";
				/** The address there is now, for reference, or `null` when there is none. */
				current: { label: string; value: string } | null;
				next: { label: string; hint: string; value: string; error: string | null };
				submit: string;
				cancel: string;
		  }
		| {
				kind: "code";
				label: string;
				/** Says where the code went. */
				hint: string;
				digits: string[];
				error: string | null;
				submit: string;
				/** The button that goes back to choosing an address. */
				restart: string;
		  }
		| { kind: "changed"; title: string; description: string; action: string };

	export interface Props {
		/** Where the forms post, with `intent` set to `send`, `verify` or `restart`. */
		action: string;
		state: State;
	}
}

/** The current address, for reference, and the field for the new one. */
function AddressForm(
	handle: Handle<{
		action: string;
		state: Extract<ProveAddressView.State, { kind: "address" }>;
	}>,
) {
	return () => {
		let { action, state } = handle.props;
		let { current, next, submit, cancel } = state;

		return (
			<SettingsSection save="explicit" aria-labelledby={PAGE_TITLE_ID}>
				<SettingsSection.Form action={action} data-rmx-document="">
					<input type="hidden" name="intent" value="send" />
					{current && (
						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Label>{current.label}</SettingsSection.Label>
							<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
								{current.value}
							</SettingsSection.Help>
						</SettingsSection.Row>
					)}
					<SettingsSection.Row layout="stacked">
						<TextField
							name="email"
							type="email"
							required
							defaultValue={next.value}
							// oxlint-disable-next-line jsx-a11y/no-autofocus -- The page exists to take this address.
							autoFocus
							autoComplete="email"
							mix={[splitField()]}
						>
							<TextField.Label>{next.label}</TextField.Label>
							<TextField.Description data-caption="">{next.hint}</TextField.Description>
							<TextField.Error>{next.error}</TextField.Error>
						</TextField>
					</SettingsSection.Row>
					<SettingsSection.Footer>
						<SettingsSection.Save>{submit}</SettingsSection.Save>
						<LinkButton
							href={routes.account.profile.href()}
							color="neutral"
							variant="ghost"
							size="sm"
						>
							{cancel}
						</LinkButton>
					</SettingsSection.Footer>
				</SettingsSection.Form>
			</SettingsSection>
		);
	};
}

/** The id of the form that goes back to the address, which a button in the other form sends. */
const RESTART_FORM_ID = "prove-address-restart";

/** The field for the code, saying where it went. */
function CodeForm(
	handle: Handle<{ action: string; state: Extract<ProveAddressView.State, { kind: "code" }> }>,
) {
	return () => {
		let { action, state } = handle.props;
		let { label, hint, digits, error, submit, restart } = state;

		return (
			<SettingsSection save="explicit" aria-labelledby={PAGE_TITLE_ID}>
				<form id={RESTART_FORM_ID} method="post" action={action} data-rmx-document="" hidden>
					<input type="hidden" name="intent" value="restart" />
				</form>
				<SettingsSection.Form action={action} data-rmx-document="">
					<input type="hidden" name="intent" value="verify" />
					<SettingsSection.Row layout="stacked">
						<SettingsSection.Label id="prove-address-code-label">{label}</SettingsSection.Label>
						<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
							{hint}
						</SettingsSection.Help>
						<SettingsSection.Control mix={[mbs(2)]}>
							<CodeField id="prove-address-code" digits={digits} error={error} focusOnLoad />
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Footer>
						<SettingsSection.Save>{submit}</SettingsSection.Save>
						<Button type="submit" form={RESTART_FORM_ID} color="neutral" variant="ghost" size="sm">
							{restart}
						</Button>
					</SettingsSection.Footer>
				</SettingsSection.Form>
			</SettingsSection>
		);
	};
}

/** Renders the step the change is in. */
export default function ProveAddressView(handle: Handle<ProveAddressView.Props>) {
	return () => {
		let { action, state } = handle.props;

		if (state.kind === "address") return <AddressForm action={action} state={state} />;
		if (state.kind === "code") return <CodeForm action={action} state={state} />;

		return (
			<Empty color="success" role="status">
				<Empty.Icon>
					<CheckIcon size={20} />
				</Empty.Icon>
				<Empty.Title mix={[raw({ overflowWrap: "anywhere" })]}>{state.title}</Empty.Title>
				<Empty.Description>{state.description}</Empty.Description>
				<Empty.Action>
					<LinkButton href={routes.account.profile.href()} color="neutral" variant="surface">
						{state.action}
					</LinkButton>
				</Empty.Action>
			</Empty>
		);
	};
}
