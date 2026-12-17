/**
 * The recovery codes as they go on paper: whose they are and where they work, then each code
 * in large type beside an empty box to tick once it is used. It shows only when printing,
 * where it is the whole page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

export namespace RecoveryCodeSheet {
	/** What the paper says around the codes. */
	export interface Labels {
		/** The service the codes sign in to, large enough to find the page in a drawer. */
		service: string;
		/** What the page is, and the account it opens. */
		title: string;
		/** When the codes were made, which tells two printed pages apart. */
		created: string;
		/** How to use the boxes. */
		instructions: string;
	}
}

/**
 * Renders the sheet in black on white whatever the color scheme, with sizes in points. Its
 * codes are plain text, since the list on the screen is the one a screen reader is given.
 */
export function RecoveryCodeSheet(
	handle: Handle<{ codes: string[]; labels: RecoveryCodeSheet.Labels }>,
) {
	return () => {
		let { codes, labels } = handle.props;

		return (
			<section
				data-print-sheet=""
				mix={[
					css({
						display: "none",
						"@media print": { display: "block" },
						padding: "0.6in",
						color: "#000",
						fontSize: "12pt",
						lineHeight: 1.5,
						"& h2": { margin: 0, fontSize: "24pt", lineHeight: 1.2, color: "#000" },
						"& p": { margin: "4pt 0 0" },
						"& ul": {
							display: "grid",
							gridTemplateColumns: "repeat(2, max-content)",
							gridTemplateRows: "repeat(5, auto)",
							gridAutoFlow: "column",
							gap: "18pt 48pt",
							listStyle: "none",
							margin: "28pt 0",
							padding: 0,
						},
						"& li": {
							display: "flex",
							alignItems: "center",
							gap: "12pt",
							breakInside: "avoid",
							fontFamily: "ui-monospace, Menlo, Consolas, monospace",
							fontSize: "20pt",
							lineHeight: 1,
						},
						"& li::before": {
							content: '""',
							inlineSize: "16pt",
							blockSize: "16pt",
							border: "1.5pt solid #000",
							borderRadius: "2pt",
						},
					}),
				]}
			>
				<h2>{labels.service}</h2>
				<p>{labels.title}</p>
				<ul>
					{codes.map((code) => (
						<li key={code}>{code}</li>
					))}
				</ul>
				<p>{labels.instructions}</p>
				<p>{labels.created}</p>
			</section>
		);
	};
}

export default RecoveryCodeSheet;
