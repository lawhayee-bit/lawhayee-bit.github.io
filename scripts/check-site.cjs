// Run from any directory with Node.js. No dependencies and no network calls.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { Script, runInNewContext } = require("node:vm");
const root = path.resolve(__dirname, "..");
const update = process.argv.includes("--update");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const assets = new Set();

function checkAsset(name) {
  if (assets.has(name)) return;
  const file = path.join(root, name);
  assert(fs.existsSync(file) && fs.statSync(file).size > 0, `Missing asset: ${name}`);
  assets.add(name);
}
function scan(text) {
  for (const [name] of text.matchAll(/assets\/[\w/-]+\.(?:webp|jpe?g|png|woff2?|svg|ttf|js|css)\b/g)) checkAsset(name);
}
const scope = {window: {}};
runInNewContext(read("data.js"), scope, {filename:"data.js"});
const {zh, en, films} = scope.window.PORTFOLIO_DATA;
const unique = (items, name) => assert.equal(items.length, new Set(items).size, `Duplicate ${name}`);
const ids = Object.keys(films);
for (const copy of [zh, en]) {
  const works = copy.projects.items;
  assert.equal(copy.cameraShots.length, 7);
  assert.equal(copy.about.labs.length, 4);
  assert.equal(works.length, 5);
  unique(works.map(w => w.id), "project ID");
  works.forEach((work, i) => {
    assert.equal(work.id, ids[i], "Project, film and language order must match");
    assert(copy.projects.filters.some(f => f.id === work.category));
    assert(work.impact && work.role && work.stages.length);
    assert(work.spec.length && work.spec.every(row => Array.isArray(row) && row.length === 2 && row.every(Boolean)));
    assert.equal(films[work.id].points.length, 3);
    for (const prefix of ["", "small-"]) checkAsset(`assets/views/${prefix}${work.id}.webp`);
  });
}
for (const key of ["river", "night"]) {
  for (const suffix of ["", "-v"]) checkAsset(`assets/views/${key}${suffix}.webp`);
  checkAsset(`assets/views/small-${key}.webp`);
}
for (const key of ["fankuan", "mayuan", "cranes", "sakura"]) checkAsset(`assets/views/${key}.webp`);
for (const page of ["index.html", "ink.html"]) {
  const html = read(page);
  scan(html);
  const elements = Array.from(html.matchAll(/\sid="([^"]+)"/g), m => m[1]);
  unique(elements, `ID in ${page}`);
  for (const [,target] of html.matchAll(/href="#([^"]+)"/g)) {
    assert(elements.includes(target), `Unknown fragment #${target} in ${page}`);
  }
  for (const [,type,inline] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (type.includes("application/ld+json")) JSON.parse(inline);
    else if (inline.trim()) new Script(inline, {filename:page});
  }
  for (const item of zh.projects.items) {
    assert(html.includes(item.title) && html.includes(item.essay), `Update ${item.id} fallback in ${page}`);
  }
  assert(html.includes(zh.publications.paper.narrative), `Update research fallback in ${page}`);
  const stamped = html.replace(/((?:src|href)=")([\w/-]+\.(js|css))(?:\?v=[\w-]+)?"/g, (_, prefix, file, type) => {
    const source = read(file);
    if (type === "js") new Script(source, {filename:file});
    scan(source);
    const rev = createHash("sha256").update(source).digest("hex").slice(0,10);
    return `${prefix}${file}?v=${rev}"`;
  });
  if (html !== stamped) {
    assert(update, `Stale CSS or JS reference in ${page}. Run node scripts/check-site.cjs --update`);
    fs.writeFileSync(path.join(root, page), stamped);
    console.log(`Updated ${page}`);
  }
}
console.log(`Checked both editions, two languages, ${ids.length} projects and ${assets.size} assets.`);
