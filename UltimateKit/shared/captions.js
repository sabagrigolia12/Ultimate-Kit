/*  Ultimate Kit - Captions: caption / title styles (fonts, fill, gradient, glow, an accent word or line) and the
    entrance animations they come in with. One list, read by the panel preview (js/capprev.js) and by After Effects
    (jsx/captions.jsx), so it stays ES3. Sizes are in em (parts of the font size), colours are hex.

    Look:  t sample text (\r = new line) | f font role | a default animation | fill text colour
           c1 / c2 gradient top / bottom, g how much of it (0..100; 100 = the gradient alone, less = it only shades
           the text's own colours, so an accent keeps its colour), ang 0 = top to bottom, 90 = left to right
           acc { by: "w" word | "l" line, n: which (negative = from the end), col, f font role, sc size }
           glow [amount %, size, colour or null = the text's own colours] | stroke [colour, width] | hollow (outline only)
           depth [colour, distance] hard offset copy | split = red / cyan offset | lines = scan lines | bevel
           hue = rainbow along the letters, spin = seconds for one colour turn | caps | tr tracking
           just "left" / "center" (titles) | sh [opacity %, distance, softness] soft shadow | x its own exit (EXITS id)
    Anim:  based 1 letters / 3 words / 4 lines, or kind "all" (whole text) / "mid" (from the middle outwards)
           W = how much of the text is on its way at once (%), p = the hidden state, bump = overshoot that follows,
           group = what turns / scales together (1 letter, 2 word, 3 line, 4 all)
           spoken titles (C.reveal): unit "char" / "word" / "line" / "all" appears when it is said, u = how long one
           unit takes to arrive (s; a letter for "char"), e = [out, in] key influences or "lin", out = its exit
    Exit:  p = the state it leaves to, based / W / kind / group like an anim, d = seconds, curve, cut = none     */
var UK_CAP = (function () {
    var C = {};

    /* font roles: PostScript names for After Effects (the first installed one wins) + the same families for the panel */
    C.FONTS = {
        sans: { ps: ["Montserrat-ExtraBold", "Poppins-Bold", "Inter-Bold", "SFProDisplay-Bold", "SegoeUI-Bold", "Arial-BoldMT"], w: "800", fam: "Montserrat, Poppins, Inter, 'SF Pro Display', 'Segoe UI', Arial, sans-serif" },
        med: { ps: ["Montserrat-SemiBold", "Poppins-SemiBold", "Inter-SemiBold", "SFProDisplay-Semibold", "SegoeUI-Semibold", "Arial-BoldMT"], w: "600", fam: "Montserrat, Poppins, Inter, 'SF Pro Display', 'Segoe UI', Arial, sans-serif" },
        light: { ps: ["Montserrat-Light", "Poppins-Light", "Inter-Light", "SFProDisplay-Light", "SegoeUI-Light", "ArialMT"], w: "300", fam: "Montserrat, Poppins, Inter, 'SF Pro Display', 'Segoe UI', Arial, sans-serif" },
        ital: { ps: ["Montserrat-ExtraBoldItalic", "Poppins-BoldItalic", "Inter-BoldItalic", "SegoeUI-BoldItalic", "Arial-BoldItalicMT"], w: "800", it: 1, fam: "Montserrat, Poppins, Inter, 'Segoe UI', Arial, sans-serif" },
        script: { ps: ["Pacifico-Regular", "GreatVibes-Regular", "DancingScript-Bold", "Allura-Regular", "SegoeScript-Bold", "BrushScriptMT", "LucidaHandwriting-Italic", "SnellRoundhand-Bold", "Gabriola"], w: "700", fam: "Pacifico, 'Great Vibes', 'Dancing Script', Allura, 'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', 'Snell Roundhand', cursive" },
        serif: { ps: ["PlayfairDisplay-Bold", "BodoniMT-Bold", "Didot-Bold", "Georgia-Bold", "TimesNewRomanPS-BoldMT"], w: "700", fam: "'Playfair Display', 'Bodoni MT', Didot, Georgia, 'Times New Roman', serif" },
        thin: { ps: ["PlayfairDisplay-Regular", "BodoniMT", "Didot", "Georgia", "TimesNewRomanPSMT"], w: "400", fam: "'Playfair Display', 'Bodoni MT', Didot, Georgia, 'Times New Roman', serif" },
        cond: { ps: ["BebasNeue-Regular", "Oswald-Bold", "Anton-Regular", "Impact"], w: "700", fam: "'Bebas Neue', Oswald, Anton, Impact, sans-serif" },
        round: { ps: ["Nunito-Black", "Fredoka-Bold", "ArialRoundedMTBold", "Poppins-Black", "SegoeUI-Black", "Arial-BoldMT"], w: "900", fam: "Nunito, Fredoka, 'Arial Rounded MT Bold', Poppins, 'Segoe UI', sans-serif" },
        mono: { ps: ["VCROSDMono", "Consolas-Bold", "CourierNewPS-BoldMT"], w: "700", fam: "'VCR OSD Mono', Consolas, 'Courier New', monospace" },
        /* Georgian (the user's reels): heavy capitals, heavy / medium / light lower case. css = [family, weight] in the
           same order as ps, the panel draws with the first one installed */
        geoCaps: { geo: 1, w: "900", ps: ["CrocoSansCAPS-Black", "HelveticaNeueLTGEO85Mt-Heavy", "BPGNinoMtavruli-Bold", "FiraGO-ExtraBold", "FiraGO-Bold", "NotoSansGeorgian-Bold", "SegoeUI-Bold", "Arial-BoldMT"],
            css: [["CrocoSansCAPS", 900], ["Helvetica Neue LT GEO 85 Mt", 400], ["BPG Nino Mtavruli", 700], ["FiraGO", 800], ["Noto Sans Georgian", 800]], fam: "'Segoe UI', Arial, sans-serif" },
        geoHeavy: { geo: 1, w: "800", ps: ["HelveticaNeueLTGEO85Nus-Heavy", "HelveticaNeueLTGEO95Nus-Black", "FiraGO-ExtraBold", "FiraGO-Bold", "NotoSansGeorgian-Bold", "SegoeUI-Bold", "Arial-BoldMT"],
            css: [["Helvetica Neue LT GEO 85 Nus", 400], ["Helvetica Neue LT GEO 95 Nus", 400], ["FiraGO", 800], ["Noto Sans Georgian", 800]], fam: "'Segoe UI', Arial, sans-serif" },
        geoMed: { geo: 1, w: "600", ps: ["HelveticaNeueLTGEO65Nus-Medium", "FiraGO-SemiBold", "FiraGO-Medium", "NotoSansGeorgian-SemiBold", "SegoeUI-Semibold", "Arial-BoldMT"],
            css: [["Helvetica Neue LT GEO 65 Nus", 400], ["FiraGO", 600], ["Noto Sans Georgian", 600]], fam: "'Segoe UI', Arial, sans-serif" },
        geoLight: { geo: 1, w: "300", ps: ["HelveticaNeueLTGEO45Nus-Light", "FiraGO-Book", "FiraGO-Regular", "NotoSansGeorgian-Light", "SegoeUI-Light", "ArialMT"],
            css: [["Helvetica Neue LT GEO 45 Nus", 400], ["FiraGO", 400], ["Noto Sans Georgian", 300]], fam: "'Segoe UI', Arial, sans-serif" }
    };
    /* a Latin style on Georgian text: the Georgian font of the same weight (capitals: the capital font, because the
       Latin "all caps" would ask the font for Mtavruli letters it may not have) */
    C.GEO = { sans: "geoHeavy", med: "geoMed", light: "geoLight", ital: "geoHeavy", script: "geoHeavy", serif: "geoMed", thin: "geoLight", cond: "geoCaps", round: "geoHeavy", mono: "geoMed" };
    C.isGeo = function (s) {
        s = String(s || "");
        for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if ((c >= 4256 && c <= 4351) || (c >= 7312 && c <= 7359) || (c >= 11520 && c <= 11567)) return true; }
        return false;
    };
    C.role = function (role, text, caps) {
        if (!C.FONTS[role]) role = "sans";
        if (!C.isGeo(text) || C.FONTS[role].geo) return role;
        return caps ? "geoCaps" : (C.GEO[role] || "geoHeavy");
    };

    C.ANIMS = [
        { id: "blur", name: "Letter Blur", based: 1, W: 45, p: { opacity: 0, blur: [0.34, 0.34], scale: [112, 112] } },
        { id: "pop", name: "Word Pop", based: 3, W: 35, group: 2, p: { opacity: 0, scale: [40, 40] }, bump: { p: { scale: [116, 116] }, W: 45, lag: 0.16 } },
        { id: "rise", name: "Rise Up", based: 3, W: 60, p: { opacity: 0, pos: [0, 0.6], blur: [0, 0.2] } },
        { id: "drop", name: "Drop Down", based: 3, W: 60, p: { opacity: 0, pos: [0, -0.6], blur: [0, 0.2] } },
        { id: "left", name: "From Left", based: 3, W: 70, p: { opacity: 0, pos: [-0.9, 0], blur: [0.4, 0] } },
        { id: "right", name: "From Right", based: 3, W: 70, p: { opacity: 0, pos: [0.9, 0], blur: [0.4, 0] } },
        { id: "fade", name: "Soft Fade", based: 1, W: 100, p: { opacity: 0 } },
        { id: "zoomIn", name: "Zoom In", kind: "all", group: 4, curve: "quint", p: { opacity: 0, scale: [55, 55], blur: [0.25, 0.25] } },
        { id: "zoomOut", name: "Zoom Out", kind: "all", group: 4, curve: "quint", p: { opacity: 0, scale: [175, 175], blur: [0.3, 0.3] } },
        { id: "ladder", name: "Ladder", based: 3, W: 95, p: { opacity: 0, pos: [0, 1.0] } },
        { id: "middle", name: "From Middle", kind: "mid", p: { opacity: 0, blur: [0.3, 0.3], scale: [118, 118] } },
        { id: "bounce", name: "Bounce Drop", based: 1, W: 30, p: { opacity: 0, pos: [0, -1.1] }, bump: { p: { pos: [0, 0.13] }, W: 36, lag: 0.14 } },
        { id: "track", name: "Tracking In", kind: "all", curve: "quint", p: { opacity: 0, track: 45, blur: [0.3, 0] } },
        { id: "swing", name: "Swing", based: 1, W: 45, p: { opacity: 0, rot: -32, pos: [0, 0.35] }, bump: { p: { rot: 7 }, W: 40, lag: 0.15 } },
        { id: "wave", name: "Wave", based: 1, W: 60, p: { opacity: 0, pos: [0, 0.5] }, bump: { p: { pos: [0, -0.2] }, W: 55, lag: 0.12 } },
        { id: "stretch", name: "Stretch Up", based: 1, W: 40, p: { opacity: 0, scale: [100, 0] } },
        { id: "spin", name: "Spin In", based: 1, W: 50, p: { opacity: 0, rot: 90, scale: [0, 0] } },
        { id: "glitch", name: "Glitch", based: 1, W: 14, random: 1, curve: "linear", p: { opacity: 0, pos: [0.3, 0], scale: [135, 70] } },
        { id: "type", name: "Typewriter", based: 1, W: 2, curve: "linear", p: { opacity: 0 } },
        /* from the user's reels (Georgian talking-head videos) */
        { id: "dissolve", name: "Line Dissolve", based: 4, W: 60, p: { opacity: 0, blur: [0.05, 0.05] }, unit: "line", u: 0.2, e: [30, 60], out: "dissolve" },
        { id: "wordOn", name: "Word On", based: 3, W: 1, curve: "linear", p: { opacity: 0 }, unit: "word", u: 0.04, e: "lin", out: "fade" },
        { id: "riseFade", name: "Line Rise", based: 4, W: 60, p: { opacity: 0, pos: [0, 0.45] }, unit: "line", u: 0.3, e: [0, 85], out: "fade" },
        { id: "zoomWord", name: "Word Zoom", based: 3, W: 50, group: 2, p: { opacity: 0, scale: [122, 122] }, unit: "word", u: 0.22, e: [0, 80], out: "fade" },
        { id: "wordFade", name: "Word Fade", based: 3, W: 45, p: { opacity: 0 }, unit: "word", u: 0.12, e: [30, 50], out: "fade" },
        { id: "typeOn", name: "Type On", based: 1, W: 2, curve: "linear", p: { opacity: 0 }, unit: "char", u: 0.035, e: "lin", out: "whipR" }
    ];
    /* exits: how a text leaves (p = where it goes); "Auto" = the animation's own (its entrance played backwards) */
    C.EXITS = [
        { id: "fade", name: "Fade", based: 4, W: 100, p: { opacity: 0 }, d: 0.25 },
        { id: "dissolve", name: "Dissolve", based: 4, W: 60, p: { opacity: 0, blur: [0.05, 0.05] }, d: 0.3 },
        { id: "whipR", name: "Whip Right", based: 4, W: 55, curve: "in", p: { opacity: 0, pos: [2.4, 0], blur: [0.9, 0], scale: [140, 100] }, d: 0.28 },
        { id: "whipL", name: "Whip Left", based: 4, W: 55, curve: "in", p: { opacity: 0, pos: [-2.4, 0], blur: [0.9, 0], scale: [140, 100] }, d: 0.28 },
        { id: "riseOut", name: "Rise Out", based: 3, W: 60, p: { opacity: 0, pos: [0, -0.5], blur: [0, 0.15] }, d: 0.3 },
        { id: "dropOut", name: "Drop Out", based: 3, W: 60, p: { opacity: 0, pos: [0, 0.6] }, d: 0.3 },
        { id: "zoomOut", name: "Zoom Out", kind: "all", group: 4, p: { opacity: 0, scale: [70, 70], blur: [0.15, 0.15] }, d: 0.3 },
        { id: "blurOut", name: "Blur Out", based: 1, W: 50, p: { opacity: 0, blur: [0.3, 0.3] }, d: 0.35 },
        { id: "cut", name: "Cut", cut: 1, d: 0 }
    ];
    /* the timing an animation has on a spoken title (defaults for the older ones) */
    C.syncOf = function (A) {
        var unit = A.unit;
        if (!unit) unit = A.kind ? "all" : (A.based === 1 || A.based === 2 ? "char" : (A.based === 4 ? "line" : "word"));
        var u = A.u;
        if (!u) u = unit === "char" ? 0.035 : (unit === "line" ? 0.35 : (unit === "all" ? 0.6 : 0.3));
        return { unit: unit, u: u, e: A.e || (A.curve === "linear" ? "lin" : [10, 75]) };
    };
    /* the exit of an animation: an exit id (or "" = its own), as { p, based, W, kind, group, d, curve, cut, abs }
       abs: p is where it goes (an EXITS entry); otherwise p is the entrance's hidden state, played backwards */
    C.exitOf = function (A, id) {
        var E = id ? C.find(C.EXITS, id) : null, k, r = {};
        if (!E && A.out) E = C.find(C.EXITS, A.out);
        if (E) { for (k in E) if (E.hasOwnProperty(k)) r[k] = E[k]; r.abs = true; return r; }
        return { based: A.based || 3, W: A.W || 50, p: A.p, kind: A.kind, group: A.group, d: 0.35, curve: A.curve === "linear" ? "linear" : "inSoft", abs: false, own: true };
    };

    var SH1 = "#FFFFFF", SH2 = "#000000";      // "shade only" gradients: lighter top, deeper bottom, colours kept
    C.LOOKS = [
        /* from the user's reference reels: white text, one accent colour each (sampled from the videos), a soft shadow */
        { id: "cp39", name: "Red Line Swap", t: "\u10E0\u10D0\u10E1\u10D0\u10EA\r\u10D0\u10E0 \u10E3\u10DC\u10D3\u10D0\r\u10D4\u10EB\u10D4\u10D1\u10D3\u10D4", f: "geoCaps", just: "left", a: "dissolve", fill: "#FFFFFF", acc: { by: "l", n: -1, col: "#E01A1A" }, sh: [45, 0.03, 0.12] },
        { id: "cp40", name: "Crimson Words", t: "\u10EA\u10D8\u10D5\u10D8, \u10E0\u10D1\u10D8\u10DA\u10D8\r\u10D7\u10E3 \u10D2\u10D0\u10DB\u10D3\u10DC\u10D0\u10E0\u10D8", f: "geoCaps", a: "wordOn", fill: "#FFFFFF", acc: { by: "l", n: 2, col: "#D22A3A" }, sh: [45, 0.03, 0.1] },
        { id: "cp41", name: "Green Rise", t: "\u10D4\u10E0\u10D7\u10D8-\u10DD\u10E0\u10EF\u10D4\u10E0\r\u10D2\u10DC\u10D0\u10EE\u10D4 \u10D3\u10D0\r\u10DB\u10DD\u10DB\u10D4\u10EC\u10DD\u10DC\u10D0", f: "geoHeavy", just: "left", a: "riseFade", fill: "#FFFFFF", acc: { by: "l", n: 2, col: "#5ABA5A", sc: 1.3 }, sh: [35, 0.02, 0.1] },
        { id: "cp42", name: "Green Zoom", t: "\u10D0\u10DB \u10DE\u10E0\u10DD\u10E4\u10D4\u10E1\u10D8\u10D0\u10E1\r\u10D8\u10E1\u10D4\u10D5 \u10D7\u10D0\u10D5\u10D8\u10D3\u10D0\u10DC", f: "geoCaps", just: "left", a: "zoomWord", fill: "#FFFFFF", acc: { by: "w", n: -1, col: "#369936" }, sh: [40, 0.03, 0.1] },
        { id: "cp43", name: "Red Headline", t: "\u10E0\u10DD\u10DB\u10D4\u10DA\u10D8\u10D0 \u10D4\u10E0\u10D7-\u10D4\u10E0\u10D7\u10D8\r\u10EF\u10D0\u10DC\u10E1\u10D0\u10E6\u10D8 \u10EA\u10EE\u10D8\u10DB\u10D8?", f: "geoCaps", a: "wordFade", fill: "#FFFFFF", acc: { by: "l", n: 2, col: "#C61424", sc: 1.25 }, sh: [45, 0.03, 0.1] },
        { id: "cp44", name: "Cyan Typewriter", t: "\u10DB\u10EE\u10DD\u10DA\u10DD\u10D3\r15 \u10EC\u10E3\u10D7\u10D8", f: "geoCaps", a: "typeOn", fill: "#FFFFFF", acc: { by: "l", n: 2, col: "#04A4C4" }, sh: [40, 0.03, 0.1] },
        { id: "cp01", name: "Clean Pop", t: "Make it\rpop", f: "med", a: "pop", fill: "#FFFFFF" },
        { id: "cp02", name: "Soft Blur", t: "Soft blur in", f: "med", a: "blur", fill: "#FFFFFF" },
        { id: "cp03", name: "Word Accent", t: "your text here", f: "sans", a: "pop", fill: "#FFFFFF", acc: { by: "w", n: 2, col: "#FFD60A" }, depth: ["#000000", 0.05] },
        { id: "cp04", name: "Yellow Punch", t: "THIS IS\rVIRAL", f: "sans", caps: 1, a: "pop", fill: "#FFD60A", c1: "#FFF3A6", c2: "#FF9F0A", g: 100, depth: ["#000000", 0.06], glow: [55, 1, "#FF9F0A"] },
        { id: "cp05", name: "Ice Duo", t: "Clean\rblue", f: "sans", a: "blur", fill: "#FFFFFF", c1: SH1, c2: SH2, g: 22, acc: { by: "l", n: 2, col: "#2F9BFF" }, glow: [110, 1, "#2F7BFF"] },
        { id: "cp06", name: "Script Accent", t: "Clean\rstyle", f: "sans", a: "blur", fill: "#FF8A2B", c1: SH1, c2: SH2, g: 24, acc: { by: "l", n: 2, col: "#FFFFFF", f: "script", sc: 1.15 }, glow: [85, 1, null] },
        { id: "cp07", name: "Neon Lime", t: "fluorescent", f: "sans", a: "blur", fill: "#C6FF00", c1: "#F4FF8A", c2: "#8FE600", g: 100, glow: [120, 1, null] },
        { id: "cp08", name: "Gold", t: "Gold text", f: "sans", a: "rise", fill: "#FFC83D", c1: "#FFF4B8", c2: "#F5A300", g: 100, glow: [90, 1, null] },
        { id: "cp09", name: "Fire", t: "FIRE", f: "ital", caps: 1, a: "stretch", fill: "#FF6A00", c1: "#FFE066", c2: "#FF2D00", g: 100, glow: [130, 1, null] },
        { id: "cp10", name: "Hot Orange", t: "Orange", f: "sans", a: "blur", fill: "#FF7A1A", c1: "#FFC46B", c2: "#FF3D2E", g: 100, glow: [130, 1, null] },
        { id: "cp11", name: "Aqua", t: "Water", f: "sans", a: "wave", fill: "#35B6FF", c1: "#C9F2FF", c2: "#1466FF", g: 100, glow: [100, 1, null] },
        { id: "cp12", name: "Emerald", t: "Emerald", f: "script", a: "blur", fill: "#19E38A", c1: "#B8FFD9", c2: "#00B36B", g: 100, glow: [100, 1, null] },
        { id: "cp13", name: "Royal Purple", t: "Purple", f: "ital", a: "right", fill: "#B14DFF", c1: "#EBC2FF", c2: "#8A2BE2", g: 100, glow: [120, 1, null] },
        { id: "cp14", name: "Blue & Orange", t: "blue\rand\rorange", f: "sans", a: "drop", fill: "#3D7BFF", c1: SH1, c2: SH2, g: 24, acc: { by: "l", n: 3, col: "#FF8A1F" }, glow: [110, 1, null] },
        { id: "cp15", name: "Pink Aesthetic", t: "aesthetic\rpurple", f: "sans", a: "blur", fill: "#FFFFFF", c1: SH1, c2: SH2, g: 18, acc: { by: "l", n: 2, col: "#D946EF" }, glow: [120, 1, "#C026D3"] },
        { id: "cp16", name: "Candy", t: "Clean gradient", f: "sans", a: "left", fill: "#FF8A3D", c1: "#FF9A3D", c2: "#B14DFF", g: 100, ang: 90, glow: [80, 1, null] },
        { id: "cp17", name: "Futurist", t: "Futurist", f: "sans", tr: 60, a: "track", fill: "#8B5CFF", c1: "#5CE1FF", c2: "#A64DFF", g: 100, ang: 90, glow: [120, 1, null] },
        { id: "cp18", name: "Rainbow", t: "rainbow\rclean text", f: "sans", a: "pop", fill: "#FF4D4D", hue: 1, c1: SH1, c2: SH2, g: 18, glow: [90, 1, null] },
        { id: "cp19", name: "Trippy", t: "Trippy Text", f: "sans", a: "blur", fill: "#FF4D4D", hue: 1, spin: 3, glow: [110, 1, null] },
        { id: "cp20", name: "Magenta Pop", t: "build\rhome", f: "sans", a: "pop", fill: "#E91E8C", c1: "#FF7AC6", c2: "#C2157A", g: 100, depth: ["#3A0A26", 0.05], glow: [40, 1, null] },
        { id: "cp21", name: "Money", t: "MONEY $100", f: "cond", caps: 1, a: "spin", fill: "#3DFF7A", c1: "#D4FF9E", c2: "#12C24F", g: 100, glow: [110, 1, null] },
        { id: "cp22", name: "Smooth Caps", t: "SMOOTH OPACITY", f: "cond", caps: 1, a: "fade", fill: "#7FD4FF", c1: "#D6F1FF", c2: "#3BA7FF", g: 100, glow: [80, 1, null] },
        { id: "cp23", name: "Fast", t: "FAST", f: "ital", caps: 1, a: "right", fill: "#FF3B30", c1: "#FF8A7A", c2: "#E01200", g: 100, glow: [100, 1, null] },
        { id: "cp24", name: "Error", t: "ERROR", f: "sans", caps: 1, a: "glitch", fill: "#FF2B2B", split: 0.035, glow: [90, 1, null] },
        { id: "cp25", name: "VHS", t: "VHS", f: "mono", caps: 1, a: "type", fill: "#FFFFFF", split: 0.05, glow: [40, 1, "#FFFFFF"] },
        { id: "cp26", name: "Old TV", t: "OLD TV", f: "sans", caps: 1, a: "glitch", fill: "#EAF2FF", lines: 1, glow: [140, 1, "#3D6BFF"] },
        { id: "cp27", name: "Bubble", t: "Bubble", f: "round", a: "bounce", fill: "#5CC8FF", c1: "#D9F4FF", c2: "#2F8FFF", g: 100, bevel: 1, glow: [70, 1, null] },
        { id: "cp28", name: "Elegant", t: "ELEGANT", f: "thin", caps: 1, tr: 160, a: "track", fill: "#FFFFFF", glow: [40, 1, "#FFFFFF"] },
        { id: "cp29", name: "Old Money", t: "OLD\rMoney", f: "thin", a: "blur", fill: "#F2EBD3", c1: SH1, c2: SH2, g: 22, acc: { by: "l", n: 2, col: "#C9B458", f: "script", sc: 1.1 }, glow: [50, 1, null] },
        { id: "cp30", name: "Signature", t: "Smooth up", f: "script", a: "rise", fill: "#FFFFFF", glow: [45, 1, "#FFFFFF"] },
        { id: "cp31", name: "Headline", t: "the\rPrincipal\rstory", f: "med", a: "rise", fill: "#CFCFCF", acc: { by: "l", n: 2, col: "#FFFFFF", f: "serif", sc: 1.9 } },
        { id: "cp32", name: "Light Air", t: "clean aesthetic light", f: "light", tr: 80, a: "track", fill: "#FFFFFF", glow: [70, 1, "#FFFFFF"] },
        { id: "cp33", name: "Steel", t: "Steel", f: "sans", a: "zoomIn", fill: "#C8D0DA", c1: "#FFFFFF", c2: "#6B7684", g: 100 },
        { id: "cp34", name: "Rebound", t: "Rebound", f: "med", a: "bounce", fill: "#D9D9D9", c1: "#FFFFFF", c2: "#9A9A9A", g: 100 },
        { id: "cp35", name: "Neon Outline", t: "OUTLINE", f: "sans", caps: 1, a: "blur", hollow: 1, fill: "#00E5FF", stroke: ["#00E5FF", 0.035], glow: [150, 1, null] },
        { id: "cp36", name: "3D Stack", t: "3D TEXT", f: "sans", caps: 1, a: "zoomOut", fill: "#FFFFFF", depth: ["#FF3B6B", 0.09] },
        { id: "cp37", name: "Step Up", t: "Step by step", f: "med", a: "ladder", fill: "#FFFFFF" },
        { id: "cp38", name: "Open Middle", t: "From the middle", f: "med", a: "middle", fill: "#FFFFFF" }
    ];

    C.find = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
    C.look = function (id) { return C.find(C.LOOKS, id) || C.LOOKS[0]; };
    C.anim = function (id) { return C.find(C.ANIMS, id) || C.ANIMS[0]; };

    /* the colours a look works with, with the panel's own choices (ov) on top */
    C.colors = function (L, ov) {
        ov = ov || {};
        var g = L.glow ? L.glow[2] : null;
        return {
            fill: ov.fill || L.fill, c1: ov.c1 || L.c1 || "#FFFFFF", c2: ov.c2 || L.c2 || "#000000",
            acc: ov.acc || (L.acc ? L.acc.col : "#FFD60A"), glow: ov.glow || g || L.fill
        };
    };
    /* which colour pickers a look offers: F fill, G gradient (c1 + c2), A accent, H glow colour */
    C.uses = function (L) {
        var u = "F";
        if ((L.g || 0) >= 100) u = "G";
        if (L.acc) u += "A";
        if (L.glow && L.glow[2]) u += "H";
        return u;
    };

    /* words of a text: { s, e } place in the string (e exclusive, a line break counts as one character), line, text */
    C.tokens = function (str) {
        var out = [], s = String(str).replace(/\r\n|\n/g, "\r"), i, line = 0, cur = null;
        for (i = 0; i <= s.length; i++) {
            var ch = i < s.length ? s.charAt(i) : "\r";
            if (ch === " " || ch === "\r" || ch === "\t") {
                if (cur) { cur.e = i; cur.text = s.substring(cur.s, i); out.push(cur); cur = null; }
                if (ch === "\r") line++;
            } else if (!cur) cur = { s: i, e: i, line: line };
        }
        return out;
    };
    /* the accent of a look on a text: null, or { w0, w1 words (w1 exclusive), l0, l1 lines, s, e characters, n words, lines } */
    C.accent = function (str, acc) {
        if (!acc) return null;
        var T = C.tokens(str), n = T.length, i, k = acc.n || 1;
        if (!n) return null;
        var lines = T[n - 1].line + 1;
        if (acc.by === "l" && lines === 1 && n > 1) return C.accent(str, { by: "w", n: -1 });      // one line: its last word
        if (acc.by === "l") {
            var li = k > 0 ? k - 1 : lines + k, a = -1, b = -1;
            if (li < 0 || li >= lines) return null;
            for (i = 0; i < n; i++) if (T[i].line === li) { if (a < 0) a = i; b = i; }
            if (a < 0) return null;
            return { w0: a, w1: b + 1, l0: li, l1: li + 1, s: T[a].s, e: T[b].e, n: n, lines: lines, by: "l" };
        }
        var wi = k > 0 ? k - 1 : n + k;
        if (wi < 0 || wi >= n) return null;
        return { w0: wi, w1: wi + 1, l0: T[wi].line, l1: T[wi].line + 1, s: T[wi].s, e: T[wi].e, n: n, lines: lines, by: "w" };
    };
    /* the accent of a look as word ranges [[w0, w1], ...] (w1 exclusive) */
    C.accRanges = function (str, acc) { var a = C.accent(str, acc); return a ? [[a.w0, a.w1]] : []; };

    /* ------------------------------------------------ spoken titles: every unit appears when it is said
       The panel preview and After Effects use the same numbers: a Range selector in index units (Square, smoothness
       100) whose Start goes from v0 to v1 between t0 and t1 hides the units that are not said yet; a unit half
       covered is half there. e = [out, in] influences of the two keys (speed 0) or "lin".                          */
    C.bez = function (x1, x2, x) {                           // cubic-bezier(x1, 0, x2, 1) at x
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        var lo = 0, hi = 1, t = x, i;
        for (i = 0; i < 32; i++) {
            var bx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
            if (bx < x) lo = t; else hi = t;
            t = (lo + hi) / 2;
        }
        return 3 * (1 - t) * t * t + t * t * t;
    };
    C.ease = function (e, u) {
        if (u <= 0) return 0;
        if (u >= 1) return 1;
        if (e === "lin" || !e) return u;
        return C.bez(e[0] / 100, 1 - e[1] / 100, u);
    };
    /* ws: the layer's words in order [{ ts, te (seconds), n (letters, no spaces), line }], A: the animation,
       o: { fd frame duration, lead (seconds before the word), mul (longer / shorter) }
       -> { unit, n (units in the layer), tr: [{ t0, t1, v0, v1, e }] } one after another, on whole frames          */
    C.reveal = function (A, ws, o) {
        o = o || {};
        var S = C.syncOf(A), fd = o.fd || 1 / 30, lead = o.lead === undefined ? fd : o.lead, mul = o.mul || 1, raw = [], out = [], i, n = 0;
        var F = function (t) { return Math.round(t / fd); };
        if (!ws || !ws.length) return { unit: S.unit, n: 0, tr: [] };
        if (S.unit === "all") {
            var a0 = Math.max(0, F(ws[0].ts - lead));
            return { unit: "all", n: 1, tr: [{ t0: a0 * fd, t1: (a0 + Math.max(1, F(S.u * mul))) * fd, v0: 0, v1: 1, e: S.e }] };
        }
        if (S.unit === "line") {
            var last = -1;
            for (i = 0; i < ws.length; i++) if (ws[i].line !== last) { last = ws[i].line; raw.push({ ts: ws[i].ts, d: S.u * mul, v0: n, v1: n + 1 }); n++; }
        } else if (S.unit === "char") {
            for (i = 0; i < ws.length; i++) {
                var nc = Math.max(1, ws[i].n), spoken = Math.max(2 * fd, (ws[i].te || ws[i].ts) - ws[i].ts);
                raw.push({ ts: ws[i].ts, d: Math.min(nc * S.u * mul, spoken), v0: n, v1: n + nc }); n += nc;
            }
        } else {
            for (i = 0; i < ws.length; i++) { raw.push({ ts: ws[i].ts, d: S.u * mul, v0: n, v1: n + 1 }); n++; }
        }
        for (i = 0; i < raw.length; i++) {
            var f0 = Math.max(0, F(raw[i].ts - lead)), f1 = f0 + Math.max(1, F(raw[i].d));
            if (out.length) {
                var p = out[out.length - 1];
                if (f0 < p.f1) {                                   // said sooner than the last one arrived: it ends there
                    p.f1 = Math.max(p.f0 + 1, f0);
                    if (f0 < p.f1) { f1 += p.f1 - f0; f0 = p.f1; }
                }
            }
            out.push({ f0: f0, f1: f1, v0: raw[i].v0, v1: raw[i].v1 });
        }
        var tr = [];
        for (i = 0; i < out.length; i++) tr.push({ t0: out[i].f0 * fd, t1: out[i].f1 * fd, v0: out[i].v0, v1: out[i].v1, e: S.e });
        return { unit: S.unit, n: n, tr: tr };
    };
    /* where the Start of those keys is at time t (dt: the same keys moved later by dt) */
    C.startAt = function (R, t, dt) {
        var v = 0, i;
        if (dt) t -= dt;
        for (i = 0; i < R.tr.length; i++) {
            var q = R.tr[i];
            if (t >= q.t1) { v = q.v1; continue; }
            if (t > q.t0) v = q.v0 + (q.v1 - q.v0) * C.ease(q.e, (t - q.t0) / (q.t1 - q.t0));
            break;
        }
        return v;
    };
    /* the overshoot of an animation with a bump: a second selector [Start, End] that follows the reveal, End a little
       later (lag), Start later again (lag + bd) - seconds */
    C.bumpLag = function (A, mul) { var u = C.syncOf(A).u * (mul || 1); return { lag: 0.5 * u, bd: 1.2 * u }; };

    /* ------------------------------------------------ the plugin's other text animations (SaaS Text) in Captions
       Their tiles are "ta_" + the SaaS Text id (shared/catalog.js, jsx/text.jsx builds them). A spoken text in one of
       them comes in over the time its words are said (from the first word to the last one, 0.5 .. 2.5 s), stays, and
       leaves before it goes; the panel preview uses the same numbers.                                              */
    C.TA = "ta_";
    C.isSaas = function (id) { return String(id || "").indexOf(C.TA) === 0; };
    C.saasId = function (id) { return C.isSaas(id) ? String(id).substr(C.TA.length) : String(id); };
    C.saasTiming = function (ts0, tsLast, tIn, tOut, mul) {
        mul = mul || 1;
        var room = Math.max(0.2, tOut - tIn), dIn = Math.min(2.5, Math.max(0.5, (tsLast - ts0 + 0.4) * mul)), dOut = Math.min(1.2, Math.max(0.2, 0.6 * mul));
        if (dIn + dOut + 0.1 > room) { dOut = Math.max(0.15, Math.min(dOut, room * 0.3)); dIn = Math.max(0.15, room - dOut - 0.1); }
        return { dIn: dIn, dOut: dOut, hold: Math.max(0, room - dIn - dOut) };
    };
    return C;
})();
