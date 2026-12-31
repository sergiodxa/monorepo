/**
 * The bar at the foot of a list: pages while nothing is checked, and the bulk actions with their
 * keys once a row is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { ArchiveIcon, PauseIcon, TrashIcon } from "@sdxc/icons";
import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, gap, items, vstack } from "@sdxc/u/layout";
import { divide } from "@sdxc/u/overflow";
import { m, mis, pb, pbe, pi } from "@sdxc/u/size";
import { tabularNums, text } from "@sdxc/u/typography";

import { StatusDot } from "../components/status-dot.js";

import { SelectionBar } from "./selection-bar.js";

/** The first page of monitors. */
const MONITORS = [
	{ id: "api", name: "api.acme.com/health", status: "success", uptime: "99.98%" },
	{ id: "checkout", name: "checkout.acme.com", status: "danger", uptime: "97.12%" },
	{ id: "web", name: "www.acme.com", status: "success", uptime: "100%" },
	{ id: "search", name: "search.acme.com/ready", status: "warning", uptime: "99.41%" },
	{ id: "cdn", name: "cdn.acme.com/ping", status: "success", uptime: "99.99%" },
] as const;

/** The list and its bar, starting with the given rows checked. */
function MonitorList(handle: Handle<{ id: string; checked: readonly string[] }>) {
	return () => (
		<div mix={[vstack({ gap: 4 }), pbe(2)]}>
			<form
				id={handle.props.id}
				method="post"
				action="?"
				mix={[m(0), rounded("lg"), border({ width: 1, color: "neutral.border" }), divide()]}
			>
				{MONITORS.map((monitor) => (
					<label
						key={monitor.id}
						mix={[flex(), items("center"), gap(3), pi(3), pb(2.5), text("sm")]}
					>
						<input
							type="checkbox"
							data-selection-item
							name="id"
							value={monitor.id}
							defaultChecked={handle.props.checked.includes(monitor.id)}
							aria-label={`Select ${monitor.name}`}
						/>
						<StatusDot color={monitor.status} />
						<span mix={fg("neutral.emphasis")}>{monitor.name}</span>
						<span mix={[mis("auto"), fg("neutral.muted"), tabularNums()]}>{monitor.uptime}</span>
					</label>
				))}
			</form>
			<SelectionBar
				target={handle.props.id}
				locale="en-US"
				aria-label="Monitors"
				selectedLabel="{count} selected"
				clearedLabel="Selection cleared"
			>
				<SelectionBar.Pagination>
					<SelectionBar.Summary>Viewing 1–5 of 1,213</SelectionBar.Summary>
					<SelectionBar.Previous aria-label="Previous page" />
					<SelectionBar.Next href="/monitors?page=2" aria-label="Next page" />
				</SelectionBar.Pagination>
				<SelectionBar.Selection clearLabel="Clear selection">
					<SelectionBar.Action shortcut="p" name="intent" value="pause">
						<PauseIcon size={16} />
						Pause
					</SelectionBar.Action>
					<SelectionBar.Action shortcut="a" name="intent" value="archive">
						<ArchiveIcon size={16} />
						Archive
					</SelectionBar.Action>
					<SelectionBar.Action shortcut="x" name="intent" value="delete" danger>
						<TrashIcon size={16} />
						Delete
					</SelectionBar.Action>
				</SelectionBar.Selection>
			</SelectionBar>
		</div>
	);
}

export default {
	nothingSelected: () => <MonitorList id="monitors-bulk" checked={[]} />,
	twoSelected: () => <MonitorList id="monitors-bulk-checked" checked={["checkout", "search"]} />,
} satisfies Stories;
