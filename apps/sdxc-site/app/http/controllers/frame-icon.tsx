/**
 * `GET /frames/icons/:icon` — one icon's detail, the fragment the gallery's dialog loads. An
 * icon has no page of its own: it opens over the gallery, and its address outside a frame is
 * the gallery narrowed to its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { readIconStyle } from "~/app/http/validators/icon-style";
import { renderIconSvg } from "~/app/services/icon-svg";
import { findIcon } from "~/app/services/icons";
import { pkgHref } from "~/app/services/package-sites";
import IconDetail from "~/resources/components/icon-detail";
import routes from "~/routes/web";

/**
 * The icon's detail alone, streamed as rendered so the frame inlines all of it. A request that
 * is not a frame load, such as the address opened in a tab, is sent to the gallery narrowed to
 * the icon, and an unknown name answers `404`.
 */
export default createAction(routes.frames.icon, async (ctx) => {
	let { icon: name } = s.parse(s.object({ icon: s.string() }), ctx.params);
	let icon = findIcon(name);
	let style = readIconStyle(ctx.url.searchParams);

	if (ctx.request.headers.get("X-Remix-Frame") !== "true") {
		let gallery = pkgHref.list("icons", "gallery");
		return redirect(icon ? `${gallery}?${new URLSearchParams({ q: icon.name })}` : gallery);
	}
	if (icon === null) return ctx.render(<p>No icon is called “{name}”.</p>, { status: 404 });

	return ctx.render(
		<IconDetail icon={icon} style={style} svg={await renderIconSvg(icon.name, style)} />,
	);
});
