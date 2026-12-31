/**
 * The page shown where a story should be when it fails: what failed, the message and the stack,
 * readable in the iframe while every other story keeps working.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

import { css } from "@remix-run/component";

export namespace ErrorPage {
	export interface Props {
		/** The file, and the story in it, that failed. */
		subject: string;
		error: Error;
	}
}

/**
 * Renders the failure. The stack repeats the message in most runtimes, so it is shown in place
 * of the message when it does.
 */
export function ErrorPage(handle: Handle<ErrorPage.Props>) {
	return () => {
		let { subject, error } = handle.props;
		let details = error.stack?.includes(error.message) ? error.stack : error.message;
		return (
			<html lang="en">
				<head>
					<meta charSet="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<meta name="color-scheme" content="light dark" />
					<title>{`Failed: ${subject}`}</title>
				</head>
				<body mix={css({ margin: 0, padding: "24px", font: "14px/1.5 system-ui, sans-serif" })}>
					<h1 mix={css({ margin: 0, fontSize: "16px" })}>This story did not render</h1>
					<p mix={css({ margin: "4px 0 16px" })}>{subject}</p>
					<pre
						mix={css({
							margin: 0,
							padding: "12px 16px",
							whiteSpace: "pre-wrap",
							overflowWrap: "anywhere",
							font: "12px/1.6 ui-monospace, monospace",
							background: "light-dark(#fdf1f0, #2b1512)",
							color: "light-dark(#8a1c10, #ffb4a8)",
							borderRadius: "6px",
						})}
					>
						{details}
					</pre>
				</body>
			</html>
		);
	};
}
