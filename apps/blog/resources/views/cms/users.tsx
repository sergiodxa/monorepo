/**
 * The CMS's list of everyone who signed in to the blog, newest first, under role tabs and a
 * search over name, username and email. It is for reading: no row links or acts anywhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { text, truncate, weight } from "@sdxc/u/typography";
import { Avatar } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { Table } from "@sdxc/ui/app/table";

import { CmsFilterBar, CmsPagination } from "~/resources/components/cms-list-bars";
import { CMSLayout } from "~/resources/layouts/cms";
import { DateCell, TextCell } from "~/resources/views/cms/cells";
import {
	ListEmpty,
	matchesSearch,
	pageOf,
	readListQuery,
	SORT_OPTIONS,
	sortRows,
	statusTab,
} from "~/resources/views/cms/list";
import routes from "~/routes/web";

/** Type contracts for the users list. */
export namespace CMSUsersIndexView {
	/** One account as the list shows it. */
	export interface Item {
		id: string;
		name: string;
		username: string;
		email: string;
		avatar: string;
		role: "admin" | "guest";
		joinedAt: string;
	}

	/** Data required to render the list. */
	export interface Props {
		/** The page's address, which carries the list's tab, search, sort and page. */
		url: URL;
		items: Item[];
	}
}

/** The sort menu, naming what a person is sorted by. */
const USER_SORT_OPTIONS = {
	...SORT_OPTIONS,
	options: SORT_OPTIONS.options.map((option) =>
		option.value === "title" ? { ...option, label: "Name A–Z" } : option,
	),
};

/** Hides what the name's own cell shows instead, or drops, when the content pane is narrow. */
function wideOnly() {
	return raw({ "@container ui-app-content (max-width: 40rem)": { display: "none" } });
}

/** Shows only while {@link wideOnly} hides its counterpart. */
function narrowOnly() {
	return raw({ "@container ui-app-content (min-width: 40.01rem)": { display: "none" } });
}

/** Lists every account, its filters kept in the address so a filtered list is a link. */
export function CMSUsersIndexView() {
	return ({ model, assets }: { model: CMSUsersIndexView.Props; assets: DocumentAssets }) => {
		let query = readListQuery(model.url);
		let searched = model.items.filter((item) =>
			matchesSearch(query.q, item.name, item.username, item.email),
		);
		let withRole = (role: string) =>
			searched.filter((item) => role === "all" || item.role === role);
		let sorted = sortRows(withRole(query.status), query.sort, {
			title: (item) => item.name,
			date: (item) => item.joinedAt,
		});
		let page = pageOf(sorted, query);

		return (
			<CMSLayout assets={assets} title="Users" activePath={routes.cms.users.index.href()}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Title>Users</PageHeader.Title>
						<PageHeader.Description>Everyone who has signed in to the blog.</PageHeader.Description>
					</PageHeader>
					<CmsFilterBar
						id="users-filters"
						url={query.url}
						tabs={[
							statusTab(query, "all", "All", withRole("all").length),
							statusTab(query, "admin", "Admins", withRole("admin").length),
							statusTab(query, "guest", "Guests", withRole("guest").length),
						]}
						search={{ label: "Search users", placeholder: "Search by name or email…" }}
						sort={USER_SORT_OPTIONS}
					/>
					{page.rows.length === 0 ? (
						<ListEmpty
							query={query}
							noun="users"
							firstRun={model.items.length === 0}
							description="People show up here once they sign in."
						/>
					) : (
						<>
							<div id="users-table">
								<Table.Container>
									<Table aria-label="Users" density="comfortable">
										<Table.Header>
											<Table.Row>
												<Table.Column>Name</Table.Column>
												<Table.Column mix={[wideOnly()]}>Email</Table.Column>
												<Table.Column>Role</Table.Column>
												<Table.Column mix={[wideOnly()]}>Joined</Table.Column>
											</Table.Row>
										</Table.Header>
										<Table.Body>
											{page.rows.map((item) => (
												<Table.Row key={item.id}>
													<Table.Cell mix={[raw({ maxInlineSize: "min(20rem, 60cqi)" })]}>
														<span mix={[hstack({ gap: 3, align: "center" })]}>
															<Avatar>
																{item.avatar === "" ? null : (
																	<Avatar.Image src={item.avatar} alt="" />
																)}
																<Avatar.Fallback>{item.name.slice(0, 2)}</Avatar.Fallback>
															</Avatar>
															<span
																mix={[
																	vstack({ gap: 0.5, align: "stretch" }),
																	raw({ minInlineSize: "0" }),
																]}
															>
																<span title={item.name} mix={[weight("semibold"), truncate()]}>
																	{item.name}
																</span>
																<span
																	mix={[text("xs"), fg("neutral.muted"), truncate(), wideOnly()]}
																>
																	{item.username}
																</span>
																<span
																	mix={[text("xs"), fg("neutral.muted"), truncate(), narrowOnly()]}
																>
																	{item.email}
																</span>
															</span>
														</span>
													</Table.Cell>
													<TextCell
														value={item.email}
														maxInlineSize="min(20rem, 28cqi)"
														hideBelow="40rem"
													/>
													<Table.StatusCell color={item.role === "admin" ? "brand" : "neutral"}>
														{item.role === "admin" ? "Admin" : "Guest"}
													</Table.StatusCell>
													<DateCell date={item.joinedAt} hideNarrow />
												</Table.Row>
											))}
										</Table.Body>
									</Table>
								</Table.Container>
							</div>
							<CmsPagination target="users-table" pagination={page.pagination} />
						</>
					)}
				</div>
			</CMSLayout>
		);
	};
}
