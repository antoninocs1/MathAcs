// Equação do 2º grau (do n7 em Delphi: pelos coeficientes a, b, c ou pelas raízes x' e x''),
// com raízes exatas quando racionais, raízes complexas, vértice, forma fatorada, biquadrada e gráfico.
// Correção em relação ao n7: lá era (-b ± √Δ)/2*a (divide por 2 e multiplica por a); aqui é (−b ± √Δ)/(2a).
window.MATHACS.aoCarregar("equacao", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    const { Frac } = M;

    M.persist(["eq-a", "eq-b", "eq-c", "eq-ra", "eq-r1", "eq-r2"]);
    let modo = M.store.get("eq:modo", "coef");

    const out = $("eq-out");
    const graf = $("eq-graf");
    const f = (x) => M.fmt(x, 10);

    // Raiz quadrada exata de um BigInt (ou null se não for quadrado perfeito).
    const isqrt = (n) => {
        if (n < 0n) return null;
        if (n < 2n) return n;
        let x = BigInt(Math.floor(Math.sqrt(Number(n))));
        for (;;) {
            const y = (x + n / x) / 2n;
            if (y >= x && x * x <= n && (x + 1n) * (x + 1n) > n) break;
            x = y;
        }
        while (x * x > n) x--;
        while ((x + 1n) * (x + 1n) <= n) x++;
        return x * x === n ? x : null;
    };
    const sqrtFrac = (fr) => {
        if (fr.sign() < 0) return null;
        const n = isqrt(fr.n), d = isqrt(fr.d);
        return n !== null && d !== null ? new Frac(n, d) : null;
    };

    /** Valor exato (fração) quando a entrada é racional; mostra fração e decimal. */
    const showF = (fr) => (fr.isInt() || fr.d > 10n ** 12n ? M.fmt(fr, 10) : `${fr.toFracString()} <span class="calc-note">= ${fr.isTerminating() ? fr.toDecimal(10) : "≈ " + fr.toDecimal(10)}</span>`);

    /** Polinômio legível: [[coef, "x²"], [coef, "x"], [coef, ""]]. */
    const poly = (termos) => {
        let s = "";
        termos.forEach(([c, v]) => {
            const x = c instanceof Frac ? c.toNumber() : c;
            if (x === 0) return;
            const neg = x < 0;
            const abs = Math.abs(x);
            const coef = v && abs === 1 ? "" : (c instanceof Frac ? (neg ? c.neg() : c).toFracString() : M.fmtTxt(abs, 10).replace(".", ","));
            s += s ? (neg ? " − " : " + ") : neg ? "−" : "";
            s += coef + v;
        });
        return s || "0";
    };
    const par = (x) => (x < 0 ? `(${f(x)})` : f(x));

    const ler = (id) => Frac.parse($(id).value);

    const desenhar = (fn, interesse, pontos) => {
        const xs = interesse.filter(Number.isFinite);
        let lo = Math.min(...xs), hi = Math.max(...xs);
        const pad = Math.max(1.5, (hi - lo) * 0.6);
        lo -= pad; hi += pad;
        graf.innerHTML = M.plot({ fns: [{ f: fn }], points: pontos, xmin: lo, xmax: hi });
    };

    const resolver = (a, b, c, biq) => {
        const A = a.toNumber(), B = b.toNumber(), C = c.toNumber();
        const X = biq ? "y" : "x";
        const eqTxt = biq
            ? poly([[a, "x⁴"], [b, "x²"], [c, ""]])
            : poly([[a, "x²"], [b, "x"], [c, ""]]);
        let h = `<p class="eq-show">${eqTxt} = 0</p>`;

        // ----- Grau 1 (a = 0), como no n7 -----
        if (a.isZero()) {
            if (biq) {
                h += `<p>Com a = 0 fica bx² + c = 0 → x² = −c/b.</p>`;
            }
            if (b.isZero()) {
                h += c.isZero()
                    ? `<p class="ok">a = b = c = 0: qualquer número é solução (infinitas soluções).</p>`
                    : `<p class="calc-err">a = b = 0 e c ≠ 0: a equação não tem solução.</p>`;
                graf.innerHTML = "";
                return h;
            }
            const r = c.neg().div(b);
            if (!biq) {
                h += `<p>a = 0: é uma equação do <strong>1º grau</strong> bx + c = 0.</p>
                      <div class="res-cards"><div class="res-card"><span>x = −c/b</span><strong>${showF(r)}</strong></div></div>`;
                desenhar((x) => B * x + C, [r.toNumber(), 0], [{ x: r.toNumber(), y: 0, label: "raiz", color: "#ef4444" }]);
            } else {
                const s = sqrtFrac(r);
                const v = r.toNumber();
                h += v < 0 ? `<p class="calc-err">x² = ${f(v)} &lt; 0: sem raízes reais.</p>`
                    : `<div class="res-cards"><div class="res-card"><span>x = ±√(−c/b)</span><strong>± ${s ? showF(s) : f(Math.sqrt(v))}</strong></div></div>`;
                desenhar((x) => B * x * x + C, [0, Math.sqrt(Math.max(v, 0))], v >= 0 ? [{ x: Math.sqrt(v), y: 0, color: "#ef4444" }, { x: -Math.sqrt(v), y: 0, color: "#ef4444" }] : []);
            }
            return h;
        }

        // ----- Grau 2 -----
        const delta = b.mul(b).sub(a.mul(c).mul(4));
        const D = delta.toNumber();
        h += `<h4>1. Discriminante</h4>
              <p>Δ = b² − 4ac = ${par(B)}² − 4 · ${par(A)} · ${par(C)} = <strong>${showF(delta)}</strong></p>
              <p class="calc-note">${D > 0 ? `Δ &gt; 0: duas raízes reais diferentes${biq ? " em y" : ""}.` : D === 0 ? `Δ = 0: duas raízes reais iguais${biq ? " em y" : ""}.` : `Δ &lt; 0: nenhuma raiz real${biq ? " em y" : ""}; as raízes são complexas conjugadas.`}</p>`;

        const doisA = a.mul(2);
        const xv = b.neg().div(doisA);
        let r1 = null, r2 = null;
        const raizesTxt = [];
        h += `<h4>2. Raízes (fórmula de Bhaskara)</h4>`;
        if (D >= 0) {
            const sq = sqrtFrac(delta);
            if (sq) {
                r1 = b.neg().sub(sq).div(doisA);
                r2 = b.neg().add(sq).div(doisA);
                if (r1.cmp(r2) > 0) [r1, r2] = [r2, r1];
                h += `<p>${X} = (−b ± √Δ) / 2a = (${f(-B)} ± ${showF(sq)}) / ${f(2 * A)}</p>`;
            } else {
                const s = Math.sqrt(D);
                h += `<p>${X} = (−b ± √Δ) / 2a = (${f(-B)} ± √${f(D)}) / ${f(2 * A)} <span class="calc-note">(√${f(D)} ≈ ${f(s)}, irracional)</span></p>`;
            }
            const n1 = r1 ? r1.toNumber() : (-B - Math.sqrt(D)) / (2 * A);
            const n2 = r2 ? r2.toNumber() : (-B + Math.sqrt(D)) / (2 * A);
            const [m1, m2] = n1 <= n2 ? [n1, n2] : [n2, n1];
            raizesTxt.push([`${X}′`, r1 ? showF(r1) : f(m1), m1], [`${X}″`, r2 ? showF(r2) : f(m2), m2]);
        } else {
            const re = -B / (2 * A);
            const im = Math.abs(Math.sqrt(-D) / (2 * A));
            const reTxt = re === 0 ? "" : `${f(re)} `;
            h += `<p>√Δ = √(${f(D)}) = ${f(Math.sqrt(-D))}·i &nbsp;→&nbsp; ${X} = (${f(-B)} ± ${f(Math.sqrt(-D))}i) / ${f(2 * A)}</p>`;
            raizesTxt.push([`${X}′`, `${reTxt}− ${f(im)}i`, NaN], [`${X}″`, `${reTxt}+ ${f(im)}i`, NaN]);
        }
        h += `<div class="res-cards">${raizesTxt.map(([n, v]) => `<div class="res-card"><span>${n}</span><strong>${v}</strong></div>`).join("")}
              <div class="res-card"><span>Soma S = −b/a</span><strong>${showF(b.neg().div(a))}</strong></div>
              <div class="res-card"><span>Produto P = c/a</span><strong>${showF(c.div(a))}</strong></div></div>`;

        if (biq) {
            // ----- Volta para x: x = ±√y -----
            h += `<h4>3. Volta para x (x² = y)</h4>`;
            if (D < 0) {
                h += `<p class="calc-err">Sem raízes reais em y, logo sem raízes reais em x.</p>`;
            } else {
                const ys = [...new Set(raizesTxt.map((r) => r[2]))];
                const xs = [];
                ys.forEach((y, i) => {
                    const yf = i === 0 ? r1 : r2;
                    if (y < 0) h += `<p>y = ${f(y)} &lt; 0 → não dá raiz real.</p>`;
                    else {
                        const s = yf ? sqrtFrac(yf) : null;
                        const txt = s ? showF(s) : f(Math.sqrt(y));
                        h += `<p>y = ${f(y)} → x = ±√${f(y)} = ±${txt}</p>`;
                        xs.push(-Math.sqrt(y), Math.sqrt(y));
                    }
                });
                const unicos = [...new Set(xs.map((x) => Number(x.toPrecision(12))))].sort((p, q) => p - q);
                h += `<div class="res-cards">${unicos.map((x, i) => `<div class="res-card"><span>x${["₁", "₂", "₃", "₄"][i]}</span><strong>${f(x)}</strong></div>`).join("")}</div>
                      <p class="calc-note">${unicos.length} raiz(es) real(is) distinta(s).</p>`;
                desenhar((x) => A * x ** 4 + B * x * x + C, [...unicos, 0, ...(unicos.length ? [] : [-2, 2])],
                    unicos.map((x) => ({ x, y: 0, color: "#ef4444" })).concat([{ x: 0, y: C, color: "#f59e0b", label: `(0; ${M.fmtTxt(C, 4)})` }]));
            }
            if (D < 0) graf.innerHTML = M.plot({ fns: [{ f: (x) => A * x ** 4 + B * x * x + C }], xmin: -3, xmax: 3 });
            return h;
        }

        // ----- Vértice, forma fatorada e gráfico -----
        const yv = delta.neg().div(a.mul(4));
        const XV = xv.toNumber(), YV = yv.toNumber();
        h += `<h4>3. Vértice e gráfico</h4>
              <div class="res-cards">
                <div class="res-card"><span>xᵥ = −b/2a</span><strong>${showF(xv)}</strong></div>
                <div class="res-card"><span>yᵥ = −Δ/4a</span><strong>${showF(yv)}</strong></div>
                <div class="res-card"><span>Concavidade</span><strong>${A > 0 ? "para cima ∪ (mínimo)" : "para baixo ∩ (máximo)"}</strong></div>
                <div class="res-card"><span>Corta o eixo y em</span><strong>(0; ${f(C)})</strong></div>
              </div>
              <p>Eixo de simetria: x = ${f(XV)}. Imagem: y ${A > 0 ? "≥" : "≤"} ${f(YV)}. Valor ${A > 0 ? "mínimo" : "máximo"} da função: ${f(YV)}.</p>
              <h4>4. Formas da equação</h4>
              <ul class="formas">
                <li><strong>Geral:</strong> ${eqTxt} = 0</li>
                <li><strong>Normalizada (÷ a):</strong> x² − Sx + P = ${poly([[1, "x²"], [b.div(a), "x"], [c.div(a), ""]])} = 0</li>
                <li><strong>Canônica:</strong> ${poly([[a, ""]]) === "1" ? "" : poly([[a, ""]]) === "−1" ? "−" : poly([[a, ""]]) + "·"}(x ${XV >= 0 ? "−" : "+"} ${f(Math.abs(XV))})² ${YV >= 0 ? "+" : "−"} ${f(Math.abs(YV))} = 0</li>
                <li><strong>Fatorada:</strong> ${D < 0 ? "não se fatora nos reais (Δ &lt; 0)" :
                    `${poly([[a, ""]]) === "1" ? "" : poly([[a, ""]]) === "−1" ? "−" : poly([[a, ""]])}${D === 0 ? `(x ${raizesTxt[0][2] >= 0 ? "−" : "+"} ${f(Math.abs(raizesTxt[0][2]))})²` : raizesTxt.map(([, , v]) => `(x ${v >= 0 ? "−" : "+"} ${f(Math.abs(v))})`).join("")} = 0`}</li>
              </ul>`;
        const pontos = [{ x: XV, y: YV, color: "#f59e0b", label: "V" }, { x: 0, y: C, color: "#14b8a6" }];
        raizesTxt.forEach(([n, , v]) => Number.isFinite(v) && pontos.push({ x: v, y: 0, color: "#ef4444", label: n }));
        desenhar((x) => A * x * x + B * x + C, [XV, ...raizesTxt.map((r) => r[2]), 0].filter(Number.isFinite), pontos);
        return h;
    };

    const FORMULAS = {
        coef: `<span>ax² + bx + c = 0</span><span class="f-sep">→</span><span>x = <span class="f-frac inline"><span class="f-num">−b ± √Δ</span><span class="f-den">2a</span></span></span><span class="f-sep">,</span><span>Δ = b² − 4ac</span>`,
        raizes: `<span>a(x − x′)(x − x″) = 0</span><span class="f-sep">→</span><span>ax² − a·S·x + a·P = 0</span>`,
        biq: `<span>ax⁴ + bx² + c = 0</span><span class="f-sep">→</span><span>y = x²: ay² + by + c = 0</span><span class="f-sep">→</span><span>x = ±√y</span>`,
    };

    const render = () => {
        document.querySelectorAll("#eq-modo button").forEach((b) => b.classList.toggle("active", b.dataset.modo === modo));
        $("eq-coef").hidden = modo === "raizes";
        $("eq-raiz").hidden = modo !== "raizes";
        $("eq-formula").innerHTML = FORMULAS[modo];
        try {
            let a, b, c, pre = "";
            if (modo === "raizes") {
                const ra = ler("eq-ra") ?? new Frac(1), r1 = ler("eq-r1"), r2 = ler("eq-r2");
                if (!ra || !r1 || !r2) throw new Error("Preencha a, x′ e x″ com números.");
                if (ra.isZero()) throw new Error("a precisa ser diferente de zero.");
                const S = r1.add(r2), P = r1.mul(r2);
                a = ra; b = ra.mul(S).neg(); c = ra.mul(P);
                pre = `<h4>Composição pelas raízes</h4>
                       <p>S = x′ + x″ = ${showF(S)} e P = x′ · x″ = ${showF(P)}</p>
                       <p>a(x − x′)(x − x″) = ax² − a·S·x + a·P → b = ${showF(b)}, c = ${showF(c)}</p>`;
            } else {
                a = ler("eq-a"); b = ler("eq-b"); c = ler("eq-c");
                if (a === undefined || b === undefined || c === undefined) throw new Error("Use números como 2, −1,5 ou 3/4.");
                a = a ?? new Frac(0); b = b ?? new Frac(0); c = c ?? new Frac(0);
            }
            out.innerHTML = pre + resolver(a, b, c, modo === "biq");
        } catch (e) {
            out.innerHTML = `<p class="calc-err">${M.esc(e.message)}</p>`;
            graf.innerHTML = "";
        }
    };

    $("eq-modo").addEventListener("click", (event) => {
        const btn = event.target.closest("[data-modo]");
        if (!btn) return;
        modo = btn.dataset.modo;
        M.store.set("eq:modo", modo);
        render();
    });
    ["eq-a", "eq-b", "eq-c", "eq-ra", "eq-r1", "eq-r2"].forEach((id) => $(id).addEventListener("input", render));
    render();
});
