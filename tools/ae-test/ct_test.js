// node tools/ae-test/ct_test.js : the Captions text placement (js/captext.js) and spoken timing (shared/captions.js)
// with a made-up Georgian transcript - no After Effects, no ElevenLabs.
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..", "..", "UltimateKit");
const ctx = { console, Float64Array, Uint8Array, Math, JSON };
vm.createContext(ctx);
for (const f of ["shared/captions.js", "js/captext.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8") + "\nthis.UK_CAP = typeof UK_CAP !== 'undefined' ? UK_CAP : this.UK_CAP; this.UKCapText = typeof UKCapText !== 'undefined' ? UKCapText : this.UKCapText;", ctx, { filename: f });
const U = ctx.UK_CAP, X = ctx.UKCapText;
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log("FAIL", msg); } else console.log("ok  ", msg); };

// transcript: words with times (like ElevenLabs gives, punctuation split into p)
const said = "რასაც არ უნდა ეძებდე ნებისმიერი ღირებულების ავტომობილის შეძენა შეგიძლია ნულ პროცენტიანი თანადაფინანსებით ერთი ორჯერ გნახე და მომეწონა ცივი რბილი თუ გამდნარ კარაქი რასაც არ უნდა ეძებდე";
let t = 0.5;
const words = said.split(" ").map((w) => { const o = { t: w, p: "", s: +t.toFixed(3), e: +(t + 0.32).toFixed(3), lp: 0 }; t += 0.4; return o; });
const at = (w, from = 0) => words.findIndex((x, i) => i >= from && x.t === w);

// 1. two sentences in one field, the second one with a word the recognition dropped a letter of
let r = X.build([{ id: "f1", text: "რასაც არ უნდა ეძებდე. ნებისმიერი ღირებულების ავტომობილის შეძენა", look: "cp39", links: [] }], words, { defLook: "cp01" });
ok(r.titles.length === 2, "two sentences -> two titles");
ok(Math.abs(r.titles[0].t0 - words[0].s) < 1e-6, "sentence 1 starts at its first word " + r.titles[0].t0);
ok(Math.abs(r.titles[1].t0 - words[at("ნებისმიერი")].s) < 1e-6, "sentence 2 starts at 'ნებისმიერი'");
ok(r.titles[0].tOut <= r.titles[1].t0 - 0.03 + 1e-9 && r.titles[0].tOut > r.titles[0].last, "title 1 is gone before title 2 comes in " + r.titles[0].tOut.toFixed(2) + " (next comes in at " + (r.titles[1].t0 - 0.03).toFixed(2) + ")");
// the whole transcript (no texts written): one title per caption group, no two at once, none before its first word
const groups = [{ i0: 0, i1: 4 }, { i0: 4, i1: 8 }, { i0: 8, i1: 11 }];
const rw = X.fromWords(words.map((w, i) => i === 3 ? Object.assign({}, w, { p: "," }) : w), groups, { defLook: "cp43", hold: 1, lead: 0.03 });
ok(rw.titles.length === 3 && rw.titles.every((T, i) => i === 0 || rw.titles[i - 1].tOut <= T.t0 - 0.03 + 1e-9) && rw.titles.every((T) => T.t0 === words[Number(T.key.split(".")[1]) * 4].s), "whole transcript: 3 captions, no overlaps, each at its first word");
ok(rw.titles[0].lines[0].runs[0].words[3].t.slice(-1) === ",", "commas kept");
const r2 = X.build([{ id: "h", text: "რასაც არ უნდა ეძებდე. ერთი ორჯერ", look: "cp39", links: [] }], words, { hold: 0.8 });
ok(Math.abs(r2.titles[0].tOut - (r2.titles[0].t1 + 0.8)) < 1e-9, "a pause after it: it stays Hold seconds");
// the look's own accent: Red Line Swap = last line; one line -> its last word
const w1 = r.titles[0].lines[0].runs[0].words;
ok(w1[w1.length - 1].acc === 1 && w1[0].acc === 0, "built-in accent on the last word of a one-line title");

// 2. the recognition split a hyphenated word; a word spelled differently
r = X.build([{ id: "f2", text: "ერთი-ორჯერ გნახე და\nმომეწონა.", look: "cp41", links: [] }, { id: "f3", text: "ცივი, რბილი\nთუ გამდნარი", look: "cp40", links: [] }], words, {});
ok(r.titles.length === 2 && r.report.every((x) => x.found), "hyphen joined + spelling slip both found");
const tw = r.titles[0].lines[0].runs[0].words;
ok(Math.abs(tw[0].ts - words[at("ერთი")].s) < 1e-6 && Math.abs(tw[0].te - words[at("ორჯერ")].e) < 1e-6, "'ერთი-ორჯერ' spans both said words");
ok(r.titles[0].lines.length === 2, "own line break kept (2 lines)");
ok(r.titles[0].lines[0].runs[0].words.every((w) => w.acc === 0) && r.titles[0].lines[1].runs[0].words.every((w) => w.acc === 1), "Green Rise accent = line 2");

// 3. a word that was never said is placed between its neighbours
r = X.build([{ id: "f4", text: "ნებისმიერი ძალიან ღირებულების ავტომობილის", look: "cp01", links: [] }], words, {});
const w4 = r.titles[0] && r.titles[0].lines[0].runs[0].words;
ok(w4 && w4[1].ts >= w4[0].te - 1e-6 && w4[1].ts <= w4[2].ts, "unsaid word placed between neighbours " + (w4 && w4[1].ts));

// 4. a sentence that was not said is reported, not placed
r = X.build([{ id: "f5", text: "სრულიად სხვა რამ არის ეს. რასაც არ უნდა ეძებდე", look: "cp01", links: [] }], words, {});
ok(r.report[0].found === false && r.report[1].found === true && r.titles.length === 1, "unsaid sentence not found, the other found");

// 5. a repeated sentence: the second field takes the later place
r = X.build([{ id: "a", text: "რასაც არ უნდა ეძებდე", look: "cp01", links: [] }, { id: "b", text: "გამდნარ კარაქი. რასაც არ უნდა ეძებდე", look: "cp01", links: [] }], words, {});
ok(r.titles.length === 3 && r.titles[2].t0 > r.titles[1].t0 && Math.abs(r.titles[0].t0 - words[0].s) < 1e-6, "repeat placed in order (first early, last late)");

// 6. Mtavruli capitals typed
r = X.build([{ id: "m", text: "ᲠᲐᲡᲐᲪ ᲐᲠ ᲣᲜᲓᲐ ᲔᲫᲔᲑᲓᲔ", look: "cp01", links: [] }], words, {});
ok(r.titles.length === 1 && Math.abs(r.titles[0].t0 - words[0].s) < 1e-6, "Mtavruli capitals match");

// 7. a word linked by hand: its own look and accent, a run of its own
const txt = "რასაც არ უნდა ეძებდე";
const s = txt.indexOf("უნდა");
r = X.build([{ id: "l", text: txt, look: "cp39", links: [{ s: s, e: s + 4, look: "cp44" }] }], words, {});
const runs = r.titles[0].lines[0].runs;
ok(runs.length === 3 && runs[1].look === "cp44" && runs[1].words[0].acc === 1 && runs[0].words.every((w) => w.acc === 0), "linked word = own run, accent; the rest plain (built-in accent off)");

// 8. decimals do not end a sentence
const P = X.parse({ text: "ფასი 2.5 ლარი. მეორე", links: [] }, "cp01");
ok(P.length === 2 && P[0].words.length === 3, "2.5 kept in one sentence");

// 9. spoken timing
const fd = 1 / 25;
let R = U.reveal(U.anim("wordFade"), [{ ts: 1, te: 1.3, n: 4, line: 0 }, { ts: 1.05, te: 1.5, n: 3, line: 0 }, { ts: 2, te: 2.4, n: 5, line: 1 }], { fd: fd, lead: 0 });
ok(R.unit === "word" && R.n === 3 && R.tr.length === 3, "word units: 3");
ok(R.tr[0].t1 <= R.tr[1].t0 + 1e-9, "a word said sooner shortens the one before");
ok(Math.abs(U.startAt(R, 0.5)) < 1e-9 && Math.abs(U.startAt(R, 9) - 3) < 1e-9, "Start 0 before, 3 after");
const mid = U.startAt(R, (R.tr[2].t0 + R.tr[2].t1) / 2);
ok(mid > 2 && mid < 3, "half-way through word 3: " + mid.toFixed(3));
R = U.reveal(U.anim("typeOn"), [{ ts: 0, te: 0.6, n: 6, line: 0 }, { ts: 1, te: 1.2, n: 10, line: 0 }], { fd: fd, lead: 0 });
ok(R.unit === "char" && R.n === 16 && R.tr[0].v1 === 6, "letters: 16, first word 6");
ok(Math.abs(R.tr[1].t1 - R.tr[1].t0 - 0.2) < 1e-9, "a long word typed within the time it is said: " + (R.tr[1].t1 - R.tr[1].t0).toFixed(3));
R = U.reveal(U.anim("dissolve"), [{ ts: 0, te: 0.2, n: 2, line: 0 }, { ts: 0.3, te: 0.5, n: 2, line: 0 }, { ts: 0.6, te: 0.9, n: 3, line: 1 }], { fd: fd, lead: 0 });
ok(R.unit === "line" && R.n === 2 && Math.abs(R.tr[1].t0 - 0.6) < 1e-9, "lines: 2, line 2 at its first word");
R = U.reveal(U.anim("zoomIn"), [{ ts: 0.5, te: 0.9, n: 2, line: 0 }], { fd: fd, lead: 0 });
ok(R.unit === "all" && R.tr.length === 1, "whole-text animation: one transition");
ok(Math.abs(U.ease([0, 85], 0.5) - U.bez(0, 0.15, 0.5)) < 1e-12 && U.ease("lin", 0.3) === 0.3, "ease maps to the bezier");
ok(U.exitOf(U.anim("typeOn"), "").id === "whipR" && U.exitOf(U.anim("blur"), "").own === true && U.exitOf(U.anim("blur"), "cut").cut === 1, "exits: own / derived / chosen");
ok(U.role("sans", "გამარჯობა") === "geoHeavy" && U.role("sans", "hello") === "sans" && U.role("cond", "ა", 0) === "geoCaps" && U.role("sans", "ა", 1) === "geoCaps", "Georgian font roles");

// speed: a long transcript
const big = []; for (let i = 0; i < 3000; i++) big.push({ t: words[i % words.length].t, p: "", s: i * 0.4, e: i * 0.4 + 0.3 });
const t0 = Date.now();
r = X.build([{ id: "x", text: "ნებისმიერი ღირებულების ავტომობილის შეძენა შეგიძლია. ერთი-ორჯერ გნახე და მომეწონა. ცივი, რბილი თუ გამდნარი კარაქი", look: "cp01", links: [] }], big, {});
ok(Date.now() - t0 < 1500 && r.titles.length === 3, "3 sentences in 3000 words: " + (Date.now() - t0) + " ms");
console.log(fails ? fails + " FAILED" : "all passed");
process.exit(fails ? 1 : 0);
