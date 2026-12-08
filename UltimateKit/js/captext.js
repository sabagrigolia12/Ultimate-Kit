/*  Ultimate Kit - Captions: texts written in the panel, placed where they are said.
    A text field holds one or more sentences (a full stop ends one; a line break inside a sentence is a line of the
    title). The whole field can be linked to a style, and words of it to other styles. Each sentence is found in the
    transcript (js/autocap.js words) by a fuzzy word alignment (spelling slips, words the speech recognition split or
    joined, words it missed), so every word gets the time it is said.
    Field: { id, text, look ("" = none), links: [{ s, e, look }] (character ranges of text) }
    Title (for After Effects and the preview): { key, t0, t1, tOut, lines: [{ runs: [{ look, words: [{ t, ts, te, acc }] }] }] }
    Times are the voice file's seconds.                                                                            */
var UKCapText = (function () {
    var U = UK_CAP;
    var PUN = /[.,!?;:"'()\[\]{}<>\u2026\u00AB\u00BB\u201C\u201D\u201E\u2018\u2019\u2013\u2014\-_\/\\*#@&+=~`^|]/g;

    /* ------------------------------------------------------------ words */
    function norm(s) {
        var r = "", i, t = String(s || "").toLowerCase();
        for (i = 0; i < t.length; i++) {
            var c = t.charCodeAt(i);
            if (c >= 7312 && c <= 7359) c -= 3008;                       // Mtavruli capitals -> Mkhedruli
            r += String.fromCharCode(c);
        }
        return r.replace(PUN, "").replace(/\s+/g, "");
    }
    function lev(a, b) {
        var m = a.length, n = b.length, i, j, prev = [], cur = [];
        for (j = 0; j <= n; j++) prev[j] = j;
        for (i = 1; i <= m; i++) {
            cur = [i];
            for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
            prev = cur;
        }
        return prev[n];
    }
    var memo = {}, memoN = 0;
    function sim(x, y) {
        if (!x || !y) return 0;
        if (x === y) return 1;
        var mx = Math.max(x.length, y.length);
        if (Math.min(x.length, y.length) <= 2 || Math.abs(x.length - y.length) > mx * 0.5) return 0;   // (can't reach 0.5)
        var k = x + "|" + y, v = memo[k];
        if (v !== undefined) return v;
        if (++memoN > 200000) { memo = {}; memoN = 0; }
        return (memo[k] = 1 - lev(x, y) / mx);
    }
    function sc(s) { return s >= 0.5 ? (s - 0.5) * 4 : -1; }           // 0.5 -> 0, exact -> 2, unlike -> -1

    /* ------------------------------------------------------------ the fields' sentences */
    /* where sentences end: a full stop, not one between two digits (2.5, 10.000) */
    function cuts(txt) {
        var out = [], i;
        for (i = 0; i < txt.length; i++) if (txt.charAt(i) === "." && !(/\d/.test(txt.charAt(i - 1)) && /\d/.test(txt.charAt(i + 1)))) out.push(i);
        out.push(txt.length);
        return out;
    }
    /* f -> [{ s, e, words: [{ t, s, e, line, look, acc }], explicit }] ; the look of a word: the link that covers
       at least half of it (the latest one), else the field's own, else defLook */
    function parse(f, defLook) {
        var txt = String(f.text || "").replace(/\r\n?/g, "\n"), links = f.links || [], out = [], start = 0;
        cuts(txt).forEach(function (c) {
            var words = [], line = 0, cur = null, i, sawBreak = false;
            for (i = start; i <= c; i++) {
                var ch = i < c ? txt.charAt(i) : " ";
                if (/\s/.test(ch)) {
                    if (cur) { cur.e = i; cur.t = txt.substring(cur.s, i); words.push(cur); cur = null; }
                    if (ch === "\n" && words.length) sawBreak = true;
                } else if (!cur) {
                    if (sawBreak) { line++; sawBreak = false; }
                    cur = { s: i, line: line };
                }
            }
            words.forEach(function (w) {
                var L = null, need = Math.ceil((w.e - w.s) / 2);
                links.forEach(function (k) { if (Math.min(k.e, w.e) - Math.max(k.s, w.s) >= need) L = k; });
                w.look = L ? L.look : (f.look || defLook || "");
                w.acc = L ? 1 : 0;
            });
            if (words.length) out.push({ s: start, e: c, words: words, explicit: words.some(function (w) { return w.acc; }) });
            start = c + 1;
        });
        return out;
    }

    /* ------------------------------------------------------------ finding a sentence in the transcript */
    /* a: the sentence's words (normalised), b: the transcript's (normalised) -> the best places it can be, each
       { score (per word, 0..2), m: [[j0, j1] | null per word], j0, j1 } best first */
    function align(a, b) {
        var n = a.length, m = b.length, i, j, W = m + 1, D = new Float64Array((n + 1) * W), P = new Uint8Array((n + 1) * W);
        var GA = -0.7, GB = -0.5, JOIN = -0.3;
        for (i = 1; i <= n; i++) { D[i * W] = D[(i - 1) * W] + GA; P[i * W] = 2; }
        for (i = 1; i <= n; i++) {
            for (j = 1; j <= m; j++) {
                var k = i * W + j, best = D[(i - 1) * W + j - 1] + sc(sim(a[i - 1], b[j - 1])), op = 1, c;
                c = D[(i - 1) * W + j] + GA; if (c > best) { best = c; op = 2; }
                c = D[i * W + j - 1] + GB; if (c > best) { best = c; op = 3; }
                if (j >= 2) { c = D[(i - 1) * W + j - 2] + sc(sim(a[i - 1], b[j - 2] + b[j - 1])) + JOIN; if (c > best) { best = c; op = 4; } }
                if (i >= 2) { c = D[(i - 2) * W + j - 1] + sc(sim(a[i - 2] + a[i - 1], b[j - 1])) + JOIN; if (c > best) { best = c; op = 5; } }
                D[k] = best; P[k] = op;
            }
        }
        var ends = [];
        for (j = 1; j <= m; j++) ends.push([D[n * W + j], j]);
        ends.sort(function (x, y) { return y[0] - x[0]; });
        var res = [], seen = {};
        for (var q = 0; q < ends.length && res.length < 6; q++) {
            if (ends[q][0] < ends[0][0] - Math.max(1.2, 0.3 * n)) break;
            var mm = [], ii = n, jj = ends[q][1], first = -1, last = -1;
            for (i = 0; i < n; i++) mm.push(null);
            while (ii > 0) {
                var o = P[ii * W + jj];
                if (jj === 0) o = 2;
                if (o === 1) { if (sim(a[ii - 1], b[jj - 1]) >= 0.5) mm[ii - 1] = [jj - 1, jj - 1]; ii--; jj--; }
                else if (o === 2) ii--;
                else if (o === 3) jj--;
                else if (o === 4) { mm[ii - 1] = [jj - 2, jj - 1]; ii--; jj -= 2; }
                else { mm[ii - 1] = [jj - 1, jj - 1, 2]; mm[ii - 2] = [jj - 1, jj - 1, 1]; ii -= 2; jj--; }
            }
            mm.forEach(function (x) { if (x) { if (first < 0) first = x[0]; last = x[1]; } });
            if (first < 0 || seen[first + ":" + last]) continue;
            seen[first + ":" + last] = 1;
            res.push({ score: ends[q][0] / Math.max(1, n), m: mm, j0: first, j1: last });
        }
        return res;
    }
    /* a sentence's words (with their display text) + the transcript -> { found, score, t0, t1, times: [{ ts, te }], j0, j1 }
       after: transcript index the place should preferably come after (the sentences are read in order) */
    function place(sw, words, B, after) {
        var A = sw.map(function (w) { return norm(w.t); }), keep = [], i;
        A.forEach(function (x, k) { if (x) keep.push(k); });
        if (!keep.length || !B.length) return { found: false };
        var cand = align(keep.map(function (k) { return A[k]; }), B);
        if (!cand.length) return { found: false };
        var pick = cand[0];
        for (i = 0; i < cand.length; i++) if (cand[i].j0 > after && cand[i].score >= cand[0].score - 0.25) { pick = cand[i]; break; }
        var hits = pick.m.filter(function (x) { return x; }).length;
        if (pick.score < 0.45 || hits < Math.ceil(keep.length / 2)) return { found: false, score: pick.score };
        /* times: each matched word from its transcript word(s); two written words in one said word share it by length */
        var T = sw.map(function () { return null; });
        pick.m.forEach(function (x, q) {
            if (!x) return;
            var k = keep[q], w0 = words[x[0]], w1 = words[x[1]];
            if (x[2]) {
                var len1 = Math.max(1, A[keep[q - (x[2] === 2 ? 1 : 0)]].length), len2 = Math.max(1, A[keep[q + (x[2] === 1 ? 1 : 0)]].length);
                var split = w0.s + (w0.e - w0.s) * len1 / (len1 + len2);
                T[k] = x[2] === 1 ? { ts: w0.s, te: split } : { ts: split, te: w0.e };
            } else T[k] = { ts: w0.s, te: w1.e };
        });
        /* the rest (missed by the recognition, or only punctuation): spread between their neighbours */
        for (i = 0; i < T.length; i++) {
            if (T[i]) continue;
            var a = i - 1, b = i + 1;
            while (a >= 0 && !T[a]) a--;
            while (b < T.length && !T[b]) b++;
            var lo = a >= 0 ? T[a].te : (b < T.length ? T[b].ts - 0.25 * (b - i) : 0), hi = b < T.length ? T[b].ts : lo + 0.25 * (i - a);
            if (hi < lo) hi = lo;
            var span = (hi - lo) / (b - a), t = lo + span * (i - a - 1);
            T[i] = { ts: Math.max(0, t), te: Math.max(0, t + Math.max(span, 0.05)), guess: 1 };
        }
        return { found: true, score: pick.score, times: T, t0: T[0].ts, t1: T[T.length - 1].te, j0: pick.j0, j1: pick.j1 };
    }

    /* ------------------------------------------------------------ titles */
    /* lines of a sentence: its own line breaks, then long lines wrapped to maxW (measure(text, look, acc) -> px) */
    function lines(sw, measure, maxW) {
        var out = [], cur = null, curW = 0, lastLine = -1;
        sw.forEach(function (w) {
            var ww = measure(w.t, w.look, w.acc), sp = measure(" ", w.look, 0);
            if (!cur || w.line !== lastLine || (curW + sp + ww > maxW && cur.length)) { cur = []; out.push(cur); curW = -sp; }
            cur.push(w); curW += sp + ww; lastLine = w.line;
        });
        return out;
    }
    /* one title from its words (each with t, look, acc, line, ts, te): its lines (own breaks, then wrapped), the look's
       own accent when nothing was linked by hand, the pieces of one look side by side */
    function titleOf(key, sw, explicit, o) {
        var L = lines(sw, o.measure || function (t) { return t.length * 10; }, o.maxW || 1e9);
        if (!explicit && !U.isSaas(sw[0].look)) {
            var K = U.look(sw[0].look), str = L.map(function (ln) { return ln.map(function (w) { return w.t; }).join(" "); }).join("\r");
            U.accRanges(str, K.acc).forEach(function (r) { for (var q = r[0]; q < r[1] && q < sw.length; q++) sw[q].acc = 1; });
        }
        return {
            key: key, t0: sw[0].ts, t1: sw[sw.length - 1].te, last: sw[sw.length - 1].ts,
            lines: L.map(function (ln) {
                var runs = [];
                ln.forEach(function (w) {
                    var r = runs[runs.length - 1];
                    if (!r || r.look !== w.look) { r = { look: w.look, words: [] }; runs.push(r); }
                    r.words.push({ t: w.t, ts: w.ts, te: w.te, acc: w.acc });
                });
                return { runs: runs };
            })
        };
    }
    /* how long each stays: Hold after its last word, but it is GONE before the next one starts coming in (the next one
       comes in 1 frame before its first word: lead), so two texts never show at once */
    function timing(titles, o) {
        var byTime = titles.slice().sort(function (x, y) { return x.t0 - y.t0; }), hold = o.hold === undefined ? 1 : o.hold, lead = o.lead === undefined ? 0.03 : o.lead;
        byTime.forEach(function (T, i) {
            var next = byTime[i + 1] ? byTime[i + 1].t0 - lead : 1e9;
            T.tOut = Math.min(Math.max(T.t1, T.last + 0.1) + hold, next);
            if (T.tOut <= T.t0) T.tOut = Math.min(next, T.t0 + 0.1);
        });
        return titles;
    }
    /* fields + transcript -> { titles, report: [{ f (field index), n (sentence), found, t0, s, e }] }
       o: { defLook, measure, maxW, hold (s after the last word), lead (s before each word) } */
    function build(fields, words, o) {
        o = o || {};
        var B = (words || []).map(function (w) { return norm(w.t); }), titles = [], report = [], after = -1;
        (fields || []).forEach(function (f, fi) {
            parse(f, o.defLook).forEach(function (S, si) {
                var P = place(S.words, words || [], B, after);
                report.push({ f: fi, n: si, found: !!P.found, t0: P.found ? P.t0 : null, s: S.s, e: S.e, score: P.score });
                if (!P.found) return;
                after = P.j1;
                var sw = S.words.map(function (w, k) { return { t: w.t, look: w.look, acc: w.acc, line: w.line, ts: P.times[k].ts, te: P.times[k].te }; });
                titles.push(titleOf(fi + "." + si, sw, S.explicit, o));
            });
        });
        return { titles: timing(titles, o), report: report };
    }
    /* the whole transcript in one look, one title per caption (groups of words: UKAutoCap.group) -> { titles, report }
       commas, question and exclamation marks stay with their words, full stops go */
    function fromWords(words, groups, o) {
        o = o || {};
        var titles = [];
        (groups || []).forEach(function (g, gi) {
            var sw = [];
            for (var k = g.i0; k < g.i1; k++) {
                var w = words[k], p = String(w.p || "").replace(/[^,?!]/g, "");
                sw.push({ t: w.t + p, look: o.defLook, acc: 0, line: 0, ts: w.s, te: w.e });
            }
            if (sw.length) titles.push(titleOf("w." + gi, sw, false, o));
        });
        return { titles: timing(titles, o), report: [] };
    }
    /* every look a set of titles uses */
    function looksOf(titles) {
        var seen = {}, out = [];
        titles.forEach(function (T) { T.lines.forEach(function (l) { l.runs.forEach(function (r) { if (!seen[r.look]) { seen[r.look] = 1; out.push(r.look); } }); }); });
        return out;
    }
    /* sample times for a field before anything is transcribed (so its styles can be watched) */
    function fakeWords(fields, defLook) {
        var out = [], t = 0.3;
        (fields || []).forEach(function (f) {
            parse(f, defLook).forEach(function (S) {
                S.words.forEach(function (w) { out.push({ t: w.t, p: "", s: t, e: t + 0.3, lp: 0 }); t += 0.36; });
                t += 0.6;
            });
        });
        return out;
    }
    return { norm: norm, sim: sim, parse: parse, align: align, place: place, build: build, fromWords: fromWords, timing: timing, looksOf: looksOf, fakeWords: fakeWords };
})();
