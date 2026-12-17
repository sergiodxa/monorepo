/**
 * The admin landing page: what may need an administrator, the size of the server, who joined, how
 * people sign in, and which apps they use. Every name and number with a page behind it links there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { CircleCheckIcon, TriangleAlertIcon } from "@sdxc/icons";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { flex, flexCol, gap, grid, grow, gridTemplate, hstack, justify } from "@sdxc/u/layout";
import { bs, is, m, minIs, p } from "@sdxc/u/size";
import { tabularNums, text, truncate } from "@sdxc/u/typography";
import { Avatar, Link, LinkButton, Logo, Text } from "@sdxc/ui";
import { SettingsSection, StatCard, Table } from "@sdxc/ui/app";
import { css } from "remix/component";

import type { AdminView } from "~/app/http/view-models/admin";
import type { DashboardPage } from "~/app/http/view-models/dashboard";
import type { DailyChartProps } from "~/resources/components/daily-chart";

import DailyChart from "~/resources/components/daily-chart";
import FallbackImage from "~/resources/components/fallback-image";
import AdminLayout from "~/resources/layouts/admin";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";

namespace DashboardView {
	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		attention: { title: string; empty: string; items: DashboardPage.AttentionItem[] };
		/** The counts, in reading order. */
		stats: DashboardPage.Stat[];
		/** The charts, in reading order. */
		charts: DailyChartProps[];
		methods: {
			title: string;
			description: string;
			empty: string;
			columns: { method: string; accepted: string; refused: string };
			rows: DashboardPage.MethodRow[];
		};
		apps: { title: string; description: string; empty: string; rows: DashboardPage.AppRow[] };
		people: { title: string; all: string; allHref: string; rows: AdminView.SubjectRow[] };
	}
}

interface ColumnsProps {
	/** The narrowest a card may get before the row wraps. */
	least: string;
	/** A section's own rows: the one its card is in takes the height that is left. */
	rows: "1fr" | "auto 1fr";
	children: RemixNode;
}

/**
 * Lays cards side by side at one height while each keeps a readable width. The cards of a last,
 * shorter row share the space left.
 */
function Columns(handle: Handle<ColumnsProps>) {
	return () => (
		<div
			mix={[
				flex(),
				gap(4),
				raw({
					flexWrap: "wrap",
					"& > *": {
						flex: `1 1 min(100%, ${handle.props.least})`,
						minInlineSize: 0,
						display: "flex",
						flexDirection: "column",
					},
					"& > * > *": { flexGrow: 1, gridTemplateRows: handle.props.rows },
				}),
			]}
		>
			{handle.props.children}
		</div>
	);
}

/** Says a card has nothing to list yet, in the card's own space. */
function Nothing(handle: Handle<{ children: string }>) {
	return () => (
		<Text mix={[m(0), p(5), text("sm"), fg("neutral.muted")]}>{handle.props.children}</Text>
	);
}

/** Renders the dashboard, what needs attention first. */
export default function DashboardView(handle: Handle<DashboardView.Props>) {
	return () => {
		let { chrome, assets, attention, stats, charts, methods, apps, people } = handle.props;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{attention.title}</SettingsSection.Title>
					</SettingsSection.Header>
					{attention.items.length === 0 ? (
						<SettingsSection.Card>
							<div mix={[hstack({ gap: 3, align: "center" }), p(4, 5), text("sm")]}>
								<CircleCheckIcon size={18} mix={[fg("success")]} />
								{attention.empty}
							</div>
						</SettingsSection.Card>
					) : (
						<SettingsSection.Card role="list">
							{attention.items.map((item) => (
								<SettingsSection.Row key={item.title + item.detail} layout="action" role="listitem">
									<SettingsSection.Media>
										<TriangleAlertIcon size={18} mix={[fg("warning")]} />
									</SettingsSection.Media>
									<SettingsSection.Label>{item.title}</SettingsSection.Label>
									<SettingsSection.Help>{item.detail}</SettingsSection.Help>
									<SettingsSection.Control>
										<LinkButton href={item.href} color="neutral" variant="surface" size="sm">
											{item.action}
										</LinkButton>
									</SettingsSection.Control>
								</SettingsSection.Row>
							))}
						</SettingsSection.Card>
					)}
				</SettingsSection>

				<div
					role="group"
					aria-labelledby={PAGE_TITLE_ID}
					mix={[
						grid(),
						gap(4),
						gridTemplate({ columns: "repeat(auto-fit, minmax(min(100%, 13rem), 1fr))" }),
					]}
				>
					{stats.map((stat) => (
						<StatCard
							key={stat.label}
							href={stat.href}
							mix={[
								raw({
									backgroundColor: "var(--ui-surface-raised)",
									"&:is(a):hover": { backgroundColor: "var(--ui-neutral-bg-tint-hover)" },
								}),
							]}
						>
							<StatCard.Label>{stat.label}</StatCard.Label>
							<StatCard.Value>{stat.value}</StatCard.Value>
							<StatCard.Footer>{stat.description}</StatCard.Footer>
						</StatCard>
					))}
				</div>

				<Columns least="15rem" rows="1fr">
					{charts.map((chart) => (
						<DailyChart key={chart.id} {...chart} />
					))}
				</Columns>

				<Columns least="20rem" rows="auto 1fr">
					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title id="dashboard-methods">{methods.title}</SettingsSection.Title>
							<SettingsSection.Description>{methods.description}</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							{methods.rows.length === 0 ? (
								<Nothing>{methods.empty}</Nothing>
							) : (
								<Table.Container>
									<Table aria-labelledby="dashboard-methods">
										<Table.Header>
											<Table.Row>
												<Table.Column>{methods.columns.method}</Table.Column>
												<Table.Column align="end">{methods.columns.accepted}</Table.Column>
												<Table.Column align="end">{methods.columns.refused}</Table.Column>
											</Table.Row>
										</Table.Header>
										<Table.Body>
											{methods.rows.map((row) => (
												<Table.Row key={row.method}>
													<Table.Cell>{row.name}</Table.Cell>
													<Table.Cell align="right" mix={[tabularNums()]}>
														{row.accepted}
													</Table.Cell>
													<Table.Cell align="right" mix={[tabularNums()]}>
														{row.refused}
													</Table.Cell>
												</Table.Row>
											))}
										</Table.Body>
									</Table>
								</Table.Container>
							)}
						</SettingsSection.Card>
					</SettingsSection>

					<SettingsSection save="none">
						<SettingsSection.Header>
							<SettingsSection.Title>{apps.title}</SettingsSection.Title>
							<SettingsSection.Description>{apps.description}</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							{apps.rows.length === 0 ? (
								<Nothing>{apps.empty}</Nothing>
							) : (
								<ol
									mix={[
										flex(),
										flexCol(),
										gap(4),
										bs("100%"),
										m(0),
										p(5),
										raw({ listStyle: "none" }),
									]}
								>
									{apps.rows.map((app) => (
										<li
											key={app.id}
											mix={[
												hstack({ gap: 3, align: "center" }),
												grow(),
												raw({ maxBlockSize: "3.5rem" }),
											]}
										>
											<Logo size="sm">
												{app.logoUrl && <FallbackImage whole src={app.logoUrl} />}
												<Logo.Fallback aria-hidden="true">{app.name.charAt(0)}</Logo.Fallback>
											</Logo>
											<div mix={[flex(), flexCol(), gap(2), is("100%"), minIs(0)]}>
												<div mix={[hstack({ gap: 3 }), justify("between"), text("sm")]}>
													<Link href={app.href} color="neutral" mix={[minIs(0), truncate()]}>
														{app.name}
													</Link>
													<span mix={[tabularNums(), raw({ whiteSpace: "nowrap" })]}>
														{app.people}
													</span>
												</div>
												<div
													aria-hidden="true"
													mix={[bs("0.375rem"), bg("neutral.bg-tint-hover"), rounded("full")]}
												>
													<div
														mix={[
															bs("100%"),
															rounded("full"),
															css({
																backgroundColor: "var(--ui-chart-1, var(--ui-brand-fg))",
																inlineSize: `${Math.round(app.share * 100)}%`,
															}),
														]}
													/>
												</div>
											</div>
										</li>
									))}
								</ol>
							)}
						</SettingsSection.Card>
					</SettingsSection>
				</Columns>

				<SettingsSection save="none">
					<SettingsSection.Header>
						<SettingsSection.Title>{people.title}</SettingsSection.Title>
						<SettingsSection.Actions>
							<LinkButton href={people.allHref} color="neutral" variant="surface" size="sm">
								{people.all}
							</LinkButton>
						</SettingsSection.Actions>
					</SettingsSection.Header>
					<SettingsSection.Card role="list">
						{people.rows.map((person) => (
							<SettingsSection.Row key={person.id} layout="action" role="listitem">
								<SettingsSection.Media>
									<Avatar>
										<FallbackImage src={person.avatar} />
										<Avatar.Fallback aria-hidden="true">{person.letter}</Avatar.Fallback>
									</Avatar>
								</SettingsSection.Media>
								<SettingsSection.Label>
									<Link href={person.href} color="neutral">
										{person.displayName}
									</Link>
								</SettingsSection.Label>
								<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
									{person.emailAddress}
								</SettingsSection.Help>
								<SettingsSection.Control>
									<span mix={[text("sm"), fg("neutral.muted"), raw({ whiteSpace: "nowrap" })]}>
										{person.createdAt}
									</span>
								</SettingsSection.Control>
							</SettingsSection.Row>
						))}
					</SettingsSection.Card>
				</SettingsSection>
			</AdminLayout>
		);
	};
}
