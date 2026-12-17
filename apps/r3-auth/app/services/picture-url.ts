/**
 * Where a person's picture is, decided once for every place that shows or sends one. Everyone
 * has an address: a picture hosted elsewhere keeps its own, and everyone else has this
 * server's, which answers with the hosted file or with a gradient drawn for them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SelectSubject } from "~/database/schema";

import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** The columns that decide where a picture is. */
export type PictureOwner = Pick<
	SelectSubject,
	"username" | "avatar" | "avatar_uploaded_at" | "updated_at"
>;

/** The same columns, with the picture only its owner sees. */
export type OwnPicture = PictureOwner & Pick<SelectSubject, "avatar_waiting_at">;

/** A username a URL reads as "this folder" or "the one above", so no path can carry it. */
const UNADDRESSABLE = /^\.{1,2}$/;

/**
 * The path of a picture this server answers for, or `null` when it is hosted elsewhere. The time
 * it last changed is part of it, so a cache holding the previous one never answers for the new.
 */
function hostedPath(owner: PictureOwner): string | null {
	if (owner.avatar_uploaded_at === null && owner.avatar !== "") return null;
	if (UNADDRESSABLE.test(owner.username)) return null;

	let path = routes.userAvatar.href({ username: owner.username });
	return `${path}?v=${owner.avatar_uploaded_at ?? owner.updated_at}`;
}

/**
 * The absolute address apps are given, on the issuer's own host whichever host answered the
 * request.
 *
 * @example pictureUrl(subject); // "https://auth.sergiodxa.com/user/ada/avatar?v=1791000000000"
 */
export function pictureUrl(owner: PictureOwner): string {
	let path = hostedPath(owner);
	return path === null ? owner.avatar : `${ISSUER_HOST}${path}`;
}

/**
 * The same picture for this server's own pages, as a path, so a page shows it from the host
 * that served the page.
 */
export function pictureSrc(owner: PictureOwner): string {
	return hostedPath(owner) ?? owner.avatar;
}

/**
 * The picture as its owner sees it on their own pages: the one they just uploaded, even while
 * everyone else waits for its check.
 */
export function ownPictureSrc(owner: OwnPicture): string {
	if (owner.avatar_waiting_at === null) return pictureSrc(owner);
	return `${routes.account.picture.href()}?v=${owner.avatar_waiting_at}`;
}

/** Whether there is a picture to remove, shown to everyone or still waiting. */
export function hasPicture(owner: OwnPicture): boolean {
	return (
		owner.avatar_uploaded_at !== null || owner.avatar_waiting_at !== null || owner.avatar !== ""
	);
}
