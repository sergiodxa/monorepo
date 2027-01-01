/**
 * The layout kit in the states an email puts it in: a whole message first, then each
 * component with its defaults and with the props that change how it looks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Email } from "./index.js";

/** An inline picture, so the stories draw the same without a network. */
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 32"><rect width="64" height="32" fill="#2563eb"/><circle cx="32" cy="16" r="8" fill="#fff"/></svg>',
)}`;

export default {
	message: () => (
		<Email.Layout
			title="New comment"
			preview="Ada replied to your post"
			logo={{ src: PICTURE, alt: "Acme", width: 64 }}
		>
			<Email.Heading>Ada replied to your post</Email.Heading>
			<Email.Text>“This is the clearest explanation I have read so far.”</Email.Text>
			<Email.Button href="https://example.com/comments/1">Open the comment</Email.Button>
			<Email.Footer>
				You get this email because you wrote the post.{" "}
				<Email.Link href="https://example.com/unsubscribe">Unsubscribe</Email.Link>
			</Email.Footer>
		</Email.Layout>
	),
	brandedLayout: () => (
		<Email.Layout background="#1e1b4b" surface="#312e81" color="#e0e7ff" width={480}>
			<Email.Heading color="#ffffff">Your invite is ready</Email.Heading>
			<Email.Text color="#e0e7ff">Every color and the width come from props.</Email.Text>
			<Email.Button href="https://example.com/accept" background="#a5b4fc" color="#1e1b4b">
				Accept invite
			</Email.Button>
		</Email.Layout>
	),
	headings: () => (
		<>
			<Email.Heading>First level</Email.Heading>
			<Email.Heading level={2}>Second level</Email.Heading>
			<Email.Heading level={3}>Third level</Email.Heading>
			<Email.Heading level={2} align="center">
				Centered
			</Email.Heading>
		</>
	),
	text: () => (
		<>
			<Email.Text>Body copy, long enough to wrap onto a second line on a phone screen.</Email.Text>
			<Email.Text muted>This link expires in 24 hours.</Email.Text>
			<Email.Text size={14} align="center">
				Smaller and centered.
			</Email.Text>
		</>
	),
	button: () => <Email.Button href="https://example.com/comments/1">Open the comment</Email.Button>,
	buttonBranded: () => (
		<Email.Button
			href="https://example.com/accept"
			background="#2563eb"
			color="#ffffff"
			radius={999}
		>
			Accept invite
		</Email.Button>
	),
	buttonLongLabel: () => (
		<Email.Button href="https://example.com/report">
			Open the full report of every monitor that went down during the last seven days
		</Email.Button>
	),
	table: () => (
		<Email.Table
			rows={[
				{ label: "Monitor", value: "Book landing" },
				{ label: "Status", value: "Up" },
				{ label: "Address", value: "https://example.com/books/a-very-long-path-that-has-to-wrap" },
			]}
		/>
	),
	footer: () => <Email.Footer>Sent because you were invited to a team.</Email.Footer>,
	section: () => (
		<Email.Section padding="24px" background="#dbeafe" align="center">
			<Email.Text color="#1e3a8a" align="center">
				Grouped copy on its own fill.
			</Email.Text>
		</Email.Section>
	),
	columns: () => (
		<Email.Row>
			<Email.Column width={80} valign="middle">
				<Email.Img src={PICTURE} alt="" width={64} />
			</Email.Column>
			<Email.Column valign="middle">Book landing</Email.Column>
			<Email.Column align="right" valign="middle">
				99.9%
			</Email.Column>
		</Email.Row>
	),
	links: () => (
		<Email.Text>
			Change it in <Email.Link href="https://example.com/settings">the settings page</Email.Link> or{" "}
			<Email.Link href="https://example.com/help" color="#2563eb" underline={false}>
				ask for help
			</Email.Link>
			.
		</Email.Text>
	),
	image: () => <Email.Img src={PICTURE} alt="A white circle on blue" width={320} radius={8} />,
	rule: () => (
		<>
			<Email.Text>Above the rule.</Email.Text>
			<Email.Hr />
			<Email.Text>Below the rule.</Email.Text>
		</>
	),
	codeInline: () => (
		<Email.Text>
			Set <Email.CodeInline>DEBUG=1</Email.CodeInline> and retry.
		</Email.Text>
	),
} satisfies Stories;
