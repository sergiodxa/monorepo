/**
 * `POST /authorize/agent` — a person answers an AI tool that asked to use one of their apps. Yes gives
 * the tool a code for exactly what the page said; no tells it so. Either way the question is gone,
 * so the same page cannot be answered twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import emails from "~/app/emails";
import { takeAgentRequest } from "~/app/http/middleware/session";
import { answerAgent } from "~/app/http/responses/agent-request";
import { brokenLinkPage } from "~/app/http/responses/broken-link-page";
import { AgentAnswerSchema } from "~/app/http/validators/agent";
import { storeAgentCode } from "~/app/models/agent-codes";
import { agentHost } from "~/app/services/agent-document";
import { getBrowserSession } from "~/app/services/browser-session";
import { AGENT_REQUEST_TTL } from "~/config/agents";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Tells the person what they just connected, which is how they learn of one they did not. */
async function notifyConnected(
	ctx: AppContext,
	to: string,
	props: { agent: string; host: string; app: string; permissions: string[] },
): Promise<void> {
	let url = new URL(routes.account.grants.index.href(), ISSUER_HOST).toString();
	let queued = await ctx.email.queue(emails.agentConnected, { to, props: { ...props, url } });
	if (isFailure(queued)) ctx.log.warn("agent.not_mailed", { error: queued.error.message });
}

/**
 * The answer counts only for the page the person read, while the same person is signed in.
 * A permission is given only if that page showed it, and one that makes changes only if ticked.
 */
export default createAction(routes.agentAnswer, async (ctx) => {
	let request = takeAgentRequest();
	let session = await getBrowserSession(ctx);
	let result = await validate(ctx.formData, AgentAnswerSchema);

	if (
		!request ||
		isFailure(result) ||
		result.data.request !== request.id ||
		session?.subjectId !== request.subjectId ||
		Date.now() - request.askedAt > AGENT_REQUEST_TTL
	) {
		ctx.log.note("agent.answer_outdated");
		return brokenLinkPage(ctx, null);
	}

	ctx.log.set({
		agent: { id: request.agentId },
		client: { id: request.clientId },
		subject: { id: request.subjectId },
	});

	let tool = { clientId: request.clientId, details: { tool: request.agentName } };
	let answer = result.data;
	if (answer.intent === "deny") {
		ctx.log.note("agent.denied");
		ctx.audit.person("ai_tool.denied", request.subjectId, tool);
		return await answerAgent(ctx, request, {
			error: "access_denied",
			error_description: "The person said no",
		});
	}

	let [subject, app] = await Promise.all([
		ctx.models.subjects.find(request.subjectId),
		ctx.models.clients.find(request.clientId),
	]);
	if (!subject || !app) return brokenLinkPage(ctx, null);

	let ticked = ctx.formData.getAll("scope");
	let given = request.scopes.filter((scope) => !scope.makesChanges || ticked.includes(scope.name));
	if (given.length === 0) {
		ctx.log.note("agent.nothing_given");
		ctx.audit.person("ai_tool.denied", request.subjectId, tool);
		return await answerAgent(ctx, request, {
			error: "access_denied",
			error_description: "The person gave no permission",
		});
	}

	let scope = given.map(({ name }) => name).join(" ");
	unwrap(await ctx.models.grants.findOrCreate(subject.id, app.id));
	let code = await storeAgentCode({
		agentId: request.agentId,
		agentName: request.agentName,
		subjectId: subject.id,
		clientId: app.id,
		resource: request.resource,
		redirectUri: request.redirectUri,
		codeChallenge: request.codeChallenge,
		scope,
		offline: request.offline,
	});

	await notifyConnected(ctx, subject.email_address, {
		agent: request.agentName,
		host: agentHost(request.agentId),
		app: app.name,
		permissions: given.map(({ label }) => label),
	});
	ctx.log.note("agent.allowed", { scope });
	ctx.audit.person("ai_tool.allowed", subject.id, tool);
	return await answerAgent(ctx, request, { code });
});
