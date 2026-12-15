/**
 * The active-sessions page: the session this browser is signed in with in a section of its
 * own, then every other device holding a live refresh token, with a revoke control on each
 * and one for all the others at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { CircleQuestionMarkIcon, MonitorIcon, SmartphoneIcon, TabletIcon } from "@sdxc/icons";
import { Badge, Button, Confirm, HeadingScope, Logo } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import type { SessionRow } from "~/app/http/view-models/account-session";

import routes from "~/routes/web";

/** `id` of the dialog confirming that every other session is revoked. */
const REVOKE_ALL_DIALOG_ID = "revoke-all-sessions";

/** Prefix for each session's confirmation dialog id, completed with the session's public id. */
const REVOKE_DIALOG_ID_PREFIX = "revoke-session-";

/** Keeps the dot on the line it ends, so a wrapped list of facts starts each line with a fact. */
const FACT_SEPARATOR = "\u00a0· ";

/** The picture of each device class. */
const DEVICE_ICONS = {
	desktop: MonitorIcon,
	mobile: SmartphoneIcon,
	tablet: TabletIcon,
	unknown: CircleQuestionMarkIcon,
} satisfies Record<SessionRow["deviceType"], unknown>;

namespace SessionsView {
	/** Copy for one confirmation dialog. */
	export interface Confirmation {
		title: string;
		description: string;
		confirm: string;
		cancel: string;
	}

	/** One session with its sentences already composed for the reader. */
	export interface Row {
		/** The session's public id, the value the revoke form posts back. */
		id: string;
		deviceType: SessionRow["deviceType"];
		/** What the device is recognized by, such as "Safari on iOS". */
		name: string;
		/** The app, address and dates of the session, in reading order. */
		facts: string[];
		isStale: boolean;
		confirmation: Confirmation;
	}

	export interface Props {
		/** The session this request arrived on, or `null` when its row is already gone. */
		current: Row | null;
		/** Every other live session, most recently used first. */
		others: Row[];
		labels: {
			/** Heading over the current session. */
			current: string;
			/** Heading over the other ones. */
			others: string;
			/** What the page says when there is no session at all to list. */
			empty: string;
			/** What the second section says when this is the only session. */
			noOthers: { title: string; description: string };
			/** Badge on a session untouched for long enough to look abandoned. */
			stale: string;
			/** Accessible names of the device icons. */
			device: Record<SessionRow["deviceType"], string>;
			revoke: string;
			revokeAll: string;
		};
		/** Confirmation copy for revoking every other session. */
		revokeAll: Confirmation;
	}
}

/**
 * The confirmation dialog for one destructive submission. The confirming control submits a
 * real form, so accepting the dialog posts the intent straight to the server.
 */
function RevokeDialog(
	handle: Handle<{
		id: string;
		copy: SessionsView.Confirmation;
		intent: "revoke" | "revoke-all";
		sessionId?: string;
	}>,
) {
	return () => {
		let { id, copy, intent, sessionId } = handle.props;

		return (
			<Confirm id={id} color="danger">
				<Confirm.Form action={routes.account.sessions.action.href()}>
					<input type="hidden" name="intent" value={intent} />
					{sessionId && <input type="hidden" name="sessionId" value={sessionId} />}
					<Confirm.Header>
						<Confirm.Title>{copy.title}</Confirm.Title>
						<Confirm.Description>{copy.description}</Confirm.Description>
					</Confirm.Header>
					<Confirm.Footer>
						<Confirm.Cancel>{copy.cancel}</Confirm.Cancel>
						<Confirm.Action>{copy.confirm}</Confirm.Action>
					</Confirm.Footer>
				</Confirm.Form>
			</Confirm>
		);
	};
}

/** One session: its device, what is known about it, and the control that ends it. */
function SessionItem(
	handle: Handle<{ session: SessionsView.Row; labels: SessionsView.Props["labels"] }>,
) {
	return () => {
		let { session, labels } = handle.props;
		let DeviceIcon = DEVICE_ICONS[session.deviceType];
		let dialogId = `${REVOKE_DIALOG_ID_PREFIX}${session.id}`;

		return (
			<SettingsSection.Row layout="action" role="listitem">
				<SettingsSection.Media>
					<Logo>
						<Logo.Fallback>
							<DeviceIcon size={18} role="img" aria-label={labels.device[session.deviceType]} />
						</Logo.Fallback>
					</Logo>
				</SettingsSection.Media>
				<SettingsSection.Label>
					{session.name}{" "}
					{session.isStale && (
						<Badge color="neutral" variant="secondary">
							{labels.stale}
						</Badge>
					)}
				</SettingsSection.Label>
				<SettingsSection.Help>{session.facts.join(FACT_SEPARATOR)}</SettingsSection.Help>
				<SettingsSection.Control>
					<Button
						commandfor={dialogId}
						command="show-modal"
						color="neutral"
						variant="outline"
						size="sm"
					>
						{labels.revoke}
					</Button>
					<RevokeDialog
						id={dialogId}
						copy={session.confirmation}
						intent="revoke"
						sessionId={session.id}
					/>
				</SettingsSection.Control>
			</SettingsSection.Row>
		);
	};
}

/** Renders the signed-in subject's sessions with their per-session and bulk revoke controls. */
export default function SessionsView(handle: Handle<SessionsView.Props>) {
	return () => {
		let { current, others, labels, revokeAll } = handle.props;

		if (!current && others.length === 0) {
			return (
				<Empty kind="first-run">
					<Empty.Title>{labels.empty}</Empty.Title>
				</Empty>
			);
		}

		return (
			<>
				{current && (
					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{labels.current}</SettingsSection.Title>
						</SettingsSection.Header>
						<SettingsSection.Card role="list">
							<SessionItem session={current} labels={labels} />
						</SettingsSection.Card>
					</SettingsSection>
				)}

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{labels.others}</SettingsSection.Title>
						{others.length > 0 && (
							<SettingsSection.Actions>
								<Button
									commandfor={REVOKE_ALL_DIALOG_ID}
									command="show-modal"
									color="danger"
									variant="outline"
									size="sm"
								>
									{labels.revokeAll}
								</Button>
								<RevokeDialog id={REVOKE_ALL_DIALOG_ID} copy={revokeAll} intent="revoke-all" />
							</SettingsSection.Actions>
						)}
					</SettingsSection.Header>

					{others.length === 0 ? (
						<SettingsSection.Card>
							<HeadingScope level={3}>
								<Empty kind="cleared" size="compact">
									<Empty.Title>{labels.noOthers.title}</Empty.Title>
									<Empty.Description>{labels.noOthers.description}</Empty.Description>
								</Empty>
							</HeadingScope>
						</SettingsSection.Card>
					) : (
						<SettingsSection.Card role="list">
							{others.map((session) => (
								<SessionItem key={session.id} session={session} labels={labels} />
							))}
						</SettingsSection.Card>
					)}
				</SettingsSection>
			</>
		);
	};
}
