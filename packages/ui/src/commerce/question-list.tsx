/**
 * The questions shoppers asked about a product and the answers they got: each question set
 * bold behind a "Q:" mark, its answers indented behind "A:" with who answered, a badge such
 * as "Store" or "Verified buyer", when, and room for a helpful vote.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

/** Prop types for {@link QuestionList} and its parts. */
export namespace QuestionList {
	/** Every native `<ul>` attribute. */
	export interface Props extends TagProps<"ul"> {}

	/** Every native `<li>` attribute. */
	export interface ItemProps extends TagProps<"li"> {}

	/** Every native `<p>` attribute. */
	export interface TextProps extends TagProps<"p"> {}

	/** Every native `<ul>` attribute. */
	export interface AnswersProps extends TagProps<"ul"> {}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}
}

/** The bold "Q:" or "A:" mark that leads a question or an answer. */
function Marker(handle: Handle<{ children: string }>) {
	return () => (
		<span
			data-marker=""
			mix={[
				raw({
					fontWeight: "800",
					color: "var(--ui-neutral-fg-emphasis)",
					fontVariantNumeric: "tabular-nums",
				}),
			]}
		>
			{handle.props.children}
		</span>
	);
}

/**
 * Renders the list of `.Question`s, ruled apart by hairlines. With no questions, render your
 * own empty message in its place.
 *
 * @example
 * <QuestionList>
 * 	<QuestionList.Question>
 * 		<QuestionList.Text>Does it come framed?</QuestionList.Text>
 * 		<QuestionList.Meta>Asked by Ana · 1 answer</QuestionList.Meta>
 * 		<QuestionList.Answers>
 * 			<QuestionList.Answer>
 * 				<QuestionList.Body>Pick a frame on the format step.</QuestionList.Body>
 * 				<QuestionList.Byline><QuestionList.Author>The shop</QuestionList.Author><QuestionList.Badge>Store</QuestionList.Badge></QuestionList.Byline>
 * 			</QuestionList.Answer>
 * 		</QuestionList.Answers>
 * 	</QuestionList.Question>
 * </QuestionList>
 */
export function QuestionList(handle: Handle<QuestionList.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="question-list"
				{...rest}
				mix={mergeMix([raw({ margin: "0", padding: "0", listStyle: "none" })], mix)}
			/>
		);
	};
}

/** One question and its answers: the `.Text`, a `.Meta` line and the `.Answers`. */
QuestionList.Question = function QuestionListQuestion(handle: Handle<QuestionList.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="question-list-question"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							paddingBlock: "1.25rem",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
							"&:first-child": { paddingBlockStart: "0" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The question in bold behind a "Q:" mark. */
QuestionList.Text = function QuestionListText(handle: Handle<QuestionList.TextProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="question-list-text"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							gap: "0.5rem",
							margin: "0",
							fontWeight: "650",
							lineHeight: "1.45",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			>
				<Marker>Q:</Marker>
				<span>{children}</span>
			</p>
		);
	};
};

/** A muted line under the question, such as who asked, when and how many answers. */
QuestionList.Meta = function QuestionListMeta(handle: Handle<QuestionList.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="question-list-meta"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0.25rem 0 0",
							paddingInlineStart: "1.75rem",
							fontSize: "0.8125rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The question's `.Answer`s, indented under it. */
QuestionList.Answers = function QuestionListAnswers(handle: Handle<QuestionList.AnswersProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="question-list-answers"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gap: "1rem",
							margin: "0.75rem 0 0",
							paddingInlineStart: "1.75rem",
							listStyle: "none",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** One answer behind an "A:" mark, its `.Body` over a `.Byline`. */
QuestionList.Answer = function QuestionListAnswer(handle: Handle<QuestionList.ItemProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<li
				data-slot="question-list-answer"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "1.25rem minmax(0, 1fr)",
							columnGap: "0.5rem",
							rowGap: "0.375rem",
							lineHeight: "1.55",
							"& > :not([data-marker])": { gridColumn: "2" },
						}),
					],
					mix,
				)}
			>
				<Marker>A:</Marker>
				{children}
			</li>
		);
	};
};

/** The answer's words. */
QuestionList.Body = function QuestionListBody(handle: Handle<QuestionList.DivProps>) {
	return () => <div data-slot="question-list-body" {...handle.props} />;
};

/**
 * A muted row under the answer naming who answered, a `.Badge`, when, and a `.Helpful`
 * vote pushed to the end.
 */
QuestionList.Byline = function QuestionListByline(handle: Handle<QuestionList.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="question-list-byline"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							columnGap: "0.5rem",
							rowGap: "0.25rem",
							fontSize: "0.8125rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** Who answered, in the emphasis colour. */
QuestionList.Author = function QuestionListAuthor(handle: Handle<QuestionList.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="question-list-author"
				{...rest}
				mix={mergeMix([raw({ fontWeight: "600", color: "var(--ui-neutral-fg-emphasis)" })], mix)}
			/>
		);
	};
};

/** A tag beside the author, such as "Store" or "Verified buyer". */
QuestionList.Badge = function QuestionListBadge(handle: Handle<QuestionList.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="question-list-badge"
				{...rest}
				mix={mergeMix(
					[
						raw({
							paddingInline: "0.4375rem",
							paddingBlock: "0.0625rem",
							borderRadius: "999px",
							fontSize: "0.75rem",
							fontWeight: "600",
							color: "var(--ui-brand-fg)",
							backgroundColor: "var(--ui-brand-bg-tint)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** A control at the byline's end, such as a POST form voting the answer helpful. */
QuestionList.Helpful = function QuestionListHelpful(handle: Handle<QuestionList.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="question-list-helpful"
				{...rest}
				mix={mergeMix([raw({ marginInlineStart: "auto" })], mix)}
			/>
		);
	};
};
