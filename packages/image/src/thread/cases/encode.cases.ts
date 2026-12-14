/**
 * The thread's side of the test codec's encode, a handler file of its own as a codec ships it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import { serveEncode } from "../encode.js";

import contract from "./contract.cases.js";
import { encodeFake } from "./fake.cases.js";

export default createTask(import.meta.url, contract.fake.encode, (port, request) =>
	serveEncode(port, request, (job, options) => encodeFake(job, options)),
);
