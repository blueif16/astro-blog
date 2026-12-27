import { test } from 'node:test';
import assert from 'node:assert/strict';
import { highlights, stories } from './journal.ts';

const briefing = `
# 晨报

开头的一段。

![第一张](img/2026-12-27/first-18d2f344-960x502.webp "图：MIT")

## 重点

- **第一条的标题。** 第一句（[来源一](https://a.example/x_(y)?q=1)）。第二句。
- **第二条的标题。** 只有一句，没有来源。

![第二张](img/2026-12-27/second-ef546637-960x881.webp "图：Epoch AI")

---

## 笔记

- **不是重点。** 这一条不算（[来源](https://b.example)）。

![笔记的图](img/2026-12-27/note-a569dd19-960x412.webp)
`;

test('a highlight has its lead, its words without the source, and its source', () => {
  const [one, two, ...more] = stories(briefing);
  assert.deepEqual(one, { title: '第一条的标题', text: '第一句。第二句。', link: 'https://a.example/x_(y)?q=1', picture: '2026-12-27/first-18d2f344-960x502.webp' });
  assert.equal(two.link, undefined);
  assert.equal(two.text, '只有一句，没有来源。');
  assert.deepEqual(more, []);
});

test('the first picture is the first highlight\'s, another one that of the highlight before it', () => {
  assert.equal(stories(briefing)[1].picture, '2026-12-27/second-ef546637-960x881.webp');
});

test('the page and the JSON have the same leads', () => {
  assert.deepEqual(stories(briefing).map((s) => s.title), highlights(briefing));
});

test('a briefing without highlights has no stories', () => {
  assert.deepEqual(stories('# 晨报\n\n![图](img/2026-12-27/a-18d2f344-9x5.webp)'), []);
});
