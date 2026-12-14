import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../Web/index.html", import.meta.url), "utf8");
const js = await readFile(new URL("../Web/app.js", import.meta.url), "utf8");
const css = await readFile(new URL("../Web/style.css", import.meta.url), "utf8");
const nbaDoc = await readFile(new URL("../Docs/NBA-DATA-TEMPLATE.md", import.meta.url), "utf8");

test("Web entry page loads its stylesheet and application script", () => {
  assert.match(html, /href="style\.css"/);
  assert.match(html, /src="app\.js"/);
  assert.ok(css.length > 1000);
  assert.ok(js.length > 1000);
});

test("all UI selectors used by the app exist in the HTML", () => {
  const selectors = [...js.matchAll(/\$\("#([A-Za-z][A-Za-z0-9_-]*)"\)/g)].map((m) => m[1]);
  for (const id of new Set(selectors)) {
    assert.match(html, new RegExp('id="' + id + '"'), "Missing element #" + id);
  }
});

test("search providers, independent failure handling, save and export paths exist", () => {
  assert.match(js, /zh\.wikipedia\.org\/w\/api\.php/);
  assert.match(js, /api\.crossref\.org\/works/);
  assert.match(js, /Promise\.allSettled/);
  assert.match(js, /localStorage/);
  assert.match(js, /text\/csv;charset=utf-8/);
  assert.match(js, /saveItems/);
});

test("NBA page clearly labels collection as not yet implemented", () => {
  assert.match(html, /该模块仍在开发中/);
  assert.match(nbaDoc, /Asia\/Shanghai|北京时间/);
});
