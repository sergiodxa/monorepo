/**
 * Hints for buttons that show only an icon. Point at a button, or reach it with Tab, and its hint
 * shows on its own side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { ArchiveIcon, SettingsIcon, StarIcon, TrashIcon } from "@sdxc/icons";
import { anchorName, hstack, positionAnchor } from "@sdxc/u/layout";

import { Toolbar } from "../app/toolbar.js";

import { Button } from "./button.js";
import { LinkButton } from "./link-button.js";
import { Tooltip } from "./tooltip.js";

/** The actions of the row, each with the hint that explains it. */
const ACTIONS = [
	{
		id: "star",
		icon: StarIcon,
		label: "Star",
		hint: "Keep this thread at the top of the list.",
		placement: "top",
		color: "neutral",
	},
	{
		id: "archive",
		icon: ArchiveIcon,
		label: "Archive",
		hint: "Move it out of the inbox. Nothing is deleted.",
		placement: "bottom",
		color: "neutral",
	},
	{
		id: "delete",
		icon: TrashIcon,
		label: "Delete",
		hint: "Delete for everyone.",
		placement: "right",
		color: "danger",
	},
] as const;

export default {
	threadActions: () => (
		<div mix={css({ paddingBlock: "3rem", paddingInlineStart: "6rem" })}>
			<Toolbar aria-label="Thread actions" mix={css({ inlineSize: "max-content" })}>
				{ACTIONS.map((action) => (
					<span key={action.id} mix={hstack({ gap: 0, align: "center" })}>
						<Button
							variant="ghost"
							size="sm"
							color={action.color}
							aria-label={action.label}
							aria-describedby={`tip-${action.id}`}
							mix={anchorName(`tip-${action.id}`)}
						>
							<action.icon />
						</Button>
						<Tooltip
							id={`tip-${action.id}`}
							placement={action.placement}
							mix={positionAnchor(`tip-${action.id}`)}
						>
							{action.hint}
						</Tooltip>
					</span>
				))}
			</Toolbar>
		</div>
	),
	withoutArrow: () => (
		<span mix={hstack({ gap: 0, align: "center" })}>
			<LinkButton
				href="/settings"
				variant="ghost"
				size="sm"
				aria-label="Settings"
				aria-describedby="tip-settings"
				mix={anchorName("tip-settings")}
			>
				<SettingsIcon aria-hidden="true" />
			</LinkButton>
			<Tooltip
				id="tip-settings"
				placement="right"
				showArrow={false}
				mix={positionAnchor("tip-settings")}
			>
				Workspace settings
			</Tooltip>
		</span>
	),
} satisfies Stories;
