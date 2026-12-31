/**
 * The command that installs three packages in every package manager, and the one that adds them for
 * development only.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { InstallCommand } from "./install-command.js";

/** The copy strings every block carries. */
const LABELS = { copy: "Copy code", copied: "Copied" };

export default {
	dependencies: () => (
		<InstallCommand
			packages={["@sdxc/ui", "@sdxc/u", "@sdxc/icons"]}
			aria-label="Package manager"
			labels={LABELS}
		>
			Terminal
		</InstallCommand>
	),
	devDependencies: () => (
		<InstallCommand
			packages={["vite-plus", "@cloudflare/vite-plugin"]}
			dev
			aria-label="Package manager"
			labels={LABELS}
		>
			Terminal
		</InstallCommand>
	),
} satisfies Stories;
