/**
 * The page that asks a person whether an AI tool may use one of their apps: which tool and where it
 * is from, which app, as which account, and what it could do there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CheckIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flex, flexCol, gap, items, shrink } from "@sdxc/u/layout";
import { is, m, mbs, minIs, mis, p } from "@sdxc/u/size";
import { balance, text, weight } from "@sdxc/u/typography";
import { Alert, Avatar, Button, Card, Checkbox, Description, Form, Link, Text } from "@sdxc/ui";
import { css } from "remix/component";

import type { AgentScope } from "~/app/services/agent-scopes";

import FallbackImage from "~/resources/components/fallback-image";
import { FlowCard } from "~/resources/components/flow-card";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";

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
		/** What it asked for. One that makes changes is left for the person to tick. */
		scopes: AgentScope[];
		/** Said when the answer goes to a program on this computer. */
		warning: string | null;
		/** Says which site the answer goes to, or `null` when it stays on this computer. */
		returnsTo: string | null;
		labels: {
			signedInAs: string;
			/** Introduces what comes with allowing it. */
			given: string;
			/** Introduces what the person may tick, after something given or on its own. */
			alsoChoose: string;
			choose: string;
			allow: string;
			deny: string;
			otherAccount: string;
			later: string;
		};
	}
}

/** A permission in the app's own words. */
function ScopeWords(handle: Handle<{ scope: AgentScope }>) {
	return () => {
		let { label, description } = handle.props.scope;

		return (
			<div mix={[flex(), flexCol(), gap(1), minIs(0), css({ overflowWrap: "anywhere" })]}>
				<Text mix={[m(0), text("sm"), fg("neutral.emphasis")]}>{label}</Text>
				{description && <Text mix={[m(0), text("sm"), fg("neutral.muted")]}>{description}</Text>}
			</div>
		);
	};
}

/** A permission to make changes, unticked to begin with. */
function ScopeChoice(handle: Handle<{ scope: AgentScope }>) {
	return () => {
		let { name, label, description } = handle.props.scope;
		let helpId = `scope-${name}-help`;

		return (
			<div mix={[flex(), flexCol(), gap(1), css({ overflowWrap: "anywhere" })]}>
				<Checkbox
					name="scope"
					value={name}
					color="brand"
					aria-describedby={description ? helpId : undefined}
				>
					<span mix={[text("sm")]}>{label}</span>
				</Checkbox>
				{description && (
					<Description id={helpId} mix={[mis(7)]}>
						{description}
					</Description>
				)}
			</div>
		);
	};
}

/** Renders the account, what is asked and the two answers in a card, with the ways around it. */
export default function AgentRequestView(handle: Handle<AgentRequestView.Props>) {
	return () => {
		let { app, account, action, requestId, otherAccountHref, title, description } = handle.props;
		let { scopes, warning, returnsTo, labels } = handle.props;

		let given = scopes.filter((scope) => !scope.makesChanges);
		let choices = scopes.filter((scope) => scope.makesChanges);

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

								<div mix={[flex(), flexCol(), gap(3)]}>
									{given.length > 0 && (
										<>
											<Text mix={[m(0), text("sm"), fg("neutral.muted")]}>{labels.given}</Text>
											<ul mix={[flex(), flexCol(), gap(3), m(0), p(0), raw({ listStyle: "none" })]}>
												{given.map((scope) => (
													<li key={scope.name} mix={[flex(), items("start"), gap(3)]}>
														<CheckIcon size={16} aria-hidden="true" mix={[mbs(0.5), shrink(0)]} />
														<ScopeWords scope={scope} />
													</li>
												))}
											</ul>
										</>
									)}
									{choices.length > 0 && (
										<Text mix={[m(0), text("sm"), fg("neutral.muted")]}>
											{given.length > 0 ? labels.alsoChoose : labels.choose}
										</Text>
									)}
									{choices.map((scope) => (
										<ScopeChoice key={scope.name} scope={scope} />
									))}
								</div>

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
