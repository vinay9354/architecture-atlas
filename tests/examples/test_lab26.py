"""Lab 26: an acknowledged receipt is present exactly once after an authorized cutover."""
import importlib.util
import sys
import unittest
from pathlib import Path


path = Path(__file__).resolve().parents[2] / 'labs/local/lab-26-partition-cutover/cutover.py'
spec = importlib.util.spec_from_file_location('lab26_cutover', path)
lab = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = lab
spec.loader.exec_module(lab)


class CutoverTests(unittest.TestCase):
    def test_safe_trace_and_stale_route(self):
        trace, writer, discrepancies = lab.simulate('safe')
        self.assertIn('A R5: refresh route', trace)
        self.assertIn('B R4: already saved', trace)
        self.assertEqual(writer.receipts, ['R1', 'R2', 'R3', 'R4', 'R5'])
        self.assertEqual(discrepancies, ([], [], []))

    def test_cannot_promote_a_live_or_lagging_copy(self):
        a = lab.Shard('A', writable=True)
        a.write('one')
        b = a.snapshot('B')
        with self.assertRaisesRegex(ValueError, 'fence'):
            lab.promote(a, b)
        a.write('two')
        a.writable = False
        with self.assertRaisesRegex(ValueError, 'behind'):
            lab.promote(a, b)
        with self.assertRaisesRegex(ValueError, 'gap'):
            b.apply(3, 'three')
        self.assertFalse(b.writable)
        self.assertEqual(b.apply(2, 'two'), 'applied')
        self.assertEqual(b.apply(2, 'two'), 'already applied')
        lab.promote(a, b)
        self.assertTrue(b.writable)

    def test_faults_and_reverse_cutover(self):
        for scenario, name, writable, missing, duplicates in [
            ('early', 'B', True, ['R4'], []), ('repeat', 'B', False, [], ['R3']),
            ('rollback', 'A', True, ['R5'], []), ('reverse', 'A', True, [], []),
        ]:
            with self.subTest(scenario=scenario):
                _, result, discrepancies = lab.simulate(scenario)
                self.assertEqual((result.name, result.writable), (name, writable))
                self.assertEqual(discrepancies, (missing, duplicates, []))
