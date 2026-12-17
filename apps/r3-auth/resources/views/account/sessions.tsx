/**
 * The active-sessions page: one list of every device signed in, this browser first, with a
 * control that signs each of the others out and one for all of them at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { m, mis } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Badge, Button, Confirm, Text } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import type { SessionRow } from "~/app/http/view-models/account-session";

import { SessionItem } from "~/resources/components/session-item";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import routes from "~/routes/web";

/** `id` of the dialog confirming that every other session is revoked. */
const REVOKE_ALL_DIALOG_ID = "revoke-all-sessions";

/** Prefix for each session's confirmation dialog id, completed with the session's public id. */
const REVOKE_DIALOG_ID_PREFIX = "revoke-session-";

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
		/** The app and address of the session, in reading order. */
		facts: string[];
		/** When it was last used. */
		active: string;
		isStale: boolean;
		confirmation: Confirmation;
	}

	export interface Props {
		/** The session this request arrived on, or `null` when its row is already gone. */
		current: Row | null;
		/** Every other live session, most recently used first. */
		others: Row[];
		labels: {
			/** Marks the session this browser is using, in place of when it was last used. */
			current: string;
			/** What the page says when there is no session at all to list. */
			empty: string;
			/** What the list ends with: how to end the rest, or that there is no other session. */
			others: string;
			alone: string;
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

/** One session with the control that ends it. */
function RevocableSession(
	handle: Handle<{ session: SessionsView.Row; labels: SessionsView.Props["labels"] }>,
) {
	return () => {
		let { session, labels } = handle.props;
		let dialogId = `${REVOKE_DIALOG_ID_PREFIX}${session.id}`;

		return (
			<SessionItem session={session} labels={labels}>
				<Button
					commandfor={dialogId}
					command="show-modal"
					color="neutral"
					variant="surface"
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
			</SessionItem>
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
			<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
				<SettingsSection.Card>
					<div
						role="list"
						mix={[raw({ "& > * + *": { borderBlockStart: "1px solid var(--ui-neutral-border)" } })]}
					>
						{current && (
							<SessionItem
								session={{
									...current,
									active: (
										<Badge color="success" variant="secondary">
											{labels.current}
										</Badge>
									),
								}}
								labels={labels}
							/>
						)}
						{others.map((session) => (
							<RevocableSession key={session.id} session={session} labels={labels} />
						))}
					</div>
					<SettingsSection.Footer>
						<Text mix={[m(0), text("sm"), fg("neutral.muted")]}>
							{others.length > 0 ? labels.others : labels.alone}
						</Text>
						{others.length > 0 && (
							<>
								<Button
									commandfor={REVOKE_ALL_DIALOG_ID}
									command="show-modal"
									color="neutral"
									variant="surface"
									size="sm"
									mix={[mis("auto")]}
								>
									{labels.revokeAll}
								</Button>
								<RevokeDialog id={REVOKE_ALL_DIALOG_ID} copy={revokeAll} intent="revoke-all" />
							</>
						)}
					</SettingsSection.Footer>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
