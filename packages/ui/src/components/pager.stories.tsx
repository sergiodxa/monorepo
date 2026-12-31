/**
 * Links to the neighbors of a page: newer and older pages of a feed, the first page with one way to
 * go, and the posts around another, by title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Pager } from "./pager.js";

export default {
	feed: () => (
		<Pager aria-label="Older and newer posts" mix={css({ maxInlineSize: "36rem" })}>
			<Pager.Previous href="?page=1">Newer</Pager.Previous>
			<Pager.Status>Page 2 of 5</Pager.Status>
			<Pager.Next href="?page=3">Older</Pager.Next>
		</Pager>
	),
	firstPage: () => (
		<Pager aria-label="Older and newer posts" mix={css({ maxInlineSize: "36rem" })}>
			<Pager.Status>Page 1 of 5</Pager.Status>
			<Pager.Next href="?page=2">Older</Pager.Next>
		</Pager>
	),
	neighborPosts: () => (
		<Pager
			aria-label="More posts"
			mix={css({
				maxInlineSize: "36rem",
				"--ui-pager-link-inline-size": "100%",
				"--ui-pager-link-padding": "0.875rem 1rem",
			})}
		>
			<Pager.Previous href="?post=tuning-a-cache">
				<Pager.Caption>Previous</Pager.Caption>
				<Pager.Label>Tuning a cache by hand</Pager.Label>
			</Pager.Previous>
			<Pager.Next href="?post=quiet-deploys">
				<Pager.Caption>Next</Pager.Caption>
				<Pager.Label>Quiet deploys on a Friday, and the long weekend that follows</Pager.Label>
			</Pager.Next>
		</Pager>
	),
	stacked: () => (
		<Pager
			aria-label="More posts"
			layout="stack"
			mix={css({ maxInlineSize: "20rem", "--ui-pager-link-inline-size": "100%" })}
		>
			<Pager.Previous href="?post=tuning-a-cache">
				<Pager.Caption>Previous</Pager.Caption>
				<Pager.Label>Tuning a cache by hand</Pager.Label>
			</Pager.Previous>
			<Pager.Next href="?post=quiet-deploys">
				<Pager.Caption>Next</Pager.Caption>
				<Pager.Label>Quiet deploys on a Friday</Pager.Label>
			</Pager.Next>
		</Pager>
	),
} satisfies Stories;
