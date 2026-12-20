/**
 * The health report `/health` answers with. The Worker depends on no storage or upstream
 * service, so a response at all means it passes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HealthCheck } from "@sdxc/health";

import type { AppContext } from "~/app/initializers/router";

/** A probe-less check: it reports `pass` whenever the Worker answers. */
export const health = new HealthCheck<AppContext>({
	serviceId: "civitas",
	description: "The city and country simulation game",
});
