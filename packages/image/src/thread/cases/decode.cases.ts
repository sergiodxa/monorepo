/**
 * The thread's side of the test codec's decode, a handler file of its own as a codec ships it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import { serveDecode } from "../decode.js";

import contract from "./contract.cases.js";
import { decodeFake } from "./fake.cases.js";

export default createTask(import.meta.url, contract.fake.decode, (port, request) =>
	serveDecode(port, request, decodeFake),
);
