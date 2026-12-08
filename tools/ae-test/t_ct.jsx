// Captions texts placed where they are said (UK.api.capTexts) in an own comp WR_ct_<w>x<h>, with the arguments
// ct_gen.js wrote (out/ct_args.jsx). $.global.CT_STEP: "build" | "render" (CT_TIMES, CT_TAG) | "info" | "clean".
// Adds and removes only its own items. -> out/ct_log.txt, frames out/capref/ae_<tag>_<t>.png
(function () {
    var OUT = "D:/Projects/Codex/tools/ae-test/out/", log = [], q, i;
    var W = $.global.CT_W || 1080, H = $.global.CT_H || 1920, NM = "WR_ct_" + W + "x" + H;
    var find = function (n) { for (var k = 1; k <= app.project.numItems; k++) if (app.project.item(k) instanceof CompItem && app.project.item(k).name === n) return app.project.item(k); return null; };
    var errs = function (C) {
        var bad = [], n = 0;
        var walk = function (p, path) {
            for (var k = 1; k <= p.numProperties; k++) {
                var r = p.property(k);
                if (r.propertyType === PropertyType.PROPERTY) { try { if (r.canSetExpression && r.expression !== "") { n++; if (!r.expressionEnabled || r.expressionError !== "") bad.push(path + "/" + r.name + ": " + String(r.expressionError).substr(0, 160)); } } catch (e) { } }
                else walk(r, path + "/" + r.name);
            }
        };
        for (var j = 1; j <= C.numLayers; j++) walk(C.layer(j), C.layer(j).name);
        return { n: n, bad: bad };
    };
    try {
        var step = $.global.CT_STEP;
        log.push("project " + (app.project.file ? decodeURI(app.project.file.name) : "(unsaved)") + " | step " + step);
        if (step === "build") {
            var before = {}; for (q = 1; q <= app.project.numItems; q++) before[app.project.item(q).id] = true; $.global.CT_BEFORE = before;
            var C = find(NM) || app.project.items.addComp(NM, W, H, 1, 13, 30);
            $.evalFile(new File(OUT + "ct_args.jsx"));
            var a = $.global.CT_ARGS; a._comp = C;
            var t0 = new Date().getTime(), r = UK.api.capTexts(a);
            log.push("built " + r.titles + " titles, " + r.layers + " layers, font size " + r.size + " | " + (new Date().getTime() - t0) + " ms");
            var E = errs(C);
            log.push("expressions " + E.n + ", problems " + E.bad.length + (E.bad.length ? " | " + E.bad.join(" ; ") : ""));
        }
        /* strict timing: each title (its layers share an out point) comes in at most 2 frames before its first word (its
           first marker), and is gone before the next one comes in */
        if (step === "build" || step === "timing") {
            var C4 = find(NM), fd4 = C4.frameDuration, groups = {}, keys = [], bad2 = [], early = [], lateN = 0;
            for (i = 1; i <= C4.numLayers; i++) {
                var L4 = C4.layer(i);
                if (!(L4 instanceof TextLayer) || L4.comment !== UK.CT.TAG) continue;
                var k4 = String(Math.round(L4.outPoint / fd4)), mk = L4.property("ADBE Marker");
                if (!groups[k4]) { groups[k4] = { inP: 1e9, outP: L4.outPoint, t0: 1e9 }; keys.push(k4); }
                groups[k4].inP = Math.min(groups[k4].inP, L4.inPoint);
                if (mk.numKeys) groups[k4].t0 = Math.min(groups[k4].t0, mk.keyTime(1));
            }
            keys.sort(function (x, y) { return Number(x) - Number(y); });
            for (i = 0; i < keys.length; i++) {
                var G = groups[keys[i]], ef = (G.t0 - G.inP) / fd4;
                early.push(ef.toFixed(2));
                if (ef > 2 + 1e-3) bad2.push("title " + (i + 1) + " comes in " + ef.toFixed(2) + " frames early");
                if (ef < -1e-3) lateN++;
                if (i + 1 < keys.length && G.outP > groups[keys[i + 1]].inP + 1e-6) bad2.push("titles " + (i + 1) + "/" + (i + 2) + " overlap " + ((G.outP - groups[keys[i + 1]].inP) / fd4).toFixed(2) + " frames");
            }
            log.push("timing: " + keys.length + " titles, frames early " + early.join(" ") + (lateN ? ", " + lateN + " late" : "") + " | " + (bad2.length ? bad2.join(" ; ") : "strict: ok"));
        }
        if (step === "info" || step === "build") {
            var C1 = find(NM);
            for (i = 1; i <= C1.numLayers; i++) {
                var L = C1.layer(i), s = i + " " + L.name + " [" + L.inPoint.toFixed(2) + "-" + L.outPoint.toFixed(2) + "]";
                if (L instanceof TextLayer) {
                    var td = L.property("ADBE Text Properties").property("ADBE Text Document").value, A = L.property("ADBE Text Properties").property("ADBE Text Animators"), an = [];
                    for (q = 1; q <= A.numProperties; q++) {
                        var nmA = A.property(q).name, sel = A.property(q).property("ADBE Text Selectors").property(1), k = "";
                        try { var st = sel.property("ADBE Text Index Start"); if (st.numKeys) k = " keys " + st.numKeys + " " + st.keyValue(1) + ".." + st.keyValue(st.numKeys) + " @" + st.keyTime(1).toFixed(2) + "-" + st.keyTime(st.numKeys).toFixed(2); } catch (e2) { }
                        try { var off = sel.property("ADBE Text Percent Offset"); if (off.numKeys) k += " offset keys " + off.numKeys + " @" + off.keyTime(1).toFixed(2); } catch (e3) { }
                        an.push(nmA + k);
                    }
                    var fx = L.property("ADBE Effect Parade"), fn = [];
                    for (q = 1; q <= fx.numProperties; q++) fn.push(fx.property(q).name);
                    var pos = L.property("ADBE Transform Group").property("ADBE Position").value;
                    s += " | font " + td.font + " " + td.fontSize + " | pos " + Math.round(pos[0]) + "," + Math.round(pos[1]) + " | animators " + an.join(", ") + " | fx " + fn.join(", ") + " | markers " + L.property("ADBE Marker").numKeys + (L.parent ? " | parent " + L.parent.name : "");
                } else s += (L.nullLayer ? " (null)" : "") + (L.parent ? " | parent " + L.parent.name : "");
                log.push(s);
            }
        }
        if (step === "classic") {
            var C3 = find(NM), cases = [{ id: "cp43", mode: "both", exit: "whipR" }, { id: "cp04", mode: "both", exit: "", fx: false, text: "\u10D2\u10D0\u10DB\u10D0\u10E0\u10EF\u10DD\u10D1\u10D0" }, { id: "cp44", mode: "in" }];
            for (i = 0; i < cases.length; i++) {
                for (q = 1; q <= C3.numLayers; q++) C3.layer(q).selected = false;
                var c = cases[i]; c._comp = C3; C3.time = 0.5 + i * 3;
                try {
                    var rr = UK.api.caption({ _comp: C3, id: c.id, mode: c.mode, exit: c.exit, fx: c.fx, text: c.text || "", inDur: 0.8, outDur: 0.5, hold: 1.5, what: "both", glow: 100, colors: {} });
                    var Lc = C3.selectedLayers[0], tdc = Lc.property("ADBE Text Properties").property("ADBE Text Document").value, fxc = Lc.property("ADBE Effect Parade"), fl = [];
                    for (q = 1; q <= fxc.numProperties; q++) fl.push(fxc.property(q).name);
                    var Ac = Lc.property("ADBE Text Properties").property("ADBE Text Animators"), al = [];
                    for (q = 1; q <= Ac.numProperties; q++) al.push(Ac.property(q).name);
                    log.push("classic " + c.id + ": " + rr.anim + " | " + Lc.name + " | font " + tdc.font + " | fill " + tdc.fillColor.join(",") + " | caps " + tdc.fontCapsOption + " | fx " + fl.join(", ") + " | animators " + al.join(", ") + " | " + Lc.inPoint.toFixed(2) + "-" + Lc.outPoint.toFixed(2));
                } catch (eC) { log.push("classic " + c.id + ": ERROR " + eC.message + " line " + eC.line); }
            }
            /* a SaaS Text animation with a caption style's look under it (Captions: a text animation's "Look") */
            try {
                for (q = 1; q <= C3.numLayers; q++) C3.layer(q).selected = false;
                C3.time = 9.5;
                var K4 = UK_CAP.look("cp04"), rt = UK.api.text({ _comp: C3, id: "tx01", mode: "both", inDur: 0.8, outDur: 0.5, hold: 1.5, text: "Motion Made Simple", accent: "#7C5CFF",
                    look: "cp04", lookOpts: { colors: UK_CAP.colors(K4, {}), fx: true, font: true, glow: 100 } });
                var Lt = C3.selectedLayers[0], tdt = Lt.property("ADBE Text Properties").property("ADBE Text Document").value, fxt = Lt.property("ADBE Effect Parade"), flt = [];
                for (q = 1; q <= fxt.numProperties; q++) flt.push(fxt.property(q).name);
                var At = Lt.property("ADBE Text Properties").property("ADBE Text Animators"), alt = [];
                for (q = 1; q <= At.numProperties; q++) alt.push(At.property(q).name);
                log.push("saas + look tx01/cp04: " + (rt.layers || []).join(",") + " | " + Lt.name + " | font " + tdt.font + " | fill " + tdt.fillColor.join(",") + " | fx " + flt.join(", ") + " | animators " + alt.join(", ") + " | " + Lt.inPoint.toFixed(2) + "-" + Lt.outPoint.toFixed(2));
            } catch (eT) { log.push("saas + look: ERROR " + eT.message + " line " + eT.line); }
            var E3 = errs(C3);
            log.push("expressions " + E3.n + ", problems " + E3.bad.length + (E3.bad.length ? " | " + E3.bad.join(" ; ") : ""));
        }
        if (step === "render") {
            var C2 = find(NM), T = $.global.CT_TIMES || [1];
            for (i = 0; i < T.length; i++) C2.saveFrameToPng(Math.round(T[i] / C2.frameDuration) * C2.frameDuration, new File(OUT + "capref/ae_" + ($.global.CT_TAG || "ct") + "_" + T[i].toFixed(2) + ".png"));
            log.push("render " + T.length + " frames");
        }
        if (step === "clean") {
            var bf = $.global.CT_BEFORE || {}, gone = [], pass;
            for (pass = 0; pass < 3; pass++) {
                for (q = app.project.numItems; q >= 1; q--) {
                    var it = app.project.item(q);
                    if (bf[it.id]) continue;
                    if (it instanceof CompItem && (/^WR_ct_/.test(it.name) || / \(UK\)$/.test(it.name))) { gone.push("comp " + it.name); it.remove(); continue; }
                    if (pass >= 2 && it instanceof FolderItem && it.numItems === 0 && it.name === "Text") { gone.push("folder " + it.name); it.remove(); continue; }
                    if (pass >= 1 && it instanceof FootageItem && it.usedIn.length === 0 && it.mainSource instanceof SolidSource) { gone.push("solid " + it.name); it.remove(); continue; }
                    if (pass >= 2 && it instanceof FolderItem && it.numItems === 0 && /^(Solids)$/.test(it.name)) { gone.push("folder " + it.name); it.remove(); }
                }
            }
            log.push("removed " + gone.length + ": " + gone.join(", ") + " | items now " + app.project.numItems);
        }
    } catch (e) { log.push("ERROR " + e.message + " line " + e.line); }
    var f = new File(OUT + "ct_log.txt"); f.encoding = "UTF-8"; f.open("a"); f.writeln(log.join("\n")); f.close();
})();
