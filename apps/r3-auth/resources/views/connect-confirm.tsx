/**
 * Proving the address another provider gave before its account signs in. It asks for the code
 * already on its way, or offers to send one, with the way back to every other way in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { m } from "@sdxc/u/size";
import { balance } from "@sdxc/u/typography";
import { Link, Text } from "@sdxc/ui";

import { MailedCodeForm } from "~/resources/components/mailed-code-form";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace ConnectConfirmView {
	export interface Props {
		/** The app waiting for this sign-in. */
		app: { name: string; logoUrl: string | null };
		title: string;
		description: string;
		/** Whether a code that works is on its way. */
		sent: boolean;
		/** Why the last code was refused, or `null`. */
		error: string | null;
		labels: MailedCodeForm.Props["labels"] & {
			/** What to do when the message does not arrive. */
			help: string;
		};
		back: { label: string; href: string };
	}
}

/** Renders the field for the code, or the button that mails one. */
export default function ConnectConfirmView(handle: Handle<ConnectConfirmView.Props>) {
	return () => {
		let { app, title, description, sent, error, labels, back } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<MailedCodeForm
					action={routes.connectConfirm.action.href()}
					sent={sent}
					error={error}
					labels={labels}
				/>
				<FlowFooter>
					{sent && <Text mix={[m(0), fg("neutral.muted"), balance()]}>{labels.help}</Text>}
					<Link href={back.href} color="neutral">
						{back.label}
					</Link>
				</FlowFooter>
			</FlowLayout>
		);
	};
}
