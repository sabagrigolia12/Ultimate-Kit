/*  Ultimate Kit - Captions preview. Draws a look of shared/captions.js with its animation the way After Effects
    builds it (jsx/captions.jsx): the same selector maths (a ramp travelling through letters / words / lines), the
    same em sizes, gradient, accent, glow.
      draw(cv, t, o)        one look on its sample (or the given) text   o: { look, anim, exit, colors, glow (%), fx,
                            mode, dIn, dOut, text, font, thumb }
      drawTitles(cv, t, o)  the texts of the Text fields at the times they are said (js/captext.js titles) over the
                            comp's frame   o: { titles, looks { id: { colors, fx, anim, exit, glow } }, comp {w, h},
                            size %, posY %, just, margin %, mul, lead, bg, bgGain, t0, t1 }
      measure(text, look, acc, px)  the width of a word in a look's font (the panel's line breaks)               */
var UKCapPrev = (function () {
    var U = UK_CAP, lay = document.createElement("canvas"), tmp = document.createElement("canvas"), probe = document.createElement("canvas");
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function rgb(h) { h = String(h || "#FFFFFF").replace("#", ""); if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2); return [parseInt(h.substr(0, 2), 16) || 0, parseInt(h.substr(2, 2), 16) || 0, parseInt(h.substr(4, 2), 16) || 0]; }
    function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function css(c, al) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (al === undefined ? 1 : al) + ")"; }
    function hue(c, deg) {                       // turn a colour's hue (what a Fill Hue animator does)
        var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0, s = mx ? d / mx : 0, v = mx;
        if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; }
        h = ((h * 60 + deg) % 360 + 360) % 360;
        var cc = v * s, x = cc * (1 - Math.abs((h / 60) % 2 - 1)), m = v - cc, q = [[cc, x, 0], [x, cc, 0], [0, cc, x], [0, x, cc], [x, 0, cc], [cc, 0, x]][Math.floor(h / 60) % 6];
        return [(q[0] + m) * 255, (q[1] + m) * 255, (q[2] + m) * 255];
    }
    function smooth(a) { return a * a * (3 - 2 * a); }
    function ease(u, curve) { u = clamp(u, 0, 1); if (curve === "linear") return u; if (curve === "quint") return 1 - Math.pow(1 - u, 4); return 1 - Math.pow(1 - u, 1.9); }
    function easeIn(u, curve) { u = clamp(u, 0, 1); if (curve === "linear") return u; return Math.pow(u, 1.9); }

    /* fonts: a Georgian role draws with the first of its families that is installed (measured against a fallback) */
    var has = {};
    function installed(fam) {
        if (has[fam] !== undefined) return has[fam];
        var g = probe.getContext("2d"), s = "\u10D0\u10D1\u10D2\u10D3 abcXYZ 0123", r = false;
        ["monospace", "serif"].forEach(function (fb) { g.font = "400 40px " + fb; var w0 = g.measureText(s).width; g.font = "400 40px '" + fam + "', " + fb; if (g.measureText(s).width !== w0) r = true; });
        return (has[fam] = r);
    }
    function roleFont(role) {
        var F = U.FONTS[role] || U.FONTS.sans, i;
        if (F.css) for (i = 0; i < F.css.length; i++) if (installed(F.css[i][0])) return { fam: "'" + F.css[i][0] + "', " + F.fam, w: F.css[i][1], it: F.it };
        return { fam: F.fam, w: F.w, it: F.it };
    }
    function fontOf(role, size, own) { var R = roleFont(role); return (R.it ? "italic " : "") + R.w + " " + size + "px " + (own || R.fam); }

    /* letters with their place, in units of the font size 100. accW: the accent as word ranges (else the look's rule) */
    function layout(g, look, text, own, just, accW) {
        var str = String(text).replace(/\r\n|\n/g, "\r"), geo = U.isGeo(str);
        if (look.caps && !geo) str = str.toUpperCase();
        var ranges = accW || U.accRanges(str, look.acc), rows = str.split("\r"), chars = [], lines = [], ci = 0, li0 = 0, wi = 0, y = 0, W = 0, li, k, tr = (look.tr || 0) / 1000 * 100;
        var inAcc = function (w) { for (var q = 0; q < ranges.length; q++) if (w >= ranges[q][0] && w < ranges[q][1]) return true; return false; };
        var base = U.role(look.f, str, look.caps), accRole = look.acc && look.acc.f ? U.role(look.acc.f, str, look.caps) : base;
        for (li = 0; li < rows.length; li++) {
            var words = rows[li].split(" "), x = 0, size = 100, first = chars.length, j;
            for (j = 0; j < words.length; j++) {
                var w = words[j];
                if (j > 0) { g.font = fontOf(base, 100, own); chars.push({ ch: " ", x: x, w: g.measureText(" ").width + tr, line: li, word: -1, ci: ci++ }); x += chars[chars.length - 1].w; }
                if (!w.length) continue;
                var isAcc = !!(look.acc || accW) && inAcc(wi), role = isAcc && look.acc && look.acc.f ? accRole : base, fs = isAcc && look.acc && look.acc.sc ? 100 * look.acc.sc : 100, x0 = x;
                var f = fontOf(role, fs, isAcc && look.acc && look.acc.f ? null : own);
                g.font = f; size = Math.max(size, fs);
                for (k = 0; k < w.length; k++) {
                    var a = g.measureText(w.substr(0, k)).width, b = g.measureText(w.substr(0, k + 1)).width;
                    chars.push({ ch: w.charAt(k), x: x0 + a + k * tr, w: b - a + tr, line: li, word: wi, ci: ci++, li: li0++, font: f, fs: fs, acc: isAcc, wx: x0 });
                }
                x = x0 + g.measureText(w).width + w.length * tr;
                for (k = chars.length - w.length; k < chars.length; k++) chars[k].ww = x - x0;
                wi++;
            }
            lines.push({ w: x, size: size, top: y, base: y + size * 0.84, first: first, n: chars.length - first });
            y += size * 1.14; W = Math.max(W, x);
        }
        for (k = 0; k < chars.length; k++) {
            var L = lines[chars[k].line], off = just === "left" ? 0 : (just === "right" ? W - L.w : (W - L.w) / 2);
            chars[k].x += off; if (chars[k].wx !== undefined) chars[k].wx += off; chars[k].base = L.base;
        }
        return { chars: chars, lines: lines, W: W, H: y - (lines.length ? lines[lines.length - 1].size * 0.14 : 0), nC: ci, nW: wi, nL: rows.length };
    }
    function perm(n, seed) { var a = [], i, s = seed || 7; for (i = 0; i < n; i++) a.push(i); for (i = n - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; var j = Math.floor(s / 233280 * (i + 1)), q = a[i]; a[i] = a[j]; a[j] = q; } return a; }

    /* how far a letter is in its hidden state (1 = hidden, 0 = at rest) + the overshoot that follows it */
    function amount(A, T, c, ph, order) {
        var n = T.nC, idx = c.ci, r = { a: 0, b: 0 };
        if (ph.dir === 0) return r;
        if (A.kind === "all") { r.a = ph.dir > 0 ? 1 - ease(ph.u, A.curve) : easeIn(ph.u); return r; }
        if (A.kind === "mid") {
            var p = ph.dir > 0 ? ease(ph.u) : 1 - easeIn(ph.u), d = Math.abs(idx - (n - 1) / 2) / Math.max(0.5, n / 2), w = 0.5;
            r.a = smooth(clamp((d - (p * (1 + w) - w)) / w, 0, 1)); return r;
        }
        if (A.based === 3) { n = T.nW; idx = c.word; } else if (A.based === 4) { n = T.nL; idx = c.line; }
        if (idx < 0) idx = 0;
        if (A.random && order) idx = order[idx % order.length];
        var x = (idx + 0.5) / Math.max(1, n) * 100, W = A.W || 40, o;
        if (ph.dir > 0) { o = -W + ease(ph.u, A.curve) * (100 + W); r.a = smooth(clamp((x - o) / W, 0, 1)); }
        else { o = -W + easeIn(ph.u, A.curve) * (100 + W); r.a = smooth(clamp((o + W - x) / W, 0, 1)); }
        if (A.bump && ph.dir > 0) {
            var Wb = A.bump.W || 30, lag = A.bump.lag === undefined ? 0.12 : A.bump.lag, kk = (100 + W + Wb / 2) / (100 + W);
            var ob = Math.max(-100, -W - Wb / 2), u2 = clamp((ph.u - lag) / kk, 0, 1), off = ob + (100 - ob) * ease(u2, A.curve), q = (x - off) / Wb;
            if (q > 0 && q < 1) r.b = 0.5 - 0.5 * Math.cos(q * Math.PI * 2);
        }
        return r;
    }
    function phase(o, t) {
        var m = o.mode || "in", dIn = o.dIn || 1, dOut = o.dOut || 0.8, hold = 1.3, gap = 0.4, total, tt;
        if (o.thumb) return { dir: 0, u: 1 };
        if (m === "in") { total = dIn + hold + gap; tt = t % total; if (tt < dIn) return { dir: 1, u: tt / dIn }; return tt < dIn + hold ? { dir: 0, u: 1 } : { dir: 1, u: 0 }; }
        if (m === "out") { total = 0.7 + dOut + gap; tt = t % total; if (tt < 0.7) return { dir: 0, u: 1 }; return { dir: -1, u: Math.min(1, (tt - 0.7) / dOut) }; }
        total = dIn + hold + dOut + gap; tt = t % total;
        if (tt < dIn) return { dir: 1, u: tt / dIn };
        if (tt < dIn + hold) return { dir: 0, u: 1 };
        return { dir: -1, u: Math.min(1, (tt - dIn - hold) / dOut) };
    }
    function tint(src, col) { var x = tmp.getContext("2d"); tmp.width = src.width; tmp.height = src.height; x.drawImage(src, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, tmp.width, tmp.height); return tmp; }
    /* the exit's hidden state: an EXITS entry goes where its p says, an animation's own exit is its entrance backwards */
    function outProps(A, E) {
        if (E && E.abs) return E.p || {};
        var P = {}, k;
        for (k in A.p) if (A.p.hasOwnProperty(k)) P[k] = A.p[k];
        if (P.pos) P.pos = [-P.pos[0], -P.pos[1]];
        return P;
    }

    /* the letters of one text layer into the layer canvas: X0 / Y0 its top-left (px), k px per unit (font 100), st(c)
       -> { ai (entrance, 1 = hidden), b (overshoot), ao (exit) }, Pin / Pout / Bp the props of each, grp grouping */
    function paint(lg, T, look, col, fx, X0, Y0, k, st, Pin, Pout, Bp, grp, spin) {
        var fs = 100 * k, g01 = fx ? clamp((look.g || 0) / 100, 0, 1) : 0, c1 = rgb(col.c1), c2 = rgb(col.c2), horiz = (look.ang || 0) > 45, i, hollow = !!look.hollow && fx;
        var opIn = Pin.opacity === undefined ? 100 : Pin.opacity, opOut = Pout.opacity === undefined ? 100 : Pout.opacity;
        lg.textBaseline = "alphabetic"; lg.lineJoin = "round";
        for (i = 0; i < T.chars.length; i++) {
            var c = T.chars[i]; if (c.ch === " ") continue;
            var s = st(c), a = s.ai, b = s.b, ao = s.ao, op = (1 - a * (1 - opIn / 100)) * (1 - ao * (1 - opOut / 100));
            if (op <= 0.005) continue;
            var dx = 0, dy = 0, sx = 1, sy = 1, rot = 0, bl = 0, L = T.lines[c.line];
            if (Pin.pos) { dx += a * Pin.pos[0] * fs; dy += a * Pin.pos[1] * fs; } if (Bp.pos) { dx += b * Bp.pos[0] * fs; dy += b * Bp.pos[1] * fs; } if (Pout.pos) { dx += ao * Pout.pos[0] * fs; dy += ao * Pout.pos[1] * fs; }
            if (Pin.scale) { sx = 1 + a * (Pin.scale[0] / 100 - 1); sy = 1 + a * (Pin.scale[1] / 100 - 1); } if (Bp.scale) { sx *= 1 + b * (Bp.scale[0] / 100 - 1); sy *= 1 + b * (Bp.scale[1] / 100 - 1); }
            if (Pout.scale) { sx *= 1 + ao * (Pout.scale[0] / 100 - 1); sy *= 1 + ao * (Pout.scale[1] / 100 - 1); }
            if (Pin.rot) rot += a * Pin.rot; if (Bp.rot) rot += b * Bp.rot; if (Pout.rot) rot += ao * Pout.rot;
            if (Pin.blur) bl = a * Math.max(Pin.blur[0], Pin.blur[1]) * fs * 0.55;
            if (Pout.blur) bl = Math.max(bl, ao * Math.max(Pout.blur[0], Pout.blur[1]) * fs * 0.55);
            if (Pin.track) dx += a * Pin.track * 0.006 * fs * (c.ci - L.first - (L.n - 1) / 2);
            if (Pout.track) dx += ao * Pout.track * 0.006 * fs * (c.ci - L.first - (L.n - 1) / 2);
            var px = X0 + (c.x + c.w / 2) * k, py = Y0 + c.base * k;                        // what the letter turns / scales round
            if (grp === 2 && c.wx !== undefined) px = X0 + (c.wx + c.ww / 2) * k;
            if (grp === 4) { px = X0 + T.W * k / 2; py = Y0 + T.H * k * 0.68; }
            var base = !fx ? [255, 255, 255] : (c.acc ? rgb(col.acc) : rgb(col.fill));
            if (look.hue && fx) base = hue(base, (T.nC > 1 ? c.ci / (T.nC - 1) : 0) * 300 + spin);
            lg.save(); lg.globalAlpha = clamp(op, 0, 1); if (bl > 0.4) lg.filter = "blur(" + bl.toFixed(1) + "px)";
            lg.translate(px + dx, py + dy); if (rot) lg.rotate(rot * Math.PI / 180); lg.scale(sx, sy);
            lg.font = c.font.replace(/ [\d.]+px /, " " + (c.fs * k).toFixed(2) + "px ");
            var fillS = css(base);
            if (g01 > 0) {
                var gr = horiz ? lg.createLinearGradient(X0 - px, 0, X0 + T.W * k - px, 0) : lg.createLinearGradient(0, Y0 + L.top * k - py, 0, Y0 + (L.top + L.size * 1.02) * k - py);
                gr.addColorStop(0, css(mixc(base, c1, g01))); gr.addColorStop(1, css(mixc(base, c2, g01))); fillS = gr;
            }
            var tx = X0 + c.x * k - px, ty = Y0 + c.base * k - py;
            if (look.stroke && fx) { lg.strokeStyle = hollow ? fillS : look.stroke[0]; lg.lineWidth = look.stroke[1] * fs * (hollow ? 1 : 2); lg.strokeText(c.ch, tx, ty); }
            if (!hollow) { lg.fillStyle = fillS; lg.fillText(c.ch, tx, ty); }
            if (look.bevel && fx) { var hg = lg.createLinearGradient(0, ty - c.fs * k * 0.78, 0, ty - c.fs * k * 0.3); hg.addColorStop(0, "rgba(255,255,255,0.75)"); hg.addColorStop(1, "rgba(255,255,255,0)"); lg.fillStyle = hg; lg.fillText(c.ch, tx, ty); }
            lg.restore();
        }
    }
    /* the layer canvas onto the picture with the look's effects (scan lines, depth, split, glow, soft shadow) */
    function finish(g, look, col, fx, fs, glowPct, Wc, Hc) {
        var j, d;
        if (fx && look.lines) { var lg = lay.getContext("2d"); lg.globalCompositeOperation = "destination-out"; lg.fillStyle = "rgba(0,0,0,0.5)"; var st = Math.max(3, Math.round(fs * 0.075)); for (j = 0; j < Hc; j += st) lg.fillRect(0, j, Wc, st * 0.42); lg.globalCompositeOperation = "source-over"; }
        if (fx && look.depth) { d = look.depth[1] * fs; tint(lay, look.depth[0]); for (j = 4; j >= 1; j--) g.drawImage(tmp, d * j / 4 * 0.71, d * j / 4 * 0.71); }
        if (fx && look.split) { d = look.split * fs; g.globalAlpha = 0.85; g.drawImage(tint(lay, "#FF2A4D"), -d, 0); g.drawImage(tint(lay, "#22E5FF"), d, 0); g.globalAlpha = 1; }
        if (fx && look.glow) {
            var am = look.glow[0] / 100 * (glowPct === undefined ? 1 : glowPct / 100), sz = (look.glow[1] || 1) * fs;
            if (am > 0.01) {
                var src = look.glow[2] ? tint(lay, col.glow) : lay;
                g.globalCompositeOperation = "lighter";
                g.filter = "blur(" + (sz * 0.5).toFixed(1) + "px)"; g.globalAlpha = clamp(0.55 * am, 0, 1); g.drawImage(src, 0, 0);
                g.filter = "blur(" + (sz * 0.16).toFixed(1) + "px)"; g.globalAlpha = clamp(0.6 * am, 0, 1); g.drawImage(src, 0, 0);
                g.filter = "none"; g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
            }
        }
        if (fx && look.sh) {                                  // soft shadow: direction 160 degrees, like After Effects' Drop Shadow
            var dd = look.sh[1] * fs, a = 160 * Math.PI / 180;
            g.save(); g.shadowColor = "rgba(0,0,0," + (look.sh[0] / 100) + ")"; g.shadowBlur = look.sh[2] * fs; g.shadowOffsetX = Math.sin(a) * dd; g.shadowOffsetY = -Math.cos(a) * dd;
            g.drawImage(lay, 0, 0); g.restore();
        } else g.drawImage(lay, 0, 0);
    }
    function fitCanvas(cv) {
        var dpr = window.devicePixelRatio || 1, cw = cv.clientWidth || 160, ch = cv.clientHeight || 90;
        if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
        if (lay.width !== cv.width || lay.height !== cv.height) { lay.width = cv.width; lay.height = cv.height; }
    }
    function clearLay() { var lg = lay.getContext("2d"); lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = "source-over"; lg.globalAlpha = 1; lg.filter = "none"; lg.clearRect(0, 0, lay.width, lay.height); return lg; }

    function draw(cv, t, o) {
        fitCanvas(cv);
        var g = cv.getContext("2d"), Wc = cv.width, Hc = cv.height, look = o.look || U.LOOKS[0], A = o.anim || U.anim(look.a), E = o.exit || U.exitOf(A, look.x || ""), col = o.colors || U.colors(look), fx = o.fx !== false;
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = "none"; g.globalCompositeOperation = "source-over";
        g.fillStyle = "#08080a"; g.fillRect(0, 0, Wc, Hc);
        var lg = clearLay(), own = o.font === false ? U.FONTS.med.fam : null, T = layout(lg, look, o.text || look.t, own, look.just);
        if (!T.chars.length) return;
        var k = Math.min(Wc * 0.82 / T.W, Hc * 0.62 / T.H, Hc * 0.4 / 100), X0 = (Wc - T.W * k) / 2, Y0 = (Hc - T.H * k) / 2;
        var ph = phase(o, t), order = A.random ? perm(T.nC, 7) : null, spin = look.spin ? (t / look.spin * 360) % 360 : 0;
        var outA = E && E.abs ? E : A, Pout = outProps(A, E), cut = E && E.cut;
        var st = function (c) {
            if (ph.dir < 0) { if (cut) return { ai: 0, b: 0, ao: ph.u >= 1 ? 1 : 0 }; return { ai: 0, b: 0, ao: amount(outA, T, c, ph, order).a }; }
            var r = amount(A, T, c, ph, order); return { ai: r.a, b: r.b, ao: 0 };
        };
        paint(lg, T, look, col, fx, X0, Y0, k, st, A.p, cut ? { opacity: 0 } : Pout, A.bump ? A.bump.p : {}, A.group || (E && E.group) || 0, spin);
        finish(g, look, col, fx, 100 * k, o.glow, Wc, Hc);
    }

    /* ------------------------------------------------ the placed texts at the times they are said */
    /* a SaaS Text animation (ta_ ids) is drawn by its own preview (js/textprev.js) in the plain bold font After Effects
       gives those texts (role "sans", Georgian: its Georgian font) */
    var SAAS_LOOK = { f: "sans", just: "center" }, off = document.createElement("canvas");
    function lookOf(id) { return U.isSaas(id) ? SAAS_LOOK : U.look(id); }
    function saasSpec(id) { var L = (typeof UK_CAT !== "undefined" && UK_CAT.textSaas) || [], s = U.saasId(id), i; for (i = 0; i < L.length; i++) if (L[i].id === s) return L[i]; return L[0]; }
    function measure(text, lookId, acc, px) {
        if (U.isSaas(lookId)) { var g0 = probe.getContext("2d"); g0.font = fontOf(U.role("sans", String(text), false), px); return g0.measureText(String(text)).width; }
        var K = U.look(lookId), g = probe.getContext("2d"), str = String(text);
        var role = acc && K.acc && K.acc.f ? K.acc.f : K.f, sc = acc && K.acc && K.acc.sc ? K.acc.sc : 1;
        g.font = fontOf(U.role(role, str, K.caps), px * sc);
        return g.measureText(K.caps && !U.isGeo(str) ? str.toUpperCase() : str).width;
    }
    /* a SaaS Text animation, with a caption style's look on it when one is chosen ("Look" of a text animation): the
       animation's own preview (js/textprev.js) in the look's text colour, accent and font, the look's gradient over the
       letters, drawn on the layer canvas at (x, y); finish() then adds the look's glow, shadow, depth ...
       o: { look (a LOOKS entry or null), colors, fx (false = plain white), accent, fs (px; else it fits the box), text,
            mode, inDur, outDur, hold } */
    function saasOnLay(spec, t, o, x, y, w, h) {
        var K = o.look || null, fx = o.fx !== false, col = o.colors || (K ? U.colors(K) : null), str = String(o.text || "a");
        var R = roleFont(U.role(K ? K.f : "sans", str, K ? K.caps : false));
        var base = fx && K ? col.fill : "#FFFFFF", acc = !fx ? "#FFFFFF" : (K && K.acc ? col.acc : (o.accent || "#7C5CFF"));
        UKTextPrev.draw(off, spec, t, { px: [w, h], clear: true, fs: o.fs, fam: R.fam, fw: R.w, text: o.text, mode: o.mode, inDur: o.inDur, outDur: o.outDur, hold: o.hold, accent: acc, base: base });
        if (fx && K && (K.g || 0) >= 100) {
            var og = off.getContext("2d"), fz = o.fs || h * 0.24, gr = og.createLinearGradient(0, h / 2 - fz * 0.8, 0, h / 2 + fz * 0.4);
            gr.addColorStop(0, col.c1); gr.addColorStop(1, col.c2);
            og.save(); og.globalCompositeOperation = "source-atop"; og.globalAlpha = Math.min(1, K.g / 100); og.fillStyle = gr; og.fillRect(0, 0, w, h); og.restore();
        }
        lay.getContext("2d").drawImage(off, x, y);
    }
    /* the main preview of a text animation (o.saas = its catalog entry, o.look = the look on it or null) */
    function drawSaas(cv, t, o) {
        fitCanvas(cv);
        var g = cv.getContext("2d"), Wc = cv.width, Hc = cv.height, K = o.look || null;
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = "none"; g.globalCompositeOperation = "source-over";
        g.fillStyle = "#14141a"; g.fillRect(0, 0, Wc, Hc);
        clearLay();
        saasOnLay(o.saas, t, o, 0, 0, Wc, Hc);
        if (K) finish(g, K, o.colors || U.colors(K), o.fx !== false, Hc * 0.2, o.glow, Wc, Hc); else g.drawImage(lay, 0, 0);
    }
    /* a piece of a placed text in a SaaS Text animation: its preview on the layer canvas, laid over the picture. It
       starts when its first word is said and plays In / hold / Out over the times After Effects gives it */
    function saasPart(g, p, T, tt, o, k2, lead, mul, Wc, Hc) {
        var tIn = Math.max(0, p.words[0].ts - lead);
        if (tt < tIn || tt > T.tOut) return;
        var lk = (o.looks && o.looks[p.look]) || {}, K = lk.look ? U.look(lk.look) : null;
        var tm = U.saasTiming(p.words[0].ts, p.words[p.words.length - 1].ts, tIn, T.tOut, mul), pad = 100 * k2 * 1.6;
        var w = p.T.W * k2 + 2 * pad, h = p.T.H * k2 + 2 * pad, lines = [], cur = -1;
        p.words.forEach(function (x) { if (x.line !== cur) { lines.push([]); cur = x.line; } lines[lines.length - 1].push(x.t); });
        clearLay();
        saasOnLay(saasSpec(p.look), tt - tIn, { look: K, colors: lk.lookColors, fx: lk.fx, accent: lk.acc, fs: 100 * k2, text: lines.map(function (l) { return l.join(" "); }).join(String.fromCharCode(10)),
            mode: "both", inDur: tm.dIn, outDur: tm.dOut, hold: tm.hold }, p.X0 - pad, p.Y0 - pad, w, h);
        if (K) finish(g, K, lk.lookColors || U.colors(K), lk.fx !== false, 100 * k2, lk.glow, Wc, Hc); else g.drawImage(lay, 0, 0);
    }
    function drawTitles(cv, t, o) {
        fitCanvas(cv);
        var g = cv.getContext("2d"), Wc = cv.width, Hc = cv.height, comp = o.comp || { w: 1920, h: 1080 }, k = Wc / comp.w, i, j, q;
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = "none"; g.globalCompositeOperation = "source-over";
        var bgr = g.createLinearGradient(0, 0, Wc, Hc); bgr.addColorStop(0, "#2a2f3a"); bgr.addColorStop(1, "#15161b"); g.fillStyle = bgr; g.fillRect(0, 0, Wc, Hc);
        if (o.bg && o.bg.complete && o.bg.naturalWidth) {
            var s = Math.max(Wc / o.bg.naturalWidth, Hc / o.bg.naturalHeight);
            if (o.bgGain > 1) g.filter = "brightness(" + o.bgGain + ")";
            g.drawImage(o.bg, (Wc - o.bg.naturalWidth * s) / 2, (Hc - o.bg.naturalHeight * s) / 2, o.bg.naturalWidth * s, o.bg.naturalHeight * s);
            g.filter = "none";
        }
        var titles = o.titles || [];
        if (!titles.length) return;
        var t0 = o.t0 === undefined ? titles[0].t0 - 0.3 : o.t0, t1 = o.t1 === undefined ? titles[titles.length - 1].tOut + 0.4 : o.t1, tt = t0 + (t % Math.max(0.5, t1 - t0));
        var fsC = Math.min(comp.w, comp.h) * (o.size || 7) / 100, k2 = fsC * k / 100, mul = o.mul || 1, lead = o.lead === undefined ? 0.03 : o.lead, fd = 1 / 30;
        var margin = Wc * (o.margin === undefined ? 8 : o.margin) / 100, cy = Hc * (o.posY > 0 ? o.posY : (comp.h > comp.w * 1.05 ? 62 : 76)) / 100;
        titles.forEach(function (T) {
            if (tt < T.t0 - lead - 0.001 || tt > T.tOut) return;
            var look0 = T.lines[0].runs[0].look, single = T.lines.every(function (l) { return l.runs.every(function (r) { return r.look === look0; }); });
            var just = o.just && o.just !== "auto" ? o.just : (lookOf(look0).just || "center");
            var parts = [];                                         // { look, words [{t, ts, te, acc, line}], X0, Y0, T }
            var accOf = function (ws) { var r = [], p = -1; ws.forEach(function (w, n) { if (!w.acc) return; if (p >= 0 && r[p][1] === n) r[p][1] = n + 1; else { r.push([n, n + 1]); p = r.length - 1; } }); return r; };
            var lg = clearLay();
            if (single) {
                var ws = []; T.lines.forEach(function (l, li) { l.runs.forEach(function (r) { r.words.forEach(function (w) { ws.push({ t: w.t, ts: w.ts, te: w.te, acc: w.acc, line: li }); }); }); });
                var text = T.lines.map(function (l) { return l.runs.map(function (r) { return r.words.map(function (w) { return w.t; }).join(" "); }).join(" "); }).join("\r");
                var LT = layout(lg, lookOf(look0), text, null, just, U.isSaas(look0) ? [] : accOf(ws));
                var X0 = just === "left" ? margin : (just === "right" ? Wc - margin - LT.W * k2 : (Wc - LT.W * k2) / 2);
                parts.push({ look: look0, words: ws, T: LT, X0: X0, Y0: cy - LT.H * k2 / 2 });
            } else {
                var rows = [], base = 0, top = 1e9, bottom = -1e9;
                T.lines.forEach(function (l, li) {
                    var row = { ps: [], w: 0, big: 100 };
                    l.runs.forEach(function (r, ri) {
                        var ws2 = r.words.map(function (w) { return { t: w.t, ts: w.ts, te: w.te, acc: w.acc, line: 0 }; }), K = lookOf(r.look);
                        var LT2 = layout(lg, K, ws2.map(function (w) { return w.t; }).join(" "), null, "left", U.isSaas(r.look) ? [] : accOf(ws2));
                        lg.font = fontOf(U.role(K.f, ws2[0].t, K.caps), 100);
                        var p = { look: r.look, words: ws2, T: LT2, sp: lg.measureText(" ").width };
                        row.big = Math.max(row.big, LT2.lines[0].size);
                        row.w += (ri ? row.ps[ri - 1].sp : 0) + LT2.W; row.ps.push(p);
                    });
                    if (li) base += 1.2 * row.big;
                    var x = just === "left" ? 0 : (just === "right" ? -row.w : -row.w / 2);
                    row.ps.forEach(function (p, pi) { if (pi) x += row.ps[pi - 1].sp; p.ux = x; p.uy = base - p.T.lines[0].base; x += p.T.W; top = Math.min(top, p.uy + p.T.lines[0].base - p.T.lines[0].size * 0.72); bottom = Math.max(bottom, p.uy + p.T.lines[0].base + p.T.lines[0].size * 0.2); });
                    rows.push(row);
                });
                var ox = just === "left" ? margin : (just === "right" ? Wc - margin : Wc / 2), oy = cy - (top + bottom) / 2 * k2;
                rows.forEach(function (row) { row.ps.forEach(function (p) { p.X0 = ox + p.ux * k2; p.Y0 = oy + p.uy * k2; parts.push(p); }); });
            }
            parts.forEach(function (p) {
                if (U.isSaas(p.look)) { saasPart(g, p, T, tt, o, k2, lead, mul, Wc, Hc); return; }
                var K = U.look(p.look), lk = (o.looks && o.looks[p.look]) || {}, A = U.anim(lk.anim || K.a), E = U.exitOf(A, lk.exit || K.x || ""), fx = lk.fx !== false;
                var col = lk.colors || U.colors(K), Tl = p.T;
                var R = U.reveal(A, p.words.map(function (w) { return { ts: w.ts, te: w.te, n: w.t.replace(/\s/g, "").length, line: w.line }; }), { fd: fd, lead: lead, mul: mul });
                var S = U.startAt(R, tt), B = A.bump ? U.bumpLag(A, mul) : null, Eb = B ? U.startAt(R, tt, B.lag) : 0, Sb = B ? U.startAt(R, tt, B.lag + B.bd) : 0;
                var lastIn = R.tr.length ? R.tr[R.tr.length - 1].t1 : T.t0, dOut = (E.d || 0.3) * mul, tx0 = Math.max(lastIn, T.tOut - dOut);
                var outA = E.abs ? E : A, Pout = outProps(A, E), allU = R.unit === "all" && R.tr.length ? (tt - R.tr[0].t0) / Math.max(fd, R.tr[0].t1 - R.tr[0].t0) : 0;
                var ph = { dir: -1, u: tt > tx0 ? (tt - tx0) / Math.max(fd, T.tOut - tx0) : 0 };
                var st = function (c) {
                    var ai, b = 0, ao = 0;
                    if (R.unit === "all") ai = amount(A, Tl, c, { dir: 1, u: clamp(allU, 0, 1) }, null).a;
                    else {
                        var idx = R.unit === "char" ? c.li : (R.unit === "line" ? c.line : c.word);
                        ai = clamp(idx + 1 - S, 0, 1);
                        if (B) b = clamp(Math.min(idx + 1, Eb) - Math.max(idx, Sb), 0, 1);
                    }
                    if (tt > tx0 && !E.cut) ao = amount(outA, Tl, c, ph, null).a;
                    return { ai: ai, b: b, ao: ao };
                };
                lg = clearLay();
                paint(lg, Tl, K, col, fx, p.X0, p.Y0, k2, st, A.p, E.cut ? {} : Pout, A.bump ? A.bump.p : {}, A.group || E.group || 0, 0);
                finish(g, K, col, fx, 100 * k2, lk.glow, Wc, Hc);
            });
        });
    }

    function Player(cv) { this.cv = cv; this.o = {}; this.t = 0; this.running = false; }
    Player.prototype.set = function (o) { if (o) for (var k in o) this.o[k] = o[k]; };
    Player.prototype.start = function () {
        if (this.running) return;
        this.running = true;
        var self = this, last = performance.now();
        function frame(now) {
            if (!self.running) return;
            self.t += Math.min(0.1, (now - last) / 1000); last = now;
            if (document.body.contains(self.cv)) { try { if (self.o.titles) drawTitles(self.cv, self.t, self.o); else if (self.o.ac && typeof UKAutoCap !== "undefined") UKAutoCap.draw(self.cv, self.t, self.o.ac); else if (self.o.saas && typeof UKTextPrev !== "undefined") drawSaas(self.cv, self.t, self.o); else draw(self.cv, self.t, self.o); } catch (e) { } }
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    };
    Player.prototype.stop = function () { this.running = false; };
    return { draw: draw, drawTitles: drawTitles, drawSaas: drawSaas, measure: measure, Player: Player };
})();
