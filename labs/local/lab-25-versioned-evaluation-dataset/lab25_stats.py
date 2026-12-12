"""Lab 25: small-sample statistics for comparing two model versions on the same cases.

paired_bootstrap  resample the CASES (not the models) with replacement and recompute the difference in
                  pass rate each time; the middle 95% of those differences is a confidence interval.
                  Paired: A and B are always scored on the same resampled cases.
wilson_interval   95% interval for one pass rate (Wilson score method, as in the NIST/SEMATECH
                  e-Handbook of Statistical Methods, section 7.2.4.1).

Seeded with random.Random(seed) and int(random() * n) so that every Python version draws the same cases.
"""
import math
import random


def paired_bootstrap(a_scores, b_scores, resamples=2000, seed=25, confidence=0.95):
    """Return (observed_diff, low, high) in percentage points for mean(b) - mean(a)."""
    if len(a_scores) != len(b_scores) or not a_scores:
        raise ValueError("paired bootstrap needs two equal, non-empty lists of per-case scores")
    n = len(a_scores)
    diffs = [float(b) - float(a) for a, b in zip(a_scores, b_scores)]
    observed = 100.0 * sum(diffs) / n
    rng = random.Random(seed)
    stats = []
    for _ in range(resamples):
        total = 0.0
        for _ in range(n):
            total += diffs[int(rng.random() * n)]
        stats.append(100.0 * total / n)
    stats.sort()
    tail = (1.0 - confidence) / 2.0
    low = stats[int(math.floor(tail * resamples))]
    high = stats[int(math.ceil((1.0 - tail) * resamples)) - 1]
    return observed, low, high


def wilson_interval(passed, n, z=1.96):
    """Return (low, high) in percent for a pass rate of passed / n."""
    if n == 0:
        return 0.0, 0.0
    p = passed / n
    denom = 1 + z * z / n
    centre = p + z * z / (2 * n)
    margin = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return 100.0 * (centre - margin) / denom, 100.0 * (centre + margin) / denom
