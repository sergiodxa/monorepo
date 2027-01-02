/**
 * The food delivery app, one story for each kind of screen: home, search, nothing found, restaurant, cart and checkout.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/bocado/index";

const PAGES = await demoAppPages(demo, "bocado", [
	"",
	"search?q=ceviche",
	"search?q=zzz",
	"r/tres-empanadas",
	"cart",
	"checkout",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	search: () => PAGES.page("search?q=ceviche"),
	nothingFound: () => PAGES.page("search?q=zzz"),
	restaurant: () => PAGES.page("r/tres-empanadas"),
	cart: () => PAGES.page("cart"),
	checkout: () => PAGES.page("checkout"),
} satisfies Stories;
