/**
 * The page that asks a person whether an AI tool may use one of their apps: which tool and where it
 * is from, which app, as which account, and what it could do there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";
import { is, m, minIs, mis } from "@sdxc/u/size";
import { balance, text, weight } from "@sdxc/u/typography";
import { Alert, Avatar, Button, Card, Checkbox, Description, Form, Link, Text } from "@sdxc/ui";
import { css } from "remix/component";

import FallbackImage from "~/resources/components/fallback-image";
import { FlowCard } from "~/resources/components/flow-card";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";

/** Id of the sentence under the checkbox. */
const CHANGE_HELP_ID = "agent-change-help";

namespace AgentRequestView {
	export interface Props {
		/** The app the tool wants to use. */
		app: { name: string; logoUrl: string | null };
		/** Who is signed in to this browser. */
		account: { name: string; email: string; picture: string; letter: string };
		/** Where the answer posts. */
		action: string;
		/** Ties the answer to this page. */
		requestId: string;
		/** Signs in as someone else and asks them. */
		otherAccountHref: string;
		title: string;
		/** Who the tool is, with the host that vouches for it. */
		description: string;
		/** Whether the tool asked to make changes, which the person may allow or not. */
		wantsChange: boolean;
		/** Said when the answer goes to a program on this computer. */
		warning: string | null;
		/** Says which site the answer goes to, or `null` when it stays on this computer. */
		returnsTo: string | null;
		labels: {
			signedInAs: string;
			view: string;
			change: string;
			changeHelp: string;
			allow: string;
			deny: string;
			otherAccount: string;
			later: string;
		};
	}
}

/** Renders the account, what is asked and the two answers in a card, with the ways around it. */
export default function AgentRequestView(handle: Handle<AgentRequestView.Props>) {
	return () => {
		let { app, account, action, requestId, otherAccountHref, title, description } = handle.props;
		let { wantsChange, warning, returnsTo, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<FlowCard>
					<Card.Content>
						<Form method="post" action={action} data-rmx-document="">
							<input type="hidden" name="request" value={requestId} />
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

								<Text mix={[m(0), text("sm")]}>{labels.view}</Text>

								{wantsChange && (
									<div mix={[flex(), flexCol(), gap(1)]}>
										<Checkbox
											name="change"
											value="true"
											color="brand"
											aria-describedby={CHANGE_HELP_ID}
										>
											<span mix={[text("sm")]}>{labels.change}</span>
										</Checkbox>
										<Description id={CHANGE_HELP_ID} mix={[mis(7)]}>
											{labels.changeHelp}
										</Description>
									</div>
								)}

								{warning && (
									<Alert color="warning">
										<Alert.Content>
											<Alert.Description>{warning}</Alert.Description>
										</Alert.Content>
									</Alert>
								)}

								<div mix={[flex(), flexCol(), gap(2)]}>
									<Button
										type="submit"
										name="intent"
										value="allow"
										color="brand"
										mix={[is("100%")]}
									>
										{labels.allow}
									</Button>
									<Button
										type="submit"
										name="intent"
										value="deny"
										color="neutral"
										variant="surface"
										mix={[is("100%")]}
									>
										{labels.deny}
									</Button>
								</div>
							</div>
						</Form>
					</Card.Content>
				</FlowCard>

				<FlowFooter>
					<Link href={otherAccountHref} color="neutral" data-rmx-document="">
						{labels.otherAccount}
					</Link>
					<Text mix={[m(0), text("sm"), fg("neutral.muted"), balance()]}>
						{returnsTo && `${returnsTo} `}
						{labels.later}
					</Text>
				</FlowFooter>
			</FlowLayout>
		);
	};
}
