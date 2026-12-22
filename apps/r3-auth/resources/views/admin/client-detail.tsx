/**
 * One relying party's page: what it is registered with, the secrets it authenticates with, the
 * addresses this server sends people to, how it hears about a sign-out, and the deletion kept
 * apart from all of it.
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
import { ClientScopesSection } from "~/resources/views/admin/client-scopes";
import { ClientSecretsSection } from "~/resources/views/admin/client-secrets";
import { ConfirmDialog } from "~/resources/views/admin/confirm-dialog";
import Facts, { Fact } from "~/resources/views/admin/facts";

namespace ClientDetailView {
	export interface Labels {
		sections: { registration: string; addresses: string; notifications: string };
		id: string;
		websiteUrl: string;
		redirectUri: string;
		logoutUri: string;
		backchannelLogoutUri: string;
		securityEventsUri: string;
		/** Marks an address the client leaves to the default. */
		defaultAddress: string;
		frontchannelLogoutUri: string;
		supportUri: string;
		resourceUri: string;
		sessionRequired: string;
		notSet: string;
		/** Whether a sign-in takes two steps, as a fact and its two answers. */
		secondFactor: { label: string; required: string; optional: string };
		/** How long a sign-in is accepted for. */
		signInMaxAge: { label: string; value: string };
		authorizedUsers: string;
		createdAt: string;
		edit: string;
		audit: string;
		copy: { label: string; copied: string };
		danger: { title: string; action: string; description: string };
		confirm: ConfirmDialog.Copy;
		secrets: ClientSecretsSection.Labels;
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
		/** The log of what happened in this app and to its registration. */
		auditHref: string;
		actions: AdminView.ClientActions;
		secrets: AdminView.ClientSecretRow[];
		/** Words how each secret ends around its characters. */
		intl: ClientSecretsSection.Props["intl"];
		/** Longest name a new secret takes. */
		secretNameMaxLength: number;
		/** The new secret's name just refused, or `null`. */
		refusedSecret: ClientSecretsSection.Refused | null;
		/** The permissions it offers, or `null` for this server's own client, which offers none. */
		scopes: ClientScopesSection.Props | null;
	}
}

/** Renders a client's full registration with the edit and delete actions the viewer may take. */
export default function ClientDetailView(handle: Handle<ClientDetailView.Props>) {
	return () => {
		let { chrome, assets, labels, client, authorizedUsers, editHref, auditHref, actions } =
			handle.props;
		let { secrets, intl, secretNameMaxLength, refusedSecret, scopes } = handle.props;
		let { sections, danger } = labels;
		let dialogId = `delete-client-${client.id}`;

		return (
			<AdminLayout
				chrome={chrome}
				assets={assets}
				actions={
					<>
						<LinkButton href={auditHref} color="neutral" variant="surface" size="sm">
							{labels.audit}
						</LinkButton>
						{actions.update && (
							<LinkButton href={editHref} color="neutral" variant="surface" size="sm">
								{labels.edit}
							</LinkButton>
						)}
					</>
				}
			>
				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.registration}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<Facts>
							<Fact label={labels.id} value={client.id} copy={labels.copy} mono />
							<Fact
								label={labels.secondFactor.label}
								value={
									client.secondFactorRequired
										? labels.secondFactor.required
										: labels.secondFactor.optional
								}
							/>
							<Fact label={labels.signInMaxAge.label} value={labels.signInMaxAge.value} />
							<Fact label={labels.authorizedUsers} value={authorizedUsers} />
							<Fact label={labels.createdAt} value={client.createdAt} />
						</Facts>
					</SettingsSection.Card>
				</SettingsSection>

				<ClientSecretsSection
					labels={labels.secrets}
					secrets={secrets}
					intl={intl}
					actions={actions}
					nameMaxLength={secretNameMaxLength}
					refused={refusedSecret}
				/>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{sections.addresses}</SettingsSection.Title>
					</SettingsSection.Header>
					<SettingsSection.Card>
						<Facts>
							<Fact
								label={labels.websiteUrl}
								value={client.websiteUrl}
								empty={labels.notSet}
								mono
							/>
							<Fact label={labels.redirectUri} value={client.redirectUris} mono />
							<Fact label={labels.logoutUri} value={client.logoutUris} mono />
							<Fact
								label={labels.supportUri}
								value={client.supportUri}
								empty={labels.notSet}
								mono
							/>
							<Fact
								label={labels.resourceUri}
								value={client.resourceUri}
								empty={labels.notSet}
								mono
							/>
						</Facts>
					</SettingsSection.Card>
				</SettingsSection>

				{scopes && <ClientScopesSection {...scopes} />}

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
							<Fact
								label={labels.securityEventsUri}
								value={client.securityEventsUri}
								empty={labels.notSet}
								mono
							>
								{client.securityEventsUri && client.securityEventsDefault && (
									<Badge color="neutral" variant="secondary">
										{labels.defaultAddress}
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
