/**
 * The install line a docs page prints for its packages, spelled by each package manager
 * in a synced set of code tabs: a reader who picks Bun once sees Bun in every install
 * line, on this page and the next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { CodeBlock } from "../components/code-block.js";

import type { CodeTabsPersistence } from "./mixins/code-tabs-sync.js";

import { CodeTabs } from "./code-tabs.js";

/** The managers on offer, in the order the strip reads; the first is the default choice. */
const PACKAGE_MANAGERS: readonly InstallCommand.Manager[] = ["npm", "pnpm", "yarn", "bun"];

/**
 * Prop types for {@link InstallCommand}.
 */
export namespace InstallCommand {
	/** A package manager the strip offers, which is also the value its sync key stores. */
	export type Manager = "npm" | "pnpm" | "yarn" | "bun";

	/** Props accepted by {@link InstallCommand}. */
	export interface Props extends Omit<TagProps<"form">, "children" | "aria-label"> {
		/** Package specifiers to install, such as `["@sdxc/ui", "remix@3.2.0"]`. */
		packages: readonly string[];
		/** Installs them as development dependencies. */
		dev?: boolean;
		/** Defaults to `package-manager`, so every install line on the site follows one choice. */
		syncKey?: string;
		/** Where the choice is remembered; see `CodeTabs`. Defaults to `local`. */
		persist?: CodeTabsPersistence;
		/** The manager to render selected, such as the one a cookie remembered. */
		selected?: string;
		/** The managers to offer, in order. Defaults to npm, pnpm, yarn and bun. */
		managers?: readonly Manager[];
		/** The header each block reads as, such as "Terminal"; without one the blocks have no header. */
		children?: string;
		labels: CodeBlock.Labels;
		/** Names the strip for assistive technology, such as "Package manager". */
		"aria-label": string;
	}
}

/**
 * Renders one terminal block per manager inside a synced {@link CodeTabs}, opened on
 * `selected` when it names an offered manager and on the first one otherwise.
 *
 * @param handle Runtime handle carrying the command's props.
 * @returns The render function producing the tabs.
 * @example
 * <InstallCommand packages={["@sdxc/ui"]} aria-label={t("packageManager")} labels={{ copy: t("copy"), copied: t("copied") }}>{t("terminal")}</InstallCommand>
 */
export function InstallCommand(handle: Handle<InstallCommand.Props>) {
	return () => {
		let {
			"aria-label": label,
			children: title,
			dev = false,
			labels,
			managers = PACKAGE_MANAGERS,
			packages,
			selected,
			syncKey = "package-manager",
			...rest
		} = handle.props;
		let opened = managers.some((manager) => manager === selected) ? selected : managers[0];

		return (
			<CodeTabs {...rest} syncKey={syncKey} selected={opened}>
				<CodeTabs.List aria-label={label}>
					{managers.map((manager) => (
						<CodeTabs.Tab key={manager} value={manager}>
							{manager}
						</CodeTabs.Tab>
					))}
				</CodeTabs.List>
				<CodeTabs.Panels>
					{managers.map((manager) => (
						<CodeTabs.Panel key={manager} value={manager}>
							<CodeBlock language="sh" code={installLine(manager, packages, dev)} labels={labels}>
								{title === undefined ? undefined : (
									<CodeBlock.Header>
										<CodeBlock.Title>{title}</CodeBlock.Title>
										<CodeBlock.Copy />
									</CodeBlock.Header>
								)}
							</CodeBlock>
						</CodeTabs.Panel>
					))}
				</CodeTabs.Panels>
			</CodeTabs>
		);
	};
}

/**
 * The install line `manager` spells: npm installs, every other manager adds, and all
 * four take `-D` for a development dependency.
 *
 * @example installLine("bun", ["@sdxc/ui"], true) // "bun add -D @sdxc/ui"
 */
export function installLine(
	manager: InstallCommand.Manager,
	packages: readonly string[],
	dev: boolean,
): string {
	let verb = manager === "npm" ? "install" : "add";
	return [manager, verb, ...(dev ? ["-D"] : []), ...packages].join(" ");
}
