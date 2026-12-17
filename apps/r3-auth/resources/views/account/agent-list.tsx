/**
 * The AI tools a person connected, each with where it is from, the app it uses and the control
 * that disconnects it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { BotIcon } from "@sdxc/icons";
import { m, mbs, pis } from "@sdxc/u/size";
import { Button, Confirm, Logo } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { AgentRow } from "~/app/http/view-models/account-agent";

import { RowEnd } from "~/resources/components/row-end";
import routes from "~/routes/web";

/** Prefix for each tool's confirmation dialog id, completed with its connection id. */
const DIALOG_ID_PREFIX = "disconnect-agent-";

/** The words of the section and the tools it lists. */
export interface AgentListProps {
	title: string;
	description: string;
	disconnect: string;
	cancel: string;
	rows: AgentRow[];
}

/** Renders the section with one row per tool. */
export default function AgentList(handle: Handle<AgentListProps>) {
	return () => {
		let { title, description, disconnect, cancel, rows } = handle.props;

		return (
			<SettingsSection save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>{title}</SettingsSection.Title>
					<SettingsSection.Description>{description}</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Card role="list">
					{rows.map((row) => (
						<SettingsSection.Row key={row.id} layout="action" role="listitem">
							<SettingsSection.Media>
								<Logo>
									<BotIcon size={20} aria-hidden="true" />
								</Logo>
							</SettingsSection.Media>
							<SettingsSection.Label>{row.name}</SettingsSection.Label>
							<SettingsSection.Help>
								{row.facts.join(" · ")}
								{row.permissions.length > 0 && (
									<ul mix={[m(0), mbs(1), pis(4)]}>
										{row.permissions.map((permission) => (
											<li key={permission}>{permission}</li>
										))}
									</ul>
								)}
							</SettingsSection.Help>
							<RowEnd date={row.connectedOn}>
								<Button
									commandfor={DIALOG_ID_PREFIX + row.id}
									command="show-modal"
									color="neutral"
									variant="surface"
									size="sm"
								>
									{disconnect}
								</Button>
								<Confirm id={DIALOG_ID_PREFIX + row.id} color="danger">
									<Confirm.Form action={routes.account.grants.action.href()}>
										<input type="hidden" name="intent" value="disconnect-agent" />
										<input type="hidden" name="connectionId" value={row.id} />
										<Confirm.Header>
											<Confirm.Title>{row.confirmation.title}</Confirm.Title>
											<Confirm.Description>{row.confirmation.description}</Confirm.Description>
										</Confirm.Header>
										<Confirm.Footer>
											<Confirm.Cancel>{cancel}</Confirm.Cancel>
											<Confirm.Action>{disconnect}</Confirm.Action>
										</Confirm.Footer>
									</Confirm.Form>
								</Confirm>
							</RowEnd>
						</SettingsSection.Row>
					))}
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
