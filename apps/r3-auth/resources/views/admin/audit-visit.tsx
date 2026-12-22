/**
 * A visit as one line of the audit log: whose it is, what they signed in to and how much more they
 * did. It opens on its entries in order along a rail, each without the name, address and browser the
 * line above already says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { Trans } from "@sdxc/i18n/ui";
import { ChevronDownIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, borderEdge, fg, ring } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, raw } from "@sdxc/u/general";
import { absolute, grow, hstack, insBs, insIs, relative, shrink, vstack } from "@sdxc/u/layout";
import { motionReduce } from "@sdxc/u/responsive";
import { bs, is, m, minIs, p, pb, pbe, pi, pie, pis } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";
import { Badge } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { AuditVisitItem, AuditVisitRow } from "~/app/http/view-models/audit";

import { ActorPicture, AuditSentence } from "~/resources/views/admin/audit-entry";
import { AuditMention } from "~/resources/views/admin/audit-mention";

/** What every part of a visit is worded with. */
interface Wording {
	intl: I18n<any>;
	/** The badge of an entry that was refused. */
	refused: string;
	/** What the mark on an entry the page is about means, where some have one. */
	matched?: string;
}

/** One entry on the rail. The first letter is a capital once the name before it is gone. */
function VisitStep(handle: Handle<Wording & { row: AuditVisitRow }>) {
	return () => {
		let { row, intl, refused, matched } = handle.props;
		let facts = [...row.facts, ...row.origin];
		return (
			<li
				data-matched={row.matched ? "" : undefined}
				mix={[
					relative(),
					hstack({ gap: 3, align: "center" }),
					pb(1.5),
					pi(2),
					rounded("md"),
					when("&[data-matched]", bg("brand.tint")),
				]}
			>
				<span
					aria-hidden="true"
					data-refused={row.refused ? "" : undefined}
					mix={[
						absolute(),
						insIs("-1.75rem"),
						insBs("0.8125rem"),
						is(2),
						bs(2),
						rounded("full"),
						bg("var(--ui-neutral-border-strong, var(--ui-neutral-fg-muted))"),
						when("&[data-refused]", bg("var(--ui-danger-fg-muted, var(--ui-danger-fg))")),
					]}
				/>
				<div mix={[grow(), minIs(0), raw({ overflowWrap: "anywhere" })]}>
					<div
						mix={[
							text("sm"),
							fg("neutral.emphasis"),
							raw({ "&::first-letter": { textTransform: "uppercase" } }),
						]}
					>
						<AuditSentence row={row} intl={intl} anonymous={!row.named} />
					</div>
					<div mix={[text("xs"), fg("neutral.muted")]}>
						<time dateTime={row.at.iso} title={row.at.full}>
							{row.at.time}
						</time>
						{facts.map((fact) => ` · ${fact}`)}
						{row.matched && <span mix={[visuallyHidden()]}>{` · ${matched}`}</span>}
					</div>
				</div>
				{row.refused && (
					<Badge color="danger" variant="secondary" mix={[shrink(0)]}>
						{refused}
					</Badge>
				)}
			</li>
		);
	};
}

/** Entries along the rail, oldest first. */
export function VisitSteps(handle: Handle<Wording & { rows: AuditVisitRow[] }>) {
	return () => {
		let { rows, ...wording } = handle.props;
		return (
			<ol mix={[m(0), p(0), listStyle(), vstack({ gap: 0.5 })]}>
				{rows.map((row) => (
					<VisitStep row={row} {...wording} />
				))}
			</ol>
		);
	};
}

/** The line the entries hang from, under the middle of the picture above it. */
export function VisitRail(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div mix={[pie(4), pbe(4), pis(9)]}>
			<div
				mix={[
					pis("1.4375rem"),
					borderEdge("inline-start", { color: "neutral", width: 1, style: "solid" }),
				]}
			>
				{handle.props.children}
			</div>
		</div>
	);
}

/** Whose visit it was, what they signed in to, when and from where. */
export function VisitSummary(handle: Handle<{ visit: AuditVisitItem; intl: I18n<any> }>) {
	return () => {
		let { visit, intl } = handle.props;
		return (
			<SettingsSection.Row layout="action" mix={[grow(), minIs(0)]}>
				<SettingsSection.Media>
					<ActorPicture actor={visit.actor} />
				</SettingsSection.Media>
				<SettingsSection.Label mix={[weight("normal"), raw({ overflowWrap: "anywhere" })]}>
					<Trans
						intl={intl}
						i18nKey="admin.audit.visit.summary"
						values={visit.values}
						components={{
							actor: <AuditMention mention={visit.actor} />,
							client: <AuditMention mention={visit.client} />,
						}}
					/>
				</SettingsSection.Label>
				<SettingsSection.Help mix={[raw({ overflowWrap: "anywhere" })]}>
					<time dateTime={visit.at.iso} title={visit.at.full}>
						{visit.at.range}
					</time>
					{visit.origin.map((fact) => ` · ${fact}`)}
				</SettingsSection.Help>
				{visit.refused && (
					<SettingsSection.Control>
						<Badge color="danger" variant="secondary">
							{visit.refused}
						</Badge>
					</SettingsSection.Control>
				)}
			</SettingsSection.Row>
		);
	};
}

/** Renders a visit, closed until somebody opens it. A long one opens on the last of it. */
export function AuditVisit(handle: Handle<Wording & { visit: AuditVisitItem }>) {
	return () => {
		let { visit, ...wording } = handle.props;
		return (
			<div role="listitem">
				<details>
					<summary
						mix={[
							hstack({ align: "center" }),
							pie(4),
							listStyle(),
							ring(),
							raw({ cursor: "pointer", outlineOffset: "-2px" }),
							hover(bg("neutral.tint")),
							when("&::-webkit-details-marker", raw({ display: "none" })),
							when(":is(details[open]) > & > [data-chevron]", raw({ rotate: "180deg" })),
						]}
					>
						<VisitSummary visit={visit} intl={wording.intl} />
						<span
							data-chevron
							mix={[
								shrink(0),
								hstack(),
								fg("neutral.muted"),
								raw({ transition: "rotate 160ms ease" }),
								motionReduce(raw({ transition: "none" })),
							]}
						>
							<ChevronDownIcon size={16} aria-hidden="true" />
						</span>
					</summary>
					<VisitRail>
						{visit.all && (
							<a
								href={visit.all.href}
								mix={[
									raw({ display: "inline-block" }),
									pb(1.5),
									pi(2),
									rounded("md"),
									text("sm"),
									weight("medium"),
									fg("neutral.emphasis"),
								]}
							>
								{visit.all.label}
							</a>
						)}
						<VisitSteps rows={visit.rows} {...wording} />
					</VisitRail>
				</details>
			</div>
		);
	};
}
