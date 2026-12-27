import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

test('.opencodereview/rule.json matches delegation schema and covers PurwokertoSim invariants', () => {
  const raw = fs.readFileSync(new URL('../.opencodereview/rule.json', import.meta.url), 'utf8');
  const cfg = JSON.parse(raw);

  assert.equal(cfg.provider, undefined, 'must not configure a new LLM provider');
  assert.equal(cfg.apiKey, undefined, 'must not store API keys');
  assert.ok(Array.isArray(cfg.rules) && cfg.rules.length >= 4, 'expected scoped rules[]');
  for (const entry of cfg.rules) {
    assert.equal(typeof entry.path, 'string');
    assert.ok(entry.path.trim().length > 0);
    assert.equal(typeof entry.rule, 'string');
    assert.ok(entry.rule.trim().length > 0);
    assert.equal(typeof entry.merge_system_rule, 'boolean');
  }
  assert.ok(Array.isArray(cfg.exclude) && cfg.exclude.includes('data/raw/**'));

  const combined = cfg.rules.map((r) => r.rule).join('\n');
  for (const token of [
    'Math.random',
    '92,062',
    'Baturraden',
    'Gacoan',
    'Dikichi',
    'UNKNOWN',
    'UMP',
    'PNG',
    'Makam Ragasemangsang',
  ]) {
    assert.ok(combined.includes(token), `rule.json missing invariant keyword: ${token}`);
  }
});
