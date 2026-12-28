import assert from "node:assert/strict";
import { level } from "../src/features/microphone/microphone.ts";
assert.equal(level(Float32Array.of(0, 0)), 0);
assert.equal(level(Float32Array.of(-0.1, 0.1)), 30);
assert.equal(level(Float32Array.of(1)), 100);
