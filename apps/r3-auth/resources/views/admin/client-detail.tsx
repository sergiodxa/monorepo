/**
 * One relying party's registration, read-only: what an app is configured with, the addresses
 * this server sends people to, how it hears about a sign-out, and the deletion kept apart
 * from all of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { Badge, LinkButton } from "@sdxc/ui";
import { DangerZone, SettingsSection } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";

import AdminLayout from "~/resources/layouts/admin";
import { ConfirmDialog } from "~/resources/views/admin/confirm-dialog";
import Facts, { Fact } from "~/resources/views/admin/facts";

namespace ClientDetailView {
	export interface Labels {
		sections: { registration: string; addresses: string; notifications: string };
		id: string;
		secret: string;
		secretHidden: string;
		redirectUri: string;
		logoutUri: string;
		backchannelLogoutUri: string;
		frontchannelLogoutUri: string;
		sessionRequired: string;
		notSet: string;
		/** Whether a sign-in takes two steps, as a fact and its two answers. */
		secondFactor: { label: string; required: string; optional: string };
		authorizedUsers: string;
		createdAt: string;
		edit: string;
		copy: { label: string; copied: string };
		danger: { title: string; action: string; description: string };
		confirm: ConfirmDialog.Copy;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		client: AdminView.ClientDetail;
		/** How many people have consented to this client, formatted for the reader. */
		authorizedUsers: string;
		editHref: string;
		actions: AdminView.ClientActions;
	}
}

/** Renders a client's full registration with the edit and delete actions the viewer may take. */
export default function ClientDetailView(handle: Handle<ClientDetailView.Props>) {
	return () => {
		let { chrome, assets, labels, client, authorizedUsers, editHref, actions } = handle.props;
		let { sections, danger } = labels;
		let dialogId = `delete-client-${client.id}`;

		return (
			<AdminLayout
				chrome={chrome}
				assets={assets}
				actions={
					actions.update && (
						<LinkButton href={editHref} color="neutral" variant="surface" size="sm">
							{labels.edit}
						</LinkButton>
					)
				}
			>
				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.registration}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<Facts>
							<Fact label={labels.id} value={client.id} copy={labels.copy} mono />
							<Fact label={labels.secret} value={null} empty={labels.secretHidden} />
							<Fact
								label={labels.secondFactor.label}
								value={
									client.secondFactorRequired
										? labels.secondFactor.required
										: labels.secondFactor.optional
								}
							/>
							<Fact label={labels.authorizedUsers} value={authorizedUsers} />
							<Fact label={labels.createdAt} value={client.createdAt} />
						</Facts>
					</SettingsSection.Card>
				</SettingsSection>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.addresses}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<Facts>
							<Fact label={labels.redirectUri} value={client.redirectUris} mono />
							<Fact label={labels.logoutUri} value={client.logoutUris} mono />
						</Facts>
					</SettingsSection.Card>
				</SettingsSection>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.notifications}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<Facts>
							<Fact
								label={labels.backchannelLogoutUri}
								value={client.backchannelLogoutUri}
								empty={labels.notSet}
								mono
							>
								{client.backchannelLogoutSessionRequired && (
									<Badge color="neutral" variant="secondary">
										{labels.sessionRequired}
									</Badge>
								)}
							</Fact>
							<Fact
								label={labels.frontchannelLogoutUri}
								value={client.frontchannelLogoutUri}
								empty={labels.notSet}
								mono
							>
								{client.frontchannelLogoutSessionRequired && (
									<Badge color="neutral" variant="secondary">
										{labels.sessionRequired}
									</Badge>
								)}
							</Fact>
						</Facts>
					</SettingsSection.Card>
				</SettingsSection>

				{actions.delete && (
					<DangerZone>
						<DangerZone.Title>{danger.title}</DangerZone.Title>
						<DangerZone.Card>
							<DangerZone.Action actionPlacement="end">
								<DangerZone.ActionTitle>{danger.action}</DangerZone.ActionTitle>
								<DangerZone.ActionDescription>{danger.description}</DangerZone.ActionDescription>
								<DangerZone.Trigger commandfor={dialogId}>{danger.action}</DangerZone.Trigger>
								<ConfirmDialog id={dialogId} copy={labels.confirm} fields={{ intent: "delete" }} />
							</DangerZone.Action>
						</DangerZone.Card>
					</DangerZone>
				)}
			</AdminLayout>
		);
	};
}
