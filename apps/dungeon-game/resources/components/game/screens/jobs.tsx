/**
 * The job and the favors under way, which open over the pause.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { JobsMenu } from "../jobs-menu";

/** The dialog of the job and the favors. */
export const JOBS_ID = "jobs";

/** Shows what the character has agreed to do. */
export function JobsView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { progress, seed } = play.engine;
		return <JobsMenu id={id} t={play.t} progress={progress} seed={seed} />;
	};
}

/** The job and the favors. */
export const JOBS_SCREEN: Screen = { id: JOBS_ID, View: JobsView };
