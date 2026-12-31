/**
 * The document the theme editor's preview frame shows: the unsaved theme rendered as the
 * public page renders it, or, when the theme cannot render, the problems that stop it, so
 * the frame always says why it is not showing the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { ThemeProblem } from "~/app/services/status-page-theme";
import type { SelectStatusPage } from "~/database/schema";

import DocumentLayout from "~/resources/layouts/document";
import ThemeProblems from "~/resources/views/status-pages/theme-problems";

export namespace ThemePreviewPage {
	export interface Props {
		page: SelectStatusPage;
		/** The rendered theme, or `null` when a problem stopped it. */
		body: RemixNode | null;
		problems: ThemeProblem[];
	}
}

/** Renders the preview document in the visitor's language, as the public page would be. */
export default function ThemePreviewPage(handle: Handle<ThemePreviewPage.Props>) {
	return () => {
		let ctx = getContext();
		let { page, body, problems } = handle.props;
		return (
			<DocumentLayout assets={ctx.assets} title={page.title} locale={ctx.locale} profiles={false}>
				{body ?? <ThemeProblems problems={problems} intl={ctx.intl} />}
			</DocumentLayout>
		);
	};
}
