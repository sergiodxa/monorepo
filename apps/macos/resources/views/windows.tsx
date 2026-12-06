/**
 * Every window the app has open, as macOS reports them, with its tab count and buttons to
 * place it, keep it on top, gather every window into its tabs, print it, save it as PDF or
 * close it. The main window cannot be closed here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { windows } from "@sdxc/desktop/native";
import type { Handle } from "remix/component";

import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { m, pis } from "@sdxc/u/size";
import { Button } from "@sdxc/ui/button";
import { Heading } from "@sdxc/ui/heading";
import { Text } from "@sdxc/ui/text";

import type { Notice } from "~/app/services/notice";

import NoticeCallout from "~/resources/views/notice";
import routes from "~/routes/web";

/** A window as the page lists it, with how many tabs its group holds, itself included. */
export interface ListedWindow extends windows.WindowInfo {
	tabs: number;
}

namespace WindowsView {
	export interface Props {
		/** The open windows, or `null` when macOS could not be asked, such as outside the app. */
		windows: ListedWindow[] | null;
		notice: Notice | undefined;
	}
}

namespace WindowActions {
	export interface Props {
		window: ListedWindow;
	}
}

/** The buttons for one window, each posting its `intent` to the window's route. */
function WindowActions(handle: Handle<WindowActions.Props>) {
	return () => {
		let { window } = handle.props;
		let action = routes.window.href({ id: String(window.id) });
		return (
			<form method="post" action={action} mix={[hstack({ gap: 2 }), flexWrap("wrap")]}>
				<Button type="submit" name="intent" value="focus" size="sm">
					Bring forward
				</Button>
				<Button type="submit" name="intent" value="center" size="sm">
					Center
				</Button>
				<Button type="submit" name="intent" value="minimize" size="sm">
					Minimize
				</Button>
				<Button type="submit" name="intent" value="on-top" size="sm">
					Keep on top
				</Button>
				<Button type="submit" name="intent" value="not-on-top" size="sm">
					Stop keeping on top
				</Button>
				<Button type="submit" name="intent" value="fullscreen" size="sm">
					Full screen
				</Button>
				<Button type="submit" name="intent" value="merge" size="sm">
					Merge all windows here
				</Button>
				<Button type="submit" name="intent" value="print" size="sm">
					Print…
				</Button>
				<Button type="submit" name="intent" value="pdf" size="sm">
					Save as PDF…
				</Button>
				{window.main ? null : (
					<Button type="submit" name="intent" value="close" size="sm" color="danger">
						Close
					</Button>
				)}
			</form>
		);
	};
}

/** Renders the list, or why it is missing. */
export default function WindowsView(handle: Handle<WindowsView.Props>) {
	return () => {
		let { notice, windows: open } = handle.props;
		return (
			<div mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Heading size="display">Windows</Heading>
					<Text>
						Open a note in its own window or a new tab from the notes list, or press ⇧⌘N for a new
						window.
					</Text>
				</div>
				<NoticeCallout notice={notice} />
				{open === null ? (
					<Text>macOS did not list the windows.</Text>
				) : (
					<ul mix={[vstack({ gap: 4, align: "stretch" }), m(0), pis(5)]}>
						{open.map((window) => (
							<li>
								<div mix={vstack({ gap: 2, align: "stretch" })}>
									<span>
										{window.title === "" ? "Untitled" : window.title}
										{window.main ? " (main)" : ""}
										{window.focused ? " · focused" : ""}
										{window.tabs > 1 ? ` · ${window.tabs} tabs` : ""}
									</span>
									<Text>{window.path}</Text>
									<WindowActions window={window} />
								</div>
							</li>
						))}
					</ul>
				)}
			</div>
		);
	};
}
