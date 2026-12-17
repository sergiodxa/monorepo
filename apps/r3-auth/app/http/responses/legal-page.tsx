/**
 * The page a legal document is read on. It never depends on who is reading, so someone
 * deciding whether to create an account reads the same text as everyone else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";

import type { AppContext } from "~/app/initializers/router";

import { parseLegalDocument } from "~/app/services/legal-document";
import { AUTH_SERVER_NAME } from "~/config/oidc";
import DocumentLayout from "~/resources/layouts/document";
import LegalView from "~/resources/views/legal";
import routes from "~/routes/web";

/**
 * Renders a legal document.
 *
 * @param source - The document's Markdown, frontmatter included.
 * @throws When the file this app ships cannot be read.
 */
export function legalPage(ctx: AppContext, source: string): Promise<Response> | Response {
	let { title, description, body } = unwrap(parseLegalDocument(source));
	let t = ctx.intl.t;

	return ctx.render(
		<DocumentLayout
			assets={ctx.assets}
			title={`${title} | ${AUTH_SERVER_NAME}`}
			head={<meta name="description" content={description} />}
		>
			<LegalView
				title={title}
				body={body}
				links={[
					{ label: t("legal.privacy"), href: routes.legal.privacy.href() },
					{ label: t("legal.terms"), href: routes.legal.terms.href() },
				].filter((link) => link.href !== ctx.url.pathname)}
			/>
		</DocumentLayout>,
	);
}
