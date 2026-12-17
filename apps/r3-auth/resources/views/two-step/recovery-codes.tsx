/**
 * The recovery codes a setup issued in the middle of a sign-in, and the button that says they
 * are saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Card, Form } from "@sdxc/ui";

import type { RecoveryCodeList as CodeListTypes } from "~/resources/components/recovery-code-list";

import { FlowCard } from "~/resources/components/flow-card";
import RecoveryCodeList from "~/resources/components/recovery-code-list";
import FlowLayout from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace RecoveryCodesView {
	export interface Props {
		/** The app waiting for this sign-in. */
		app: { name: string; logoUrl: string | null };
		title: string;
		description: string;
		codes: string[];
		labels: CodeListTypes.Labels & { submit: string };
	}
}

/** Renders the codes with one way on. */
export default function RecoveryCodesView(handle: Handle<RecoveryCodesView.Props>) {
	return () => {
		let { app, title, description, codes, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<FlowCard>
					<Card.Content mix={[flex(), flexCol(), gap(5)]}>
						<RecoveryCodeList codes={codes} labels={labels} />
						<Form method="post" action={routes.twoStepCodes.action.href()} data-rmx-document="">
							<Button type="submit" color="brand" mix={[is("100%")]}>
								{labels.submit}
							</Button>
						</Form>
					</Card.Content>
				</FlowCard>
			</FlowLayout>
		);
	};
}
