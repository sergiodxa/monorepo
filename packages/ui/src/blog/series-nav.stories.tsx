/**
 * A post's place in its series in the middle, at the end, and with the parts folded under the
 * series' name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { SeriesNav } from "./series-nav.js";

/** The series' parts, in order. */
const PARTS = [
	{ title: "Why a queue at all", href: "/job-queue-1" },
	{ title: "One table, three states", href: "/job-queue-2" },
	{ title: "Retries without a thundering herd", href: "/job-queue-3" },
	{ title: "Watching it in production", href: "/job-queue-4" },
];

/** The box at a post's width, on the part counted by `current`. */
function QueueSeries(handle: Handle<{ current: number; children: RemixNode }>) {
	return () => (
		<SeriesNav
			current={handle.props.current}
			total={PARTS.length}
			mix={[is("full"), maxIs("30rem")]}
		>
			{handle.props.children}
		</SeriesNav>
	);
}

/** The series' name under the reader's progress. */
function SeriesHeader() {
	return () => (
		<SeriesNav.Header>
			<SeriesNav.Label>
				Series · <SeriesNav.Progress />
			</SeriesNav.Label>
			<SeriesNav.Title href="/series/job-queue">Building a job queue</SeriesNav.Title>
		</SeriesNav.Header>
	);
}

/** Every part, with the one being read marked. */
function SeriesParts(handle: Handle<{ current: number }>) {
	return () => (
		<SeriesNav.Parts>
			{PARTS.map((part, index) => (
				<SeriesNav.Part
					key={part.href}
					href={part.href}
					current={index + 1 === handle.props.current}
				>
					{part.title}
				</SeriesNav.Part>
			))}
		</SeriesNav.Parts>
	);
}

/** The way to the last part. */
function NextPart() {
	return () => (
		<SeriesNav.Next href="/job-queue-4">
			Next: Watching it in production <span aria-hidden="true">→</span>
		</SeriesNav.Next>
	);
}

export default {
	middle: () => (
		<QueueSeries current={3}>
			<SeriesHeader />
			<SeriesParts current={3} />
			<NextPart />
		</QueueSeries>
	),
	lastPart: () => (
		<QueueSeries current={4}>
			<SeriesHeader />
			<SeriesParts current={4} />
			<SeriesNav.Last>You have reached the end of the series.</SeriesNav.Last>
		</QueueSeries>
	),
	folded: () => (
		<QueueSeries current={3}>
			<SeriesNav.Disclosure open={false}>
				<SeriesNav.Summary>
					<SeriesHeader />
				</SeriesNav.Summary>
				<SeriesParts current={3} />
			</SeriesNav.Disclosure>
			<NextPart />
		</QueueSeries>
	),
} satisfies Stories;
