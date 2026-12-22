/**
 * The authorized-apps page: every client the subject has consented to, with a control
 * that withdraws the consent and ends the sessions it produced, and the AI tools connected to them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { AppWindowIcon } from "@sdxc/icons";
import { bg } from "@sdxc/u/color";
import { Button, Confirm, Link, LinkButton, Logo } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import type { GrantRow } from "~/app/http/view-models/account-grant";
import type { AgentListProps } from "~/resources/views/account/agent-list";

import FallbackImage from "~/resources/components/fallback-image";
import { RowEnd } from "~/resources/components/row-end";
import { SupportNotice } from "~/resources/components/support-notice";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import AgentList from "~/resources/views/account/agent-list";
import routes from "~/routes/web";

/** Prefix for each app's confirmation dialog id, completed with its client id. */
const REVOKE_DIALOG_ID_PREFIX = "revoke-grant-";

namespace GrantsView {
	/**
	 * A row plus the confirmation sentence naming its client.
	 *
	 * The controller interpolates the sentence before the view renders it, so the
	 * person confirms against the exact app they picked.
	 */
	export interface Row extends GrantRow {
		confirmDescription: string;
	}

	export interface Props {
		/** What the page says when no app has been authorized. */
		empty: { title: string; description: string };
		labels: {
			revoke: string;
		};
		/** Confirmation copy shared by every app; the sentence itself lives on the row. */
		confirm: { title: string; confirm: string; cancel: string };
		/** The consents to list, oldest first, each date already a sentence. */
		grants: Row[];
		/** The AI tools the person connected; the section is left out when there are none. */
		agents: AgentListProps;
		/** The way to administrators' requests, once there has been one. */
		support: { title: string; description: string; action: string } | null;
		/** What waits for an answer, which takes the place of `support`. */
		waiting: SupportNotice.Props | null;
	}
}

/** The way to the requests of support, over the apps: a notice while one waits for an answer. */
function SupportAccess(handle: Handle<Pick<GrantsView.Props, "support" | "waiting">>) {
	return () => {
		let { support, waiting } = handle.props;
		if (waiting) return <SupportNotice {...waiting} />;
		if (!support) return null;

		return (
			<SettingsSection save="none">
				<SettingsSection.Card>
					<SettingsSection.Row layout="action">
						<SettingsSection.Label>{support.title}</SettingsSection.Label>
						<SettingsSection.Help>{support.description}</SettingsSection.Help>
						<SettingsSection.Control>
							<LinkButton
								href={routes.account.support.index.href()}
								color="neutral"
								variant="surface"
								size="sm"
							>
								{support.action}
							</LinkButton>
						</SettingsSection.Control>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}

/** One app: its logo, its name, which opens it, what it says it is, and the control that withdraws its access. */
function GrantItem(
	handle: Handle<{
		grant: GrantsView.Row;
		labels: GrantsView.Props["labels"];
		confirm: GrantsView.Props["confirm"];
	}>,
) {
	return () => {
		let { grant, labels, confirm } = handle.props;
		let dialogId = `${REVOKE_DIALOG_ID_PREFIX}${grant.clientId}`;

		return (
			<SettingsSection.Row layout="action" role="listitem">
				<SettingsSection.Media>
					<Logo>
						{grant.clientLogoUrl && <FallbackImage whole src={grant.clientLogoUrl} />}
						<Logo.Fallback aria-hidden="true">
							{grant.clientName.charAt(0).toUpperCase()}
						</Logo.Fallback>
					</Logo>
				</SettingsSection.Media>
				<SettingsSection.Label>
					{grant.clientWebsiteUrl ? (
						<Link href={grant.clientWebsiteUrl} color="neutral">
							{grant.clientName}
						</Link>
					) : (
						grant.clientName
					)}
				</SettingsSection.Label>
				{grant.clientDescription && (
					<SettingsSection.Help>{grant.clientDescription}</SettingsSection.Help>
				)}
				<RowEnd date={grant.authorizedOn}>
					<Button
						commandfor={dialogId}
						command="show-modal"
						color="neutral"
						variant="surface"
						size="sm"
					>
						{labels.revoke}
					</Button>
					<Confirm id={dialogId} color="danger">
						<Confirm.Form action={routes.account.grants.action.href()}>
							<input type="hidden" name="intent" value="revoke" />
							<input type="hidden" name="clientId" value={grant.clientId} />
							<Confirm.Header>
								<Confirm.Title>{confirm.title}</Confirm.Title>
								<Confirm.Description>{grant.confirmDescription}</Confirm.Description>
							</Confirm.Header>
							<Confirm.Footer>
								<Confirm.Cancel>{confirm.cancel}</Confirm.Cancel>
								<Confirm.Action>{confirm.confirm}</Confirm.Action>
							</Confirm.Footer>
						</Confirm.Form>
					</Confirm>
				</RowEnd>
			</SettingsSection.Row>
		);
	};
}

/** Renders the authorized apps, or what the page is for when there are none. */
export default function GrantsView(handle: Handle<GrantsView.Props>) {
	return () => {
		let { empty, labels, confirm, grants, agents, support, waiting } = handle.props;

		if (grants.length === 0 && agents.rows.length === 0) {
			return (
				<>
					<SupportAccess support={support} waiting={waiting} />
					<Empty kind="first-run" mix={[bg("var(--ui-surface-raised)")]}>
						<Empty.Icon>
							<AppWindowIcon size={20} />
						</Empty.Icon>
						<Empty.Title>{empty.title}</Empty.Title>
						<Empty.Description>{empty.description}</Empty.Description>
					</Empty>
				</>
			);
		}

		return (
			<>
				<SupportAccess support={support} waiting={waiting} />
				{grants.length > 0 && (
					<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
						<SettingsSection.Card role="list">
							{grants.map((grant) => (
								<GrantItem key={grant.clientId} grant={grant} labels={labels} confirm={confirm} />
							))}
						</SettingsSection.Card>
					</SettingsSection>
				)}
				{agents.rows.length > 0 && <AgentList {...agents} />}
			</>
		);
	};
}
