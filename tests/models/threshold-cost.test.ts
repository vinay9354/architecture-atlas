import {expect, it} from 'vitest';
import {classifyParcels, type Cutoff} from '../../src/viz/models/threshold-cost';

// Counts and euros come from the lesson's hand-worked table, not the model.
it.each([
  [30, 90, 10, 160, 740, 260, 900],
  [50, 70, 30, 50, 850, 350, 550],
  [70, 40, 60, 10, 890, 610, 650],
] as const)(
  'classifies the same cohort at cutoff %i',
  (cutoff: Cutoff, caught, missed, falseAlarms, quietOnTime, messageCost, callCost) => {
    for (const [price, total] of [
      [1, messageCost],
      [5, callCost],
    ] as const) {
      expect(classifyParcels(cutoff, price)).toEqual({
        cutoff,
        caught,
        missed,
        falseAlarms,
        quietOnTime,
        warnings: caught + falseAlarms,
        missCost: 10 * missed,
        alarmCost: price * falseAlarms,
        total,
      });
    }
  },
);
