/**
 * The docs' own missing page: the path that was asked for, a search already filled in from it,
 * and the pages most readers want.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { DocsNotFound } from "@sdxc/ui/docs";

import type { DocEntry } from "~/app/services/docs-format";

import DocsSearchForm from "~/resources/components/docs-search-form";

namespace DocsNotFoundView {
	export interface Props {
		/** The path no doc serves, shown back to the reader. */
		path: string;
		popular: DocEntry[];
		t: Translate;
	}
}

/** Renders the missing page, searching for the last part of its path read as words. */
export default function DocsNotFoundView(handle: Handle<DocsNotFoundView.Props>) {
	return () => {
		let { path, popular, t } = handle.props;

		return (
			<DocsNotFound>
				<DocsNotFound.Header>
					<DocsNotFound.Eyebrow>{t("docs.notFound.eyebrow")}</DocsNotFound.Eyebrow>
					<DocsNotFound.Title>{t("docs.error.notFoundTitle")}</DocsNotFound.Title>
					<DocsNotFound.Body>{t("docs.error.notFoundDescription")}</DocsNotFound.Body>
					<DocsNotFound.Path>{path}</DocsNotFound.Path>
				</DocsNotFound.Header>
				<DocsNotFound.Search>
					<DocsSearchForm
						label={t("docs.search.label")}
						placeholder={t("docs.search.placeholder")}
						submit={t("docs.search.submit")}
						query={path.split("/").at(-1)?.replace(/[-_]+/g, " ")}
					/>
				</DocsNotFound.Search>
				{popular.length > 0 ? (
					<DocsNotFound.Links>
						<DocsNotFound.LinksTitle>{t("docs.notFound.links")}</DocsNotFound.LinksTitle>
						<DocsNotFound.List>
							{popular.map((doc) => (
								<DocsNotFound.Link key={doc.path} href={doc.path}>
									<DocsNotFound.LinkTitle>{doc.frontmatter.title}</DocsNotFound.LinkTitle>
									{doc.frontmatter.description ? (
										<DocsNotFound.LinkDescription>
											{doc.frontmatter.description}
										</DocsNotFound.LinkDescription>
									) : null}
								</DocsNotFound.Link>
							))}
						</DocsNotFound.List>
					</DocsNotFound.Links>
				) : null}
			</DocsNotFound>
		);
	};
}
