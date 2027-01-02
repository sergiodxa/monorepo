/**
 * The print shop, one story for each kind of screen: home, shop, nothing found, product, cart and account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/hangwell/index";

const PAGES = await demoAppPages(demo, "hangwell", [
	"",
	"shop",
	"search?q=zzz",
	"p/quiet-grid",
	"cart",
	"account",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	shop: () => PAGES.page("shop"),
	nothingFound: () => PAGES.page("search?q=zzz"),
	product: () => PAGES.page("p/quiet-grid"),
	cart: () => PAGES.page("cart"),
	account: () => PAGES.page("account"),
} satisfies Stories;
