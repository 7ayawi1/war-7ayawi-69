import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_WAR_IDEAS, getIdeasSummary, IDEA_CATEGORIES } from './ideasBank.ts';

test('ALL_WAR_IDEAS contains over 1,000 unique WarEra ideas', () => {
  assert.ok(
    ALL_WAR_IDEAS.length >= 1000,
    `Expected >= 1000 ideas, got ${ALL_WAR_IDEAS.length}`
  );

  const ids = new Set(ALL_WAR_IDEAS.map((i) => i.id));
  assert.equal(ids.size, ALL_WAR_IDEAS.length, 'Found duplicate idea IDs');

  const titles = new Set(ALL_WAR_IDEAS.map((i) => i.title));
  assert.equal(titles.size, ALL_WAR_IDEAS.length, 'Found duplicate idea titles');
});

test('ALL_WAR_IDEAS uses valid categories, statuses, priorities and impacts', () => {
  const validCategories = new Set(IDEA_CATEGORIES.map((c) => c.id));
  const validStatuses = new Set(['implemented', 'planned', 'research']);
  const validPriorities = new Set(['critical', 'high', 'medium']);
  const validImpacts = new Set(['war', 'eco', 'intel', 'community']);

  for (const idea of ALL_WAR_IDEAS) {
    assert.ok(validCategories.has(idea.categoryId), `Invalid category: ${idea.categoryId}`);
    assert.ok(validStatuses.has(idea.status), `Invalid status: ${idea.status}`);
    assert.ok(validPriorities.has(idea.priority), `Invalid priority: ${idea.priority}`);
    assert.ok(validImpacts.has(idea.impact), `Invalid impact: ${idea.impact}`);
    assert.ok(idea.title.length > 5);
    assert.ok(idea.description.length > 10);
  }

  const summary = getIdeasSummary();
  assert.equal(summary.total, ALL_WAR_IDEAS.length);
  assert.ok(summary.byStatus.implemented >= 10);
});
