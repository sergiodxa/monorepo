/**
 * The page shown after a sign-in by code or GitHub to a person with no passkey: an offer to
 * add one on this device or create a password, with "Not now" under them. Every answer
 * continues the sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is, m } from "@sdxc/u/size";
import { balance, text } from "@sdxc/u/typography";
import { Alert, Button, Form, LinkButton, Text } from "@sdxc/ui";

import PasskeyEnrol from "~/resources/components/passkey-enrol";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";

namespace PasskeyOfferView {
	export interface Props {
		/** The app waiting for this sign-in, which both answers continue to. */
		app: { name: string; logoUrl: string | null };
		/** Where both answers post. */
		action: string;
		title: string;
		description: string;
		/** Why the previous attempt to add one failed, already translated, or `null`. */
		error: string | null;
		/** Says which site comes next, or `null` when it is this one. */
		returnsTo: string | null;
		/** Where a person creates a password instead, or `null` when they cannot. */
		passwordHref: string | null;
		/** Enrolment options issued with this render's challenge, as JSON. */
		enrolOptions: string;
		labels: {
			enrol: string;
			password: string;
			unsupported: string;
			failed: string;
			skip: string;
		};
	}
}

/** Renders the passkey offer, its add button and the way past it. */
export default function PasskeyOfferView(handle: Handle<PasskeyOfferView.Props>) {
	return () => {
		let { app, action, title, description, error, returnsTo, enrolOptions, labels } = handle.props;
		let { passwordHref } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				{error && (
					<Alert color="danger" role="alert">
						<Alert.Content>
							<Alert.Description>{error}</Alert.Description>
						</Alert.Content>
					</Alert>
				)}

				<div mix={[flex(), flexCol(), gap(2)]}>
					<PasskeyEnrol
						action={action}
						options={enrolOptions}
						label={labels.enrol}
						unsupported={labels.unsupported}
						failed={labels.failed}
						fill
					/>
					{passwordHref && (
						<LinkButton href={passwordHref} color="neutral" variant="surface" mix={[is("100%")]}>
							{labels.password}
						</LinkButton>
					)}
					<Form method="post" action={action} data-rmx-document="">
						<input type="hidden" name="intent" value="skip" />
						<Button type="submit" color="neutral" variant="ghost" mix={[is("100%")]}>
							{labels.skip}
						</Button>
					</Form>
				</div>

				{returnsTo && (
					<FlowFooter>
						<Text mix={[m(0), text("sm"), fg("neutral.muted"), balance()]}>{returnsTo}</Text>
					</FlowFooter>
				)}
			</FlowLayout>
		);
	};
}
