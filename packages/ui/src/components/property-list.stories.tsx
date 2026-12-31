/**
 * A monitor's properties as rows, one of them edited in place and one empty, and a customer's as
 * tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { border, fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, m, maxIs, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Avatar } from "./avatar.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Link } from "./link.js";
import { PropertyList } from "./property-list.js";

/** Who can own the monitor, each with what owning it means for them. */
const OWNERS = [
	{ value: "ana", name: "Ana Souza", note: "On call this week · gets every alert" },
	{ value: "bruno", name: "Bruno Lima", note: "Platform team · alerts in business hours" },
	{ value: "none", name: "No owner", note: "Alerts go to the team channel only" },
];

/** The form the owner's popover holds. */
function OwnerForm() {
	return () => (
		<form method="post" action="/monitors/api/owner" mix={vstack({ gap: 3 })}>
			<fieldset mix={[vstack({ gap: 2 }), m(0), p(0), is("full"), border({ width: 0 })]}>
				<legend mix={[text("xs"), weight("semibold"), fg("neutral.muted")]}>Owner</legend>
				{OWNERS.map((owner) => (
					<label key={owner.value} mix={[hstack({ gap: 2, align: "start" }), weight("medium")]}>
						<input
							type="radio"
							name="owner"
							value={owner.value}
							defaultChecked={owner.value === "ana"}
						/>
						<span mix={vstack({ gap: 0 })}>
							{owner.name}
							<span mix={[text("xs"), weight("normal"), fg("neutral.muted")]}>{owner.note}</span>
						</span>
					</label>
				))}
			</fieldset>
			<Button type="submit" size="sm">
				Save
			</Button>
		</form>
	);
}

export default {
	rows: () => (
		<PropertyList mix={maxIs("28rem")}>
			<PropertyList.Item>
				<PropertyList.Label>Status</PropertyList.Label>
				<PropertyList.Value>
					<Badge color="success">Up</Badge>
				</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>URL</PropertyList.Label>
				<PropertyList.Value>
					<Link href="#api">api.example.com/health</Link>
				</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Interval</PropertyList.Label>
				<PropertyList.Value>30 seconds</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Owner</PropertyList.Label>
				<PropertyList.Value>
					<PropertyList.Edit popovertarget="edit-owner" label="Edit owner">
						<Avatar size="sm">
							<Avatar.Fallback>AS</Avatar.Fallback>
						</Avatar>
						Ana Souza
					</PropertyList.Edit>
					<PropertyList.Popover id="edit-owner" aria-label="Edit owner">
						<OwnerForm />
					</PropertyList.Popover>
				</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Escalation</PropertyList.Label>
				<PropertyList.Value>
					<PropertyList.Empty>No policy</PropertyList.Empty>
				</PropertyList.Value>
			</PropertyList.Item>
		</PropertyList>
	),
	tiles: () => (
		<PropertyList variant="tiles">
			<PropertyList.Item>
				<PropertyList.Label>Plan</PropertyList.Label>
				<PropertyList.Value>Team, yearly</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Monthly revenue</PropertyList.Label>
				<PropertyList.Value>$1,240</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Seats</PropertyList.Label>
				<PropertyList.Value>18 of 25</PropertyList.Value>
			</PropertyList.Item>
			<PropertyList.Item>
				<PropertyList.Label>Open tickets</PropertyList.Label>
				<PropertyList.Value>
					<PropertyList.Empty>None</PropertyList.Empty>
				</PropertyList.Value>
			</PropertyList.Item>
		</PropertyList>
	),
} satisfies Stories;
