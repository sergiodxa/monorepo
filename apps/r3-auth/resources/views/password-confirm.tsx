/**
 * Confirming the account's email before adding a password to it, for a person another provider
 * signed in. It mails a code and asks for it, with the way back to the offer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Link } from "@sdxc/ui";

import { MailedCodeForm } from "~/resources/components/mailed-code-form";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace PasswordConfirmView {
	export interface Props {
		/** The app waiting for this sign-in. */
		app: { name: string; logoUrl: string | null };
		title: string;
		description: string;
		/** Whether a code is on its way. */
		sent: boolean;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		labels: MailedCodeForm.Props["labels"] & { back: string };
	}
}

/** Renders the button that mails the code, or the field for it. */
export default function PasswordConfirmView(handle: Handle<PasswordConfirmView.Props>) {
	return () => {
		let { app, title, description, sent, error, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<MailedCodeForm
					action={routes.passwordConfirm.action.href()}
					sent={sent}
					error={error}
					labels={labels}
				/>
				<FlowFooter>
					<Link href={routes.passkeyOffer.index.href()} color="neutral">
						{labels.back}
					</Link>
				</FlowFooter>
			</FlowLayout>
		);
	};
}
