/**
 * Who depends on the collection: known, not read yet, nobody so far, and with each way the
 * repository search can fail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_ADOPTION } from "~/app/test/stats-stories";
import AdoptionSection from "~/resources/components/stats/adoption-section";

export default {
	usual: () => <AdoptionSection snapshot={STORY_ADOPTION} />,
	notReadYet: () => <AdoptionSection snapshot={null} />,
	nobodyYet: () => (
		<AdoptionSection
			snapshot={{ ...STORY_ADOPTION, packages: [], missing: [], repositories: [] }}
		/>
	),
	noToken: () => (
		<AdoptionSection
			snapshot={{ ...STORY_ADOPTION, repositories: [], repositoriesNote: "no-token" }}
		/>
	),
	searchRefused: () => (
		<AdoptionSection snapshot={{ ...STORY_ADOPTION, repositoriesNote: "failed" }} />
	),
} satisfies Stories;
