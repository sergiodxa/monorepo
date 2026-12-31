/**
 * The sponsors page before anybody could be read, with a few sponsors, and with a wall of current
 * and past ones whose names run long.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { Sponsor } from "~/app/services/sponsors";

import { NO_SPONSORS } from "~/app/services/sponsors";
import { renderPage, STORY_PICTURE } from "~/app/test/stories";
import { SponsorsView } from "~/resources/views/sponsors";

/** A sponsor with a made-up profile. */
function sponsor(name: string): Sponsor {
	let login = name.toLowerCase().replace(/\W+/g, "-");
	return { login, name, avatarUrl: STORY_PICTURE, url: `https://github.com/${login}` };
}

const FEW = ["Ada Lovelace", "Acme", "Grace Hopper"].map(sponsor);

const MANY = [
	"Ada Lovelace",
	"Acme",
	"Grace Hopper",
	"Example Software Foundation of the Southern Cone",
	"Alan",
	"Katherine Johnson",
	"a-very-long-login-without-any-break",
	"Margaret Hamilton",
	"Edsger",
	"Barbara Liskov",
	"Donald",
	"Radia Perlman",
].map(sponsor);

export default {
	nobodyRead: () => renderPage(SponsorsView, NO_SPONSORS),
	fewSponsors: () => renderPage(SponsorsView, { current: FEW, past: [] }),
	manySponsors: () => renderPage(SponsorsView, { current: MANY, past: MANY.slice(3) }),
	onlyPast: () => renderPage(SponsorsView, { current: [], past: FEW }),
} satisfies Stories;
