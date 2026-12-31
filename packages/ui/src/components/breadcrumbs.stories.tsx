/**
 * The trail to a file with its middle folded away, the trail that ends on the page itself, and one
 * too long for a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HouseIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { hstack, shrink } from "@sdxc/u/layout";
import { pi } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { Breadcrumbs } from "./breadcrumbs.js";

/** Every folder above a deeply nested page, from the root down. */
const LONG_TRAIL = [
	"Acme Design",
	"Customer research",
	"Interviews with workspace owners",
	"September 2026",
	"Recordings and transcripts",
];

export default {
	collapsedMiddle: () => (
		<Breadcrumbs aria-label="Breadcrumb">
			<Breadcrumbs.List>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="/" mix={hstack({ gap: 1, align: "center" })}>
						<HouseIcon size={14} aria-hidden="true" mix={shrink()} />
						Workspace
					</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="/projects">Projects</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<span mix={[text("sm"), fg("neutral.muted"), pi(1)]} aria-label="4 collapsed folders">
						…
					</span>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="/projects/acme-web/src/components">components</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="/projects/acme-web/src/components/button.tsx" aria-current="page">
						button.tsx
					</Breadcrumbs.Link>
				</Breadcrumbs.Item>
			</Breadcrumbs.List>
		</Breadcrumbs>
	),
	endingOnTheCurrentPage: () => (
		<Breadcrumbs aria-label="Breadcrumb">
			<Breadcrumbs.List>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="/">Home</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Link href="/garden">Garden</Breadcrumbs.Link>
				</Breadcrumbs.Item>
				<Breadcrumbs.Item>
					<Breadcrumbs.Current>Index cards</Breadcrumbs.Current>
				</Breadcrumbs.Item>
			</Breadcrumbs.List>
		</Breadcrumbs>
	),
	longTrail: () => (
		<Breadcrumbs aria-label="Breadcrumb">
			<Breadcrumbs.List>
				{LONG_TRAIL.map((folder) => (
					<Breadcrumbs.Item key={folder}>
						<Breadcrumbs.Link href="/files">{folder}</Breadcrumbs.Link>
					</Breadcrumbs.Item>
				))}
				<Breadcrumbs.Item>
					<Breadcrumbs.Current>
						Notes from the billing walkthrough with Ana Ruiz
					</Breadcrumbs.Current>
				</Breadcrumbs.Item>
			</Breadcrumbs.List>
		</Breadcrumbs>
	),
} satisfies Stories;
