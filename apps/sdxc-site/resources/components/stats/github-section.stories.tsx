/**
 * Stars and traffic of the repository: known, not read yet, and with GitHub refusing the traffic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_GITHUB } from "~/app/test/stats-stories";
import GitHubSection from "~/resources/components/stats/github-section";

export default {
	usual: () => <GitHubSection snapshot={STORY_GITHUB} />,
	notReadYet: () => <GitHubSection snapshot={null} />,
	trafficRefused: () => (
		<GitHubSection snapshot={{ ...STORY_GITHUB, trafficReadable: false, traffic: null }} />
	),
	trafficKeptFromBefore: () => (
		<GitHubSection snapshot={{ ...STORY_GITHUB, trafficReadable: false }} />
	),
	noStars: () => <GitHubSection snapshot={{ ...STORY_GITHUB, stars: [] }} />,
} satisfies Stories;
