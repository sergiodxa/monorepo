/**
 * The demo host's dependency health check. It probes the KV namespace the burst flag
 * lives in, so a monitor can tell a blocked host from a broken one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HealthCheck } from "@sdxc/health";
import { env } from "cloudflare:workers";

import type { AppContext } from "~/app/initializers/router";

import { siteCache } from "~/app/initializers/cache";

/**
 * The check every `/health` request runs. `releaseId` is the deployed Worker version.
 */
export const health = new HealthCheck<AppContext>({
	serviceId: "sdxc-demos",
	description: "The live demos for the @sdxc packages",
	releaseId: env.CF_VERSION_METADATA.id,
	links: { about: "https://sdxc.dev/showcase" },
});

/** A read of a key nobody writes: reaching the namespace is what is checked. */
health.probe("cache", () => siteCache().read("health"), { componentType: "datastore" });
