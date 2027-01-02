/**
 * The bank, one story for each kind of screen: home, transactions, spending, budgets, pot, cards and transfer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { demoAppPages } from "~/app/test/demo-stories";
import demo from "~/resources/views/demo-apps/tuppence/index";

const PAGES = await demoAppPages(demo, "tuppence", [
	"",
	"transactions",
	"spending",
	"budgets",
	"pots/kyoto",
	"cards",
	"transfer/amount?payee=tomas",
]);

export const frames = PAGES.frames;

export default {
	home: () => PAGES.page(""),
	transactions: () => PAGES.page("transactions"),
	spending: () => PAGES.page("spending"),
	budgets: () => PAGES.page("budgets"),
	pot: () => PAGES.page("pots/kyoto"),
	cards: () => PAGES.page("cards"),
	transfer: () => PAGES.page("transfer/amount?payee=tomas"),
} satisfies Stories;
