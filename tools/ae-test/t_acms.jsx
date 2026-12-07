// Auto Captions: the null's new "Position" / "Scale" move and size every caption and its boxes together.
// Own comp WR_acms (1080 x 1920), made-up words. $.global.ACMS_STEP: build | check | clean. -> out/acms_log.txt,
// frames out/hlref/acms_<tag>.png. Adds and removes only its own items.
(function () {
    var OUT = "D:/Projects/Codex/tools/ae-test/out/", log = [], q, i;
    var find = function (n) { for (var k = 1; k <= app.project.numItems; k++) if (app.project.item(k) instanceof CompItem && app.project.item(k).name === n) return app.project.item(k); return null; };
    var bounds = function (L, t) {                      // the layer's content in comp pixels (through its parents)
        var r = L.sourceRectAtTime(t, false), cs = [[r.left, r.top], [r.left + r.width, r.top], [r.left, r.top + r.height], [r.left + r.width, r.top + r.height]], b = null;
        for (var k = 0; k < 4; k++) { var p = UK.toCompPt(L, cs[k], t); if (!b) b = [p[0], p[1], p[0], p[1]]; else { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); } }
        return b;
    };
    var fmt = function (b) { return "[" + Math.round(b[0]) + "," + Math.round(b[1]) + " - " + Math.round(b[2]) + "," + Math.round(b[3]) + " | " + Math.round(b[2] - b[0]) + "x" + Math.round(b[3] - b[1]) + "]"; };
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
        var step = $.global.ACMS_STEP, C = find("WR_acms");
        log.push("project " + (app.project.file ? decodeURI(app.project.file.name) : "(unsaved)") + " | step " + step);
        if (step === "build") {
            var before = {}; for (q = 1; q <= app.project.numItems; q++) before[app.project.item(q).id] = true; $.global.ACMS_BEFORE = before;
            C = C || app.project.items.addComp("WR_acms", 1080, 1920, 1, 6, 30);
            var blocks = [
                { t0: 0.5, t1: 2.5, text: encodeURIComponent("Move and scale everything together"), ws: [0.5, 0.8, 1.0, 1.3, 1.6] },
                { t0: 2.5, t1: 5.0, text: encodeURIComponent("One null holds every caption"), ws: [2.5, 2.9, 3.2, 3.6, 4.0] }
            ];
            var r = UK.api.autoCaption({ _comp: C, blocks: blocks, src: { start: 0, stretch: 100, inPoint: 0, outPoint: 6 }, box: true, wbox: true, hl: true, size: 6 });
            log.push("built " + r.captions + " captions, layers " + C.numLayers);
        }
        if (step === "check") {
            var N = null, T = null, BX = null, WB = null, t = 1.2;
            for (q = 1; q <= C.numLayers; q++) {
                var L = C.layer(q);
                if (L.nullLayer) N = L; else if (L.name.indexOf("Caption Box") === 0) BX = L; else if (L.name.indexOf("Word Box") === 0) WB = L;
                else if (L instanceof TextLayer && !L.guideLayer && L.inPoint <= t && L.outPoint > t) T = L;
            }
            var fx = N.property("ADBE Effect Parade"), names = [];
            for (q = 1; q <= Math.min(4, fx.numProperties); q++) names.push(fx.property(q).name);
            log.push("null " + N.name + " first controls: " + names.join(", "));
            var a1 = [bounds(T, t), bounds(BX, t), bounds(WB, t)];
            log.push("before  text " + fmt(a1[0]) + " box " + fmt(a1[1]) + " word box " + fmt(a1[2]));
            C.saveFrameToPng(Math.round(t / C.frameDuration) * C.frameDuration, new File(OUT + "hlref/acms_before.png"));
            fx.property("Scale").property(1).setValue(150);
            fx.property("Position").property(1).setValue([380, 1300]);
            var a2 = [bounds(T, t), bounds(BX, t), bounds(WB, t)];
            log.push("after   text " + fmt(a2[0]) + " box " + fmt(a2[1]) + " word box " + fmt(a2[2]));
            var w1 = a1[1][2] - a1[1][0], w2 = a2[1][2] - a2[1][0], tw1 = a1[0][2] - a1[0][0], tw2 = a2[0][2] - a2[0][0];
            var cx2 = (a2[1][0] + a2[1][2]) / 2, cy2 = (a2[1][1] + a2[1][3]) / 2, tx2 = (a2[0][0] + a2[0][2]) / 2, ty2 = (a2[0][1] + a2[0][3]) / 2;
            log.push("box width x" + (w2 / w1).toFixed(3) + ", text width x" + (tw2 / tw1).toFixed(3) + " | box centre " + Math.round(cx2) + "," + Math.round(cy2) + " text centre " + Math.round(tx2) + "," + Math.round(ty2) + " | word box inside the caption box " + (a2[2][0] >= a2[1][0] - 1 && a2[2][2] <= a2[1][2] + 1));
            C.saveFrameToPng(Math.round(t / C.frameDuration) * C.frameDuration, new File(OUT + "hlref/acms_after.png"));
            var E = errs(C);
            log.push("expressions " + E.n + ", problems " + E.bad.length + (E.bad.length ? " | " + E.bad.join(" ; ") : ""));
        }
        if (step === "clean") {
            var bf = $.global.ACMS_BEFORE || {}, gone = [], pass;
            for (pass = 0; pass < 3; pass++) {
                for (q = app.project.numItems; q >= 1; q--) {
                    var it = app.project.item(q);
                    if (bf[it.id]) continue;
                    if (it instanceof CompItem && it.name === "WR_acms") { gone.push("comp " + it.name); it.remove(); continue; }
                    if (pass >= 1 && it instanceof FootageItem && it.usedIn.length === 0 && it.mainSource instanceof SolidSource) { gone.push("solid " + it.name); it.remove(); continue; }
                    if (pass >= 2 && it instanceof FolderItem && it.numItems === 0 && it.name === "Solids") { gone.push("folder " + it.name); it.remove(); }
                }
            }
            log.push("removed " + gone.length + ": " + gone.join(", ") + " | items now " + app.project.numItems);
        }
    } catch (e) { log.push("ERROR " + e.message + " line " + e.line); }
    var f = new File(OUT + "acms_log.txt"); f.encoding = "UTF-8"; f.open("a"); f.writeln(log.join("\n")); f.close();
})();
