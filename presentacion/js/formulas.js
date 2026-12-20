// FÓRMULAS en MathML, que Chrome dibuja sin librerías. El HTML las pide con data-f="nombre".
"use strict";
(() => {
  const i = (x) => `<mi>${x}</mi>`, o = (x) => `<mo>${x}</mo>`, n = (x) => `<mn>${x}</mn>`, r = (...x) => `<mrow>${x.join("")}</mrow>`;
  const sub = (a, b) => `<msub>${a}${r(b)}</msub>`, ss = (a, b, c) => `<msubsup>${a}${r(b)}${r(c)}</msubsup>`, sup = (a, b) => `<msup>${a}${b}</msup>`;
  const acc = (x, m) => `<mover accent="true">${i(x)}<mo stretchy="false">${m}</mo></mover>`, g = (x) => acc(x, "^"), b = (x) => acc(x, "¯"), t = (x) => acc(x, "~");
  const S = (x) => `<munder><mo movablelimits="false">∑</mo>${r(x)}</munder>`, m = (...x) => `<math displaystyle="true">${x.join("")}</math>`;
  const d = i("d"), h = i("h"), s = i("s"), c = i("c"), a = i("a"), ag = g("a"), mas = o("+"), ig = o("="), ge = o("≥"), le = o("≤");
  const Y = sub(i("Y"), d), Yh = sub(g("Y"), h), L = sub(i("L"), d + ag), Ldh = sub(i("L"), d + h), psi = i("ψ");
  const X = (...q) => sub(b("X"), q.join("")), Xf = (q) => sub(i("X"), d + q + s), Xh = sub(g("X"), h + s), U = sub(i("U"), d + s), Uh = sub(g("U"), h + s);
  const par = (...x) => r(o("("), ...x, o(")"));
  const F1 = sup(i("F"), n(1)), F2 = ss(i("F"), s, n(2)), G1 = sup(t("F"), n(1)), G2 = ss(t("F"), s, n(2)), fc = sub(i("f"), i("c")), fe = sub(i("f"), i("e"));
  const ps = sub(i("p"), s);

  window.FORMULAS = {
    binarias: m(Y, o(","), Yh, o(","), L, o("∈"), o("{"), n(0), o(","), n(1), o("}")),
    continuas: m(sub(b("X"), c + a + s), o(","), sub(i("X"), d + ag + s), o(","), Xh, ge, n(0), `<mspace width="1.2em"/>`, U, o(","), Uh, ge, n(0)),
    coste: m(fc, ig, F1), costeOp: m(S(s), ps, F2), emis: m(fe, ig, G1), emisOp: m(S(s), ps, G2),
    publicada: m(psi, S(d), Ldh, ge, Yh), corregida: m(S(d), Ldh, ge, psi, Yh),
    pubNum: m(n(2), o("·"), n(1), ge, n(1)), corNum: m(n(1), ge, n(2), o("·"), n(1)),
    mayor: m(S(a), X(c, a, s), ge, sub(i("δ"), c + s)), igual: m(S(a), X(c, a, s), ig, sub(i("δ"), c + s)),
    // reserva: objetivos y primera etapa
    e0: m(i("min"), par(fc, o(","), fe), `<mspace width="1.4em"/>`, fc, ig, F1, mas, S(s), ps, F2, `<mspace width="1.4em"/>`, fe, ig, G1, mas, S(s), ps, G2),
    e28: m(F1, ig, S(d), sub(i("o"), d), Y, mas, S(d + o(",") + ag), sub(i("r"), d + ag), L, mas, S(h), par(sub(g("o"), h), mas, sub(g("r"), h)), Yh),
    e29: m(F2, ig, S(c + o(",") + a), sub(b("t"), c + a), X(c, a, s), mas, S(d + o(",") + ag), par(sub(i("v"), d), mas, sub(i("t"), d + ag)), Xf(ag), mas, S(h), par(sub(g("v"), h), mas, sub(g("t"), h)), Xh, mas, i("ρ"), S(d), U, mas, g("ρ"), S(h), Uh),
    e30: m(G1, ig, S(d), sub(i("ξ"), d), Y, mas, S(h), sub(g("ξ"), h), Yh),
    e31: m(G2, ig, S(c + o(",") + a), sub(b("ε"), c + a), X(c, a, s), mas, S(d + o(",") + ag), sub(i("ε"), d + ag), Xf(ag), mas, S(h), sub(g("ε"), h), Xh),
    e2: m(L, le, Y), e3: m(S(ag), L, ig, Y), e4: m(Ldh, le, Yh), e5: m(psi, S(d), Ldh, ge, Yh),
    // reserva: operación
    e10: m(S(a), X(c, a, s), ge, sub(i("δ"), c + s)), e11: m(S(c), X(c, d, s), le, sub(i("b"), d), Y),
    e12: m(sub(i("θ"), d), Y, le, U, mas, S(c), X(c, d, s)), e13: m(S(c), X(c, d, s), ig, S(ag), Xf(ag)), e14: m(Xf(ag), le, sub(i("b"), d), L),
    e15: m(S(c), X(c, h, s), mas, S(d), Xf(h), ig, Xh), e16: m(Xh, le, sub(g("b"), h), Yh), e17: m(sub(g("θ"), h), Yh, le, Uh, mas, Xh),
    e18: m(i("ρ"), S(d), U, mas, g("ρ"), S(h), Uh, le, i("γ"), F1),
  };
})();
