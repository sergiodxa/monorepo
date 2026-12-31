/**
 * The `/showcase/rooftree/demo` landing: Rooftree, an invented household app for phones and desktops,
 * built only from `@sdxc/ui` landing patterns on its own grape-and-sunshine palette, rounded
 * faces, pill calls and soft shadows, to show a downloadable-app page reaching store polish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";
import { HeadingScope } from "@sdxc/ui";

import type { DemoLanding } from "~/resources/views/demos";

import DemoMiniature from "~/resources/components/demo-miniature";
import DemoTheme from "~/resources/components/demo-theme";
import { Details } from "~/resources/views/demos/rooftree/details";
import { Download } from "~/resources/views/demos/rooftree/download";
import { Hero } from "~/resources/views/demos/rooftree/hero";
import { Platforms } from "~/resources/views/demos/rooftree/platforms";
import { Pricing } from "~/resources/views/demos/rooftree/pricing";
import { Privacy } from "~/resources/views/demos/rooftree/privacy";
import { Questions } from "~/resources/views/demos/rooftree/questions";
import { SiteFooter, SiteHeader } from "~/resources/views/demos/rooftree/site-chrome";
import { Stories } from "~/resources/views/demos/rooftree/stories";
import { ROOFTREE_THEME } from "~/resources/views/demos/rooftree/theme";
import RooftreeThumbnail from "~/resources/views/demos/rooftree/thumbnail";
import { Tour } from "~/resources/views/demos/rooftree/tour";

/** What `/showcase/rooftree/demo` serves: Rooftree's head metadata and its whole page. */
export default {
	title: "Rooftree — the shared list for everyone under your roof",
	kind: "App landing",
	tagline: "A shared list app for a household.",
	artDirection: "Grape and sunshine, rounded and playful.",
	description:
		"Rooftree keeps a household's groceries, chores, calendar and meals on one encrypted list that syncs across iPhone, Android, Mac and Windows.",
	thumbnail: () => (
		<DemoMiniature {...ROOFTREE_THEME}>
			<RooftreeThumbnail />
		</DemoMiniature>
	),
	render: () => (
		<DemoTheme {...ROOFTREE_THEME}>
			<SiteHeader />
			<main mix={[when("& [id]", raw({ scrollMarginBlockStart: "5.5rem" }))]}>
				<HeadingScope>
					<Hero />
					<Tour />
					<Stories />
					<Details />
					<Privacy />
					<Platforms />
					<Pricing />
					<Questions />
					<Download />
				</HeadingScope>
			</main>
			<SiteFooter />
		</DemoTheme>
	),
} satisfies DemoLanding;
