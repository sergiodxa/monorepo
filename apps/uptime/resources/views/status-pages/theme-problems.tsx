/**
 * What the theme editor's preview shows in place of a theme that cannot render: every problem that
 * stops it, each with the file, the line and the column to go to when it has them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m, maxIs, p } from "@sdxc/u/size";
import { fontSize, weight } from "@sdxc/u/typography";

import type { ThemeProblem } from "~/app/services/status-page-theme";

export namespace ThemeProblems {
	export interface Props {
		problems: ThemeProblem[];
		intl: I18n;
	}
}

/** Renders the problems in the order the theme's check found them. */
export default function ThemeProblems(handle: Handle<ThemeProblems.Props>) {
	return () => {
		let { problems, intl } = handle.props;
		let { t } = intl;
		return (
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
		);
	};
}
