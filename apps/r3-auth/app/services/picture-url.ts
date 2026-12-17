/**
 * Where a person's picture is, decided once for every place that shows or sends one. Everyone
 * has an address: a picture hosted elsewhere keeps its own, and everyone else has this
 * server's, which answers with the hosted file or with a drawing of their initials.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SelectSubject } from "~/database/schema";

import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** The columns that decide where a picture is. */
export type PictureOwner = Pick<SelectSubject, "username" | "avatar" | "avatar_uploaded_at">;

/** A username a URL reads as "this folder" or "the one above", so no path can carry it. */
const UNADDRESSABLE = /^\.{1,2}$/;

/**
 * The path of a picture this server answers for, or `null` when it is hosted elsewhere. The
 * upload time is part of it, so a cache holding the previous picture never answers for the new.
 */
function hostedPath(owner: PictureOwner): string | null {
	if (owner.avatar_uploaded_at === null && owner.avatar !== "") return null;
	if (UNADDRESSABLE.test(owner.username)) return null;

	let path = routes.userAvatar.href({ username: owner.username });
	return owner.avatar_uploaded_at === null ? path : `${path}?v=${owner.avatar_uploaded_at}`;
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
