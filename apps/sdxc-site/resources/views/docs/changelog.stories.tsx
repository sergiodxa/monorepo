/**
 * The changelog with a few releases, one of them without notes, and with none that could be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { unwrap } from "@sdxc/result";

import type { ReleaseEntry } from "~/resources/views/docs/changelog";

import { readContent } from "~/app/services/content";
import { StoryBlock } from "~/app/test/stories";
import ChangelogView, { ChangelogFallback } from "~/resources/views/docs/changelog";

const DESCRIPTION = "What changed in each dated release, newest first.";

const RELEASES: ReleaseEntry[] = [
	{
		release: {
			version: "2026.12.30",
			publishedAt: "2026-12-30T09:00:00Z",
			href: "https://example.com/releases/2026.12.30",
			notes: "",
		},
		notes: unwrap(
			readContent(`## @sdxc/result

- **Breaking:** Return the failure from \`unwrap\` as the cause of the error it throws ([a1b2c3d](#))
- Read a \`Result\` out of a promise that may reject ([e4f5a6b](#))

## @sdxc/cache

- Keep an entry readable for a minute past its time to live, so a slow origin never leaves a page without its data ([0c1d2e3](#))
`),
		),
	},
	{
		release: {
			version: "2026.12.28",
			publishedAt: "2026-12-28T09:00:00Z",
			href: "https://example.com/releases/2026.12.28",
			notes: "",
		},
		notes: null,
	},
];

export default {
	fallback: () => (
		<StoryBlock column>
			<ChangelogFallback description={DESCRIPTION} />
		</StoryBlock>
	),
	usual: () => (
		<StoryBlock column>
			<ChangelogView description={DESCRIPTION} releases={RELEASES} />
		</StoryBlock>
	),
	unreadable: () => (
		<StoryBlock column>
			<ChangelogView description={DESCRIPTION} releases={[]} />
		</StoryBlock>
	),
} satisfies Stories;
