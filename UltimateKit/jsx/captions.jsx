/*  Ultimate Kit - Captions (styles + entrances of shared/captions.js) on text layers.
    Everything stays on the text layer itself, native and editable:
      - the look: font / fill / stroke in the Character panel, then effects named "Cap ...": colour, gradient, glow
        controls first ("Cap Color 1", "Cap Color 2", "Cap Gradient", "Cap Angle", "Cap Accent", "Cap Glow",
        "Cap Glow Size", "Cap Glow Color"), then the effects that read them (Gradient Ramp, Glow / Drop Shadows ...)
      - the accent word / line: text animator "Cap Accent" (Range selector in words or lines: move Start / End to
        accent other words), rainbow: "Cap Rainbow" (Fill Hue along the letters)
      - the animation: text animators "UK In" / "UK Out" (+ "UK Bump") with keyframed, eased Range selectors, the
        same kind SaaS Text builds - so a SaaS Text preset can replace the animation and the look stays.
    Re-applying replaces the previous "Cap ..." effects / animators of the layer.                                */
UK.CAP = {};

UK.CAP._f = {};
UK.CAP.font = function (role) {
    if (UK.CAP._f[role]) return UK.CAP._f[role];
    var F = UK_CAP.FONTS[role] || UK_CAP.FONTS.sans, pick = F.ps[F.ps.length - 1], i;
    try {
        if (app.fonts && app.fonts.getFontsByPostScriptName) {
            for (i = 0; i < F.ps.length; i++) {
                var a = app.fonts.getFontsByPostScriptName(F.ps[i]);
                if (a && a.length) { pick = F.ps[i]; break; }
            }
        }
    } catch (e) { }
    UK.CAP._f[role] = pick;
    return pick;
};
UK.CAP.clean = function (L) {
    var i, E = L.property("ADBE Effect Parade"), A = UK.TX.animators(L);
    for (i = E.numProperties; i >= 1; i--) if (E.property(i).name.indexOf("Cap ") === 0) E.property(i).remove();
    for (i = A.numProperties; i >= 1; i--) if (A.property(i).name.indexOf("Cap ") === 0) A.property(i).remove();
};
/* a percent-like parameter, whatever range this After Effects gives it in scripting (0..1, 0..100 or 0..255) */
UK.CAP.pct = function (prop, v) {
    try {
        var m = prop.maxValue;
        if (m <= 1.5) v = v / 100; else if (m > 150) v = v * 2.55;
        UK.safeSet(prop, v);
    } catch (e) { }
};
UK.CAP.shadow = function (L, name, hex, opacity, dir, dist, soft) {
    var e = UK.fx(L, "ADBE Drop Shadow", name);
    e.property("ADBE Drop Shadow-0001").setValue(UK.rgba(hex));
    UK.CAP.pct(e.property("ADBE Drop Shadow-0002"), opacity);
    e.property("ADBE Drop Shadow-0003").setValue(dir);
    UK.safeSet(e.property("ADBE Drop Shadow-0004"), UK.round(dist, 1));
    UK.safeSet(e.property("ADBE Drop Shadow-0005"), UK.round(soft, 1));
    return e;
};

/* ------------------------------------------------------------------ the look
   a: { colors, glow %, font (false = keep the layer's), fx (false = plain white: the font and sizes stay, no colours,
        gradient, glow, shadow or outline), accW [[w0, w1], ...] the accent as word ranges (else the look's own rule) }
   Georgian text gets the Georgian font of the look's weight (UK_CAP.role); "all caps" is not asked of it.          */
UK.CAP.style = function (L, K, a) {
    UK.CAP.clean(L);
    var fx = a.fx !== false, col = UK_CAP.colors(K, a.colors), td = UK.textDoc(L), d = td.value, e, fs = UK.TX.fontSize(L), useFont = a.font !== false;
    var str0 = String(d.text), geo = UK_CAP.isGeo(str0), hollow = !!K.hollow && fx;
    if (useFont) { try { d.font = UK.CAP.font(UK_CAP.role(K.f, str0, K.caps)); d.fontSize = fs; } catch (e0) { } }
    try { d.applyFill = !hollow; if (!hollow) d.fillColor = UK.rgb(fx ? col.fill : "#FFFFFF"); } catch (e1) { }
    try {
        if (K.stroke && fx) {
            d.applyStroke = true;
            d.strokeColor = UK.rgb(hollow ? col.fill : K.stroke[0]);
            d.strokeWidth = Math.max(1, UK.round(K.stroke[1] * fs * (hollow ? 1 : 2), 1));
            d.strokeOverFill = false;
        } else d.applyStroke = false;
    } catch (e2) { }
    if (K.tr !== undefined) { try { d.tracking = K.tr; } catch (e3) { } }
    try { d.fontCapsOption = (K.caps && !geo) ? FontCapsOption.FONT_ALL_CAPS : FontCapsOption.FONT_NORMAL_CAPS; } catch (e4) { }
    td.setValue(d);
    var str = String(td.value.text), acc = a.accW ? null : UK_CAP.accent(str, K.acc), q;
    var ranges = a.accW ? a.accW : (acc ? [[acc.w0, acc.w1]] : []);
    /* the accent in its own font / size (per-character styling: After Effects 24.3 and later; older: colour only) */
    if (ranges.length && useFont && K.acc && (K.acc.f || K.acc.sc)) {
        try {
            var d2 = td.value, TK = UK_CAP.tokens(str);
            for (q = 0; q < ranges.length; q++) {
                var w0 = ranges[q][0], w1 = Math.min(ranges[q][1], TK.length);
                if (w1 <= w0) continue;
                var rg = d2.characterRange(TK[w0].s, TK[w1 - 1].e);
                if (K.acc.f) rg.font = UK.CAP.font(UK_CAP.role(K.acc.f, str, K.caps));
                if (K.acc.sc) rg.fontSize = Math.round(fs * K.acc.sc);
            }
            td.setValue(d2);
        } catch (e5) { }
    }
    if (!fx) return;                                    // effects off: plain white text
    var g = K.g || 0, amt = a.glow === undefined ? 100 : Number(a.glow);
    /* controls first: the effects below read them */
    if (g > 0) {
        UK.colorCtl(L, "Cap Color 1", col.c1);
        UK.colorCtl(L, "Cap Color 2", col.c2);
        UK.slider(L, "Cap Gradient", g);
        UK.fx(L, "ADBE Angle Control", "Cap Angle").property(1).setValue(K.ang || 0);
    }
    if (ranges.length) UK.colorCtl(L, "Cap Accent", col.acc);
    if (K.glow) {
        UK.slider(L, "Cap Glow", UK.round(K.glow[0] * amt / 100, 1));
        UK.slider(L, "Cap Glow Size", 100);
        if (K.glow[2]) UK.colorCtl(L, "Cap Glow Color", col.glow);
    }
    /* gradient: a ramp across the text box (where it stands at rest), blended with the text's own colours */
    if (g > 0) {
        var head = 'var t = (inPoint + outPoint) / 2, r = sourceRectAtTime(t, false), a = effect("Cap Angle")(1) * Math.PI / 180;\n' +
            "var cx = r.left + r.width / 2, cy = r.top + r.height / 2, hx = Math.sin(a) * r.width / 2, hy = Math.cos(a) * r.height / 2;\n";
        e = UK.fx(L, "ADBE Ramp", "Cap Gradient Ramp");
        e.property("ADBE Ramp-0002").setValue(UK.rgba(col.c1));
        e.property("ADBE Ramp-0004").setValue(UK.rgba(col.c2));
        e.property("ADBE Ramp-0001").expression = head + "var p = toComp([cx - hx, cy - hy]);\n[p[0], p[1]];";
        e.property("ADBE Ramp-0003").expression = head + "var p = toComp([cx + hx, cy + hy]);\n[p[0], p[1]];";
        e.property("ADBE Ramp-0002").expression = 'effect("Cap Color 1")(1)';
        e.property("ADBE Ramp-0004").expression = 'effect("Cap Color 2")(1)';
        e.property("ADBE Ramp-0007").expression = '100 - clamp(effect("Cap Gradient")(1), 0, 100)';
    }
    if (K.bevel) {
        try {
            e = UK.fx(L, "ADBE Bevel Alpha", "Cap Bevel");
            UK.safeSet(e.property("ADBE Bevel Alpha-0001"), UK.round(fs * 0.035, 1));
            e.property("ADBE Bevel Alpha-0002").setValue(-60);
            UK.CAP.pct(e.property("ADBE Bevel Alpha-0004"), 55);
        } catch (eB) { }
    }
    if (K.lines) {
        try {
            e = UK.fx(L, "ADBE Venetian Blinds", "Cap Scan Lines");
            UK.CAP.pct(e.property("ADBE Venetian Blinds-0001"), 42);
            e.property("ADBE Venetian Blinds-0002").setValue(90);
            UK.safeSet(e.property("ADBE Venetian Blinds-0003"), Math.max(2, Math.round(fs * 0.032)));
        } catch (eL) { }
    }
    if (K.depth) UK.CAP.shadow(L, "Cap Depth", K.depth[0], 100, 135, K.depth[1] * fs, 0);
    if (K.split) {
        UK.CAP.shadow(L, "Cap Split Red", "#FF2A4D", 85, 270, K.split * fs, 0);
        UK.CAP.shadow(L, "Cap Split Cyan", "#22E5FF", 85, 90, K.split * fs, 0);
    }
    if (K.glow) {
        var size = (K.glow[1] || 1) * fs, AMT = ' * effect("Cap Glow")(1) / 100', SZ = 'value * effect("Cap Glow Size")(1) / 100', n;
        if (K.glow[2]) {                        // a glow of its own colour: two soft shadows right behind the text
            var hs = [["Cap Glow Tight", 70, 0.16], ["Cap Glow Wide", 55, 0.7]];
            for (n = 0; n < hs.length; n++) {
                e = UK.CAP.shadow(L, hs[n][0], col.glow, hs[n][1], 0, 0, size * hs[n][2]);
                e.property("ADBE Drop Shadow-0001").expression = 'effect("Cap Glow Color")(1)';
                e.property("ADBE Drop Shadow-0002").expression = "value" + AMT;
                e.property("ADBE Drop Shadow-0005").expression = SZ;
            }
        } else {                                // the text's own colours glow
            var gs = [["Cap Glow Tight", 0.8, 0.12], ["Cap Glow Wide", 0.6, 0.55]];
            for (n = 0; n < gs.length; n++) {
                e = UK.fx(L, "ADBE Glo2", gs[n][0]);
                UK.CAP.pct(e.property("ADBE Glo2-0002"), 15);
                try { e.property("ADBE Glo2-0005").setValue(1); } catch (eG) { }      // Composite Original: On Top (the letters keep their colours, the light is round them)
                UK.safeSet(e.property("ADBE Glo2-0003"), UK.round(size * gs[n][2], 1));
                UK.safeSet(e.property("ADBE Glo2-0004"), gs[n][1]);
                e.property("ADBE Glo2-0004").expression = "value" + AMT;
                e.property("ADBE Glo2-0003").expression = SZ;
            }
        }
    }
    /* a soft shadow under the text (the reference reels' look) */
    if (K.sh) UK.CAP.shadow(L, "Cap Shadow", "#000000", K.sh[0], 160, K.sh[1] * fs, K.sh[2] * fs);
    /* accent words chosen by hand (spoken titles): one Range selector per run of words, in index units */
    if (!acc && ranges.length) {
        UK.TX.animator(L, "Cap Accent", { fill: col.acc }, { based: 3, shape: 1, start: 0, end: 100, smooth: 0 });
        var SELS = function () { return UK.TX.animators(L).property("Cap Accent").property("ADBE Text Selectors"); };
        for (q = 0; q < ranges.length; q++) {
            if (q > 0) SELS().addProperty("ADBE Text Selector");
            try {
                var adv = SELS().property(q + 1).property("ADBE Text Range Advanced");
                adv.property("ADBE Text Range Type2").setValue(3);
                adv.property("ADBE Text Range Shape").setValue(1);
                adv.property("ADBE Text Selector Smoothness").setValue(0);
                adv.property("ADBE Text Range Units").setValue(2);
                SELS().property(q + 1).property("ADBE Text Index Start").setValue(ranges[q][0]);
                SELS().property(q + 1).property("ADBE Text Index End").setValue(ranges[q][1]);
            } catch (eR) { }
        }
        UK.TX.animators(L).property("Cap Accent").property("ADBE Text Animator Properties").property("ADBE Text Fill Color").expression = 'effect("Cap Accent")(1)';
    }
    /* the accent: its colour on a word / line range (index units, so it stays on that word when the text changes) */
    if (acc) {
        var byLine = acc.by === "l", i0 = byLine ? acc.l0 : acc.w0, i1 = byLine ? acc.l1 : acc.w1, tot = byLine ? acc.lines : acc.n;
        var an = UK.TX.animator(L, "Cap Accent", { fill: col.acc }, { based: byLine ? 4 : 3, shape: 1, start: i0 / tot * 100, end: i1 / tot * 100, smooth: 0 });
        var units = null;
        try {
            units = an.range().property("ADBE Text Range Advanced").property("ADBE Text Range Units");
            units.setValue(2);
            an.range().property("ADBE Text Index Start").setValue(i0);
            an.range().property("ADBE Text Index End").setValue(i1);
        } catch (eI) { try { if (units) units.setValue(1); } catch (eI2) { } }
        an.group().property("ADBE Text Animator Properties").property("ADBE Text Fill Color").expression = 'effect("Cap Accent")(1)';
    }
    /* rainbow: the hue turns along the letters; "spin" also turns it in time (two looping keys) */
    if (K.hue) {
        try {
            var HA = UK.TX.animators(L), hn = HA.addProperty("ADBE Text Animator");
            hn.name = "Cap Rainbow";
            var H = function () { return UK.TX.animators(L).property("Cap Rainbow"); };
            H().property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Hue");
            H().property("ADBE Text Animator Properties").property("ADBE Text Fill Hue").setValue(300);
            H().property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
            H().property("ADBE Text Selectors").property(1).property("ADBE Text Expressible Amount").expression =
                "var a = (textTotal > 1) ? (textIndex - 1) / (textTotal - 1) * 100 : 0;\n[a, a, a];";
            if (K.spin) {
                var sn = UK.TX.animators(L).addProperty("ADBE Text Animator");
                sn.name = "Cap Color Spin";
                var S = function () { return UK.TX.animators(L).property("Cap Color Spin"); };
                S().property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Hue");
                var hp = S().property("ADBE Text Animator Properties").property("ADBE Text Fill Hue");
                UK.anim(hp, [[L.inPoint, 0], [L.inPoint + K.spin, 360]], ["linear"], { expr: 'loopOut("cycle")' });
            }
        } catch (eH) { }
    }
};

/* ------------------------------------------------------------- the animation */
UK.CAP.props = function (p, fs, flip) {
    var o = UK.TX.em(p, fs);
    if (flip && o.pos) o.pos = [-o.pos[0], -o.pos[1]];
    return o;
};
UK.CAP.MID = UK.TX.SEL + "var p = 1 - s / 100, w = 0.5, d = Math.abs(textIndex - (textTotal + 1) / 2) / Math.max(0.5, textTotal / 2);\n" +
    "var a = clamp((d - (p * (1 + w) - w)) / w, 0, 1);\na = a * a * (3 - 2 * a) * 100;\n[a, a, a];";
UK.CAP.dir = function (L, x, A, dir, t0, dur) {
    var nm = dir === "in" ? "UK In" : "UK Out", props = UK.CAP.props(A.p, x.fs, dir === "out");
    if (A.kind === "all" || A.kind === "mid") {
        /* the whole text at once: the Range selector's Amount is keyed ("mid": an expression selector spreads it
           from the middle letters outwards) */
        var an = UK.TX.animator(L, nm, props, { based: 1, shape: 1, start: 0, end: 100 });
        var amt = an.range().property("ADBE Text Range Advanced").property("ADBE Text Selector Max Amount");
        if (dir === "in") UK.anim(amt, [[t0, 100], [t0 + dur, 0]], [A.curve || "outSoft"]);
        else UK.anim(amt, [[t0, 0], [t0 + dur, 100]], ["inSoft"]);
        if (A.kind === "mid") UK.TX.exprSel(an, 1, UK.CAP.MID);
        return;
    }
    var lin = A.curve === "linear", o = { based: A.based, W: A.W, seed: 7 };
    if (A.random) o.random = true;
    if (A.curve) o.curve = A.curve;
    if (lin) o.curveOut = "linear";
    UK.TX.cascade(L, dir, props, o, t0, dur);
    if (A.bump && dir === "in") {
        var b = { based: A.based, W: A.bump.W, Win: A.W, lag: A.bump.lag };
        if (A.curve) b.curve = A.curve;
        UK.TX.bump(L, "UK Bump", UK.TX.em(A.bump.p, x.fs), b, t0, dur);
    }
};
/* an exit of UK_CAP.exitOf: the animation's own (its entrance backwards) or one of UK_CAP.EXITS (p = where it goes) */
UK.CAP.dirOut = function (L, x, A, E, t0, dur) {
    if (!E || E.own) { UK.CAP.dir(L, x, A, "out", t0, dur); return; }
    if (E.cut || dur <= 0) return;
    if (E.group && !A.group) UK.TX.setGroup(L, E.group);
    var props = UK.TX.em(E.p, x.fs);
    if (E.kind === "all") {
        var an = UK.TX.animator(L, "UK Out", props, { based: 1, shape: 1, start: 0, end: 100 });
        UK.anim(an.range().property("ADBE Text Range Advanced").property("ADBE Text Selector Max Amount"), [[t0, 0], [t0 + dur, 100]], [E.curve || "inSoft"]);
        return;
    }
    UK.TX.cascade(L, "out", props, { based: E.based || 3, W: E.W || 50, curveOut: E.curve || "inSoft" }, t0, dur);
};
UK.CAP.animate = function (L, x, A, E) {
    if (A.group) UK.TX.setGroup(L, A.group);
    if (x.doIn) UK.CAP.dir(L, x, A, "in", x.tIn, x.dIn);
    if (x.doOut) UK.CAP.dirOut(L, x, A, E, x.tOut, x.dOut);
};

/* ------------------------------------------------- spoken titles: each unit arrives when it is said
   keys of a 1D property: [{ t, v, ei, eo }] (in / out influence, speed 0, or "lin")                                */
UK.CAP.keys = function (prop, ks) {
    var i, B = KeyframeInterpolationType.BEZIER, LIN = KeyframeInterpolationType.LINEAR;
    for (i = 0; i < ks.length; i++) prop.setValueAtTime(ks[i].t, ks[i].v);
    for (i = 0; i < ks.length; i++) {
        var k = prop.nearestKeyIndex(ks[i].t), ei = ks[i].ei, eo = ks[i].eo;
        try { prop.setTemporalEaseAtKey(k, [new KeyframeEase(0, ei === "lin" ? 33.34 : UK.clamp(ei, 0.1, 100))], [new KeyframeEase(0, eo === "lin" ? 33.34 : UK.clamp(eo, 0.1, 100))]); } catch (e1) { }
        try { prop.setInterpolationTypeAtKey(k, ei === "lin" ? LIN : B, eo === "lin" ? LIN : B); } catch (e2) { }
    }
};
/* the keys of UK_CAP.reveal's transitions, all moved later by dt */
UK.CAP.trKeys = function (R, dt) {
    var ks = [], i;
    for (i = 0; i < R.tr.length; i++) {
        var q = R.tr[i], lin = q.e === "lin", last = ks.length ? ks[ks.length - 1] : null, t0 = q.t0 + dt;
        if (last && Math.abs(last.t - t0) < 1e-4) last.eo = lin ? "lin" : q.e[0];
        else ks.push({ t: t0, v: q.v0, ei: 33.34, eo: lin ? "lin" : q.e[0] });
        ks.push({ t: q.t1 + dt, v: q.v1, ei: lin ? "lin" : q.e[1], eo: 33.34 });
    }
    return ks;
};
/* "UK In": a Range selector in index units (letters / words / lines) whose Start is keyed unit by unit, so each one
   arrives when it is said (drag the keys to retime); "UK Bump": the overshoot following it; x: { fs, mul } */
UK.CAP.sync = function (L, x, A, R) {
    if (!R || !R.tr.length) return;
    if (R.unit === "all") { if (A.group) UK.TX.setGroup(L, A.group); UK.CAP.dir(L, x, A, "in", R.tr[0].t0, R.tr[0].t1 - R.tr[0].t0); return; }
    var based = R.unit === "char" ? 2 : (R.unit === "line" ? 4 : 3);
    if (A.group) UK.TX.setGroup(L, A.group);
    var an = UK.TX.animator(L, "UK In", UK.CAP.props(A.p, x.fs, false), { based: based, shape: 1, smooth: 100 });
    an.range().property("ADBE Text Range Advanced").property("ADBE Text Range Units").setValue(2);
    an.range().property("ADBE Text Index End").setValue(R.n);
    UK.CAP.keys(an.range().property("ADBE Text Index Start"), UK.CAP.trKeys(R, 0));
    if (A.bump) {
        var B = UK_CAP.bumpLag(A, x.mul);
        var bn = UK.TX.animator(L, "UK Bump", UK.TX.em(A.bump.p, x.fs), { based: based, shape: 1, smooth: 100 });
        bn.range().property("ADBE Text Range Advanced").property("ADBE Text Range Units").setValue(2);
        UK.CAP.keys(bn.range().property("ADBE Text Index End"), UK.CAP.trKeys(R, B.lag));
        UK.CAP.keys(bn.range().property("ADBE Text Index Start"), UK.CAP.trKeys(R, B.lag + B.bd));
    }
};

/* ---------------------------------------------------------------------- entry
   a: { id look, anim (else the look's own), exit (UK_CAP.EXITS id, "" = the look's own), what "both" | "style" | "anim",
        mode "in" | "out" | "both", inDur, outDur, hold, text (new layer), font (false = keep the layer's font), glow %,
        fx (false = plain white text), colors { fill, c1, c2, acc, glow } }
   On the selected text layers; none selected = a new text layer with the look's sample text at the playhead.     */
UK.api.caption = function (a) {
    var comp = a._comp || UK.comp(true);
    UK._fd = comp.frameDuration;
    var K = UK_CAP.find(UK_CAP.LOOKS, a.id);
    if (!K) throw new Error("Unknown caption style " + a.id);
    var A = UK_CAP.anim(a.anim || K.a), E = UK_CAP.exitOf(A, a.exit || K.x || ""), what = a.what || "both", mode = a.mode || "in";
    var dIn = UK.clamp(Number(a.inDur) || 0.8, 0.1, 10), dOut = UK.clamp(Number(a.outDur) || 0.6, 0.1, 10), hold = UK.clamp(Number(a.hold) || 2, 0, 60);
    var cti = UK.timeCTI(comp);
    return UK.atomic(comp, function () {
        var targets = UK.selectedTextLayers(comp), isNew = false, done = [], i;
        if (!targets.length) {
            var str = String(a.text || K.t).replace(/\r\n|\n/g, "\r"), parts = str.split("\r"), longest = 1;
            for (i = 0; i < parts.length; i++) longest = Math.max(longest, parts[i].length);
            var size = Math.round(Math.min(comp.height * (parts.length > 1 ? 0.11 : 0.15), comp.width * 0.8 / (longest * 0.6)));
            var L0 = UK.addText(comp, str, { name: str.replace(/\r/g, " ").substr(0, 40), size: size, font: UK.CAP.font(UK_CAP.role(K.f, str, K.caps)) });
            L0.startTime = 0;
            L0.inPoint = cti;
            if (mode !== "in") L0.outPoint = Math.min(comp.duration, cti + (mode === "both" ? dIn : 0) + hold + dOut);
            targets = [L0]; isNew = true; what = "both";
        }
        for (i = 0; i < targets.length; i++) {
            var L = targets[i], tRest = (L.inPoint + L.outPoint) / 2, par0 = L.parent, c0 = null, x = null;
            if (!isNew) { try { var r0 = L.sourceRectAtTime(tRest, false); if (r0.width > 0) c0 = UK.toParent(L, [r0.left + r0.width / 2, r0.top + r0.height / 2], tRest); } catch (e0) { } }
            if (what !== "anim") UK.CAP.style(L, K, a);
            if (isNew) UK.centerText(L, comp);                       // (before the animation: the box at rest)
            if (what !== "style") x = UK.TX.applyOne({ id: "cap" }, function (LL, xx) { UK.CAP.animate(LL, xx, A, E); }, comp, L, cti, isNew, dIn, dOut, hold, "#FFFFFF", mode);
            /* a look changes the font, so the box: the text stays centred where it was */
            if (c0 && L.parent === par0) {
                try {
                    var tm = tRest;
                    if (x) {
                        tm = x.doIn ? x.tIn + x.dIn + 0.4 : x.tIn;
                        if (x.doIn && x.doOut) tm = Math.max(x.tIn + x.dIn + 0.02, (x.tIn + x.dIn + x.tOut) / 2);
                        tm = Math.min(tm, L.outPoint - 0.02);
                        if (x.doOut) tm = Math.min(tm, Math.max(x.tIn, x.tOut - 0.02));
                    }
                    var r1 = L.sourceRectAtTime(tm, false);
                    if (r1.width > 0) {
                        var c1 = UK.toParent(L, [r1.left + r1.width / 2, r1.top + r1.height / 2], tm);
                        if (Math.abs(c1[0] - c0[0]) > 0.5 || Math.abs(c1[1] - c0[1]) > 0.5) UK.shiftPos(L, [c0[0] - c1[0], c0[1] - c1[1]]);
                    }
                } catch (eP) { }
            }
            done.push(L.name);
        }
        UK.selectOnly(comp, targets);
        return { layers: done, look: K.name, anim: A.name };
    });
};

/* ======================================================= texts placed where they are said
   The panel (js/captext.js) finds each sentence of the Text fields in the transcript and sends:
   a: { titles: [{ t0, t1, tOut, lines: [{ runs: [{ look, words: [{ t (URI-encoded), ts, te, acc }] }] }] }] in the
        voice file's seconds, looks: { id: { colors, fx, anim, exit, glow } }, size (% of the comp's shorter side),
        posY (%, 0 = auto), just ("auto" = each style's own | "left" | "center" | "right"), margin (%), mul (word
        timing x), lead (s before each word), path (URI-encoded voice file: its layer gives the offset), src (fallback) }
   Built like Auto Captions: a null "Text Captions" (move it to move them all; the parent of every text) and the texts
   as ordinary text layers: a title in one style = ONE text layer (its lines in it), a title that mixes styles = one
   layer per piece of a line in one style, set side by side. Each layer: the style's look ("Cap ..." effects / accent),
   "UK In" (a Range selector in index units whose Start is keyed unit by unit: each letter / word / line arrives when
   it is said - drag the keys to retime), "UK Bump" (an overshoot, styles that have one), "UK Out" (the exit, ending
   when the title goes), layer markers where each word is said. Applying again replaces them (comment UK.CT.TAG).   */
UK.CT = {};
UK.CT.TAG = "UK CapText";
UK.CT._sp = {};
/* the width of a space in a font at a size (a probe text layer, measured once) */
UK.CT.space = function (comp, font, fs) {
    var key = font + "|" + fs;
    if (UK.CT._sp[key] !== undefined) return UK.CT._sp[key];
    var P = comp.layers.addText("x x"), w = fs * 0.28;
    try {
        var td = UK.textDoc(P), d = td.value;
        d.font = font; d.fontSize = fs; d.tracking = 0; d.justification = ParagraphJustification.LEFT_JUSTIFY; td.setValue(d);
        var a = P.sourceRectAtTime(0, false).width;
        d = td.value; d.text = "xx"; td.setValue(d);
        var b = P.sourceRectAtTime(0, false).width;
        if (a > b) w = a - b;
    } catch (e) { }
    P.remove();
    UK.CT._sp[key] = w;
    return w;
};
/* one text layer of a title: words [{ t, ts, te, acc, line }] in one style -> { L, K, A, E, words, str, acc } */
UK.CT.layer = function (comp, words, look, a, fs, just) {
    var saas = UK_CAP.isSaas(look), lk = (a.looks && a.looks[look]) || {}, i, str = "";
    var K = saas ? { f: "sans", acc: null, just: "center" } : UK_CAP.look(look), A = saas ? null : UK_CAP.anim(lk.anim || K.a), E = saas ? null : UK_CAP.exitOf(A, lk.exit || K.x || "");
    for (i = 0; i < words.length; i++) { if (i > 0) str += words[i].line !== words[i - 1].line ? "\r" : " "; str += words[i].t; }
    var L = comp.layers.addText(str), td = UK.textDoc(L), d = td.value;
    try { d.resetCharStyle(); d.resetParagraphStyle(); } catch (e0) { }
    d.font = UK.CAP.font(UK_CAP.role(K.f, str, K.caps)); d.fontSize = fs;
    d.applyFill = true; d.fillColor = [1, 1, 1]; d.applyStroke = false;
    if (just === "left") d.justification = ParagraphJustification.LEFT_JUSTIFY;
    else if (just === "right") d.justification = ParagraphJustification.RIGHT_JUSTIFY;
    else d.justification = ParagraphJustification.CENTER_JUSTIFY;
    td.setValue(d);
    L.comment = UK.CT.TAG;
    /* a SaaS Text animation: a plain white text in the bold font, or a caption style's look under it (its "Look" in
       Captions: font, colours, gradient, glow, shadow; its accent colour becomes the animation's accent); the preset
       comes with its timing (UK.CT.animate) */
    if (saas) {
        var LK = lk.look && lk.fx !== false ? UK_CAP.find(UK_CAP.LOOKS, lk.look) : null;
        if (LK) {
            UK.CAP.style(L, LK, { colors: lk.lookColors, fx: true, font: true, accW: [], glow: lk.glow === undefined ? 100 : lk.glow });
            K = { f: LK.f, caps: LK.caps, acc: null, just: "center" };
        }
        return { L: L, K: K, saas: UK_CAP.saasId(look), lk: lk, look: LK, words: words, str: str, acc: [] };
    }
    var acc = [], q = -1;
    for (i = 0; i < words.length; i++) {
        if (!words[i].acc) continue;
        if (q >= 0 && acc[q][1] === i) acc[q][1] = i + 1;
        else { acc.push([i, i + 1]); q = acc.length - 1; }
    }
    UK.CAP.style(L, K, { colors: lk.colors, fx: lk.fx, font: true, accW: acc, glow: lk.glow === undefined ? 100 : lk.glow });
    return { L: L, K: K, A: A, E: E, words: words, str: str, acc: acc };
};
/* its animation: each unit arrives when said ("UK In" / "UK Bump"), then the exit ends at tOut; markers per word */
UK.CT.animate = function (P, a, fs, fd, tOut) {
    var ws = [], i, mul = Number(a.mul) || 1, lead = a.lead === undefined ? 0.03 : Number(a.lead);
    if (P.saas) {
        /* a SaaS Text preset (jsx/text.jsx), the way SaaS Text applies it (no precomp, no null): it starts when the
           piece's first word is said, comes in over the time its words are said, holds, and leaves at tOut. The layer
           is not "new" to it, so it keeps the place given to it here. Its helper layers stay next to it. */
        var comp = P.L.containingComp, preset = UK.TX.P[P.saas], tIn = UK.snap(comp, Math.max(0, P.words[0].ts - lead));
        if (tIn > P.L.inPoint && tIn < tOut - 2 * fd) { var keepOut = P.L.outPoint; P.L.inPoint = tIn; P.L.outPoint = keepOut; }   // (setting the in point moves a text layer)
        var tm = UK_CAP.saasTiming(P.words[0].ts, P.words[P.words.length - 1].ts, P.L.inPoint, P.L.outPoint, mul);
        var accS = P.look && P.look.acc ? UK_CAP.colors(P.look, P.lk.lookColors).acc : (P.lk.acc || UK_CAT.saasPal[0][0]);
        if (preset) UK.TX.applyOne({ id: P.saas, accent: accS, noAccent: P.lk.fx === false, drop: true }, preset, comp, P.L, P.L.inPoint, false, tm.dIn, tm.dOut, tm.hold, accS, "both");
        var MKs = P.L.property("ADBE Marker");
        for (i = 0; i < P.words.length; i++) { try { MKs.setValueAtTime(P.words[i].ts + i * 0.0001, new MarkerValue(P.words[i].t)); } catch (eS) { } }
        return null;
    }
    for (i = 0; i < P.words.length; i++) ws.push({ ts: P.words[i].ts, te: P.words[i].te, n: P.words[i].t.replace(/\s/g, "").length, line: P.words[i].line });
    var R = UK_CAP.reveal(P.A, ws, { fd: fd, lead: lead, mul: mul }), x = { fs: fs, mul: mul };
    UK.CAP.sync(P.L, x, P.A, R);
    var lastIn = R.tr.length ? R.tr[R.tr.length - 1].t1 : P.L.inPoint, dOut = (P.E.d || 0.3) * mul;
    var t0 = UK.snap(P.L.containingComp, Math.max(lastIn, tOut - dOut));
    if (!P.E.cut && tOut - t0 >= fd) UK.CAP.dirOut(P.L, x, P.A, P.E, t0, tOut - t0);
    var MK = P.L.property("ADBE Marker");
    for (i = 0; i < P.words.length; i++) { try { MK.setValueAtTime(P.words[i].ts + i * 0.0001, new MarkerValue(P.words[i].t)); } catch (eM) { } }
    return R;
};
/* the helper layers a SaaS Text preset made for a text layer (echoes, sparkles ...: comment "UK helper: <its name>") */
UK.CT.helpers = function (comp, L) {
    var out = [], tag = "UK helper: " + L.name, i;
    for (i = 1; i <= comp.numLayers; i++) if (comp.layer(i).comment === tag && comp.layer(i) !== L) out.push(comp.layer(i));
    return out;
};
/* one title -> its text layers, placed (comp space) and animated */
UK.CT.title = function (comp, T, a, fs, fd, W, H) {
    var i, j, k, single = true, look0 = T.lines[0].runs[0].look, out = [];
    for (i = 0; i < T.lines.length; i++) for (j = 0; j < T.lines[i].runs.length; j++) if (T.lines[i].runs[j].look !== look0) single = false;
    var just = (a.just && a.just !== "auto") ? a.just : (UK_CAP.isSaas(look0) ? "center" : (UK_CAP.look(look0).just || "center"));
    var margin = W * (a.margin === undefined ? 8 : Number(a.margin)) / 100, cy = H * Number(a.posY) / 100;
    var tIn = T.fIn * fd, tOut = T.fOut * fd;                       // whole frames (UK.api.capTexts: no overlap)
    var word = function (w, line) { return { t: decodeURIComponent(w.t), ts: w.ts, te: w.te, acc: w.acc ? 1 : 0, line: line }; };
    var setTime = function (L) { L.startTime = 0; L.inPoint = tIn; L.outPoint = Math.min(comp.duration, tOut); };
    if (single) {
        var ws = [];
        for (i = 0; i < T.lines.length; i++) for (j = 0; j < T.lines[i].runs.length; j++) for (k = 0; k < T.lines[i].runs[j].words.length; k++) ws.push(word(T.lines[i].runs[j].words[k], i));
        var P = UK.CT.layer(comp, ws, look0, a, fs, just);
        setTime(P.L);
        var r = P.L.sourceRectAtTime(tIn, false);
        UK.anchor(P.L).setValue([r.left + r.width / 2, r.top + r.height / 2]);
        UK.pos(P.L).setValue([just === "left" ? margin + r.width / 2 : (just === "right" ? W - margin - r.width / 2 : W / 2), cy]);
        UK.CT.animate(P, a, fs, fd, tOut);
        return [P.L].concat(UK.CT.helpers(comp, P.L));
    }
    /* styles mixed: one left-aligned layer per piece of a line, side by side; lines 1.2 x their largest size apart */
    var rows = [], all = [], base = 0, top = null, bottom = null;
    for (i = 0; i < T.lines.length; i++) {
        var row = { parts: [], big: fs };
        for (j = 0; j < T.lines[i].runs.length; j++) {
            var run = T.lines[i].runs[j], rws = [];
            for (k = 0; k < run.words.length; k++) rws.push(word(run.words[k], 0));
            var Q = UK.CT.layer(comp, rws, run.look, a, fs, "left");
            setTime(Q.L);
            var rr = Q.L.sourceRectAtTime(tIn, false);
            Q.adv = rr.left + rr.width;
            Q.sp = UK.CT.space(comp, UK.CAP.font(UK_CAP.role(Q.K.f, Q.str, Q.K.caps)), fs);
            if (Q.acc.length && Q.K.acc && Q.K.acc.sc) row.big = Math.max(row.big, fs * Q.K.acc.sc);
            row.parts.push(Q); all.push(Q);
        }
        rows.push(row);
    }
    for (i = 0; i < rows.length; i++) {
        var R = rows[i], w = 0, xx;
        for (j = 0; j < R.parts.length; j++) w += (j ? R.parts[j - 1].sp : 0) + R.parts[j].adv;
        if (i) base += 1.2 * R.big;
        xx = just === "left" ? margin : (just === "right" ? W - margin - w : (W - w) / 2);
        for (j = 0; j < R.parts.length; j++) {
            if (j) xx += R.parts[j - 1].sp;
            UK.pos(R.parts[j].L).setValue([xx, base]);
            xx += R.parts[j].adv;
        }
    }
    for (i = 0; i < all.length; i++) {
        var b = UK.compBounds(all[i].L, tIn);
        top = top === null ? b.top : Math.min(top, b.top);
        bottom = bottom === null ? b.top + b.height : Math.max(bottom, b.top + b.height);
    }
    var dy = cy - (top + bottom) / 2;
    for (i = 0; i < all.length; i++) {
        var p = UK.pos(all[i].L).value;
        UK.pos(all[i].L).setValue([p[0], p[1] + dy]);
        UK.CT.animate(all[i], a, fs, fd, tOut);
        out.push(all[i].L);
        out = out.concat(UK.CT.helpers(comp, all[i].L));
    }
    return out;
};
UK.api.capTexts = function (a) {
    var comp = a._comp || UK.comp(true), i, k;
    UK._fd = comp.frameDuration;
    var fd = comp.frameDuration, W = comp.width, H = comp.height;
    var src = a.src || { start: 0, stretch: 100, inPoint: 0, outPoint: comp.duration };
    if (a.path && !a._comp) { var AL = UK.AC.audio(comp, decodeURIComponent(a.path)); if (AL && UK.AC.file(AL)) src = { start: AL.startTime, stretch: AL.stretch, inPoint: AL.inPoint, outPoint: AL.outPoint }; }
    var TM = function (t) { return src.start + t * (src.stretch || 100) / 100; };
    var titles = [];
    for (i = 0; i < (a.titles || []).length; i++) {
        var T = a.titles[i], t0 = TM(T.t0), tOut = Math.min(comp.duration, TM(T.tOut)), lines = [], li, ri, wi;
        if (tOut <= Math.max(0, src.inPoint) || t0 >= Math.min(comp.duration, src.outPoint) || tOut - t0 < fd) continue;
        for (li = 0; li < T.lines.length; li++) {
            var runs = [];
            for (ri = 0; ri < T.lines[li].runs.length; ri++) {
                var ru = T.lines[li].runs[ri], ws = [];
                for (wi = 0; wi < ru.words.length; wi++) ws.push({ t: ru.words[wi].t, ts: TM(ru.words[wi].ts), te: TM(ru.words[wi].te), acc: ru.words[wi].acc });
                runs.push({ look: ru.look, words: ws });
            }
            lines.push({ runs: runs });
        }
        titles.push({ t0: t0, tOut: tOut, lines: lines });
    }
    if (!titles.length) throw new Error("None of the texts falls inside the voice layer.");
    if (!(Number(a.posY) > 0)) a.posY = H > W * 1.05 ? 62 : 76;
    /* strict timing, in whole frames: a text (and each letter / word / line of it) comes in no more than 1-2 frames
       before it is said (the frame the word starts in, rounded, and one before it), and the one before it has gone by
       then - its out point is at most this one's in point, so two texts are never on screen together */
    a.lead = fd;
    titles.sort(function (x, y) { return x.t0 - y.t0; });
    for (i = 0; i < titles.length; i++) { titles[i].fIn = Math.max(0, Math.round((titles[i].t0 - fd) / fd)); titles[i].fOut = Math.round(titles[i].tOut / fd); }
    for (i = 0; i < titles.length; i++) {
        var Tq = titles[i], Nx = titles[i + 1];
        if (Nx && Tq.fOut > Nx.fIn) Tq.fOut = Nx.fIn;
        if (Tq.fOut < Tq.fIn + 2) Tq.fOut = Tq.fIn + 2;
        if (Nx && Nx.fIn < Tq.fOut) Nx.fIn = Tq.fOut;                // (said almost at once: the next one waits its turn)
    }
    return UK.atomic(comp, function () {
        /* the previous ones go, with the null's own solid when nothing else uses it */
        var olds = [], mine = function (Ly) { return Ly.comment === UK.CT.TAG || (Ly.parent && Ly.parent.comment === UK.CT.TAG); };
        for (i = comp.numLayers; i >= 1; i--) if (mine(comp.layer(i))) {          // the texts, their helpers, the null
            try { if (comp.layer(i).nullLayer && comp.layer(i).source) olds.push(comp.layer(i).source); } catch (eN) { }
            comp.layer(i).locked = false; comp.layer(i).remove();
        }
        for (i = 0; i < olds.length; i++) { try { if (olds[i].usedIn.length === 0) olds[i].remove(); } catch (eR) { } }
        UK.CT._sp = {};
        var fs = Math.max(6, Math.round(Math.min(W, H) * (Number(a.size) || 7) / 100)), made = [];
        var nN = UK.uniqueLayerName(comp, "Text Captions");
        for (i = 0; i < titles.length; i++) { var Ls = UK.CT.title(comp, titles[i], a, fs, fd, W, H); for (k = 0; k < Ls.length; k++) made.push(Ls[k]); }
        var N = comp.layers.addNull(comp.duration);
        N.name = nN; N.comment = UK.CT.TAG; N.label = 2;
        UK.pos(N).setValue([W / 2, H * Number(a.posY) / 100]);         // (on the line the texts sit on: they scale round it)
        UK.AC.moveScale(N);                                             // "Position" + "Scale": all the texts at once
        for (k = 0; k < made.length; k++) if (!made[k].parent) made[k].parent = N;
        /* order: the null, then the titles in the order they are said */
        var prev = N;
        for (k = 0; k < made.length; k++) { made[k].moveAfter(prev); prev = made[k]; }
        UK.selectOnly(comp, [N]);
        return { titles: titles.length, layers: made.length, size: fs };
    });
};
