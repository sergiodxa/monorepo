/**
 * Links drawn as buttons: every variant, color and size, a download, and one that leads nowhere yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { DownloadIcon, PlusIcon } from "@sdxc/icons";
import { flexWrap, hstack } from "@sdxc/u/layout";

import { LinkButton } from "./link-button.js";

export default {
	variants: () => (
		<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
			<LinkButton href="/projects/new">
				<PlusIcon />
				Create project
			</LinkButton>
			<LinkButton href="/docs" color="neutral" variant="outline">
				Read the docs
			</LinkButton>
			<LinkButton href="/tour" color="neutral" variant="surface">
				Take the tour
			</LinkButton>
			<LinkButton href="/projects" color="neutral" variant="ghost">
				Cancel
			</LinkButton>
		</div>
	),
	colors: () => (
		<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
			<LinkButton href="/projects/new">Create project</LinkButton>
			<LinkButton href="/projects" color="neutral">
				All projects
			</LinkButton>
			<LinkButton href="/billing/upgrade" color="success">
				Upgrade plan
			</LinkButton>
			<LinkButton href="/billing/card" color="warning">
				Update card
			</LinkButton>
			<LinkButton href="/settings/danger" color="danger">
				Delete workspace
			</LinkButton>
		</div>
	),
	sizes: () => (
		<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
			<LinkButton href="/projects/new" size="sm">
				Small
			</LinkButton>
			<LinkButton href="/projects/new" size="md">
				Medium
			</LinkButton>
			<LinkButton href="/projects/new" size="lg">
				Large
			</LinkButton>
		</div>
	),
	unavailable: () => (
		<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
			<LinkButton href="/sitemap.xml" download>
				<DownloadIcon />
				Download sitemap
			</LinkButton>
			<LinkButton download aria-disabled="true">
				<DownloadIcon />
				Download usage report
			</LinkButton>
		</div>
	),
} satisfies Stories;
