/**
 * The way to the page before and the page after, at both ends of the docs, and with titles that
 * wrap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { DocsPager } from "./docs-pager.js";

export default {
	bothWays: () => (
		<DocsPager aria-label="Pagination">
			<DocsPager.Link direction="previous" href="/docs/monitors/add">
				<DocsPager.Label>Previous</DocsPager.Label>
				<DocsPager.Title>Add a monitor</DocsPager.Title>
			</DocsPager.Link>
			<DocsPager.Link direction="next" href="/docs/alerts/on-call">
				<DocsPager.Label>
					Next
					<DocsPager.Section>Alerts</DocsPager.Section>
				</DocsPager.Label>
				<DocsPager.Title>Route alerts to the person on call</DocsPager.Title>
			</DocsPager.Link>
		</DocsPager>
	),
	firstPage: () => (
		<DocsPager aria-label="Pagination">
			<DocsPager.Link direction="next" href="/docs/monitors/add">
				<DocsPager.Label>Next</DocsPager.Label>
				<DocsPager.Title>Add a monitor</DocsPager.Title>
			</DocsPager.Link>
		</DocsPager>
	),
	lastPage: () => (
		<DocsPager aria-label="Pagination">
			<DocsPager.Link direction="previous" href="/docs/troubleshooting/false-alerts">
				<DocsPager.Label>Previous</DocsPager.Label>
				<DocsPager.Title>I'm getting alerts but my site is up</DocsPager.Title>
			</DocsPager.Link>
		</DocsPager>
	),
	longTitles: () => (
		<DocsPager aria-label="Pagination">
			<DocsPager.Link direction="previous" href="/docs/maintenance">
				<DocsPager.Label>Previous</DocsPager.Label>
				<DocsPager.Title>
					Schedule maintenance windows so a planned deploy never pages the person on call
				</DocsPager.Title>
			</DocsPager.Link>
			<DocsPager.Link direction="next" href="/docs/status-pages/domains">
				<DocsPager.Label>
					Next
					<DocsPager.Section>Status pages</DocsPager.Section>
				</DocsPager.Label>
				<DocsPager.Title>
					Serve your status page from a domain of your own with a certificate we renew
				</DocsPager.Title>
			</DocsPager.Link>
		</DocsPager>
	),
} satisfies Stories;
