/**
 * The page an address with no route renders, with a link back to the notes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font } from "@sdxc/u/typography";
import { Heading } from "@sdxc/ui/heading";
import { Link } from "@sdxc/ui/link";
import { Text } from "@sdxc/ui/text";

import routes from "~/routes/web";

namespace NotFoundView {
	export interface Props {
		/** The path the request asked for. */
		path: string;
	}
}

/** Renders the not-found page, including the path that missed. */
export default function NotFoundView(handle: Handle<NotFoundView.Props>) {
	return () => {
		let { path } = handle.props;
		let { t } = intl(handle);
		return (
			<div mix={vstack({ gap: 3, align: "stretch" })}>
				<Heading size="display">{t("notFound.heading")}</Heading>
				<p mix={m(0)}>{t("notFound.body")}</p>
				<Text mix={font("mono")}>{path}</Text>
				<p mix={m(0)}>
					<Link href={routes.home.index.href()}>{t("notFound.back")}</Link>
				</p>
			</div>
		);
	};
}
