/**
 * Setting two-step sign-in up, on a page of its own: in the middle of a sign-in for an app that
 * requires it, or from the account. Both show the same steps, so a person learns them once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";
import type { Handle, RemixNode } from "remix/component";

import { Card } from "@sdxc/ui";

import type { TwoStepSetup } from "~/app/services/two-step";
import type { TwoStepSetupForm as SetupForm } from "~/resources/components/two-step-setup-form";

import { FlowCard } from "~/resources/components/flow-card";
import TwoStepSetupForm from "~/resources/components/two-step-setup-form";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";

namespace TwoStepSetupView {
	export interface Props {
		/** The app waiting for this sign-in, or `undefined` when the person came from their account. */
		app?: { name: string; logoUrl: string | null };
		title: string;
		/** Says which app asks for this, or which apps work. */
		description: string;
		setup: TwoStepSetup;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		/** Where the code is posted. */
		action: Form.Props["action"];
		labels: SetupForm.Labels;
		/** The way out, under the card. */
		children: RemixNode;
	}
}

/** Renders the setup in a sign-in's column. */
export default function TwoStepSetupView(handle: Handle<TwoStepSetupView.Props>) {
	return () => {
		let { app, title, description, setup, error, action, labels, children } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<FlowCard>
					<Card.Content>
						<TwoStepSetupForm action={action} setup={setup} error={error} labels={labels} />
					</Card.Content>
				</FlowCard>
				<FlowFooter>{children}</FlowFooter>
			</FlowLayout>
		);
	};
}
