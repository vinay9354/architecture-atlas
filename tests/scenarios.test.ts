import {readdirSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {nodesAt, type FlowScenario} from '../src/viz/scenarios/types';

const folder = new URL('../src/viz/scenarios/', import.meta.url);
const files = readdirSync(folder).filter((name) => name !== 'types.ts');
const modules = await Promise.all(files.map((name) => import(new URL(name, folder).href) as Promise<object>));
const scenarios = modules.flatMap((module) => Object.values(module) as FlowScenario[]);

describe.each(scenarios.map((s) => [s.title, s] as const))('%s', (_, scenario) => {
  const ids = scenario.nodes.map((node) => node.id);

  it('refers only to nodes that exist', () => {
    for (const step of scenario.steps) {
      for (const id of Object.keys(step.nodes ?? {})) expect(ids).toContain(id);
      for (const {from, to} of step.messages ?? []) {
        expect(ids).toContain(from);
        expect(ids).toContain(to);
      }
    }
  });

  it('gives every node a look from the first step', () => {
    for (const node of nodesAt(scenario, 0)) expect(node.look, node.id).toBeDefined();
  });

  it('keeps every step short enough to read next to the picture', () => {
    for (const step of scenario.steps) expect(step.text.split(/\s+/).length, step.title).toBeLessThanOrEqual(50);
  });

  it('keeps every node inside the picture', () => {
    for (const {x, y} of scenario.nodes) {
      expect(x).toBeGreaterThanOrEqual(40);
      expect(x).toBeLessThanOrEqual(scenario.width - 40);
      expect(y).toBeLessThanOrEqual(scenario.height - 40);
    }
  });
});
