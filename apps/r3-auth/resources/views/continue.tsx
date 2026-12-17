/**
 * The page that asks someone already signed in whether to go on to an app they have not opened
 * before: which app, as which account, and the way to use another one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";
import { is, m, minIs } from "@sdxc/u/size";
import { balance, text, weight } from "@sdxc/u/typography";
import { Avatar, Button, Card, Form, Link, Text } from "@sdxc/ui";
import { css } from "remix/component";

import { CONTINUE_APP_FIELD } from "~/app/http/validators/continue-to";
import FallbackImage from "~/resources/components/fallback-image";
import { FlowCard } from "~/resources/components/flow-card";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";

namespace ContinueView {
	export interface Props {
		/** The app that asked. */
		app: { id: string; name: string; logoUrl: string | null };
		/** Who is signed in to this browser. */
		account: { name: string; email: string; picture: string; letter: string };
		/** Where the answer posts. */
		action: string;
		/** Signs in as someone else and goes on to the same app. */
		otherAccountHref: string;
		title: string;
		description: string | null;
		/** Says which site comes next, or `null` when it has no host to name. */
		returnsTo: string | null;
		labels: { signedInAs: string; submit: string; otherAccount: string };
	}
}

/** Renders the account in a card, the button that goes on, and the ways around it. */
export default function ContinueView(handle: Handle<ContinueView.Props>) {
	return () => {
		let { app, account, action, otherAccountHref, title, description, returnsTo, labels } =
			handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<FlowCard>
					<Card.Content>
						<Form method="post" action={action} data-rmx-document="">
							<input type="hidden" name={CONTINUE_APP_FIELD} value={app.id} />
							<div mix={[flex(), flexCol(), gap(5)]}>
								<div mix={[flex(), items("center"), gap(3)]}>
									<Avatar size="lg">
										<FallbackImage src={account.picture} />
										<Avatar.Fallback aria-hidden="true">{account.letter}</Avatar.Fallback>
									</Avatar>
									<div mix={[flex(), flexCol(), minIs(0), css({ overflowWrap: "anywhere" })]}>
										<Text mix={[m(0), text("xs"), fg("neutral.muted")]}>{labels.signedInAs}</Text>
										<Text mix={[m(0), weight("medium")]}>{account.name}</Text>
										<Text mix={[m(0), text("sm"), fg("neutral.muted")]}>{account.email}</Text>
									</div>
								</div>
								<Button type="submit" color="brand" mix={[is("100%")]}>
									{labels.submit}
								</Button>
							</div>
						</Form>
					</Card.Content>
				</FlowCard>

				<FlowFooter>
					<Link href={otherAccountHref} color="neutral" data-rmx-document="">
						{labels.otherAccount}
					</Link>
					{returnsTo && (
						<Text mix={[m(0), text("sm"), fg("neutral.muted"), balance()]}>{returnsTo}</Text>
					)}
				</FlowFooter>
			</FlowLayout>
		);
	};
}
