/**
 * A dashboard's cheat sheet behind its button or the ? key, and a list whose own keys join the
 * sheet once the page registers them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { KeyboardIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { borderEdge, fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, m, maxIs, p, pb, pi } from "@sdxc/u/size";
import { nowrap, tabularNums, text } from "@sdxc/u/typography";

import { Announcer } from "../behaviors/index.js";
import { Button } from "../components/button.js";
import { Input } from "../components/input.js";
import { Keyboard } from "../components/keyboard.js";

import { KeyboardHelp } from "./keyboard-help.js";
import { rowNavigation } from "./mixins/row-navigation.js";

/** The monitors the list shows, as an ops dashboard lists its checks. */
const MONITORS = [
	{ id: "api", name: "api.pulse.dev", status: "Up", latency: "84 ms" },
	{ id: "status", name: "status.pulse.dev", status: "Up", latency: "112 ms" },
	{ id: "cdn", name: "cdn.pulse.dev", status: "Degraded", latency: "640 ms" },
	{ id: "webhooks", name: "hooks.pulse.dev", status: "Down", latency: "—" },
];

/** A monitor list driven from the keyboard, with the help sheet that lists its keys. */
export const MonitorList = clientEntry(import.meta.url, function MonitorList(handle: Handle) {
	let announcer = new Announcer({ hold: 1200 });
	announcer.addEventListener("change", () => void handle.update());

	return () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), is("100%"), maxIs("32rem")]}>
			<div mix={[hstack({ gap: 2, align: "center" })]}>
				<Input
					id="monitor-search"
					type="search"
					aria-label="Search monitors"
					placeholder="Search monitors  /"
				/>
				<Button
					type="button"
					commandfor="list-keys"
					command="show-modal"
					variant="outline"
					color="neutral"
					size="sm"
				>
					Shortcuts
				</Button>
			</div>

			<ul
				aria-label="Monitors"
				mix={[
					p(0),
					rowNavigation({
						search: "monitor-search",
						announcer,
						labels: {
							group: "Monitors",
							next: "Next monitor",
							previous: "Previous monitor",
							open: "Open monitor",
							toggle: "Select monitor",
							search: "Search monitors",
							selected: "Selected",
							deselected: "Deselected",
						},
					}),
				]}
			>
				{MONITORS.map((monitor) => (
					<li
						key={monitor.id}
						mix={[
							hstack({ gap: 3, align: "center" }),
							pi(3),
							pb(2),
							text("sm"),
							borderEdge("block-end", { color: "neutral", width: 1 }),
						]}
					>
						<input
							type="checkbox"
							data-selection-item
							name="monitor"
							value={monitor.id}
							aria-label={`Select ${monitor.name}`}
						/>
						<a href={`/monitors/${monitor.id}`} mix={[is("100%")]}>
							{monitor.name}
						</a>
						<span mix={[fg("neutral.muted")]}>{monitor.status}</span>
						<span mix={[tabularNums(), nowrap(), fg("neutral.muted")]}>{monitor.latency}</span>
					</li>
				))}
			</ul>

			<p mix={[text("sm"), fg("neutral.muted")]}>
				Press j and k to move, x to select, Enter to open, / to search, ? for every key.
			</p>

			<div role="status" mix={[visuallyHidden()]}>
				{announcer.current?.text ?? ""}
			</div>

			<KeyboardHelp
				id="list-keys"
				labels={{
					title: "Keyboard shortcuts",
					close: "Close",
					or: "or",
					open: "Show keyboard shortcuts",
					general: "General",
					other: "More",
				}}
			/>
		</div>
	);
});

/** The keys of a monitoring app, with the button that lists them. */
function OpsKeys() {
	return () => (
		<div>
			<Button
				commandfor="ops-keys"
				command="show-modal"
				variant="outline"
				color="neutral"
				size="sm"
			>
				<KeyboardIcon size={16} aria-hidden="true" />
				Keyboard shortcuts
				<Keyboard mix={[m(0)]}>?</Keyboard>
			</Button>

			<KeyboardHelp
				id="ops-keys"
				labels={{
					title: "Keyboard shortcuts",
					close: "Close",
					or: "or",
					open: "Show keyboard shortcuts",
					general: "General",
					other: "More",
				}}
				groups={[
					{
						title: "Navigation",
						shortcuts: [
							{ keys: "g m", label: "Go to Monitors" },
							{ keys: "g i", label: "Go to Incidents" },
							{ keys: "g s", label: "Go to Status Pages" },
						],
					},
					{
						title: "Monitors",
						shortcuts: [
							{ keys: ["j", "arrowdown"], label: "Next monitor" },
							{ keys: ["k", "arrowup"], label: "Previous monitor" },
							{ keys: ["o", "enter"], label: "Open monitor" },
							{ keys: "x", label: "Select monitor" },
							{ keys: "c", label: "Create monitor" },
						],
					},
					{
						title: "General",
						shortcuts: [
							{ keys: "mod+k", label: "Open command menu" },
							{ keys: "/", label: "Search monitors" },
						],
					},
				]}
			/>
		</div>
	);
}

export default {
	cheatSheet: () => <OpsKeys />,
	keysOfAList: () => <MonitorList />,
	open: () => (
		<div data-story-press="[command=show-modal]">
			<OpsKeys />
		</div>
	),
} satisfies Stories;
