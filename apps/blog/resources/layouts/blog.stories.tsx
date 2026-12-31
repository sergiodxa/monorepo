/**
 * The page around everything the blog publishes: a usual one, one inside a section of the
 * navigation, a wide one, and one in Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_ASSETS } from "~/app/test/stories";
import { BlogLayout } from "~/resources/layouts/blog";

const PAGE = { assets: STORY_ASSETS, title: "A page", description: "A page of the blog" };

export default {
	usual: () => (
		<BlogLayout {...PAGE} activePath="/articles">
			<main>Everything a page says goes here.</main>
		</BlogLayout>
	),
	insideSection: () => (
		<BlogLayout {...PAGE} activePath="/tutorials" insideSection>
			<main>A tutorial, one step inside its section.</main>
		</BlogLayout>
	),
	wide: () => (
		<BlogLayout {...PAGE} activePath="/apps" wide>
			<main>A page that takes the width of the screen.</main>
		</BlogLayout>
	),
	spanish: () => (
		<BlogLayout {...PAGE} activePath="/about" locale="es-AR" translated>
			<main>Una página en español.</main>
		</BlogLayout>
	),
} satisfies Stories;
