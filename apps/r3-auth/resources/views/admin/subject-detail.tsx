/**
 * One account, with everything that can sign in as it: who it is, the live sessions (each
 * revocable, plus a revoke-all), the apps it authorized, the linked provider identities, each with
 * its disconnect, and the deletion kept apart from all of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Avatar, Badge, Button, HeadingScope, Link, LinkButton, Logo } from "@sdxc/ui";
import { DangerZone, Empty, SettingsSection } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";

import FallbackImage from "~/resources/components/fallback-image";
import { ProviderMark } from "~/resources/components/provider-mark";
import { SessionItem } from "~/resources/components/session-item";
import AdminLayout from "~/resources/layouts/admin";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import { ConfirmDialog } from "~/resources/views/admin/confirm-dialog";
import Facts, { Fact } from "~/resources/views/admin/facts";

/** `id` of the dialog confirming that every session is revoked. */
const REVOKE_ALL_DIALOG_ID = "revoke-all-sessions";

namespace SubjectDetailView {
	/** A session's id and sentences, with the confirmation naming its device. */
	export interface Session extends SessionItem.Session {
		id: string;
		confirmation: ConfirmDialog.Copy;
	}

	/** An app the person authorized, with its page in this area. */
	export interface App {
		id: string;
		name: string;
		logoUrl: string | null;
		/** The app's own page, or `null` once the app is gone. */
		href: string | null;
		authorized: string;
	}

	/** A linked provider identity with its sentences already composed. */
	export interface Connection {
		id: string;
		/** The provider's id, which picks its mark. */
		provider: string;
		name: string;
		facts: string[];
		confirmation: ConfirmDialog.Copy;
	}

	export interface Labels {
		accountNumber: string;
		id: string;
		emailVerifiedAt: string;
		notVerified: string;
		createdAt: string;
		locale: string;
		timezone: string;
		notSet: string;
		/** Badge on an account that can open this area. */
		admin: string;
		edit: string;
		support: string;
		audit: string;
		copy: { label: string; copied: string };
		sessions: SessionItem.Labels & {
			title: string;
			empty: { title: string; description: string };
			revoke: string;
			revokeAll: string;
			revokeAllConfirm: ConfirmDialog.Copy;
		};
		apps: { title: string; empty: { title: string; description: string } };
		connections: {
			title: string;
			disconnect: string;
			empty: { title: string; description: string };
		};
		danger: { title: string; action: string; description: string };
		confirm: ConfirmDialog.Copy;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		subject: AdminView.SubjectDetail;
		sessions: Session[];
		apps: App[];
		connections: Connection[];
		editHref: string;
		/** Where an administrator asks to open one of their apps as them. */
		supportHref: string;
		/** The log of what this person did and what was done to their account. */
		auditHref: string;
	}
}

/** What a section says when it has nothing to list. */
function NothingYet(handle: Handle<{ title: string; description: string }>) {
	return () => (
		<SettingsSection.Card>
			<HeadingScope level={3}>
				<Empty size="compact">
					<Empty.Title>{handle.props.title}</Empty.Title>
					<Empty.Description>{handle.props.description}</Empty.Description>
				</Empty>
			</HeadingScope>
		</SettingsSection.Card>
	);
}

/** Renders a subject's profile, sessions and provider links with their actions. */
export default function SubjectDetailView(handle: Handle<SubjectDetailView.Props>) {
	return () => {
		let {
			chrome,
			assets,
			labels,
			subject,
			sessions,
			apps,
			connections,
			editHref,
			supportHref,
			auditHref,
		} = handle.props;
		let { danger } = labels;
		let deleteDialogId = `delete-subject-${subject.id}`;

		return (
			<AdminLayout
				chrome={chrome}
				assets={assets}
				actions={
					<>
						<LinkButton href={auditHref} color="neutral" variant="surface" size="sm">
							{labels.audit}
						</LinkButton>
						<LinkButton href={supportHref} color="neutral" variant="surface" size="sm">
							{labels.support}
						</LinkButton>
						<LinkButton href={editHref} color="neutral" variant="surface" size="sm">
							{labels.edit}
						</LinkButton>
					</>
				}
			>
				<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
					<SettingsSection.Card>
						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Media>
								<Avatar size="lg">
									<FallbackImage src={subject.avatar} />
									<Avatar.Fallback aria-hidden="true">{subject.letter}</Avatar.Fallback>
								</Avatar>
							</SettingsSection.Media>
							<SettingsSection.Label mix={[raw({ overflowWrap: "anywhere" })]}>
								{`@${subject.username}`}
							</SettingsSection.Label>
							<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
								{subject.emailAddress}
							</SettingsSection.Help>
							{subject.role === "admin" && (
								<SettingsSection.Control>
									<Badge color="brand" variant="secondary">
										{labels.admin}
									</Badge>
								</SettingsSection.Control>
							)}
						</SettingsSection.Row>
						<Facts>
							<Fact
								label={labels.accountNumber}
								value={subject.accountNumber}
								copy={labels.copy}
								mono
							/>
							<Fact label={labels.id} value={subject.id} copy={labels.copy} mono />
							<Fact
								label={labels.emailVerifiedAt}
								value={subject.emailVerifiedAt}
								empty={labels.notVerified}
							/>
							<Fact label={labels.createdAt} value={subject.createdAt} />
							<Fact label={labels.locale} value={subject.locale} empty={labels.notSet} />
							<Fact label={labels.timezone} value={subject.timezone} empty={labels.notSet} />
						</Facts>
					</SettingsSection.Card>
				</SettingsSection>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{labels.sessions.title}</SettingsSection.Title>
						{sessions.length > 1 && (
							<SettingsSection.Actions>
								<Button
									commandfor={REVOKE_ALL_DIALOG_ID}
									command="show-modal"
									color="neutral"
									variant="surface"
									size="sm"
								>
									{labels.sessions.revokeAll}
								</Button>
								<ConfirmDialog
									id={REVOKE_ALL_DIALOG_ID}
									copy={labels.sessions.revokeAllConfirm}
									fields={{ intent: "revoke-all-sessions" }}
								/>
							</SettingsSection.Actions>
						)}
					</SettingsSection.Header>
					{sessions.length === 0 ? (
						<NothingYet {...labels.sessions.empty} />
					) : (
						<SettingsSection.Card role="list">
							{sessions.map((session, index) => (
								<SessionItem key={session.id} session={session} labels={labels.sessions}>
									<Button
										commandfor={`revoke-session-${index}`}
										command="show-modal"
										color="neutral"
										variant="surface"
										size="sm"
									>
										{labels.sessions.revoke}
									</Button>
									<ConfirmDialog
										id={`revoke-session-${index}`}
										copy={session.confirmation}
										fields={{ intent: "revoke-session", sessionId: session.id }}
									/>
								</SessionItem>
							))}
						</SettingsSection.Card>
					)}
				</SettingsSection>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{labels.apps.title}</SettingsSection.Title>
					</SettingsSection.Header>
					{apps.length === 0 ? (
						<NothingYet {...labels.apps.empty} />
					) : (
						<SettingsSection.Card role="list">
							{apps.map((app) => (
								<SettingsSection.Row key={app.id} layout="action" role="listitem">
									<SettingsSection.Media>
										<Logo>
											{app.logoUrl && <FallbackImage whole src={app.logoUrl} />}
											<Logo.Fallback aria-hidden="true">
												{app.name.charAt(0).toUpperCase()}
											</Logo.Fallback>
										</Logo>
									</SettingsSection.Media>
									<SettingsSection.Label>
										{app.href ? <Link href={app.href}>{app.name}</Link> : app.name}
									</SettingsSection.Label>
									<SettingsSection.Help>{app.authorized}</SettingsSection.Help>
								</SettingsSection.Row>
							))}
						</SettingsSection.Card>
					)}
				</SettingsSection>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{labels.connections.title}</SettingsSection.Title>
					</SettingsSection.Header>
					{connections.length === 0 ? (
						<NothingYet {...labels.connections.empty} />
					) : (
						<SettingsSection.Card role="list">
							{connections.map((connection, index) => (
								<SettingsSection.Row key={connection.id} layout="action" role="listitem">
									<SettingsSection.Media>
										<Logo>
											<Logo.Fallback>
												<ProviderMark provider={connection.provider} size={18} />
											</Logo.Fallback>
										</Logo>
									</SettingsSection.Media>
									<SettingsSection.Label>{connection.name}</SettingsSection.Label>
									<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
										{connection.facts.join(" · ")}
									</SettingsSection.Help>
									<SettingsSection.Control>
										<Button
											commandfor={`disconnect-${index}`}
											command="show-modal"
											color="neutral"
											variant="surface"
											size="sm"
										>
											{labels.connections.disconnect}
										</Button>
										<ConfirmDialog
											id={`disconnect-${index}`}
											copy={connection.confirmation}
											fields={{ intent: "disconnect", connectionId: connection.id }}
										/>
									</SettingsSection.Control>
								</SettingsSection.Row>
							))}
						</SettingsSection.Card>
					)}
				</SettingsSection>

				<DangerZone>
					<DangerZone.Title>{danger.title}</DangerZone.Title>
					<DangerZone.Card>
						<DangerZone.Action actionPlacement="end">
							<DangerZone.ActionTitle>{danger.action}</DangerZone.ActionTitle>
							<DangerZone.ActionDescription>{danger.description}</DangerZone.ActionDescription>
							<DangerZone.Trigger commandfor={deleteDialogId}>{danger.action}</DangerZone.Trigger>
							<ConfirmDialog
								id={deleteDialogId}
								copy={labels.confirm}
								fields={{ intent: "delete" }}
							/>
						</DangerZone.Action>
					</DangerZone.Card>
				</DangerZone>
			</AdminLayout>
		);
	};
}
