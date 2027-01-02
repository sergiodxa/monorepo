/**
 * The account menus the demo apps share, opened by the controls their shells put them on: the
 * workspaces of an invented person, and the person's own menu with and without pages of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button } from "@sdxc/ui";

import { UserMenu, WorkspaceMenu } from "~/resources/views/demo-apps/account-menus";

export default {
	workspace: () => (
		<div data-story-press="button">
			<Button commandfor="workspaces" command="toggle-popover">
				Orchard
			</Button>
			<WorkspaceMenu
				id="workspaces"
				label="Switch workspace"
				current={{ name: "Orchard", href: "/" }}
				others={["Lumen Harbor", "Field notes"]}
			/>
		</div>
	),
	user: () => (
		<div data-story-press="button" style="padding-block-start: 16rem">
			<Button commandfor="account" command="toggle-popover">
				Noor Haddad
			</Button>
			<UserMenu
				id="account"
				label="Account"
				profileHref="/profile"
				settingsHref="/settings"
				helpId="help"
			/>
		</div>
	),
	userWithoutPages: () => (
		<div data-story-press="button" style="padding-block-start: 16rem">
			<Button commandfor="account" command="toggle-popover">
				Noor Haddad
			</Button>
			<UserMenu id="account" label="Account" helpId="help" />
		</div>
	),
} satisfies Stories;
