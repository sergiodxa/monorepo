/**
 * Ending everything that is signed in to an account at once: this server's sessions, the apps'
 * own, the AI tools it connected and every sign-in still waiting on a step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AuthModels } from "~/app/models";

import { createOidcProvider } from "~/app/models/oidc-storage";

/**
 * Signs an account out of every browser and app. The apps are told first, because who to tell is
 * read from the sessions, and one that cannot be reached is only logged.
 *
 * @returns How many sessions ended, for the log line.
 */
export async function signOutEverywhere(models: AuthModels, subjectId: string): Promise<number> {
	await createOidcProvider(models).sendBackchannelLogoutTokens(subjectId);
	await models.subjects.endHeldSignIns(subjectId, Date.now());
	await models.agentConnections.deleteBySubjectId(subjectId);
	return await models.sessions.deleteBySubjectId(subjectId);
}
