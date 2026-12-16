/**
 * The authorized-apps page: every client the subject has consented to, with a control
 * that withdraws the consent and ends the sessions it produced.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { AppWindowIcon } from "@sdxc/icons";
import { Badge, Button, Confirm, Logo } from "@sdxc/ui";
import { Empty, SettingsSection } from "@sdxc/ui/app";

import type { GrantRow } from "~/app/http/view-models/account-grant";

import FallbackImage from "~/resources/components/fallback-image";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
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
			/** Shown in place of the control for the auth server's own consent. */
			cannotRevoke: string;
		};
		/** Confirmation copy shared by every app; the sentence itself lives on the row. */
		confirm: { title: string; confirm: string; cancel: string };
		/** The consents to list, oldest first, each date already a sentence. */
		grants: Row[];
	}
}

/** One app: its logo, what it says it is, and the control that withdraws its access. */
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
						{grant.clientLogoUrl && <FallbackImage src={grant.clientLogoUrl} />}
						<Logo.Fallback aria-hidden="true">
							{grant.clientName.charAt(0).toUpperCase()}
						</Logo.Fallback>
					</Logo>
				</SettingsSection.Media>
				<SettingsSection.Label>{grant.clientName}</SettingsSection.Label>
				<SettingsSection.Help>
					{grant.clientDescription && (
						<>
							{grant.clientDescription}
							<br />
						</>
					)}
					{grant.authorizedOn}
				</SettingsSection.Help>
				<SettingsSection.Control>
					{grant.isAuthServer ? (
						<Badge color="neutral" variant="secondary">
							{labels.cannotRevoke}
						</Badge>
					) : (
						<>
							<Button
								commandfor={dialogId}
								command="show-modal"
								color="neutral"
								variant="outline"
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
						</>
					)}
				</SettingsSection.Control>
			</SettingsSection.Row>
		);
	};
}

/**
 * Renders the authorized apps. This server's own registration is listed with a "Required"
 * badge where the control would be, since withdrawing it would end the current session.
 */
export default function GrantsView(handle: Handle<GrantsView.Props>) {
	return () => {
		let { empty, labels, confirm, grants } = handle.props;

		if (grants.length === 0) {
			return (
				<Empty kind="first-run">
					<Empty.Icon>
						<AppWindowIcon size={20} />
					</Empty.Icon>
					<Empty.Title>{empty.title}</Empty.Title>
					<Empty.Description>{empty.description}</Empty.Description>
				</Empty>
			);
		}

		return (
			<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
				<SettingsSection.Card role="list">
					{grants.map((grant) => (
						<GrantItem key={grant.clientId} grant={grant} labels={labels} confirm={confirm} />
					))}
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
