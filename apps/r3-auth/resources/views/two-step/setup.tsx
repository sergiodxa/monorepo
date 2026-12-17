/**
 * Setting two-step sign-in up in the middle of a sign-in, for an app that requires it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Card } from "@sdxc/ui";

import type { TwoStepSetup } from "~/app/services/two-step";
import type { TwoStepSetupForm as SetupForm } from "~/resources/components/two-step-setup-form";

import { FlowCard } from "~/resources/components/flow-card";
import OtherAccount from "~/resources/components/other-account";
import TwoStepSetupForm from "~/resources/components/two-step-setup-form";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace TwoStepSetupView {
	export interface Props {
		/** The app waiting for this sign-in. */
		app: { name: string; logoUrl: string | null };
		title: string;
		/** Says which app asks for this. */
		description: string;
		setup: TwoStepSetup;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		labels: SetupForm.Labels & { otherAccount: string };
	}
}

/** Renders the setup in the sign-in's column. */
export default function TwoStepSetupView(handle: Handle<TwoStepSetupView.Props>) {
	return () => {
		let { app, title, description, setup, error, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<FlowCard>
					<Card.Content>
						<TwoStepSetupForm
							action={routes.twoStepSetup.action.href()}
							setup={setup}
							error={error}
							labels={labels}
						/>
					</Card.Content>
				</FlowCard>
				<FlowFooter>
					<OtherAccount>{labels.otherAccount}</OtherAccount>
				</FlowFooter>
			</FlowLayout>
		);
	};
}
