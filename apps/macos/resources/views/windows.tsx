/**
 * Every window the app has open, as macOS reports them, with its tab count and buttons to
 * place it, keep it on top, gather every window into its tabs, print it, save it as PDF or
 * close it. The main window cannot be closed here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type * as windows from "@sdxc/desktop/macos/windows";
import type { Handle } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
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
	id: string;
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
		let action = routes.window.href({ id: window.id });
		let { t } = intl(handle);
		return (
			<form method="post" action={action} mix={[hstack({ gap: 2 }), flexWrap("wrap")]}>
				<Button type="submit" name="intent" value="focus" size="sm">
					{t("windows.actions.focus")}
				</Button>
				<Button type="submit" name="intent" value="center" size="sm">
					{t("windows.actions.center")}
				</Button>
				<Button type="submit" name="intent" value="minimize" size="sm">
					{t("windows.actions.minimize")}
				</Button>
				<Button type="submit" name="intent" value="on-top" size="sm">
					{t("windows.actions.onTop")}
				</Button>
				<Button type="submit" name="intent" value="not-on-top" size="sm">
					{t("windows.actions.notOnTop")}
				</Button>
				<Button type="submit" name="intent" value="fullscreen" size="sm">
					{t("windows.actions.fullscreen")}
				</Button>
				<Button type="submit" name="intent" value="merge" size="sm">
					{t("windows.actions.merge")}
				</Button>
				<Button type="submit" name="intent" value="print" size="sm">
					{t("windows.actions.print")}
				</Button>
				<Button type="submit" name="intent" value="pdf" size="sm">
					{t("windows.actions.pdf")}
				</Button>
				{window.main ? null : (
					<Button type="submit" name="intent" value="close" size="sm" color="danger">
						{t("windows.actions.close")}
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
		let { t } = intl(handle);
		return (
			<div mix={vstack({ gap: 5, align: "stretch" })}>
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<Heading size="display">{t("windows.heading")}</Heading>
					<Text>{t("windows.intro")}</Text>
				</div>
				<NoticeCallout notice={notice} />
				{open === null ? (
					<Text>{t("windows.unavailable")}</Text>
				) : (
					<ul mix={[vstack({ gap: 4, align: "stretch" }), m(0), pis(5)]}>
						{open.map((window) => (
							<li>
								<div mix={vstack({ gap: 2, align: "stretch" })}>
									<span>
										{window.title === "" ? t("windows.untitled") : window.title}
										{window.main ? t("windows.main") : ""}
										{window.focused ? t("windows.focused") : ""}
										{window.tabs > 1 ? t("windows.tabs", { count: window.tabs }) : ""}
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
