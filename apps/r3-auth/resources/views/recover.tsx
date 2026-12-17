/**
 * Getting back into an account with its backup address: the form for it, the field for the code
 * sent to it, or what is left to do while the recovery waits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Card, Form, Link, LinkButton, TextField } from "@sdxc/ui";

import type { BotCheck as BotCheckTypes } from "~/resources/components/bot-check";

import { BotCheck } from "~/resources/components/bot-check";
import CodeField from "~/resources/components/code-field";
import { FlowCard } from "~/resources/components/flow-card";
import StepList, { Step } from "~/resources/components/step-list";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

export namespace RecoverView {
	/** What the page shows. */
	export type State =
		| {
				kind: "address";
				label: string;
				placeholder: string;
				value: string;
				error: string | null;
				/** The check for bots, or `null` while it is off. */
				botCheck: BotCheckTypes.Props | null;
				submit: string;
		  }
		| {
				kind: "code";
				label: string;
				digits: string[];
				error: string | null;
				submit: string;
				/** The button that goes back to the address. */
				restart: string;
		  }
		| {
				kind: "waiting";
				confirmed: string;
				wait: string;
				stop: string;
				again: string;
				confirm: string;
		  };

	export interface Props {
		title: string;
		description: string;
		back: { label: string; href: string };
		state: State;
	}
}

/** The form for the backup address. */
function AddressForm(handle: Handle<{ state: Extract<RecoverView.State, { kind: "address" }> }>) {
	return () => {
		let { label, placeholder, value, error, botCheck, submit } = handle.props.state;

		return (
			<Form
				method="post"
				action={routes.recover.action.href()}
				issues={error ? [{ message: error, path: ["email"] }] : []}
				data-rmx-document=""
				mix={[flex(), flexCol(), gap(4)]}
			>
				<input type="hidden" name="intent" value="send" />
				<TextField
					type="email"
					name="email"
					required
					defaultValue={value}
					placeholder={placeholder}
					autoComplete="email"
				>
					<TextField.Label>{label}</TextField.Label>
				</TextField>
				{botCheck && <BotCheck {...botCheck} />}
				<Button type="submit" color="brand" mix={[is("100%")]}>
					{submit}
				</Button>
			</Form>
		);
	};
}

/** The field for the code, with the way back to the address. */
function CodeForm(handle: Handle<{ state: Extract<RecoverView.State, { kind: "code" }> }>) {
	return () => {
		let { label, digits, error, submit, restart } = handle.props.state;
		let action = routes.recover.action.href();

		return (
			<>
				<Form method="post" action={action} data-rmx-document="" mix={[flex(), flexCol(), gap(4)]}>
					<input type="hidden" name="intent" value="verify" />
					<CodeField id="recover-code" label={label} digits={digits} error={error} focusOnLoad />
					<Button type="submit" color="brand" mix={[is("100%")]}>
						{submit}
					</Button>
				</Form>
				<Form method="post" action={action} data-rmx-document="">
					<input type="hidden" name="intent" value="restart" />
					<Button type="submit" color="neutral" variant="ghost" mix={[is("100%")]}>
						{restart}
					</Button>
				</Form>
			</>
		);
	};
}

/** What was done and what is left, with the way back to signing in. */
function Waiting(
	handle: Handle<{
		state: Extract<RecoverView.State, { kind: "waiting" }>;
		back: RecoverView.Props["back"];
	}>,
) {
	return () => {
		let { state, back } = handle.props;

		return (
			<>
				<StepList>
					<Step number={1} title={state.confirmed} done />
					<Step number={2} title={state.wait}>
						<span mix={[fg("neutral.muted")]}>{state.stop}</span>
					</Step>
					<Step number={3} title={state.again}>
						<span mix={[fg("neutral.muted")]}>{state.confirm}</span>
					</Step>
				</StepList>
				<LinkButton
					href={back.href}
					color="neutral"
					variant="surface"
					data-rmx-document=""
					mix={[is("100%")]}
				>
					{back.label}
				</LinkButton>
			</>
		);
	};
}

/** Renders the step the recovery is at. */
export default function RecoverView(handle: Handle<RecoverView.Props>) {
	return () => {
		let { title, description, back, state } = handle.props;

		return (
			<FlowLayout title={title} description={description}>
				<FlowCard>
					<Card.Content mix={[flex(), flexCol(), gap(state.kind === "waiting" ? 6 : 2)]}>
						{state.kind === "address" && <AddressForm state={state} />}
						{state.kind === "code" && <CodeForm state={state} />}
						{state.kind === "waiting" && <Waiting state={state} back={back} />}
					</Card.Content>
				</FlowCard>

				{state.kind !== "waiting" && (
					<FlowFooter>
						<Link href={back.href} color="neutral" data-rmx-document="">
							{back.label}
						</Link>
					</FlowFooter>
				)}
			</FlowLayout>
		);
	};
}
