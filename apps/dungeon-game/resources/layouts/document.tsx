/**
 * The HTML document every page renders inside: the head tags, the page's title and
 * description, and the stylesheets imported below in cascade order. The client entry is
 * linked only by a page that carries an island.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { ImportMap } from "remix/component/server";

import { BUILD } from "~/app/initializers/build";
import { SITE_DESCRIPTION, SITE_NAME } from "~/config/constants";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

namespace DocumentLayout {
	export interface Props {
		/** The page's content, rendered as the whole `<body>` so a full-screen game owns it. */
		children: RemixNode;
		/**
		 * The stylesheets, client entry and CSP nonce the request resolved, from `ctx.assets`;
		 * the nonce is read only when the page hydrates, for its inline import map.
		 */
		assets: DocumentAssets;
		/** The page's own title, written before the site's name; the site's name alone by default. */
		title?: string;
		/** The page's summary in search results; the site's description by default. */
		description?: string;
		/** Whether the page carries an island, the only reason to link the client entry. */
		hydrates?: boolean;
	}
}

/**
 * Renders the `<html>`, `<head>` and `<body>` shell around a page. The game reads which build it is from
 * `data-version`, so it always compares the server's own name for it.
 */
export default function DocumentLayout(handle: Handle<DocumentLayout.Props>) {
	return () => {
		let { assets, children, description, hydrates = false, title } = handle.props;
		let { script, stylesheets } = assets;

		return (
			<html lang="en" class="system" data-version={BUILD ?? undefined}>
				<head>
					<meta charSet="utf-8" data-rmx-key="charset" />
					<meta
						name="viewport"
						content="width=device-width, initial-scale=1, viewport-fit=cover"
						data-rmx-key="viewport"
					/>
					<title>{title === undefined ? SITE_NAME : `${title} · ${SITE_NAME}`}</title>
					<meta
						name="description"
						content={description ?? SITE_DESCRIPTION}
						data-rmx-key="description"
					/>
					<meta name="theme-color" content="#06050f" data-rmx-key="theme-color" />
					<meta
						name="apple-mobile-web-app-status-bar-style"
						content="black-translucent"
						data-rmx-key="status-bar"
					/>
					<link rel="manifest" href="/manifest.webmanifest" data-rmx-key="manifest" />
					<link rel="icon" type="image/png" href="/icon-192.png" data-rmx-key="icon" />
					<link rel="apple-touch-icon" href="/icon-528.png" data-rmx-key="touch-icon" />
					{stylesheets.map((href) => (
						<link key={href} rel="stylesheet" href={href} data-rmx-key={href} />
					))}
					{hydrates ? <ImportMap value={script.importMap} nonce={assets.nonce} /> : null}
				</head>
				<body>
					<main>{children}</main>
					{hydrates ? <script type="module" src={script.href}></script> : null}
				</body>
			</html>
		);
	};
}
