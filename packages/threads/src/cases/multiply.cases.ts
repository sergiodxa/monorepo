/**
 * The one test handler in a file of its own and exported as the default, the way an
 * application writes every handler, so the tests cover a lazily mapped task in a nested group.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "../task.js";

import contract from "./contract.cases.js";

export default createTask(import.meta.url, contract.math.multiply, (a, b) => a * b);
