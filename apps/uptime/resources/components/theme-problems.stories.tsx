/**
 * What a refused theme lists: problems with a position, one for the whole theme, and the count
 * beside a file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { ThemeProblemCount, ThemeProblemList } from "~/resources/components/theme-problems";

const POSITION = "Line {line}, column {column}: {message}";

export default {
	positioned: () => (
		<ThemeProblemList
			fileKey="layout"
			editorId="editor-layout"
			positionLabel={POSITION}
			problems={[
				{ message: 'Unknown tag "includ"', line: 4, column: 3 },
				{
					message: 'The filter "money" does not exist; remove it or use one of the listed filters',
					line: 128,
					column: 41,
				},
			]}
		/>
	),
	wholeTheme: () => (
		<ThemeProblemList
			fileKey="theme"
			editorId={null}
			positionLabel={POSITION}
			problems={[{ message: "The theme is larger than 256 KB", line: null, column: null }]}
		/>
	),
	count: () => <ThemeProblemCount fileKey="layout" count={2} label="{count} problems" />,
} satisfies Stories;
