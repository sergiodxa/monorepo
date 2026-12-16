/**
 * The page a verification link lands on while its token is still unspent: a heading, one
 * sentence, and the button whose submission actually confirms the address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { is } from "@sdxc/u/size";
import { Button, Form } from "@sdxc/ui";

import FlowLayout from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace VerifyEmailConfirmView {
	export interface Props {
		/** Heading naming what the button will do. */
		title: string;
		/** The sentence under it. */
		description: string;
		/** The token this form spends, carried hidden. */
		token: string;
		/** Submit label. */
		submit: string;
	}
}

/** Renders the confirmation a live verification token is answered with. */
export default function VerifyEmailConfirmView(handle: Handle<VerifyEmailConfirmView.Props>) {
	return () => {
		let { title, description, token, submit } = handle.props;

		return (
			<FlowLayout title={title} description={description}>
				<Form method="post" action={routes.verifyEmail.action.href()}>
					<input type="hidden" name="token" value={token} />

					<Button type="submit" color="brand" mix={[is("100%")]}>
						{submit}
					</Button>
				</Form>
			</FlowLayout>
		);
	};
}
