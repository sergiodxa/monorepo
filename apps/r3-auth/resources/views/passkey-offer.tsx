/**
 * The page shown after a sign-in by code or GitHub to a person with no passkey: one card
 * offering to add one on this device, with "Not now" beside it. Either answer continues
 * to the app that asked for the sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap, items, justify } from "@sdxc/u/layout";
import { is, maxIs, minBs, p } from "@sdxc/u/size";
import { text, textAlign } from "@sdxc/u/typography";
import { Button, Card, Text } from "@sdxc/ui";

import PasskeyEnrol from "~/resources/components/passkey-enrol";

namespace PasskeyOfferView {
	export interface Props {
		/** Where both answers post. */
		action: string;
		title: string;
		description: string;
		/** Why the previous attempt to add one failed, already translated, or `null`. */
		error: string | null;
		/** Enrolment options issued with this render's challenge, as JSON. */
		enrolOptions: string;
		labels: {
			enrol: string;
			unsupported: string;
			failed: string;
			skip: string;
		};
	}
}

/** Renders the passkey offer, its add button and the way past it. */
export default function PasskeyOfferView(handle: Handle<PasskeyOfferView.Props>) {
	return () => {
		let { action, title, description, error, enrolOptions, labels } = handle.props;

		return (
			<main mix={[flex(), flexCol(), items("center"), justify("center"), minBs("100dvh"), p(6)]}>
				<Card mix={[is("100%"), maxIs("26rem")]}>
					<Card.Header mix={[textAlign("center")]}>
						<Card.Title>{title}</Card.Title>
						<Card.Description>{description}</Card.Description>
					</Card.Header>

					<Card.Content mix={[flex(), flexCol(), gap(3), items("center")]}>
						{error && (
							<Text role="alert" mix={[text("sm"), fg("danger.emphasis")]}>
								{error}
							</Text>
						)}
						<PasskeyEnrol
							action={action}
							options={enrolOptions}
							label={labels.enrol}
							unsupported={labels.unsupported}
							failed={labels.failed}
						/>
						<form method="post" action={action}>
							<input type="hidden" name="intent" value="skip" />
							<Button type="submit" variant="ghost">
								{labels.skip}
							</Button>
						</form>
					</Card.Content>
				</Card>
			</main>
		);
	};
}
