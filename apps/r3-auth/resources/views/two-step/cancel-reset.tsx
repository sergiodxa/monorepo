/**
 * The button that stops a two-step reset, behind the link its emails carry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { is } from "@sdxc/u/size";
import { Button, Form } from "@sdxc/ui";

import FlowLayout from "~/resources/layouts/flow";
import routes from "~/routes/web";

/** The two parts of a cancel link, posted back by the button. */
export interface ResetCancel {
	reset: string;
	token: string;
}

namespace CancelResetView {
	export interface Props {
		title: string;
		description: string;
		link: ResetCancel;
		submit: string;
	}
}

/** Renders the question and its one answer. */
export default function CancelResetView(handle: Handle<CancelResetView.Props>) {
	return () => {
		let { title, description, link, submit } = handle.props;

		return (
			<FlowLayout title={title} description={description}>
				<Form method="post" action={routes.twoStepResetCancel.action.href()}>
					<input type="hidden" name="reset" value={link.reset} />
					<input type="hidden" name="token" value={link.token} />
					<Button type="submit" color="brand" mix={[is("100%")]}>
						{submit}
					</Button>
				</Form>
			</FlowLayout>
		);
	};
}
