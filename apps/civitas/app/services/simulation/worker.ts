/**
 * The simulation's Web Worker entry: the engine served on the worker's own scope, so every rule
 * and every tick runs off the main thread and the page only draws. An archived engine is this
 * file built with its version compiled in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WorkerScope } from "./handshake";

import { serve } from "./handshake";

serve(self as unknown as WorkerScope);
