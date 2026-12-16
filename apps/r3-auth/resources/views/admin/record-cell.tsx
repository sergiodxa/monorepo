/**
 * The two cells both admin lists are built from: the record itself, a picture beside its name
 * over the detail that tells it apart, and the column that gives way first on a phone. With
 * them a list fits any width without scrolling sideways.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { grow, hstack } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text, truncate } from "@sdxc/u/typography";
import { Table } from "@sdxc/ui/app";

/** Where a table folds its row actions into a menu, and so where a side column leaves too. */
const NARROW_TABLE = "@container ui-table (max-width: 40rem)";

namespace RecordCell {
	export interface Props {
		/** The record's page, which the whole row opens. */
		href: string;
		name: string;
		/** The line under the name. */
		detail: string;
		/** The logo or avatar before the text. */
		media: RemixNode;
		/** A badge after the name. */
		children?: RemixNode;
	}
}

/**
 * Renders the record's cell. It takes the width the other columns leave and cuts a long name
 * or address short inside it, with the full text on hover.
 */
export default function RecordCell(handle: Handle<RecordCell.Props>) {
	return () => {
		let { href, name, detail, media, children } = handle.props;

		return (
			<Table.Cell mix={[raw({ inlineSize: "100%", maxInlineSize: 0 })]}>
				<div mix={[hstack({ gap: 3, align: "center" })]}>
					{media}
					<div mix={[minIs(0), grow()]}>
						<div mix={[hstack({ gap: 2, align: "center" }), minIs(0)]}>
							<Table.RowLink href={href} mix={[minIs(0), truncate()]}>
								{name}
							</Table.RowLink>
							{children}
						</div>
						<div title={detail} mix={[text("sm"), fg("neutral.muted"), truncate()]}>
							{detail}
						</div>
					</div>
				</div>
			</Table.Cell>
		);
	};
}

/** Heads a column only a wide table has room for. */
export function WideColumn(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<Table.Column mix={[when(NARROW_TABLE, raw({ display: "none" }))]}>
			{handle.props.children}
		</Table.Column>
	);
}

/** A cell under a {@link WideColumn}, on one line. */
export function WideCell(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<Table.Cell
			mix={[
				fg("neutral.muted"),
				raw({ whiteSpace: "nowrap" }),
				when(NARROW_TABLE, raw({ display: "none" })),
			]}
		>
			{handle.props.children}
		</Table.Cell>
	);
}
