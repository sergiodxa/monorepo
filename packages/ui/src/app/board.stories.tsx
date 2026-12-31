/**
 * A small team's issues in three columns, one of them empty. A card drags to
 * another column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { raw } from "@sdxc/u/general";

import { Board } from "./board.js";

/** The issues, by column. */
const COLUMNS = [
	{
		value: "todo",
		title: "Todo",
		cards: [
			["WEB-12", "Fix the cart badge"],
			["WEB-14", "Keep the country on reset"],
		],
	},
	{ value: "started", title: "In progress", cards: [["WEB-9", "Queue edits while offline"]] },
	{ value: "done", title: "Done", cards: [] },
] as const;

export default {
	issuesByStatus: () => (
		<div mix={[raw({ inlineSize: "100%", "--ui-board-column-width": "13rem" })]}>
			<Board id="board" label="Issues by status">
				{COLUMNS.map((column) => (
					<Board.Column value={column.value}>
						<Board.ColumnHeader>
							<Board.ColumnTitle>{column.title}</Board.ColumnTitle>
							<Board.ColumnCount>{column.cards.length}</Board.ColumnCount>
						</Board.ColumnHeader>
						<Board.ColumnEmpty>No issues</Board.ColumnEmpty>
						<Board.Cards>
							{column.cards.map(([id, title]) => (
								<Board.Card value={id}>
									<span
										mix={[
											raw({
												display: "block",
												fontFamily: "var(--ui-font-mono)",
												fontSize: "0.75rem",
												color: "var(--ui-neutral-fg-muted)",
											}),
										]}
									>
										{id}
									</span>
									<a
										href={`#${id}`}
										draggable="false"
										mix={[
											raw({
												fontSize: "0.875rem",
												fontWeight: "500",
												color: "inherit",
												textDecoration: "none",
											}),
										]}
									>
										{title}
									</a>
								</Board.Card>
							))}
						</Board.Cards>
					</Board.Column>
				))}
			</Board>
		</div>
	),
} satisfies Stories;
