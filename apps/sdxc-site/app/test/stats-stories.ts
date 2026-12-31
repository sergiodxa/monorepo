/**
 * The numbers the stats stories draw: a month and a half of invented downloads for a few packages,
 * and what GitHub, deps.dev and the site itself counted beside them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AdoptionSnapshot } from "~/app/services/adoption";
import type { GitHubStatsSnapshot, TrafficDay } from "~/app/services/github-stats";
import type { NpmStatsSnapshot, PackageStats } from "~/app/services/npm-stats";
import type { SiteEventsSnapshot } from "~/app/services/site-events";

import { daysBetween } from "~/app/services/npm-stats";

/** The days every series covers, which make each chart the same on every run. */
export const STORY_DAYS = daysBetween("2026-10-22", "2026-12-20");

/** A series that climbs, dips on weekends and never repeats a value for long. */
export function storySeries(scale: number): number[] {
	return STORY_DAYS.map((_, index) => {
		let weekday = index % 7 < 5 ? 1 : 0.35;
		return Math.round(scale * weekday * (0.4 + index / 40 + ((index * 7) % 11) / 20));
	});
}

/** One package's stored counts, with releases and installs per version. */
export function storyPackage(directory: string, scale: number): PackageStats {
	return {
		name: `@sdxc/${directory}`,
		directory,
		daily: storySeries(scale),
		createdAt: "2026-09-04T09:00:00Z",
		latest: "2026.12.19",
		latestPublishedAt: "2026-12-19T09:00:00Z",
		versions: 21,
		unpackedSize: 148_320,
		versionDownloads: { "2026.12.19": 320, "2026.12.12": 140, "2026.11.30": 61, "2026.10.2": 9 },
		through: "2026-12-20",
		jsdelivr: storySeries(scale / 4),
		sizes: [
			{ version: "2026.10.2", publishedAt: "2026-10-02", unpackedSize: 96_000 },
			{ version: "2026.11.30", publishedAt: "2026-11-30", unpackedSize: 121_500 },
			{ version: "2026.12.19", publishedAt: "2026-12-19", unpackedSize: 148_320 },
		],
		upgrades: [
			{ day: "2026-12-06", latest: "2026.11.30", share: 0.42 },
			{ day: "2026-12-13", latest: "2026.12.12", share: 0.55 },
			{ day: "2026-12-20", latest: "2026.12.19", share: 0.6 },
		],
	};
}

/** A package published today: its name and nothing counted yet. */
export const STORY_NEW_PACKAGE: PackageStats = {
	name: "@sdxc/web-push-notifications",
	directory: "web-push-notifications",
	daily: STORY_DAYS.map(() => 0),
	createdAt: null,
	latest: null,
	latestPublishedAt: null,
	versions: 0,
	unpackedSize: null,
	versionDownloads: {},
	through: "2026-12-20",
};

/** What npm counted for the whole collection. */
export const STORY_NPM: NpmStatsSnapshot = {
	fetchedAt: "2026-12-21T06:30:00Z",
	days: STORY_DAYS,
	packages: [
		storyPackage("result", 900),
		storyPackage("markdown", 410),
		storyPackage("jobs", 95),
		storyPackage("cloudflare-mocks", 12),
		STORY_NEW_PACKAGE,
	],
};

/** Who depends on the collection, as deps.dev and code search found them. */
export const STORY_ADOPTION: AdoptionSnapshot = {
	fetchedAt: "2026-12-21T06:30:00Z",
	packages: [
		{
			directory: "result",
			name: "@sdxc/result",
			version: "2026.12.19",
			directDependents: 74,
			collectionDependents: 61,
			outsideDependents: 13,
		},
		{
			directory: "markdown",
			name: "@sdxc/markdown",
			version: "2026.12.19",
			directDependents: 9,
			collectionDependents: 6,
			outsideDependents: 3,
		},
		{
			directory: "jobs",
			name: "@sdxc/jobs",
			version: "2026.12.19",
			directDependents: 2,
			collectionDependents: 2,
			outsideDependents: 0,
		},
	],
	missing: ["web-push-notifications"],
	repositories: [
		{
			fullName: "example/storefront",
			url: "https://example.com/storefront",
			paths: ["package.json", "packages/checkout/package.json"],
			packages: ["@sdxc/jobs", "@sdxc/result"],
		},
		{
			fullName: "example-research-collective/a-repository-with-a-long-name",
			url: "https://example.com/long",
			paths: ["apps/dashboard/package.json"],
			packages: [],
		},
	],
	repositoriesNote: null,
};

/** Views or clones per day, the distinct people a share of them. */
function storyTraffic(scale: number): TrafficDay[] {
	return storySeries(scale).map((count, index) => ({
		day: STORY_DAYS[index] ?? "",
		count,
		uniques: Math.round(count / 3),
	}));
}

/** Stars and traffic, as GitHub reports them to the repository's owner. */
export const STORY_GITHUB: GitHubStatsSnapshot = {
	fetchedAt: "2026-12-21T06:30:00Z",
	stars: [
		{ day: "2026-10-24", count: 3 },
		{ day: "2026-11-11", count: 12 },
		{ day: "2026-12-02", count: 5 },
		{ day: "2026-12-18", count: 1 },
	],
	trafficReadable: true,
	traffic: {
		views: storyTraffic(60),
		clones: storyTraffic(20),
		views14: { count: 1240, uniques: 312 },
		clones14: { count: 402, uniques: 88 },
		referrers: [
			{ name: "Google", title: null, count: 210, uniques: 98 },
			{ name: "news.example.com", title: null, count: 74, uniques: 60 },
		],
		paths: [
			{ name: "/sergiodxa/monorepo", title: "The monorepo", count: 540, uniques: 201 },
			{
				name: "/sergiodxa/monorepo/blob/main/packages/result/README.md",
				title: "The README of the result package, whose title is long enough to wrap",
				count: 91,
				uniques: 44,
			},
		],
	},
};

/** What readers and agents searched for on the site. */
export const STORY_EVENTS: SiteEventsSnapshot = {
	days: STORY_DAYS.slice(-30),
	searches: { page: 120, dialog: 860, search_docs: 240, search_packages: 31 },
	hitCount: 1102,
	hits: [
		{ query: "result", count: 84, surfaces: ["dialog", "page"], lastSeen: "2026-12-20" },
		{
			query: "how do i verify the signature of an inbound webhook",
			count: 19,
			surfaces: ["search_docs"],
			lastSeen: "2026-12-19",
		},
	],
	missCount: 149,
	misses: [
		{ query: "graphql", count: 22, surfaces: ["dialog"], lastSeen: "2026-12-18" },
		{
			query: "postgres pool",
			count: 7,
			surfaces: ["dialog", "search_docs"],
			lastSeen: "2026-12-11",
		},
	],
	rejectedCount: 12,
	toolCallCount: 511,
	tools: [
		{ name: "search_docs", count: 240 },
		{ name: "get_package", count: 201 },
	],
	packages: [
		{ name: "@sdxc/result", count: 61 },
		{ name: "@sdxc/graphql", count: 4 },
	],
};
