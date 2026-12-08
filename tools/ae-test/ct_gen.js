// node tools/ae-test/ct_gen.js : the arguments the Captions page sends for its Text fields (js/captext.js), made from a
// made-up Georgian transcript, written as out/ct_args.jsx ($.global.CT_ARGS) for t_ct.jsx
const fs = require("fs"), vm = require("vm"), path = require("path");
const root = path.join(__dirname, "..", "..", "UltimateKit");
const ctx = { console, Float64Array, Uint8Array, Math, JSON };
vm.createContext(ctx);
for (const f of ["shared/captions.js", "js/captext.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8") + "\nthis.UK_CAP = UK_CAP; this.UKCapText = typeof UKCapText !== 'undefined' ? UKCapText : undefined;", ctx, { filename: f });
const U = ctx.UK_CAP, X = ctx.UKCapText;
const said = "რასაც არ უნდა ეძებდე ნებისმიერი ღირებულების ავტომობილის შეძენა შეგიძლია ერთი ორჯერ გნახე და მომეწონა ცივი რბილი თუ გამდნარ კარაქი მხოლოდ თხუთმეტი წუთი";
let t = 0.5;
const words = said.split(" ").map((w) => { const o = { t: w, p: "", s: +t.toFixed(3), e: +(t + 0.3).toFixed(3) }; t += w === "შეძენა" || w === "მომეწონა" || w === "კარაქი" ? 1.1 : 0.38; return o; });
const f2 = "ერთი-ორჯერ გნახე და\nმომეწონა", g = f2.indexOf("გნახე");
const SAAS = process.argv[4] === "saas";       // the SaaS Text animations (ta_ ids) in the texts
const t1 = "რასაც არ უნდა ეძებდე", e1 = t1.indexOf("ეძებდე"), t4 = "მხოლოდ თხუთმეტი წუთი", e4 = t4.indexOf("თხუთმეტი");
const fields = SAAS ? [
    { id: "a", text: t1 + ". ნებისმიერი ღირებულების ავტომობილის შეძენა", look: "ta_st03", links: [{ s: e1, e: e1 + 6, look: "ta_st16" }] },
    { id: "b", text: f2, look: "ta_st14", links: [] },
    { id: "c", text: "ცივი, რბილი\nთუ გამდნარი კარაქი", look: "ta_st05", links: [] },
    { id: "d", text: t4, look: "cp42", links: [{ s: e4, e: e4 + 8, look: "ta_st10" }] }
] : [
    { id: "a", text: "რასაც არ უნდა ეძებდე. ნებისმიერი ღირებულების ავტომობილის შეძენა", look: "cp39", links: [] },
    { id: "b", text: f2, look: "cp41", links: [{ s: g, e: g + 5, look: "cp44" }] },
    { id: "c", text: "ცივი, რბილი\nთუ გამდნარი კარაქი", look: "cp40", links: [] },
    { id: "d", text: "მხოლოდ თხუთმეტი წუთი", look: "cp01", links: [] }
];
const W = Number(process.argv[2] || 1080), H = Number(process.argv[3] || 1920), fsC = Math.min(W, H) * 0.07;
const R = X.build(fields, words, { defLook: "cp39", maxW: W * (H > W ? 0.84 : 0.7), hold: 1, lead: 0.03, measure: (s, look, acc) => s.length * fsC * 0.62 * (!U.isSaas(look) && acc && U.look(look).acc && U.look(look).acc.sc ? U.look(look).acc.sc : 1) });
const looks = {};
const LOOK = process.argv[5] === "look";       // a caption style's look under a SaaS animation (field a: Yellow Punch)
X.looksOf(R.titles).forEach((id) => {
    if (U.isSaas(id)) { looks[id] = { acc: "#7C5CFF", fx: true }; if (LOOK && id === "ta_st03") { looks[id].look = "cp04"; looks[id].lookColors = U.colors(U.look("cp04"), {}); looks[id].glow = 100; } return; }
    const K = U.look(id); looks[id] = { colors: U.colors(K, {}), fx: true, anim: K.a, exit: K.x || "", glow: 100 };
});
const enc = R.titles.map((T) => ({ t0: T.t0, t1: T.t1, tOut: T.tOut, lines: T.lines.map((l) => ({ runs: l.runs.map((r) => ({ look: r.look, words: r.words.map((w) => ({ t: encodeURIComponent(w.t), ts: w.ts, te: w.te, acc: w.acc })) })) })) }));
const a = { titles: enc, looks, size: 7, posY: 0, just: "auto", margin: 8, mul: 1, lead: 0.03, path: "", src: { start: 0, stretch: 100, inPoint: 0, outPoint: 30 } };
fs.writeFileSync(path.join(__dirname, "out", "ct_args.jsx"), "$.global.CT_ARGS = " + JSON.stringify(a) + ";\r\n");
console.log(R.titles.length + " titles, " + R.report.filter((x) => !x.found).length + " not found; times " + R.titles.map((T) => T.t0.toFixed(2) + "-" + T.tOut.toFixed(2)).join(" "));
console.log("runs per title: " + R.titles.map((T) => T.lines.map((l) => l.runs.length).join("+")).join(" | "));
