/**
 * The document every page shares: the shell, the two links, and the column the
 * page's own content sits in. Styles come from `@sdxc/u` plus a few `css()` mixins
 * so the window paints without a stylesheet request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { hstack, vstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { font } from "@sdxc/u/typography";
import { css } from "remix/component";

import routes from "~/routes/web";

namespace Document {
	export interface Props {
		/** The document title, also the window title WebKit reports. */
		title: string;
		/** The page's own content, under the links. */
		children: RemixNode;
	}
}

/** The two places a visitor can go, on every page. */
function Nav(_handle: Handle) {
	return () => (
		<nav mix={[hstack({ gap: 4 })]}>
			<a href={routes.home.index.href()} mix={[link]}>
				Notes
			</a>
			<a href={routes.about.href()} mix={[link]}>
				About
			</a>
		</nav>
	);
}

/**
 * Renders `<html>` around `children`. System colors follow the appearance the
 * window is in, and the column stays a readable measure as the window grows.
 */
export default function Document(handle: Handle<Document.Props>) {
	return () => {
		let { children, title } = handle.props;
		return (
			<html lang="en">
				<head>
					<meta charSet="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<title>{title}</title>
				</head>
				<body mix={[font("sans"), shell]}>
					<main mix={[vstack({ gap: 5 }), p(8), column]}>
						<header mix={[vstack({ gap: 3 })]}>
							<p mix={[mark]}>Remix</p>
							<Nav />
						</header>
						{children}
					</main>
				</body>
			</html>
		);
	};
}

/** Page ground and ink, from the system palette so light and dark both read. */
const shell = css({
	margin: "0",
	background: "Canvas",
	color: "CanvasText",
	minHeight: "100vh",
	lineHeight: "1.5",
});

/** The reading column. */
const column = css({
	maxWidth: "34rem",
	marginInline: "auto",
});

/** The small label above the links. */
const mark = css({
	margin: "0",
	fontSize: "0.75rem",
	letterSpacing: "0.08em",
	textTransform: "uppercase",
	color: "GrayText",
});

/** A link in the system link color. */
const link = css({
	color: "LinkText",
});
