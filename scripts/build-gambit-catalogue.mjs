// Builds the Learn > Gambits catalogue (200 entries) from the pinned CC0 opening
// names already vendored for Linea, and the two lesson registries. Run from the
// Linea folder; --check validates the committed files without writing.
//
// Lessons are hand-written files named <catalogue id>.js in src/learn/gambits.
// Adding a lesson is: write that file, run this script, run verify-gambit-lessons.
//   catalogue.json  explorer data, with a progress summary for each written lesson
//   registry.js     one dynamic import per lesson, so the app loads only the open lesson
//   index.js        every lesson, eagerly, for tests and the verification script
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';

const SIZE = 200, DIR = 'src/learn/gambits', OUTPUT = `${DIR}/catalogue.json`, REGISTRY = `${DIR}/registry.js`, INDEX = `${DIR}/index.js`;
const slug = title => title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Where a name covers two equally short lines, the one players mean by it.
const PREFERRED = { 'Vienna Gambit': 'e4 e5 Nc3 Nf6 f4', 'Wing Gambit': 'e4 c5 b4', 'Philidor Countergambit': 'e4 e5 Nf3 d6 d4 f5' };
const lessonIds = (await fs.readdir(DIR)).filter(file => /-(counter)?gambit\.js$/.test(file)).map(file => file.slice(0, -3)).sort();
const families = new Map();
for (const file of ['a.tsv', 'b.tsv', 'c.tsv', 'd.tsv', 'e.tsv']) {
  const [, ...lines] = (await fs.readFile(`vendor/chess-openings/${file}`, 'utf8')).trimEnd().split(/\r?\n/);
  for (const line of lines) {
    const [eco, name, pgn] = line.split('\t');
    // The gambit's own name: the first part of the opening name that says Gambit,
    // without the variation that follows it ("Italian Game: Evans Gambit, Main Line").
    const part = name.split(': ').find(segment => /\b(Counter)?gambit\b/i.test(segment.split(',')[0]));
    if (!part) continue;
    const title = part.split(',')[0].replace(/ (Accepted|Declined|Refused)$/, '').trim();
    if (!/gambit$/i.test(title)) continue;
    const chess = new Chess(); chess.loadPgn(pgn, { strict: true });
    const moves = chess.history();
    const family = families.get(title) || { title, records: 0, eco, moves, parent: name.includes(': ') ? name.split(': ')[0] : null };
    family.records += 1;
    if (PREFERRED[title] === moves.join(' ')) Object.assign(family, { eco, moves, preferred: true, parent: name.includes(': ') ? name.split(': ')[0] : family.parent });
    // The shortest documented line is the position where the gambit is offered.
    if (!family.preferred && moves.length < family.moves.length) Object.assign(family, { eco, moves, parent: name.includes(': ') && !name.startsWith(title) ? name.split(': ')[0] : family.parent });
    families.set(title, family);
  }
}
const ranked = [...families.values()].sort((a, b) => b.records - a.records || a.moves.length - b.moves.length || a.title.localeCompare(b.title));
for (const [title, line] of Object.entries(PREFERRED)) assert.ok(families.get(title)?.preferred, `${title}: the preferred line ${line} is not in the opening names`);
const written = lessonIds.map(id => { const family = [...families.values()].find(item => slug(item.title) === id); assert.ok(family, `Lesson file ${id}.js matches no named gambit`); return family; });
const chosen = [...written, ...ranked.filter(family => !written.includes(family))].slice(0, SIZE);
assert.equal(chosen.length, SIZE, `Only ${chosen.length} named gambits were found`);
const modules = Object.fromEntries(await Promise.all(lessonIds.map(async id => [id, (await import(`../${DIR}/${id}.js`)).default])));
const entries = chosen.map(({ title, eco, moves, parent, records }) => {
  const chess = new Chess(); for (const san of moves) chess.move(san);
  const id = slug(title), lesson = modules[id];
  if (lesson) {
    assert.equal(lesson.id, id, `${id}.js must export a lesson with id ${id}`);
    assert.deepEqual(lesson.setup, moves, `${id}: the lesson must start from the catalogue line ${moves.join(' ')}`);
  }
  // The side that made the last move of the defining line offers the gambit. `summary`
  // lets the explorer show progress without loading the lesson itself.
  return { id, name: title, eco, parent: !parent || parent.startsWith(title) ? null : parent, side: chess.turn() === 'w' ? 'b' : 'w', moves, variations: records, lesson: lesson ? id : null,
    ...(lesson ? { summary: { chapters: lesson.chapters.map(chapter => chapter.id), practice: lesson.practice.map(item => item.id), quiz: lesson.quiz.length } } : {}) };
}).sort((a, b) => Number(Boolean(b.lesson)) - Number(Boolean(a.lesson)) || a.name.localeCompare(b.name));
assert.equal(new Set(entries.map(entry => entry.id)).size, SIZE, 'Catalogue ids must be unique');
const provenance = JSON.parse(await fs.readFile('vendor/chess-openings/provenance.json', 'utf8'));
const text = JSON.stringify({ version: 2, source: 'lichess-org/chess-openings (CC0-1.0)', revision: provenance.revision || provenance.commit || null, count: entries.length, lessons: lessonIds.length, entries }, null, 1) + '\n';
const name = id => id.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
const header = '// Generated by scripts/build-gambit-catalogue.mjs from the lesson files in this folder. Do not edit.\n';
const registry = `${header}// One chunk per lesson: the app downloads a lesson and its engine results only when it is opened.\nexport const LESSON_LOADERS = Object.freeze({\n${lessonIds.map(id => `  '${id}': () => Promise.all([import('./${id}.js'), import('./evaluations/${id}.json')]),`).join('\n')}\n});\nexport async function loadLesson(id) {\n  if (!Object.hasOwn(LESSON_LOADERS, id)) return null;\n  const [lesson, evaluations] = await LESSON_LOADERS[id]();\n  return { lesson: lesson.default, evaluations: evaluations.default };\n}\n`;
const index = `${header}// Every lesson at once, for tests and scripts. The app uses registry.js instead.\n${lessonIds.map(id => `import ${name(id)} from './${id}.js';`).join('\n')}\n\nexport const LESSONS = Object.freeze(Object.fromEntries([${lessonIds.map(name).join(', ')}].map(lesson => [lesson.id, lesson])));\n`;
const files = [[OUTPUT, text], [REGISTRY, registry], [INDEX, index]];
if (process.argv.includes('--check')) {
  for (const [file, expected] of files) assert.equal(await fs.readFile(file, 'utf8'), expected, `${file} is stale; run node scripts/build-gambit-catalogue.mjs`);
  console.log(`Gambit catalogue is current: ${entries.length} entries, ${lessonIds.length} with lessons`);
} else {
  for (const [file, contents] of files) await fs.writeFile(file, contents);
  console.log(`Wrote ${OUTPUT}, ${REGISTRY} and ${INDEX}: ${entries.length} entries from ${families.size} named gambits, ${lessonIds.length} lessons`);
}
