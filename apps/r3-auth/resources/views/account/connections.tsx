/**
 * The services a person can sign in with, one row each with the button that connects an
 * account, and under it every account already connected with the button that disconnects it.
 * Each service keeps its place whatever is connected, however many there are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, raw } from "@sdxc/u/general";
import { hstack, shrink, vstack } from "@sdxc/u/layout";
import { m, minIs, p, pb, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";
import { Alert, Button, Confirm, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { PageNotice } from "~/resources/components/page-notice";
import { ProviderMark } from "~/resources/components/provider-mark";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

namespace ConnectionsView {
	/** One connected account, its dates already composed into a sentence. */
	export interface Connection {
		id: string;
		/** The account's name at the service, as the row's title. */
		name: string;
		details: string;
		/** The disconnection's confirmation, naming this account. */
		disconnectDescription: string;
	}

	/** One service and the accounts connected at it. */
	export interface Provider {
		id: string;
		name: string;
		/** Whether, or how much, is connected. */
		help: string;
		/** The button that connects an account, or one more. */
		connect: string;
		connections: Connection[];
	}

	export interface Props {
		/** How connecting an account just ended, or `null`. */
		notice: { color: "success" | "danger"; message: string } | null;
		labels: {
			disconnect: { action: string; title: string; submit: string };
			cancel: string;
		};
		providers: Provider[];
	}
}

/** A card wide enough to show a row's button beside its text, where accounts indent under it. */
const WIDE_CARD = "@container ui-settings-card (min-width: 32rem)";

/** A service with the button that leads there to connect an account, over those it has. */
function ProviderRow(
	handle: Handle<{
		provider: ConnectionsView.Provider;
		labels: ConnectionsView.Props["labels"];
	}>,
) {
	return () => {
		let { provider, labels } = handle.props;

		return (
			<div role="listitem">
				<SettingsSection.Row layout="inline-switch">
					<SettingsSection.Media>
						<Logo>
							<Logo.Fallback>
								<ProviderMark provider={provider.id} size={18} />
							</Logo.Fallback>
						</Logo>
					</SettingsSection.Media>
					<SettingsSection.Label>{provider.name}</SettingsSection.Label>
					<SettingsSection.Help>{provider.help}</SettingsSection.Help>
					<SettingsSection.Control>
						<form
							method="post"
							action={routes.account.connections.action.href()}
							data-rmx-document=""
						>
							<input type="hidden" name="intent" value="connect" />
							<input type="hidden" name="provider" value={provider.id} />
							<Button
								type="submit"
								color="neutral"
								variant="surface"
								size="sm"
								aria-label={`${provider.connect}: ${provider.name}`}
							>
								{provider.connect}
							</Button>
						</form>
					</SettingsSection.Control>
				</SettingsSection.Row>
				{provider.connections.length > 0 && (
					<ul
						aria-label={provider.name}
						mix={[
							vstack({ gap: 0, align: "stretch" }),
							listStyle("none"),
							m(0, 4, 4, 4),
							p(0),
							rounded("md"),
							bg("color-mix(in srgb, currentColor 5%, transparent)"),
							when("& > li + li", raw({ borderBlockStart: "1px solid var(--ui-neutral-border)" })),
							when(WIDE_CARD, raw({ marginInlineStart: "4.25rem" })),
						]}
					>
						{provider.connections.map((connection) => (
							<ConnectionItem key={connection.id} connection={connection} labels={labels} />
						))}
					</ul>
				)}
			</div>
		);
	};
}

/** One connected account and the control that disconnects it. */
function ConnectionItem(
	handle: Handle<{
		connection: ConnectionsView.Connection;
		labels: ConnectionsView.Props["labels"];
	}>,
) {
	return () => {
		let { connection, labels } = handle.props;
		let dialogId = `disconnect-${connection.id}`;

		return (
			<li mix={[hstack({ gap: 3, align: "center", justify: "between" }), pb(2), pi(3)]}>
				<div mix={[minIs(0)]}>
					<div mix={[text("sm"), weight("medium"), raw({ overflowWrap: "anywhere" })]}>
						{connection.name}
					</div>
					<div mix={[text("xs"), fg("neutral.muted")]}>{connection.details}</div>
				</div>
				<div mix={[shrink(0)]}>
					<Button
						commandfor={dialogId}
						command="show-modal"
						color="neutral"
						variant="ghost"
						size="sm"
						aria-label={`${labels.disconnect.action}: ${connection.name}`}
					>
						{labels.disconnect.action}
					</Button>
					<Confirm id={dialogId} color="danger">
						<Confirm.Form action={routes.account.connections.action.href()}>
							<input type="hidden" name="intent" value="disconnect" />
							<input type="hidden" name="connectionId" value={connection.id} />
							<Confirm.Header>
								<Confirm.Title>{labels.disconnect.title}</Confirm.Title>
								<Confirm.Description>{connection.disconnectDescription}</Confirm.Description>
							</Confirm.Header>
							<Confirm.Footer>
								<Confirm.Cancel>{labels.cancel}</Confirm.Cancel>
								<Confirm.Action>{labels.disconnect.submit}</Confirm.Action>
							</Confirm.Footer>
						</Confirm.Form>
					</Confirm>
				</div>
			</li>
		);
	};
}

/** Renders how connecting went, then every service with what is connected at it. */
export default function ConnectionsView(handle: Handle<ConnectionsView.Props>) {
	return () => {
		let { notice, labels, providers } = handle.props;

		return (
			<>
				{notice && (
					<PageNotice color={notice.color} role={notice.color === "danger" ? "alert" : "status"}>
						<Alert.Content>
							<Alert.Description>{notice.message}</Alert.Description>
						</Alert.Content>
					</PageNotice>
				)}

				<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
					<SettingsSection.Card role="list">
						{providers.map((provider) => (
							<ProviderRow key={provider.id} provider={provider} labels={labels} />
						))}
					</SettingsSection.Card>
				</SettingsSection>
			</>
		);
	};
}
