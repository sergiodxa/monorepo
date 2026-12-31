/**
 * View for the public `/sponsors` page: why sponsoring helps, every way to do it, then the
 * people who sponsor now, drawn large and named, and those who did before, as a wall of
 * small avatars. Each list draws only when it names someone, and none is ever invented.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { gap, grid } from "@sdxc/u/layout";

import type { SponsorRoster } from "~/app/services/sponsors";

import { BlogLayout } from "~/resources/layouts/blog";
import { CurrentSponsors } from "~/resources/views/sponsors/current";
import { PastSponsors } from "~/resources/views/sponsors/past";
import { Pitch } from "~/resources/views/sponsors/pitch";
import routes from "~/routes/web";

/**
 * Creates a renderer for the sponsors page.
 *
 * @returns View function that renders the pitch and the stored roster.
 */
export function SponsorsView() {
	return ({ model, assets }: { model: SponsorRoster; assets: DocumentAssets }) => (
		<BlogLayout
			assets={assets}
			title="Sponsors"
			description="Sponsor my articles, tutorials and open-source work, and meet the people who already do."
			activePath={routes.sponsors.href()}
		>
			<main mix={[grid(), gap(8)]}>
				<Pitch />
				<CurrentSponsors sponsors={model.current} closing={model.past.length === 0} />
				<PastSponsors sponsors={model.past} />
			</main>
		</BlogLayout>
	);
}
