// Interpolação polinomial de Newton por diferenças divididas (2 a 15 pontos), com frações exatas.
// Mostra a tabela de diferenças, os coeficientes a0…an, o polinômio de Newton e expandido,
// o valor em vários x (com cada termo), a conferência por Lagrange e o gráfico.
window.MATHACS.aoCarregar("interpolacao", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    const { Frac } = M;

    const MAXP = 15;
    const grid = $("ip-grid");
    const out = $("ip-out");
    const graf = $("ip-graf");
    const ZERO = new Frac(0), ONE = new Frac(1);
    const sub = (i) => String(i).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);
    const sup = (i) => String(i).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);

    const EXEMPLOS = {
        planilha: { x: "1,6", pts: [["1,5", "88,39"], ["1,75", "65,3"], ["2", "50"], ["2,25", "39,5"], ["2,5", "32"]] },
        quadrado: { x: "1,5", pts: [["0", "1"], ["1", "3"], ["2", "7"]] },
        seno: { x: "45; 75", pts: [["0", "0"], ["30", "0,5"], ["60", "0,8660254038"], ["90", "1"]] },
        runge: { x: "0,9; 0,95", pts: [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => [`${k}/4`, `16/${16 + 25 * k * k}`]) },
    };

    $("ip-n").innerHTML = Array.from({ length: MAXP - 1 }, (_, i) => `<option>${i + 2}</option>`).join("");
    M.persist(["ip-x", "ip-casas"]);
    let pts = M.store.get("ip:pts", null);
    if (!Array.isArray(pts) || pts.length < 2) pts = EXEMPLOS.planilha.pts.map((p) => p.slice());

    const montarGrid = () => {
        $("ip-n").value = String(pts.length);
        grid.innerHTML = `<thead><tr><th>Ponto</th><th>x</th><th>y = f(x)</th></tr></thead><tbody>${pts.map(([x, y], i) => `
            <tr><th>${i + 1}</th>
            <td><input type="text" inputmode="decimal" data-i="${i}" data-c="0" value="${M.esc(x)}" aria-label="x do ponto ${i + 1}"></td>
            <td><input type="text" inputmode="decimal" data-i="${i}" data-c="1" value="${M.esc(y)}" aria-label="y do ponto ${i + 1}"></td></tr>`).join("")}</tbody>`;
    };

    const salvar = () => {
        grid.querySelectorAll("input").forEach((inp) => (pts[inp.dataset.i][inp.dataset.c] = inp.value));
        M.store.set("ip:pts", pts);
    };

    // Avalia o polinômio na forma de Newton (esquema de Horner aninhado), exato.
    const newtonEval = (a, xs, t) => {
        let p = a[a.length - 1];
        for (let k = a.length - 2; k >= 0; k--) p = p.mul(t.sub(xs[k])).add(a[k]);
        return p;
    };
    const lagrange = (xs, ys, t) => xs.reduce((acc, xi, i) => {
        let L = ONE;
        xs.forEach((xj, j) => { if (j !== i) L = L.mul(t.sub(xj)).div(xi.sub(xj)); });
        return acc.add(ys[i].mul(L));
    }, ZERO);

    const render = () => {
        salvar();
        const casas = Number($("ip-casas").value);
        const d = (fr) => fr.toDecimal(casas);
        const xs = [], ys = [];
        const erros = [];
        pts.forEach(([x, y], i) => {
            const fx = Frac.parse(x), fy = Frac.parse(y);
            if (!fx || !fy) erros.push(`Ponto ${i + 1}: preencha x e y com números`);
            else { xs.push(fx); ys.push(fy); }
        });
        grid.querySelectorAll("input").forEach((inp) => inp.classList.toggle("bad", !Frac.parse(inp.value)));
        for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++)
            if (xs[i].eq(xs[j])) erros.push(`Os pontos ${i + 1} e ${j + 1} têm o mesmo x (${d(xs[i])}): cada x deve aparecer uma vez só.`);
        if (erros.length) { out.innerHTML = `<p class="calc-err">${erros.map(M.esc).join("<br>")}</p>`; graf.innerHTML = ""; return; }

        const n = xs.length;
        // Tabela de diferenças divididas: dd[k][i] = f[x_i, …, x_{i+k}]
        const dd = [ys.slice()];
        for (let k = 1; k < n; k++) {
            dd.push([]);
            for (let i = 0; i + k < n; i++) dd[k].push(dd[k - 1][i + 1].sub(dd[k - 1][i]).div(xs[i + k].sub(xs[i])));
        }
        const a = dd.map((col) => col[0]);
        let grau = n - 1;
        while (grau > 0 && a[grau].isZero()) grau--;

        // Forma expandida: coeficientes c0 + c1 x + … (Horner sobre a forma de Newton)
        let c = [a[n - 1]];
        for (let k = n - 2; k >= 0; k--) {
            const nc = Array(c.length + 1).fill(ZERO);
            c.forEach((ci, i) => { nc[i + 1] = nc[i + 1].add(ci); nc[i] = nc[i].sub(ci.mul(xs[k])); });
            nc[0] = nc[0].add(a[k]);
            c = nc;
        }
        const expandida = c.map((ci, i) => [ci, i]).reverse().filter(([ci]) => !ci.isZero()).map(([ci, i], idx) => {
            const neg = ci.sign() < 0;
            const abs = d(ci.abs());
            const v = i === 0 ? abs : `${abs === "1" ? "" : abs}x${i > 1 ? sup(i) : ""}`;
            return idx === 0 ? (neg ? "−" : "") + v : `${neg ? " − " : " + "}${v}`;
        }).join("") || "0";

        let h = `<h4>Tabela de diferenças divididas</h4><div class="mat-wrap"><table class="prob-table dd-table"><thead><tr><th>i</th><th>x</th><th>y (ordem 0)</th>${
            Array.from({ length: n - 1 }, (_, k) => `<th>Ordem ${k + 1}</th>`).join("")}</tr></thead><tbody>${
            xs.map((x, i) => `<tr><td>${i + 1}</td><td>${d(x)}</td>${dd.map((col, k) => (i < col.length ? `<td class="${i === 0 ? "coef" : ""}">${d(col[i])}${i === 0 ? `<small>a${sub(k)}</small>` : ""}</td>` : "<td></td>")).join("")}</tr>`).join("")
        }</tbody></table></div>
        <p class="calc-note">Cada valor é (vizinho de baixo − este) ÷ (x da ponta de baixo − x da ponta de cima). A primeira linha (destacada) traz os coeficientes a₀, a₁, …, a${sub(n - 1)}.</p>`;

        const newtonTxt = a.map((ak, k) => {
            if (k > 0 && ak.isZero()) return "";
            const fat = xs.slice(0, k).map((xj) => (xj.isZero() ? "x" : `(x ${xj.sign() < 0 ? "+" : "−"} ${d(xj.abs())})`)).join("");
            const neg = ak.sign() < 0;
            const coef = d(ak.abs());
            const t = k === 0 ? (neg ? "−" : "") + coef : `${neg ? " − " : " + "}${coef}·${fat}`;
            return t;
        }).join("");

        h += `<h4>Polinômio interpolador (grau ${grau})</h4>
              <ul class="formas">
                <li><strong>Forma de Newton:</strong> P(x) = ${newtonTxt}</li>
                <li><strong>Forma expandida:</strong> P(x) = ${expandida}</li>
              </ul>`;

        // Valores a interpolar
        const alvos = $("ip-x").value.split(";").map((s) => s.trim()).filter(Boolean);
        const lo = xs.reduce((m, x) => (x.cmp(m) < 0 ? x : m)), hi = xs.reduce((m, x) => (x.cmp(m) > 0 ? x : m));
        const res = [];
        let detalhe = "";
        alvos.forEach((s, idx) => {
            const t = Frac.parse(s);
            if (!t) { res.push(`<tr><td>${M.esc(s)}</td><td colspan="3" class="calc-err">não é um número</td></tr>`); return; }
            const p = newtonEval(a, xs, t);
            const ok = lagrange(xs, ys, t).eq(p);
            const fora = t.cmp(lo) < 0 || t.cmp(hi) > 0;
            res.push(`<tr><td>${d(t)}</td><td class="res">${d(p)}</td><td>${fora ? '<span class="calc-err">extrapolação</span>' : "interpolação"}</td><td class="${ok ? "ok" : "calc-err"}">${ok ? "✔ confere" : "✘"}</td></tr>`);
            if (idx === 0) {
                let prod = ONE;
                const termos = a.map((ak, k) => {
                    if (k > 0) prod = prod.mul(t.sub(xs[k - 1]));
                    const fat = xs.slice(0, k).map((xj) => `(${d(t)} ${xj.sign() < 0 ? "+" : "−"} ${d(xj.abs())})`).join("·");
                    return `<tr><td>a${sub(k)}${k ? "·" + fat : ""}</td><td>${d(ak)}${k ? ` × ${d(prod)}` : ""}</td><td class="res">${d(ak.mul(prod))}</td></tr>`;
                });
                detalhe = `<details class="passos" open><summary>Cálculo de P(${d(t)}) termo a termo</summary>
                    <table class="prob-table"><thead><tr><th>Termo</th><th>Conta</th><th>Valor</th></tr></thead><tbody>${termos.join("")}
                    <tr><td colspan="2"><strong>P(${d(t)}) = soma dos termos</strong></td><td class="res"><strong>${d(p)}</strong></td></tr></tbody></table></details>`;
            }
            res.push({ t: t.toNumber(), p: p.toNumber() });
        });
        const linhas = res.filter((r) => typeof r === "string");
        if (linhas.length) {
            h += `<h4>Valores interpolados</h4><table class="prob-table"><thead><tr><th>x</th><th>P(x)</th><th>Tipo</th><th>Lagrange</th></tr></thead><tbody>${linhas.join("")}</tbody></table>${detalhe}`;
            if (res.some((r) => typeof r === "string" && r.includes("extrapolação")))
                h += `<p class="calc-note">⚠ Fora do intervalo [${d(lo)}; ${d(hi)}] o polinômio está extrapolando: o erro pode ser grande.</p>`;
        }
        if (n >= 8) h += `<p class="calc-note">Com muitos pontos o polinômio pode oscilar perto das pontas (fenômeno de Runge). Prefira usar só os pontos mais próximos do x procurado.</p>`;
        out.innerHTML = h;

        // Gráfico
        const cn = c.map((ci) => ci.toNumber());
        const P = (x) => cn.reduceRight((acc, ci) => acc * x + ci, 0);
        const xn = xs.map((x) => x.toNumber());
        const alvosN = res.filter((r) => typeof r === "object");
        const todos = [...xn, ...alvosN.map((r) => r.t)];
        const xmin = Math.min(...todos), xmax = Math.max(...todos);
        const pad = (xmax - xmin) * 0.08 || 1;
        graf.innerHTML = M.plot({
            fns: [{ f: P }],
            points: [
                ...xn.map((x, i) => ({ x, y: ys[i].toNumber(), color: "#3b82f6" })),
                ...alvosN.map((r) => ({ x: r.t, y: r.p, color: "#f59e0b", r: 6, label: `P(${M.fmtTxt(r.t, 4)}) = ${M.fmtTxt(r.p, 4)}` })),
            ],
            xmin: xmin - pad, xmax: xmax + pad,
        });
    };

    grid.addEventListener("input", render);
    grid.addEventListener("focusin", (e) => e.target.select?.());
    grid.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        const inp = event.target.closest("input");
        if (!inp) return;
        event.preventDefault();
        const i = Number(inp.dataset.i), c = Number(inp.dataset.c);
        const prox = c === 0 ? [i, 1] : [i + 1, 0];
        grid.querySelector(`input[data-i="${prox[0]}"][data-c="${prox[1]}"]`)?.focus();
    });
    ["ip-x", "ip-casas"].forEach((id) => $(id).addEventListener(id === "ip-x" ? "input" : "change", render));
    $("ip-n").addEventListener("change", () => {
        salvar();
        const k = Number($("ip-n").value);
        pts = Array.from({ length: k }, (_, i) => pts[i] || ["", ""]);
        montarGrid();
        render();
    });
    $("ip-exemplo").addEventListener("change", () => {
        const ex = EXEMPLOS[$("ip-exemplo").value];
        $("ip-exemplo").value = "";
        if (!ex) return;
        pts = ex.pts.map((p) => p.slice());
        montarGrid();
        $("ip-x").value = ex.x;
        $("ip-x").dispatchEvent(new Event("input")); // salva o campo e recalcula
    });

    montarGrid();
    render();
});
