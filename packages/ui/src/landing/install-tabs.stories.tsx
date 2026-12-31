/**
 * One install line per package manager, with a tab for each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { InstallTabs } from "./install-tabs.js";

export default {
	packageManagers: () => (
		<InstallTabs name="install" aria-label="Package manager">
			<InstallTabs.Option value="npm" defaultChecked>
				<InstallTabs.Label>npm</InstallTabs.Label>
				<InstallTabs.Panel>
					<InstallTabs.Command>npm add @beacon/cli</InstallTabs.Command>
				</InstallTabs.Panel>
			</InstallTabs.Option>
			<InstallTabs.Option value="bun">
				<InstallTabs.Label>bun</InstallTabs.Label>
				<InstallTabs.Panel>
					<InstallTabs.Command>bun add @beacon/cli</InstallTabs.Command>
				</InstallTabs.Panel>
			</InstallTabs.Option>
			<InstallTabs.Option value="pnpm">
				<InstallTabs.Label>pnpm</InstallTabs.Label>
				<InstallTabs.Panel>
					<InstallTabs.Command>pnpm add @beacon/cli</InstallTabs.Command>
				</InstallTabs.Panel>
			</InstallTabs.Option>
		</InstallTabs>
	),
} satisfies Stories;
