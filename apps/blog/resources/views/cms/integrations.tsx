/**
 * The CMS integrations screen: per provider whether it is configured, how its last sync went and
 * how old each snapshot is, with a button that queues a sync now. Apple Music adds the grant
 * through MusicKit JS and the choice of which library playlists the site may show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Badge, Button, Checkbox } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { SettingsSection } from "@sdxc/ui/app/settings-section";
import { Table } from "@sdxc/ui/app/table";
import { RelativeTime } from "@sdxc/ui/relative-time";

import type { AppleMusic } from "~/app/services/integrations/apple-music";
import type { SnapshotSummary, SyncStatus } from "~/app/services/integrations/snapshot";

import { AppleMusicAuthorize } from "~/resources/components/apple-music-authorize";
import { CMSLayout } from "~/resources/layouts/cms";
import routes from "~/routes/web";

/** Types used by the integrations screen. */
export namespace CMSIntegrationsView {
	/** One stored snapshot's age and size. */
	export type SnapshotRow = SnapshotSummary;

	/** AniList's state. */
	export interface AniList {
		/** The configured user name, `null` while AniList is off. */
		user: string | null;
		status: SyncStatus;
		snapshots: SnapshotRow[];
	}

	/** Apple Music's state as the controller reads it from `AUTH` and Apple. */
	export interface AppleMusicState {
		configured: boolean;
		/** Whether a Music User Token is stored. */
		authorized: boolean;
		needsReauthorization: boolean;
		authorizedAt: string | null;
		/** The token MusicKit JS is configured with; `null` while unconfigured. */
		developerToken: string | null;
		publicPlaylists: string[];
		/** The owner's library playlists, `null` when they could not be read. */
		library: AppleMusic.LibraryPlaylist[] | null;
		libraryError: string | null;
	}

	/** Apple Music's state, with its sync status and the addresses its forms post to. */
	export interface AppleMusicPanel extends AppleMusicState {
		status: SyncStatus;
		snapshots: SnapshotRow[];
		tokenAction: string;
		playlistsAction: string;
	}

	/** Data required to render the screen. */
	export interface Props {
		/** The render's instant, which the relative ages are measured from. */
		now: string;
		syncAction: string;
		aniList: AniList;
		appleMusic: AppleMusicPanel;
	}
}

/** Props accepted by {@link StatusLine}. */
interface StatusLineProps {
	status: SyncStatus;
	now: string;
}

/** When the provider last synced, and the error of the last attempt when it failed. */
function StatusLine(handle: Handle<StatusLineProps>) {
	return () => {
		let { status, now } = handle.props;
		return (
			<div mix={[vstack({ gap: 1, align: "start" })]}>
				<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
					{"Last success: "}
					{status.lastSuccessAt ? (
						<RelativeTime date={status.lastSuccessAt} now={now} locale="en-US" />
					) : (
						"never"
					)}
					{" · Last attempt: "}
					{status.lastAttemptAt ? (
						<RelativeTime date={status.lastAttemptAt} now={now} locale="en-US" />
					) : (
						"never"
					)}
				</p>
				{status.lastError ? (
					<p mix={[m(0), text("sm"), fg("warning")]}>{`Last error: ${status.lastError}`}</p>
				) : null}
			</div>
		);
	};
}

/** Props accepted by {@link SnapshotTable}. */
interface SnapshotTableProps {
	label: string;
	rows: SnapshotSummary[];
	now: string;
}

/** Every snapshot of one provider: its name, how many items it holds and how old it is. */
function SnapshotTable(handle: Handle<SnapshotTableProps>) {
	return () => {
		let { label, rows, now } = handle.props;
		return (
			<Table.Container>
				<Table aria-label={label} density="compact">
					<Table.Header>
						<Table.Row>
							<Table.Column>Snapshot</Table.Column>
							<Table.Column>Items</Table.Column>
							<Table.Column>Synced</Table.Column>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{rows.map((row) => (
							<Table.Row key={row.name}>
								<Table.Cell>
									<code>{row.name}</code>
								</Table.Cell>
								<Table.Cell>{String(row.count)}</Table.Cell>
								<Table.Cell>
									{row.syncedAt ? (
										<RelativeTime date={row.syncedAt} now={now} locale="en-US" />
									) : (
										"Never"
									)}
								</Table.Cell>
							</Table.Row>
						))}
					</Table.Body>
				</Table>
			</Table.Container>
		);
	};
}

/** Props accepted by {@link ConfiguredBadge}. */
interface ConfiguredBadgeProps {
	configured: boolean;
}

/** Whether a provider has what it needs to sync. */
function ConfiguredBadge(handle: Handle<ConfiguredBadgeProps>) {
	return () =>
		handle.props.configured ? (
			<Badge color="success" variant="secondary">
				Configured
			</Badge>
		) : (
			<Badge color="neutral" variant="secondary">
				Off
			</Badge>
		);
}

/** Props accepted by {@link PlaylistChoice}. */
interface PlaylistChoiceProps {
	apple: CMSIntegrationsView.AppleMusicPanel;
}

/** The library playlists with a checkbox each; the checked ones are the only ones synced. */
function PlaylistChoice(handle: Handle<PlaylistChoiceProps>) {
	return () => {
		let { apple } = handle.props;
		if (apple.library === null) {
			return apple.libraryError ? (
				<p mix={[m(0), text("sm"), fg("warning")]}>
					{`The library could not be read: ${apple.libraryError}`}
				</p>
			) : null;
		}

		let chosen = new Set(apple.publicPlaylists);
		return (
			<SettingsSection.Form action={apple.playlistsAction}>
				<SettingsSection.Row layout="stacked">
					<SettingsSection.Label>Public playlists</SettingsSection.Label>
					<SettingsSection.Help>
						Only the checked playlists are shown on the site. A playlist gets a share link only when
						it is published to Apple Music.
					</SettingsSection.Help>
					<SettingsSection.Control>
						<div mix={[vstack({ gap: 2, align: "start" })]}>
							{apple.library.length === 0 ? (
								<p mix={[m(0), text("sm"), fg("neutral.muted")]}>The library has no playlists.</p>
							) : (
								apple.library.map((playlist) => (
									<Checkbox
										key={playlist.id}
										name="playlist"
										value={playlist.id}
										checked={chosen.has(playlist.id)}
									>
										{playlist.hasCatalog ? playlist.name : `${playlist.name} (no share link)`}
									</Checkbox>
								))
							)}
						</div>
					</SettingsSection.Control>
				</SettingsSection.Row>
				<SettingsSection.Footer>
					<SettingsSection.Save>Save public playlists</SettingsSection.Save>
				</SettingsSection.Footer>
			</SettingsSection.Form>
		);
	};
}

/** Props accepted by {@link AppleMusicGrant}. */
interface AppleMusicGrantProps {
	apple: CMSIntegrationsView.AppleMusicPanel;
	now: string;
}

/** Whether the author granted access, and the button that grants or renews it. */
function AppleMusicGrant(handle: Handle<AppleMusicGrantProps>) {
	return () => {
		let { apple, now } = handle.props;
		if (!apple.configured || apple.developerToken === null) {
			return (
				<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
					Set the APPLE_MUSIC_TEAM_ID, APPLE_MUSIC_KEY_ID and APPLE_MUSIC_PRIVATE_KEY secrets to
					turn Apple Music on.
				</p>
			);
		}

		let renew = apple.authorized || apple.needsReauthorization;
		return (
			<div mix={[vstack({ gap: 2, align: "start" })]}>
				<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
					{apple.needsReauthorization
						? "Apple refused the stored token. Authorize again to resume syncing."
						: null}
					{!apple.needsReauthorization && apple.authorizedAt ? (
						<>
							{"Authorized "}
							<RelativeTime date={apple.authorizedAt} now={now} locale="en-US" />
						</>
					) : null}
					{!apple.authorized && !apple.needsReauthorization ? "Not authorized yet." : null}
				</p>
				<AppleMusicAuthorize
					developerToken={apple.developerToken}
					action={apple.tokenAction}
					label={renew ? "Authorize Apple Music again" : "Authorize Apple Music"}
				/>
			</div>
		);
	};
}

/**
 * The screen: a header with the manual sync, then one section per provider. Every value comes
 * from the controller, so the page reads only what the request resolved.
 */
export function CMSIntegrationsView() {
	return ({ model, assets }: { model: CMSIntegrationsView.Props; assets: DocumentAssets }) => {
		let { now, syncAction, aniList, appleMusic } = model;

		return (
			<CMSLayout
				assets={assets}
				title="Integrations"
				activePath={routes.cms.integrations.index.href()}
			>
				<div mix={[vstack({ gap: 6, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Title>Integrations</PageHeader.Title>
						<PageHeader.Description>
							Snapshots of AniList and Apple Music, refreshed daily at 14:00 UTC.
						</PageHeader.Description>
						<PageHeader.Actions>
							<form method="post" action={syncAction}>
								<Button type="submit" color="brand" size="sm">
									Sync now
								</Button>
							</form>
						</PageHeader.Actions>
					</PageHeader>

					<SettingsSection>
						<SettingsSection.Header>
							<div mix={[hstack({ gap: 2, align: "center" })]}>
								<SettingsSection.Title>AniList</SettingsSection.Title>
								<ConfiguredBadge configured={aniList.user !== null} />
							</div>
							<SettingsSection.Description>
								{aniList.user
									? `Lists, favourites and activity of ${aniList.user}.`
									: "Set the ANILIST_USER var to turn AniList on."}
							</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<div mix={[vstack({ gap: 3, align: "stretch" })]}>
								<StatusLine status={aniList.status} now={now} />
								<SnapshotTable label="AniList snapshots" rows={aniList.snapshots} now={now} />
							</div>
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection>
						<SettingsSection.Header>
							<div mix={[hstack({ gap: 2, align: "center" })]}>
								<SettingsSection.Title>Apple Music</SettingsSection.Title>
								<ConfiguredBadge configured={appleMusic.configured} />
								{appleMusic.needsReauthorization ? (
									<Badge color="warning" variant="secondary">
										Needs authorization
									</Badge>
								) : null}
							</div>
							<SettingsSection.Description>
								Public playlists, recently played, recent tracks and heavy rotation.
							</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<div mix={[vstack({ gap: 3, align: "stretch" })]}>
								<AppleMusicGrant apple={appleMusic} now={now} />
								<StatusLine status={appleMusic.status} now={now} />
								<SnapshotTable
									label="Apple Music snapshots"
									rows={appleMusic.snapshots}
									now={now}
								/>
							</div>
						</SettingsSection.Card>
						<PlaylistChoice apple={appleMusic} />
					</SettingsSection>
				</div>
			</CMSLayout>
		);
	};
}
