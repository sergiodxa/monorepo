/**
 * The sponsors the stories of the sponsors page name, all of them invented, with pictures that
 * need no request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Sponsor } from "~/app/services/sponsors";

import { STORY_PICTURE } from "~/app/test/stories";

/** A sponsor with a made-up profile. */
function sponsor(name: string): Sponsor {
	let login = name.toLowerCase().replace(/\W+/g, "-");
	return { login, name, avatarUrl: STORY_PICTURE, url: `https://github.com/${login}` };
}

/** A few sponsors. */
export const FEW = ["Ada Lovelace", "Acme", "Grace Hopper"].map(sponsor);

/** A wall of sponsors, some with names that run long or never break. */
export const MANY = [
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
