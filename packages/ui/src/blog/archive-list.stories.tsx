/**
 * Two years of posts under their headings with links to jump between them, and a busy month whose
 * long titles wrap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { Badge } from "../components/badge.js";

import { ArchiveList } from "./archive-list.js";

/** The posts of the busy month, two of them with titles longer than a line. */
const NOVEMBER = [
	{
		date: "2026-11-24",
		kind: "Tutorial",
		title: "Move a table to a new shape while the app keeps reading and writing the old one",
		href: "/expand-contract",
	},
	{
		date: "2026-11-18",
		kind: "Tutorial",
		title: "Retries without a thundering herd",
		href: "/retries",
	},
	{
		date: "2026-11-03",
		kind: "Link",
		title: "A careful account of what every browser does with a stylesheet it has already seen",
		href: "/stylesheet-caching",
	},
];

export default {
	byYear: () => (
		<ArchiveList mix={[is("full"), maxIs("40rem")]}>
			<ArchiveList.Jump>
				<ArchiveList.JumpLink href="#2026">2026</ArchiveList.JumpLink>
				<ArchiveList.JumpLink href="#2025">2025</ArchiveList.JumpLink>
			</ArchiveList.Jump>
			<ArchiveList.Group id="2026">
				<ArchiveList.Heading>
					2026 <ArchiveList.Count>3 posts</ArchiveList.Count>
				</ArchiveList.Heading>
				<ArchiveList.Entries>
					<ArchiveList.Entry>
						<ArchiveList.Day date="2026-11-18" />
						<ArchiveList.Kind>Tutorial</ArchiveList.Kind>
						<ArchiveList.Main>
							<ArchiveList.Title href="/retries">
								Retries without a thundering herd
							</ArchiveList.Title>
							<ArchiveList.Extra>
								<Badge>Updated</Badge>
							</ArchiveList.Extra>
						</ArchiveList.Main>
					</ArchiveList.Entry>
					<ArchiveList.Entry>
						<ArchiveList.Day date="2026-10-02" />
						<ArchiveList.Kind>Note</ArchiveList.Kind>
						<ArchiveList.Title href="/idempotency">Idempotency keys, briefly</ArchiveList.Title>
					</ArchiveList.Entry>
					<ArchiveList.Entry>
						<ArchiveList.Day date="2026-08-21" />
						<ArchiveList.Kind>Link</ArchiveList.Kind>
						<ArchiveList.Title href="/rfc-caching">
							What the RFC says about caching
						</ArchiveList.Title>
					</ArchiveList.Entry>
				</ArchiveList.Entries>
			</ArchiveList.Group>
			<ArchiveList.Group id="2025">
				<ArchiveList.Heading>
					2025 <ArchiveList.Count>2 posts</ArchiveList.Count>
				</ArchiveList.Heading>
				<ArchiveList.Entries>
					<ArchiveList.Entry>
						<ArchiveList.Day date="2025-12-30" />
						<ArchiveList.Kind>Essay</ArchiveList.Kind>
						<ArchiveList.Title href="/year-review">A year of small services</ArchiveList.Title>
					</ArchiveList.Entry>
					<ArchiveList.Entry>
						<ArchiveList.Day date="2025-06-11" />
						<ArchiveList.Kind>Tutorial</ArchiveList.Kind>
						<ArchiveList.Title href="/wide-events">Logging one line per request</ArchiveList.Title>
					</ArchiveList.Entry>
				</ArchiveList.Entries>
			</ArchiveList.Group>
		</ArchiveList>
	),
	longTitles: () => (
		<ArchiveList mix={[is("full"), maxIs("40rem")]}>
			<ArchiveList.Group id="2026-11">
				<ArchiveList.Heading>
					November 2026 <ArchiveList.Count>{NOVEMBER.length} posts</ArchiveList.Count>
				</ArchiveList.Heading>
				<ArchiveList.Entries>
					{NOVEMBER.map((post) => (
						<ArchiveList.Entry key={post.href}>
							<ArchiveList.Day date={post.date} />
							<ArchiveList.Kind>{post.kind}</ArchiveList.Kind>
							<ArchiveList.Title href={post.href}>{post.title}</ArchiveList.Title>
						</ArchiveList.Entry>
					))}
				</ArchiveList.Entries>
			</ArchiveList.Group>
		</ArchiveList>
	),
} satisfies Stories;
