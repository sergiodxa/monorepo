/**
 * A handler whose URL names a file that does not exist, standing in for a bundle that moved the
 * handler where a thread cannot import it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import { serveDecode } from "../decode.js";

import contract from "./contract.cases.js";
import { decodeFake } from "./fake.cases.js";

export default createTask(
	new URL("./does-not-exist.cases.js", import.meta.url),
	contract.fake.missing,
	(port, request) => serveDecode(port, request, decodeFake),
);
