/**
 * The board in the street, which opens when the character reads it and closes by stepping away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { noticesToday } from "~/app/services/game/notices";
import { noticeWords } from "~/app/services/play/notice-board";

import { NoticesMenu } from "../notices-menu";

/** Shows the board while the character reads it. */
export function NoticesView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, t } = play;
		if (!engine.isAtNotices) return null;
		let { progress, seed } = engine;
		let notices = noticesToday(seed, progress);
		return (
			<NoticesMenu
				id={id}
				t={t}
				hasRequests={notices.some(({ kind }) => kind === "request")}
				papers={notices.map((notice) => ({
					id: notice.id,
					floor: notice.floor,
					...noticeWords(t, notice, progress),
				}))}
			/>
		);
	};
}

/** The board in the street. */
export const NOTICES_SCREEN: Screen = {
	id: "notices-menu",
	View: NoticesView,
	isCalled: ({ engine }) => engine.isAtNotices,
	left: (play) => {
		play.engine.closeNotices();
		void play.update();
	},
};
