/**
 * The cells every CMS table shares, in a table: dates in each stored form, a missing one, and paths
 * and text past the end of their column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Table } from "@sdxc/ui/app/table";

import { CMSPane, UNBROKEN } from "~/app/test/stories-cms";
import { DateCell, PathCell, TextCell } from "~/resources/views/cms/cells";

export default {
	everyCell: () => (
		<CMSPane>
			<Table.Container>
				<Table aria-label="Cells" density="comfortable">
					<Table.Header>
						<Table.Row>
							<Table.Column>Date</Table.Column>
							<Table.Column>Path</Table.Column>
							<Table.Column>Text</Table.Column>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						<Table.Row>
							<DateCell date="2026-10-01T09:30:00.000Z" />
							<PathCell
								path="/articles/streaming"
								maxInlineSize="12rem"
								href="/articles/streaming"
							/>
							<TextCell value="remix, cloudflare" maxInlineSize="12rem" />
						</Table.Row>
						<Table.Row>
							<DateCell date={1_700_000_000} />
							<PathCell path={`/articles/${UNBROKEN}`} maxInlineSize="12rem" muted />
							<TextCell value={`tag:${UNBROKEN}`} maxInlineSize="12rem" mono />
						</Table.Row>
						<Table.Row>
							<DateCell date={null} />
							<PathCell path="/" maxInlineSize="12rem" />
							<TextCell value="" maxInlineSize="12rem" />
						</Table.Row>
					</Table.Body>
				</Table>
			</Table.Container>
		</CMSPane>
	),
} satisfies Stories;
