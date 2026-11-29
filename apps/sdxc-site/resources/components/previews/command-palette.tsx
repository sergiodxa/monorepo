/**
 * Live preview for `CommandPalette`: an ops dashboard's palette that goes to monitors and
 * incidents, creates a monitor, pauses every check, copies the account ID and opens a nested
 * Switch Team page, opened from a trigger that shows its key.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	ActivityIcon,
	CirclePauseIcon,
	CopyIcon,
	PlusIcon,
	SirenIcon,
	UsersIcon,
} from "@sdxc/icons";
import { CommandPalette } from "@sdxc/ui/app/command-palette";

/** The source the page shows, matching the markup below. */
const CODE = `<CommandPalette.Trigger for="ops-palette" shortcut="mod+shift+k">Search or jump to…</CommandPalette.Trigger>

<form id="pause-all" method="post" action="/monitors/pause-all" hidden></form>

<CommandPalette
	id="ops-palette"
	shortcut="mod+shift+k"
	recent={["go-incidents", "create-monitor"]}
	remember="pulse:palette"
	labels={{
		title: "Command menu",
		open: "Open command menu",
		placeholder: "Search monitors or run a command…",
		results: "{count} results",
		back: "Back",
		close: "Close",
	}}
>
	<CommandPalette.List>
		<CommandPalette.Recent>Recent</CommandPalette.Recent>
		<CommandPalette.Group>
			<CommandPalette.GroupHeading>Navigation</CommandPalette.GroupHeading>
			<CommandPalette.Item id="go-monitors" label="Go to Monitors" href="/monitors" shortcut="g m">
				<CommandPalette.ItemIcon><ActivityIcon size={16} /></CommandPalette.ItemIcon>
				<CommandPalette.ItemTitle>Go to Monitors</CommandPalette.ItemTitle>
			</CommandPalette.Item>
			<CommandPalette.Item id="go-incidents" label="Go to Incidents" href="/incidents" shortcut="g i">
				<CommandPalette.ItemIcon><SirenIcon size={16} /></CommandPalette.ItemIcon>
				<CommandPalette.ItemTitle>Go to Incidents</CommandPalette.ItemTitle>
			</CommandPalette.Item>
		</CommandPalette.Group>
		<CommandPalette.Group>
			<CommandPalette.GroupHeading>Monitors</CommandPalette.GroupHeading>
			<CommandPalette.Item id="create-monitor" label="Create Monitor" keywords={["new", "check", "add"]} href="/monitors/new" shortcut="c">
				<CommandPalette.ItemIcon><PlusIcon size={16} /></CommandPalette.ItemIcon>
				<CommandPalette.ItemTitle>Create Monitor</CommandPalette.ItemTitle>
			</CommandPalette.Item>
			<CommandPalette.Item id="pause-all" label="Pause All Monitors" form="pause-all">
				<CommandPalette.ItemIcon><CirclePauseIcon size={16} /></CommandPalette.ItemIcon>
				<CommandPalette.ItemTitle>Pause All Monitors</CommandPalette.ItemTitle>
				<CommandPalette.ItemDescription>Stops every check until resumed</CommandPalette.ItemDescription>
			</CommandPalette.Item>
		</CommandPalette.Group>
		<CommandPalette.Group>
			<CommandPalette.GroupHeading>Account</CommandPalette.GroupHeading>
			<CommandPalette.Item id="copy-account-id" label="Copy Account ID" keywords={["clipboard"]} command="--copy-account-id" commandfor="account">
				<CommandPalette.ItemIcon><CopyIcon size={16} /></CommandPalette.ItemIcon>
				<CommandPalette.ItemTitle>Copy Account ID</CommandPalette.ItemTitle>
			</CommandPalette.Item>
			<CommandPalette.Item id="switch-team" label="Switch Team…" page="teams">
				<CommandPalette.ItemIcon><UsersIcon size={16} /></CommandPalette.ItemIcon>
				<CommandPalette.ItemTitle>Switch Team…</CommandPalette.ItemTitle>
			</CommandPalette.Item>
		</CommandPalette.Group>
		<CommandPalette.Page id="teams" aria-label="Switch Team" placeholder="Search teams…">
			<CommandPalette.Item id="team-acme" label="Acme Ops" href="/teams/acme">
				<CommandPalette.ItemTitle>Acme Ops</CommandPalette.ItemTitle>
			</CommandPalette.Item>
			<CommandPalette.Item id="team-globex" label="Globex Infrastructure" href="/teams/globex">
				<CommandPalette.ItemTitle>Globex Infrastructure</CommandPalette.ItemTitle>
			</CommandPalette.Item>
			<CommandPalette.Item id="team-paris" label="Équipe Paris" href="/teams/paris">
				<CommandPalette.ItemTitle>Équipe Paris</CommandPalette.ItemTitle>
			</CommandPalette.Item>
		</CommandPalette.Page>
	</CommandPalette.List>
	<CommandPalette.Empty>
		<CommandPalette.EmptyTitle>No commands match <CommandPalette.Query /></CommandPalette.EmptyTitle>
		<CommandPalette.EmptyHint>Try a monitor name, or “create”.</CommandPalette.EmptyHint>
	</CommandPalette.Empty>
</CommandPalette>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div id="account">
			<CommandPalette.Trigger for="ops-palette" shortcut="mod+shift+k">
				Search or jump to…
			</CommandPalette.Trigger>

			<form id="pause-all" method="post" action="/examples/monitors/pause-all" hidden />

			<CommandPalette
				id="ops-palette"
				shortcut="mod+shift+k"
				recent={["go-incidents", "create-monitor"]}
				remember="sdxc-preview:palette"
				labels={{
					title: "Command menu",
					open: "Open command menu",
					placeholder: "Search monitors or run a command…",
					results: "{count} results",
					back: "Back",
					close: "Close",
				}}
			>
				<CommandPalette.List>
					<CommandPalette.Recent>Recent</CommandPalette.Recent>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Navigation</CommandPalette.GroupHeading>
						<CommandPalette.Item
							id="go-monitors"
							label="Go to Monitors"
							href="/examples/monitors"
							shortcut="g m"
						>
							<CommandPalette.ItemIcon>
								<ActivityIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to Monitors</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item
							id="go-incidents"
							label="Go to Incidents"
							href="/examples/incidents"
							shortcut="g i"
						>
							<CommandPalette.ItemIcon>
								<SirenIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to Incidents</CommandPalette.ItemTitle>
						</CommandPalette.Item>
					</CommandPalette.Group>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Monitors</CommandPalette.GroupHeading>
						<CommandPalette.Item
							id="create-monitor"
							label="Create Monitor"
							keywords={["new", "check", "add"]}
							href="/examples/monitors/new"
							shortcut="c"
						>
							<CommandPalette.ItemIcon>
								<PlusIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Create Monitor</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item id="pause-all" label="Pause All Monitors" form="pause-all">
							<CommandPalette.ItemIcon>
								<CirclePauseIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Pause All Monitors</CommandPalette.ItemTitle>
							<CommandPalette.ItemDescription>
								Stops every check until resumed
							</CommandPalette.ItemDescription>
						</CommandPalette.Item>
					</CommandPalette.Group>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Account</CommandPalette.GroupHeading>
						<CommandPalette.Item
							id="copy-account-id"
							label="Copy Account ID"
							keywords={["clipboard"]}
							command="--copy-account-id"
							commandfor="account"
						>
							<CommandPalette.ItemIcon>
								<CopyIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Copy Account ID</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item id="switch-team" label="Switch Team…" page="teams">
							<CommandPalette.ItemIcon>
								<UsersIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Switch Team…</CommandPalette.ItemTitle>
						</CommandPalette.Item>
					</CommandPalette.Group>
					<CommandPalette.Page id="teams" aria-label="Switch Team" placeholder="Search teams…">
						<CommandPalette.Item id="team-acme" label="Acme Ops" href="/examples/teams/acme">
							<CommandPalette.ItemTitle>Acme Ops</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item
							id="team-globex"
							label="Globex Infrastructure"
							href="/examples/teams/globex"
						>
							<CommandPalette.ItemTitle>Globex Infrastructure</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item id="team-paris" label="Équipe Paris" href="/examples/teams/paris">
							<CommandPalette.ItemTitle>Équipe Paris</CommandPalette.ItemTitle>
						</CommandPalette.Item>
					</CommandPalette.Page>
				</CommandPalette.List>
				<CommandPalette.Empty>
					<CommandPalette.EmptyTitle>
						No commands match <CommandPalette.Query />
					</CommandPalette.EmptyTitle>
					<CommandPalette.EmptyHint>Try a monitor name, or “create”.</CommandPalette.EmptyHint>
				</CommandPalette.Empty>
			</CommandPalette>
		</div>
	),
};
