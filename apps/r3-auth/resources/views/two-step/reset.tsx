/**
 * Resetting a lost authenticator app: the offer to email a code, the field for it, or the day
 * the reset opens, whichever it is at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Card, Link, LinkButton } from "@sdxc/ui";

import { FlowCard } from "~/resources/components/flow-card";
import { MailedCodeForm } from "~/resources/components/mailed-code-form";
import StepList, { Step } from "~/resources/components/step-list";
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
		/** What has happened and what is left while a reset waits for its day. */
		waiting: { confirmed: string; wait: string; stop: string; again: string; choose: string };
		labels: {
			send: string;
			resend: string;
			code: string;
			digits: string[];
			submit: string;
			back: string;
		};
	}
}

/** Renders the part the reset is at, with the way back to the code. */
export default function TwoStepResetView(handle: Handle<TwoStepResetView.Props>) {
	return () => {
		let { app, title, description, step, error, waiting, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				{step !== "waiting" && (
					<MailedCodeForm
						action={routes.twoStepReset.action.href()}
						sent={step === "code"}
						error={error}
						labels={labels}
					/>
				)}

				{step === "waiting" ? (
					<FlowCard>
						<Card.Content mix={[flex(), flexCol(), gap(6)]}>
							<StepList>
								<Step number={1} title={waiting.confirmed} done />
								<Step number={2} title={waiting.wait}>
									<span mix={[fg("neutral.muted")]}>{waiting.stop}</span>
								</Step>
								<Step number={3} title={waiting.again}>
									<span mix={[fg("neutral.muted")]}>{waiting.choose}</span>
								</Step>
							</StepList>
							<LinkButton
								href={routes.twoStep.index.href()}
								color="neutral"
								variant="surface"
								mix={[is("100%")]}
							>
								{labels.back}
							</LinkButton>
						</Card.Content>
					</FlowCard>
				) : (
					<FlowFooter>
						<Link href={routes.twoStep.index.href()} color="neutral">
							{labels.back}
						</Link>
					</FlowFooter>
				)}
			</FlowLayout>
		);
	};
}
