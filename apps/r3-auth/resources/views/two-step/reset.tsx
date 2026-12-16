/**
 * Resetting a lost authenticator app: the offer to email a code, the field for it, or the day
 * the reset opens, whichever it is at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Card, Form, Link } from "@sdxc/ui";

import CodeField from "~/resources/components/code-field";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace TwoStepResetView {
	export interface Props {
		/** The app waiting for this sign-in. */
		app: { name: string; logoUrl: string | null };
		title: string;
		description: string;
		/** What the page asks for; `waiting` asks for nothing. */
		step: "start" | "code" | "waiting";
		/** Why the last code was refused, or `null`. */
		error: string | null;
		labels: { send: string; resend: string; code: string; submit: string; back: string };
	}
}

/** The button that mails a code, loud as the first step and quiet as a second try. */
function SendCode(handle: Handle<{ again?: boolean; children: string }>) {
	return () => {
		let { again = false, children } = handle.props;
		return (
			<Form method="post" action={routes.twoStepReset.action.href()} data-rmx-document="">
				<input type="hidden" name="intent" value="send" />
				<Button
					type="submit"
					color={again ? "neutral" : "brand"}
					variant={again ? "ghost" : "solid"}
					mix={[is("100%")]}
				>
					{children}
				</Button>
			</Form>
		);
	};
}

/** Renders the part the reset is at, with the way back to the code. */
export default function TwoStepResetView(handle: Handle<TwoStepResetView.Props>) {
	return () => {
		let { app, title, description, step, error, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				{step === "start" && <SendCode>{labels.send}</SendCode>}

				{step === "code" && (
					<Card>
						<Card.Content mix={[flex(), flexCol(), gap(2)]}>
							<Form
								method="post"
								action={routes.twoStepReset.action.href()}
								data-rmx-document=""
								mix={[flex(), flexCol(), gap(4)]}
							>
								<input type="hidden" name="intent" value="verify" />
								<CodeField id="reset-code" label={labels.code} error={error} focusOnLoad />
								<Button type="submit" color="brand" mix={[is("100%")]}>
									{labels.submit}
								</Button>
							</Form>
							<SendCode again>{labels.resend}</SendCode>
						</Card.Content>
					</Card>
				)}

				<FlowFooter>
					<Link href={routes.twoStep.index.href()} color="neutral">
						{labels.back}
					</Link>
				</FlowFooter>
			</FlowLayout>
		);
	};
}
