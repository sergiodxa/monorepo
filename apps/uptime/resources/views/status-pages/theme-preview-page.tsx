/**
 * The document the theme editor's preview frame shows: the unsaved theme rendered as the
 * public page renders it, or, when the theme cannot render, the problems that stop it, so
 * the frame always says why it is not showing the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m, maxIs, p } from "@sdxc/u/size";
import { fontSize, weight } from "@sdxc/u/typography";
import { getContext } from "remix/middleware/async-context";

import type { ThemeProblem } from "~/app/services/status-page-theme";
import type { SelectStatusPage } from "~/database/schema";

import DocumentLayout from "~/resources/layouts/document";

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
		let { t } = ctx.intl;
		let { page, body, problems } = handle.props;
		return (
			<DocumentLayout assets={ctx.assets} title={page.title} locale={ctx.locale} profiles={false}>
				{body ?? (
					<main mix={[vstack({ gap: 3 }), maxIs("40rem"), m(0, "auto"), p(8, 5)]}>
						<h1 mix={[m(0), fontSize("lg"), weight("semibold")]}>
							{t("page.themeEditor.preview.failed")}
						</h1>
						<ul mix={[m(0), vstack({ gap: 2 }), fontSize("sm"), fg("danger")]}>
							{problems.map((problem, index) => (
								<li key={index}>
									{problem.template !== null && problem.line !== null && problem.column !== null
										? t("page.editStatusPage.theme.issues.at", {
												template: problem.template,
												line: problem.line,
												column: problem.column,
												message: problem.message,
											})
										: problem.message}
								</li>
							))}
						</ul>
					</main>
				)}
			</DocumentLayout>
		);
	};
}
