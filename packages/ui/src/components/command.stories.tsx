/**
 * A workspace's commands to search and run with the arrow keys and Enter, and the panel when nothing
 * matches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import {
	ExternalLinkIcon,
	FilePlusIcon,
	GitBranchIcon,
	MoonIcon,
	RocketIcon,
	SettingsIcon,
	TerminalIcon,
	UsersIcon,
} from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { text, textAlign } from "@sdxc/u/typography";

import { FilterModel } from "../behaviors/index.js";
import { commandFilter, commandKeys } from "../mixins/index.js";

import { Command } from "./command.js";
import { Keyboard } from "./keyboard.js";

/** Every action the palette offers, in the order a workspace lists them. */
const ACTIONS = [
	{ id: "new-doc", label: "New document", hint: "⌘N", Icon: FilePlusIcon },
	{ id: "new-branch", label: "New branch from main", hint: "⌘⇧B", Icon: GitBranchIcon },
	{ id: "invite", label: "Invite a teammate", hint: "", Icon: UsersIcon },
	{ id: "deploy", label: "Deploy to production", hint: "⌘⇧D", Icon: RocketIcon },
	{ id: "logs", label: "Open deploy logs", hint: "", Icon: TerminalIcon },
	{ id: "settings", label: "Workspace settings", hint: "⌘,", Icon: SettingsIcon },
	{ id: "theme", label: "Switch to dark theme", hint: "", Icon: MoonIcon },
	{ id: "status", label: "Open status page", hint: "", Icon: ExternalLinkIcon },
];

/** A palette hydrated so the query and the arrow keys drive it, naming the action that ran. */
export const WorkspaceCommands = clientEntry(
	import.meta.url,
	function WorkspaceCommands(handle: Handle) {
		let model = new FilterModel();
		let ran: string | null = null;

		return () => (
			<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("26rem")]}>
				<Command aria-label="Workspace commands" mix={[commandFilter(model), commandKeys(model)]}>
					<Command.Input
						type="search"
						aria-label="Workspace commands"
						placeholder="Type a command or search…"
					/>
					<Command.List>
						{ACTIONS.map((action) => (
							<Command.Item key={action.id} id={`command-${action.id}`} value={action.label}>
								<button
									type="button"
									mix={[
										hstack({ gap: 3, align: "center" }),
										is("100%"),
										on<HTMLButtonElement, "click">("click", () => {
											ran = action.label;
											void handle.update();
										}),
									]}
								>
									<action.Icon size={16} aria-hidden="true" />
									<span mix={[is("100%"), textAlign("start"), text("sm")]}>{action.label}</span>
									{action.hint ? <Keyboard>{action.hint}</Keyboard> : null}
								</button>
							</Command.Item>
						))}
					</Command.List>
					<Command.Empty hidden>No command matches that.</Command.Empty>
				</Command>
				<p mix={[text("sm"), fg("neutral")]}>
					{ran === null ? "Arrow keys move the active row; Enter runs it." : `Ran: ${ran}`}
				</p>
			</div>
		);
	},
);

export default {
	workspaceCommands: () => <WorkspaceCommands />,
	noMatches: () => (
		<Command aria-label="Workspace commands" mix={maxIs("26rem")}>
			<Command.Input type="search" aria-label="Workspace commands" defaultValue="refund" />
			<Command.Empty>No command matches that.</Command.Empty>
		</Command>
	),
} satisfies Stories;
