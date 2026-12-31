/** Thresholds and score bands are in hundredths, so comparisons at the cutoff are exact. */
export const cutoffs = [30, 50, 70] as const;
export type Cutoff = (typeof cutoffs)[number];
export type FalseAlarmCost = 1 | 5;

// One fixed, invented cohort. Change the decision rule, never the underlying parcels.
const bands = [
  {score: 10, late: 10, onTime: 740},
  {score: 30, late: 20, onTime: 110},
  {score: 50, late: 30, onTime: 40},
  {score: 70, late: 40, onTime: 10},
];

export function classifyParcels(cutoff: Cutoff, falseAlarmCost: FalseAlarmCost) {
  let caught = 0,
    missed = 0,
    falseAlarms = 0,
    quietOnTime = 0;
  for (const {score, late, onTime} of bands) {
    if (score >= cutoff) {
      caught += late;
      falseAlarms += onTime;
    } else {
      missed += late;
      quietOnTime += onTime;
    }
  }
  const missCost = 10 * missed;
  const alarmCost = falseAlarmCost * falseAlarms;
  return {
    cutoff,
    caught,
    missed,
    falseAlarms,
    quietOnTime,
    warnings: caught + falseAlarms,
    missCost,
    alarmCost,
    total: missCost + alarmCost,
  };
}
