import test from 'node:test';
import assert from 'node:assert/strict';
import { mindSessions, reportTypes, outcome } from '../src/utils/mindSessions.js';

test('caregiver sees completed games, visits and routines newest first', () => {
  const rows = mindSessions(
    [{ gameType: 'memory', completed: true, createdAt: 2 }],
    [{ mode: 'music', createdAt: 1 },
     { gameType: 'basket', completed: true, accuracy: 90, createdAt: 4 },
     { gameType: 'routineRecall', completed: true, createdAt: 3 }]
  );
  assert.deepEqual(rows.map(row => row.gameType), ['routineRecall', 'music']);
  assert.deepEqual(reportTypes(rows), ['familyFamiliarity', 'music', 'memoryLane', 'kitchen', 'objects', 'routineRecall']);
  assert.ok(rows.every(row => outcome(row) === 0 && reportTypes(rows).includes(row.gameType)));
});
