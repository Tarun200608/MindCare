import test from "node:test";
import assert from "node:assert/strict";
import {makeRoutine, steps} from "../src/components/dailyRoutineContent.js";

test("custom routines preserve the chosen order, with automatic steps for other periods", () => {
  const custom = [[3, 0, 1], [], [], []];
  assert.equal(steps.length, 15);
  assert.deepEqual(makeRoutine(0, 1, [], custom).sequence, custom[0]);
  assert.deepEqual(makeRoutine(0, 2, [], custom).sequence, custom[0]);
  assert.deepEqual(makeRoutine(1, 1, [], custom).sequence, makeRoutine(1, 1).sequence);
  assert.equal(makeRoutine(0, 3, [], custom).sequence.length, 5);
  assert.deepEqual(makeRoutine(0, 1, [], [[],[],[],[]]).sequence, makeRoutine(0, 1).sequence);
});
