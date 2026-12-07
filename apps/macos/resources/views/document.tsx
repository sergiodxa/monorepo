/**
 * The document every page shares: the stylesheet and entry script, the links,
 * and the column the page's own content sits in. The `system` class lets the theme
 * follow the window's light or dark appearance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
import { bg, colorScheme, fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, maxIs, mi, minBs, p } from "@sdxc/u/size";
import { font, textTransform, tracking } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui/link";
import { Text } from "@sdxc/ui/text";

import { ENTRY_SCRIPT_SRC, STYLESHEET_HREF } from "~/config/assets";
import routes from "~/routes/web";

namespace Document {
	export interface Props {
		/** The document title, also the window title WebKit reports. */
		title: string;
		/** The page's own content, under the links. */
		children: RemixNode;
	}
}

/** The places a visitor can go, on every page. */
function Nav(handle: Handle) {
	return () => {
		let { t } = intl(handle);
		return (
			<nav mix={hstack({ gap: 4 })}>
				<Link href={routes.home.index.href()}>{t("document.nav.notes")}</Link>
				<Link href={routes.vault.index.href()}>{t("document.nav.vault")}</Link>
				<Link href={routes.windows.href()}>{t("document.nav.windows")}</Link>
				<Link href={routes.about.href()}>{t("document.nav.about")}</Link>
			</nav>
		);
	};
}

/**
 * Renders `<html>` around `children`, in the language of the nearest `IntlProvider`, which
 * the browser entry reads back for the islands. The column stays a readable measure as the
 * window grows, and the entry script loads as a module so it runs after parsing.
 */
export default function Document(handle: Handle<Document.Props>) {
	return () => {
		let { children, title } = handle.props;
		let { locale, t } = intl(handle);
		return (
			<html lang={locale} class="system" mix={colorScheme()}>
				<head>
					<meta charSet="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<title>{title}</title>
					<link rel="stylesheet" href={STYLESHEET_HREF} />
					<script type="module" src={ENTRY_SCRIPT_SRC}></script>
				</head>
				<body
					mix={[m(0), minBs("100dvh"), bg("neutral.bg-tint"), fg("neutral.emphasis"), font("sans")]}
				>
					<main mix={[vstack({ gap: 6, align: "stretch" }), p(8), maxIs("34rem"), mi("auto")]}>
						<header mix={vstack({ gap: 3, align: "start" })}>
							<Text mix={[textTransform("uppercase"), tracking("0.08em")]}>
								{t("document.brand")}
							</Text>
							<Nav />
						</header>
						{children}
					</main>
				</body>
			</html>
		);
	};
}
