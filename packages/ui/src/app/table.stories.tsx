/**
 * The table with every kind of cell, and with a name longer than its column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Table } from "./table.js";

/** The moment the rows are read at, so "ago" is the same on every render. */
const NOW = "2026-11-01T12:00:00Z";

/** One row per tone of the status cell. */
const MONITORS = [
	{ id: "api", name: "api.acme.com", status: "Up", color: "success", ms: 142 },
	{ id: "checkout", name: "checkout.acme.com", status: "Degraded", color: "warning", ms: 912 },
	{ id: "webhooks", name: "webhooks.acme.com", status: "Down", color: "danger", ms: null },
] as const;

export default {
	everyCell: () => (
		<Table.Container>
			<Table aria-label="Monitors">
				<Table.Header>
					<Table.Row>
						<Table.SelectAll label="Select all monitors" />
						<Table.Column>Monitor</Table.Column>
						<Table.Column>Status</Table.Column>
						<Table.Column numeric>Response</Table.Column>
						<Table.Column>Last checked</Table.Column>
						<Table.ActionsColumn label="Actions" />
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{MONITORS.map((monitor) => (
						<Table.Row key={monitor.id}>
							<Table.Select name="monitor" value={monitor.id} label={`Select ${monitor.name}`} />
							<Table.Cell>
								<Table.RowLink href={`/monitors/${monitor.id}`}>{monitor.name}</Table.RowLink>
							</Table.Cell>
							<Table.StatusCell color={monitor.color}>{monitor.status}</Table.StatusCell>
							<Table.NumberCell
								value={monitor.ms}
								locale="en"
								format={{ style: "unit", unit: "millisecond" }}
							/>
							<Table.DateCell date="2026-11-01T11:59:00Z" now={NOW} locale="en" />
							<Table.Actions overflowLabel="More actions">
								<Table.Action>Pause</Table.Action>
								<Table.Action danger>Delete</Table.Action>
							</Table.Actions>
						</Table.Row>
					))}
				</Table.Body>
			</Table>
		</Table.Container>
	),
	longName: () => (
		<Table.Container>
			<Table aria-label="Monitors">
				<Table.Header>
					<Table.Row>
						<Table.Column>Monitor</Table.Column>
						<Table.Column>Region</Table.Column>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					<Table.Row>
						<Table.Cell>
							internal-payments-reconciliation-worker.eu-central-1.production.acme.com
						</Table.Cell>
						<Table.Cell>Frankfurt</Table.Cell>
					</Table.Row>
				</Table.Body>
			</Table>
		</Table.Container>
	),
} satisfies Stories;
