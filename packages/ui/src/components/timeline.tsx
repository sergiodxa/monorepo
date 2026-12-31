/**
 * A record's activity as an ordered list: a 2px rail threading 16px event icons toned by
 * what happened, one line per event, comment cards with an author header and reactions,
 * grouped commits, and a native `<details>` folding a run of quiet events into "N more".
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { EllipsisIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, listStyle, pseudoContent, raw, mergeMix } from "@sdxc/u/general";
import { flex, gap, grid, inlineFlex, items, justify, relative, vstack } from "@sdxc/u/layout";
import { bs, is, m, minIs, p, pi } from "@sdxc/u/size";
import { before, data, focusVisible, hover, when } from "@sdxc/u/state";
import { font, leading, text, truncate, weight } from "@sdxc/u/typography";

/** The side of the square each event's icon sits centred in; the rail runs through its middle. */
const ICON_BOX = "var(--ui-timeline-icon-box, 1.5rem)";

/** The surface icons and cards sit on, masking the rail behind them. */
const SURFACE = "var(--ui-timeline-surface, var(--ui-bg, Canvas))";

/** Tone an event's icon takes when `tone` is left unset. */
const DEFAULT_TONE: Timeline.Tone = "neutral";

/** The marker attribute a row's layout selects its rail parts by. */
const PART = "data-timeline-part";

/**
 * Prop types for {@link Timeline} and its compound parts.
 */
export namespace Timeline {
	/** The semantic role an event's icon is drawn in. */
	export type Tone = "neutral" | "brand" | "success" | "warning" | "danger";

	/** What an event shares with its icon. */
	export interface EventContext {
		tone: Tone;
	}

	/** What a card shares with its body. */
	export interface CardContext {
		inCard: true;
	}

	/** What a comment header shares with its line and time. */
	export interface HeaderContext {
		inHeader: true;
	}

	/** What a commit row shares with its subject and sha. */
	export interface CommitContext {
		href?: string;
	}

	/** Every native `<ol>` attribute. */
	export interface Props extends TagProps<"ol"> {}

	/** Every native `<li>` attribute, plus the tone of the event's icon. */
	export interface EventProps extends TagProps<"li"> {
		/** @default {@link DEFAULT_TONE} */
		tone?: Tone;
	}

	/** Every native `<li>` attribute. */
	export interface ItemProps extends TagProps<"li"> {}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute. */
	export interface LineProps extends TagProps<"p"> {}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** Every native `<header>` attribute. */
	export interface HeaderProps extends TagProps<"header"> {}

	/** Every native `<ol>` attribute. */
	export interface ListProps extends TagProps<"ol"> {}

	/** Every native `<li>` attribute, plus the commit's page. */
	export interface CommitProps extends TagProps<"li"> {
		/** The commit's page; links {@link Timeline.Subject} and {@link Timeline.Sha}. */
		href?: string;
	}

	/** Every native `<code>` attribute. */
	export interface ShaProps extends TagProps<"code"> {}

	/** Every native `<li>` attribute, plus whether the fold starts open. */
	export interface MoreProps extends TagProps<"li"> {
		/** Starts unfolded. */
		open?: boolean;
	}

	/** Every native `<summary>` attribute. */
	export interface SummaryProps extends TagProps<"summary"> {}
}

/**
 * The two-column track every row shares: the rail part (an icon or an avatar) in the first
 * column's first row, every other part stacked in the second column, in the order written.
 */
function rowTrack() {
	return [
		grid(),
		raw({ gridTemplateColumns: `${ICON_BOX} minmax(0, 1fr)` }),
		gap(3),
		raw({ rowGap: "0.5rem" }),
		items("start"),
		when(`& > :not([${PART}=icon], [${PART}=avatar])`, raw({ gridColumn: "2", minInlineSize: 0 })),
		when(`& > [${PART}=icon], & > [${PART}=avatar]`, raw({ gridColumn: "1", gridRow: "1" })),
		when(
			`& > [${PART}=avatar]`,
			raw({
				position: "relative",
				justifyContent: "center",
				inlineSize: ICON_BOX,
				blockSize: ICON_BOX,
				borderRadius: "9999px",
				background: SURFACE,
			}),
		),
	];
}

/** The muted link a commit's subject and sha take when the commit has a page. */
function commitLinkMix() {
	return [
		fg("inherit"),
		raw({ textDecoration: "none" }),
		hover(raw({ textDecoration: "underline" })),
	];
}

/**
 * Renders the `<ol>` and its rail, drawn once behind every icon so an opened fold keeps the line
 * whole; icons and {@link Timeline.Card}s sit on `--ui-timeline-surface`, masking the rail, in a
 * `--ui-timeline-icon-box` square. Every row is HTML, with no script.
 *
 * @param handle Runtime handle carrying the `<ol>`'s props.
 * @returns The render function producing the list's markup.
 * @example
 * <Timeline>
 * 	<Timeline.Event tone="danger">
 * 		<Timeline.Icon><CircleDotIcon /></Timeline.Icon>
 * 		<Timeline.Line>
 * 			<Timeline.Actor>Uptime</Timeline.Actor>
 * 			<Timeline.Description>opened the incident</Timeline.Description>
 * 			<Timeline.Time><RelativeTime date={opened} /></Timeline.Time>
 * 		</Timeline.Line>
 * 	</Timeline.Event>
 * </Timeline>
 */
export function Timeline(handle: Handle<Timeline.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<ol
				data-slot="timeline"
				{...rest}
				mix={mergeMix(
					[
						relative(),
						m(0),
						p(0),
						listStyle("none"),
						vstack({ gap: 3 }),
						text("sm"),
						before([
							pseudoContent('""'),
							raw({
								position: "absolute",
								insetBlock: `calc(${ICON_BOX} / 2)`,
								insetInlineStart: `calc(${ICON_BOX} / 2 - 1px)`,
								inlineSize: "2px",
							}),
							bg("neutral.border"),
						]),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One event: its {@link Timeline.Icon} on the rail, then a {@link Timeline.Line} and an
 * optional {@link Timeline.Body} card stacked beside it. The `tone` colours the icon.
 *
 * @param handle Runtime handle carrying the `<li>`'s props.
 * @returns The render function producing the event's row.
 * @example
 * <Timeline.Event tone="brand">
 * 	<Timeline.Icon><RocketIcon /></Timeline.Icon>
 * 	<Timeline.Line><Timeline.Actor>deploy-bot</Timeline.Actor><Timeline.Description>deployed v4.2.1</Timeline.Description></Timeline.Line>
 * </Timeline.Event>
 */
Timeline.Event = function TimelineEvent(
	handle: Handle<Timeline.EventProps, Timeline.EventContext>,
) {
	return () => {
		let { tone = DEFAULT_TONE, mix, ...rest } = handle.props;
		handle.context.set({ tone });

		return (
			<li data-slot="timeline-event" data-tone={tone} {...rest} mix={mergeMix(rowTrack(), mix)} />
		);
	};
};

/**
 * A 16px glyph on the rail naming the kind of event, decorative beside the line's words and
 * drawn in its event's tone (neutral outside a {@link Timeline.Event}).
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the icon box.
 * @example <Timeline.Icon><CheckIcon /></Timeline.Icon>
 */
Timeline.Icon = function TimelineIcon(handle: Handle<Timeline.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = handle.context.get(Timeline.Event) as Timeline.EventContext | undefined;
		let tone = context?.tone ?? DEFAULT_TONE;

		return (
			<span
				data-slot="timeline-icon"
				data-tone={tone}
				aria-hidden="true"
				{...rest}
				data-timeline-part="icon"
				mix={mergeMix(
					[
						relative(),
						inlineFlex(),
						items("center"),
						justify("center"),
						is(ICON_BOX),
						bs(ICON_BOX),
						rounded("full"),
						bg(SURFACE),
						fg("neutral.muted"),
						data("tone", "brand", fg("brand")),
						data("tone", "success", fg("success")),
						data("tone", "warning", fg("warning")),
						data("tone", "danger", fg("danger")),
						when("& > svg", raw({ inlineSize: "1rem", blockSize: "1rem" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A small avatar. Written directly in a {@link Timeline.Comment} it sits on the rail where an
 * event's icon would; inside a {@link Timeline.Line} or {@link Timeline.Commit} it sits inline,
 * taking the icon's height in the row whatever size the avatar draws at.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the avatar's box.
 * @example <Timeline.Avatar><Avatar size="xs"><Avatar.Fallback>AS</Avatar.Fallback></Avatar></Timeline.Avatar>
 */
Timeline.Avatar = function TimelineAvatar(handle: Handle<Timeline.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="timeline-avatar"
				{...rest}
				data-timeline-part="avatar"
				mix={mergeMix([inlineFlex(), items("center"), bs(ICON_BOX), raw({ flexShrink: 0 })], mix)}
			/>
		);
	};
};

/**
 * The event's wrapping line of avatar, actor, description and time, whose first row is as tall
 * as the icon so its words centre on it. Inside a {@link Timeline.Header} it fills the header.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the line.
 */
Timeline.Line = function TimelineLine(handle: Handle<Timeline.LineProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let header = handle.context.get(Timeline.Header) as Timeline.HeaderContext | undefined;

		return (
			<p
				data-slot="timeline-line"
				{...rest}
				mix={mergeMix(
					header
						? [
								m(0),
								flex(),
								items("baseline"),
								raw({ flexWrap: "wrap", columnGap: "0.375rem", flex: "1 1 auto" }),
								minIs(0),
								leading("1.25rem"),
							]
						: [
								m(0),
								flex(),
								items("center"),
								raw({ flexWrap: "wrap" }),
								gap(1.5),
								leading("1.25rem"),
								/** Holds the first row at the icon's height, giving back the gap after itself. */
								before([
									pseudoContent('""'),
									bs(ICON_BOX),
									raw({ marginInlineEnd: "calc(var(--ui-spacing, 0.25rem) * -1.5)" }),
								]),
							],
					mix,
				)}
			/>
		);
	};
};

/**
 * Who did it, set in bold.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the name.
 */
Timeline.Actor = function TimelineActor(handle: Handle<Timeline.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <span data-slot="timeline-actor" {...rest} mix={mergeMix([weight("semibold")], mix)} />;
	};
};

/**
 * What happened, in muted text after the actor: "resolved the incident", "commented".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the description.
 */
Timeline.Description = function TimelineDescription(handle: Handle<Timeline.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span data-slot="timeline-description" {...rest} mix={mergeMix([fg("neutral.muted")], mix)} />
		);
	};
};

/**
 * When it happened, such as a `RelativeTime`: muted and a size smaller on an event's line,
 * at the header's size inside a {@link Timeline.Header}.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the time.
 */
Timeline.Time = function TimelineTime(handle: Handle<Timeline.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let header = handle.context.get(Timeline.Header) as Timeline.HeaderContext | undefined;
		return (
			<span
				data-slot="timeline-time"
				{...rest}
				mix={mergeMix(header ? [fg("neutral.muted")] : [fg("neutral.muted"), text("xs")], mix)}
			/>
		);
	};
};

/**
 * A comment or other body under an event's line, set as a tinted bordered card; inside a
 * {@link Timeline.Card} it is the card's padded content, wrapping long words.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the body.
 */
Timeline.Body = function TimelineBody(handle: Handle<Timeline.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let card = handle.context.get(Timeline.Card) as Timeline.CardContext | undefined;
		let edges = raw({
			"& > :first-child": { marginBlockStart: 0 },
			"& > :last-child": { marginBlockEnd: 0 },
		});

		return (
			<div
				data-slot="timeline-body"
				{...rest}
				mix={mergeMix(
					card
						? [p(3), raw({ overflowWrap: "anywhere" }), edges]
						: [
								p(3),
								rounded("md"),
								border({ color: "neutral.border", width: 1 }),
								bg("neutral.tint"),
								edges,
							],
					mix,
				)}
			/>
		);
	};
};

/**
 * A comment on the rail: its {@link Timeline.Avatar} sits where an event's icon would, and a
 * {@link Timeline.Card} beside it holds the header, body and reactions. A conversation reads
 * as cards and housekeeping as single lines.
 *
 * @param handle Runtime handle carrying the `<li>`'s props.
 * @returns The render function producing the comment's row.
 * @example
 * <Timeline.Comment id="comment-12">
 * 	<Timeline.Avatar><Avatar size="xs" /></Timeline.Avatar>
 * 	<Timeline.Card>
 * 		<Timeline.Header>
 * 			<Timeline.Line><Timeline.Actor>ana</Timeline.Actor><Timeline.Description>commented</Timeline.Description></Timeline.Line>
 * 			<Timeline.Menu><CommentMenu /></Timeline.Menu>
 * 		</Timeline.Header>
 * 		<Timeline.Body><Markdown source={body} /></Timeline.Body>
 * 	</Timeline.Card>
 * </Timeline.Comment>
 */
Timeline.Comment = function TimelineComment(handle: Handle<Timeline.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <li data-slot="timeline-comment" {...rest} mix={mergeMix(rowTrack(), mix)} />;
	};
};

/**
 * The bordered card a comment's header, body and reactions stack in, on the timeline surface.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the card.
 */
Timeline.Card = function TimelineCard(handle: Handle<Timeline.DivProps, Timeline.CardContext>) {
	return () => {
		let { mix, ...rest } = handle.props;
		handle.context.set({ inCard: true });
		return (
			<div
				data-slot="timeline-card"
				{...rest}
				mix={mergeMix(
					[
						minIs(0),
						rounded("md"),
						border({ color: "neutral.border", width: 1 }),
						bg(SURFACE),
						raw({ overflow: "clip" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The card's tinted header row: a {@link Timeline.Line} reading "name action time", then a
 * {@link Timeline.Menu} at its end.
 *
 * @param handle Runtime handle carrying the host `<header>`'s props.
 * @returns The render function producing the header.
 */
Timeline.Header = function TimelineHeader(
	handle: Handle<Timeline.HeaderProps, Timeline.HeaderContext>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		handle.context.set({ inHeader: true });
		return (
			<header
				data-slot="timeline-comment-header"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("center"),
						gap(2),
						pi(3),
						raw({ minBlockSize: "2.5rem", paddingBlock: "0.375rem" }),
						bg("neutral.tint"),
						raw({ borderBlockEnd: "1px solid var(--ui-neutral-border)" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A `⋯` menu trigger at the end of a comment's header, kept from shrinking.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the menu's box.
 */
Timeline.Menu = function TimelineMenu(handle: Handle<Timeline.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="timeline-comment-menu"
				{...rest}
				mix={mergeMix([inlineFlex(), raw({ flexShrink: 0 })], mix)}
			/>
		);
	};
};

/**
 * Reactions or other controls in a wrapping row under a card's body.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row.
 */
Timeline.Reactions = function TimelineReactions(handle: Handle<Timeline.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="timeline-reactions"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("center"),
						raw({ flexWrap: "wrap" }),
						gap(1.5),
						pi(3),
						raw({ paddingBlockEnd: "0.75rem" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A push as one stop on the rail: a neutral {@link Timeline.Icon}, its {@link Timeline.Line},
 * and a {@link Timeline.CommitList} under it, so a run of commits costs one rail stop.
 *
 * @param handle Runtime handle carrying the `<li>`'s props.
 * @returns The render function producing the group's row.
 * @example
 * <Timeline.Commits>
 * 	<Timeline.Icon><GitCommitHorizontalIcon /></Timeline.Icon>
 * 	<Timeline.Line><Timeline.Actor>ana</Timeline.Actor><Timeline.Description>added 2 commits</Timeline.Description></Timeline.Line>
 * 	<Timeline.CommitList>
 * 		<Timeline.Commit href="/commit/a1b2c3d"><Timeline.Subject>Fix the parser</Timeline.Subject><Timeline.Sha>a1b2c3d</Timeline.Sha></Timeline.Commit>
 * 	</Timeline.CommitList>
 * </Timeline.Commits>
 */
Timeline.Commits = function TimelineCommits(handle: Handle<Timeline.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="timeline-commits"
				data-tone="neutral"
				{...rest}
				mix={mergeMix([...rowTrack(), raw({ rowGap: "0.375rem" })], mix)}
			/>
		);
	};
};

/**
 * The list of a push's {@link Timeline.Commit} rows.
 *
 * @param handle Runtime handle carrying the host `<ol>`'s props.
 * @returns The render function producing the list.
 */
Timeline.CommitList = function TimelineCommitList(handle: Handle<Timeline.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="timeline-commit-list"
				{...rest}
				mix={mergeMix([m(0), p(0), listStyle("none"), vstack({ gap: 0.5 })], mix)}
			/>
		);
	};
};

/**
 * One commit row, laying out an inline {@link Timeline.Avatar}, the {@link Timeline.Subject},
 * a {@link Timeline.Check} and the {@link Timeline.Sha}; `href` links the subject and sha.
 *
 * @param handle Runtime handle carrying the `<li>`'s props.
 * @returns The render function producing the commit's row.
 */
Timeline.Commit = function TimelineCommit(
	handle: Handle<Timeline.CommitProps, Timeline.CommitContext>,
) {
	return () => {
		let { href, mix, ...rest } = handle.props;
		handle.context.set({ href });
		return (
			<li
				data-slot="timeline-commit"
				{...rest}
				mix={mergeMix(
					[flex(), items("center"), gap(2), minIs(0), raw({ minBlockSize: "1.75rem" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The commit's subject line, truncated to one line and linked to the commit's page.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the subject.
 */
Timeline.Subject = function TimelineSubject(handle: Handle<Timeline.SpanProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(Timeline.Commit) as Timeline.CommitContext | undefined;
		return (
			<span
				data-slot="timeline-commit-subject"
				{...rest}
				mix={mergeMix([truncate(), raw({ flex: "0 1 auto" })], mix)}
			>
				{context?.href ? (
					<a href={context.href} mix={commitLinkMix()}>
						{children}
					</a>
				) : (
					children
				)}
			</span>
		);
	};
};

/**
 * The commit's checks, such as a toned status icon carrying its accessible name.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the check's box.
 */
Timeline.Check = function TimelineCheck(handle: Handle<Timeline.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="timeline-commit-check"
				{...rest}
				mix={mergeMix([inlineFlex(), raw({ flexShrink: 0 })], mix)}
			/>
		);
	};
};

/**
 * The commit's short sha, in monospace at the row's end and linked to the commit's page.
 *
 * @param handle Runtime handle carrying the host `<code>`'s props.
 * @returns The render function producing the sha.
 */
Timeline.Sha = function TimelineSha(handle: Handle<Timeline.ShaProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(Timeline.Commit) as Timeline.CommitContext | undefined;
		return (
			<code
				data-slot="timeline-commit-sha"
				{...rest}
				mix={mergeMix(
					[
						raw({ marginInlineStart: "auto", flexShrink: 0 }),
						font("mono"),
						text("xs"),
						fg("neutral.muted"),
					],
					mix,
				)}
			>
				{context?.href ? (
					<a href={context.href} mix={commitLinkMix()}>
						{children}
					</a>
				) : (
					children
				)}
			</code>
		);
	};
};

/**
 * A run of events folded behind a `<details>`: its {@link Timeline.Summary} sits on the rail,
 * and its {@link Timeline.MoreList} opens in place, on the same rail, hiding the summary.
 *
 * @param handle Runtime handle carrying the `<li>`'s props.
 * @returns The render function producing the folded run.
 * @example
 * <Timeline.More>
 * 	<Timeline.Summary>4 more events</Timeline.Summary>
 * 	<Timeline.MoreList>{checks.map((check) => <Timeline.Event>…</Timeline.Event>)}</Timeline.MoreList>
 * </Timeline.More>
 */
Timeline.More = function TimelineMore(handle: Handle<Timeline.MoreProps>) {
	return () => {
		let { open, children, mix, ...rest } = handle.props;
		return (
			<li data-slot="timeline-more" {...rest} mix={mergeMix([], mix)}>
				<details open={open} mix={[raw({ "&[open] > summary": { display: "none" } })]}>
					{children}
				</details>
			</li>
		);
	};
};

/**
 * The fold's label on the rail, such as "4 more events", after an ellipsis glyph in an icon box.
 *
 * @param handle Runtime handle carrying the host `<summary>`'s props.
 * @returns The render function producing the summary.
 */
Timeline.Summary = function TimelineSummary(handle: Handle<Timeline.SummaryProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<summary
				data-slot="timeline-summary"
				{...rest}
				mix={mergeMix(
					[
						...rowTrack(),
						listStyle("none"),
						raw({ "&::-webkit-details-marker": { display: "none" } }),
						cursor("pointer"),
						rounded("md"),
						focusVisible(outline({ color: "brand.ring", width: 2, offset: 2 })),
					],
					mix,
				)}
			>
				<Timeline.Icon>
					<EllipsisIcon size={16} aria-hidden="true" />
				</Timeline.Icon>
				<span
					mix={[
						flex(),
						items("center"),
						bs(ICON_BOX),
						fg("neutral.muted"),
						weight("medium"),
						hover(fg("neutral.emphasis")),
					]}
				>
					{children}
				</span>
			</summary>
		);
	};
};

/**
 * The folded events, listed on the same rail when the fold opens.
 *
 * @param handle Runtime handle carrying the host `<ol>`'s props.
 * @returns The render function producing the list.
 */
Timeline.MoreList = function TimelineMoreList(handle: Handle<Timeline.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="timeline-more-list"
				{...rest}
				mix={mergeMix([m(0), p(0), listStyle("none"), vstack({ gap: 3 })], mix)}
			/>
		);
	};
};
