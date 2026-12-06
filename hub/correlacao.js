// Correlação linear de Pearson e regressão linear simples (mínimos quadrados):
// tabela de somas, r, r², teste t de significância, retas y em função de x e x em função de y,
// previsão e gráfico de dispersão com a reta.
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    const E = M.est;
    if (!$("co-out") || !E) return;

    const EXEMPLOS = {
        massa: { nx: "Idade", ny: "Massa muscular", x: "71 64 43 67 56 73 68 56 76 65 45 58 45 53 49 78 73 68", y: "82 91 100 68 87 73 78 80 65 84 116 76 97 100 105 77 73 78", prev: "60" },
        estudo: { nx: "Horas de estudo", ny: "Nota", x: "1 2 3 4 5 6 7 8", y: "3,5 4 5,5 5 6,5 7,5 8 9", prev: "5,5" },
        temperatura: { nx: "Temperatura (°C)", ny: "Sorvetes vendidos", x: "18 20 22 24 26 28 30 32", y: "110 135 160 172 205 230 245 280", prev: "27" },
    };

    M.persist(["co-nx", "co-ny", "co-x", "co-y", "co-prev", "co-casas"]);
    if (!$("co-x").value.trim() && !$("co-y").value.trim()) {
        const ex = EXEMPLOS.massa;
        $("co-nx").value = ex.nx; $("co-ny").value = ex.ny; $("co-x").value = ex.x; $("co-y").value = ex.y; $("co-prev").value = ex.prev;
    }


    const LEGENDA = [
        "Somas usadas",
        ["Somas", "Σx, Σy, Σx², Σy², Σxy (cada x·y multiplica os valores do mesmo par)", "n = número de pares"],
        ["Termos auxiliares", "Sxx = nΣx² − (Σx)² · Syy = nΣy² − (Σy)² · Sxy = nΣxy − Σx·Σy", ""],
        "Correlação",
        ["Coeficiente de correlação de Pearson", "r = Sxy ÷ √(Sxx·Syy)", "de −1 a 1 · |r| &lt; 0,3 fraca · 0,3 a 0,7 moderada · ≥ 0,7 forte · ≥ 0,9 muito forte"],
        ["Coeficiente de determinação", "r² = r·r", "parte da variação de y explicada pela reta"],
        ["Teste t de r", "t = r·√(n − 2) ÷ √(1 − r²), com n − 2 graus de liberdade", "testa se a correlação da população pode ser zero"],
        ["p-valor", "p = 2·P(T &gt; |t|) na distribuição t de Student", "p &lt; 0,05: correlação significativa a 5%"],
        "Regressão linear (mínimos quadrados)",
        ["Inclinação", "a = Sxy ÷ Sxx", "quanto y muda quando x aumenta 1"],
        ["Intercepto", "b = ȳ − a·x̄", "valor de y quando x = 0"],
        ["Reta de y em função de x", "ŷ = a·x + b", "use para prever y"],
        ["Reta de x em função de y", "x̂ = a′·y + b′, com a′ = Sxy ÷ Syy e b′ = x̄ − a′·ȳ", "outra reta; só coincide com a primeira se |r| = 1"],
        ["Resíduo", "e = y − ŷ", "erro da reta em cada ponto"],
        ["Erro padrão da estimativa", "s<sub>e</sub> = √[Σe² ÷ (n − 2)]", "dispersão típica dos pontos em torno da reta"],
        ["Médias", "x̄ = Σx ÷ n · ȳ = Σy ÷ n", "a reta sempre passa por (x̄; ȳ)"],
    ];

    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;

    const classeR = (r) => {
        const a = Math.abs(r);
        const forca = a === 1 ? "perfeita" : a >= 0.9 ? "muito forte" : a >= 0.7 ? "forte" : a >= 0.3 ? "moderada" : a > 0 ? "fraca" : "nula";
        return a === 0 ? "correlação nula" : `correlação ${forca} ${r > 0 ? "positiva (quando x cresce, y cresce)" : "negativa (quando x cresce, y diminui)"}`;
    };

    const render = () => {
        const out = $("co-out"), graf = $("co-graf");
        const c = Number($("co-casas").value);
        const f = (x, k = c) => (Number.isFinite(x) ? M.fmt(x, k) : "—");
        const nx = $("co-nx").value.trim() || "x", ny = $("co-ny").value.trim() || "y";
        const X = E.lerLista($("co-x").value), Y = E.lerLista($("co-y").value);
        $("co-x").classList.toggle("bad", X.ruins.length > 0);
        $("co-y").classList.toggle("bad", Y.ruins.length > 0);
        const erros = [];
        if (X.ruins.length) erros.push(`Valores de x que não são números: ${X.ruins.slice(0, 6).join(", ")}`);
        if (Y.ruins.length) erros.push(`Valores de y que não são números: ${Y.ruins.slice(0, 6).join(", ")}`);
        if (!erros.length && X.vals.length !== Y.vals.length) erros.push(`x tem ${X.vals.length} valores e y tem ${Y.vals.length}: as duas listas precisam ter a mesma quantidade (um par por posição).`);
        if (!erros.length && X.vals.length < 3) erros.push("Informe pelo menos 3 pares (x, y).");
        if (erros.length) { out.innerHTML = `<p class="calc-err">${erros.map(M.esc).join("<br>")}</p>`; graf.innerHTML = ""; return; }

        const x = X.vals, y = Y.vals, n = x.length;
        const sx = E.soma(x), sy = E.soma(y);
        const sxy = E.soma(x.map((v, i) => v * y[i]));
        const sxx = E.soma(x.map((v) => v * v)), syy = E.soma(y.map((v) => v * v));
        const Sxx = n * sxx - sx * sx, Syy = n * syy - sy * sy, Sxy = n * sxy - sx * sy;
        if (Sxx === 0 || Syy === 0) {
            out.innerHTML = `<p class="calc-err">Todos os valores de ${Sxx === 0 ? "x" : "y"} são iguais: não há variação, então a correlação não é definida.</p>`;
            graf.innerHTML = "";
            return;
        }
        const r = Sxy / Math.sqrt(Sxx * Syy);
        const a = Sxy / Sxx, b = sy / n - a * (sx / n);          // y = a·x + b
        const a2 = Sxy / Syy, b2 = sx / n - a2 * (sy / n);       // x = a2·y + b2
        const df = n - 2;
        const rr = Math.min(r * r, 1);
        const t = rr < 1 ? (r * Math.sqrt(df)) / Math.sqrt(1 - rr) : Infinity;
        const pval = Number.isFinite(t) ? 2 * (1 - E.tCdf(Math.abs(t), df)) : 0;
        const prev = M.num($("co-prev").value);
        const sinal = (v) => (v < 0 ? ` − ${f(-v)}` : ` + ${f(v)}`);
        const residuos = x.map((v, i) => y[i] - (a * v + b));
        const se = Math.sqrt(E.soma(residuos.map((e) => e * e)) / df);

        let h = `<div class="res-banner ok"><strong>r = ${f(r, 4)} — ${classeR(r)}</strong>
            <span>Reta de regressão: ${M.esc(ny)} = ${f(a)}·${M.esc(nx)}${sinal(b)} · r² = ${f(rr * 100, 2)}% da variação de ${M.esc(ny)} é explicada por ${M.esc(nx)}.</span></div>`;
        h += `<div class="res-cards">
            ${card("Número de pares n", n)}
            ${card("Coeficiente de correlação r", f(r, 4), "Sxy ÷ √(Sxx·Syy)")}
            ${card("Coeficiente de determinação r²", f(rr, 4), `${f(rr * 100, 2)}%`)}
            ${card("Inclinação a", f(a), `cada 1 de ${M.esc(nx)} muda ${f(a)} em ${M.esc(ny)}`)}
            ${card("Intercepto b", f(b), `${M.esc(ny)} quando ${M.esc(nx)} = 0`)}
            ${card("Erro padrão da estimativa", f(se), "√(Σ resíduos² ÷ (n − 2))")}
            ${card("Teste t de r (H₀: ρ = 0)", `t = ${f(t, 4)}`, `p-valor = ${f(pval, 6)} · ${pval < 0.05 ? "correlação significativa a 5%" : "não significativa a 5%"}`)}
            ${card("Médias", `x̄ = ${f(sx / n)} · ȳ = ${f(sy / n)}`)}
        </div>`;
        if (Number.isFinite(prev)) {
            const yp = a * prev + b;
            const fora = prev < Math.min(...x) || prev > Math.max(...x);
            h += `<div class="res-cards">${card(`Previsão: ${M.esc(ny)} para ${M.esc(nx)} = ${f(prev)}`, f(yp), `${f(a)} × ${f(prev)}${sinal(b)}${fora ? " · ⚠ fora da faixa dos dados (extrapolação)" : ""}`)}
                ${card(`Previsão inversa: ${M.esc(nx)} para ${M.esc(ny)} = ${f(prev)}`, f(a2 * prev + b2), "pela reta de x em função de y")}</div>`;
        }
        h += `<h4>Fórmulas com os seus dados</h4>
            <ul class="formas">
                <li><strong>r</strong> = [nΣxy − Σx·Σy] ÷ √{[nΣx² − (Σx)²]·[nΣy² − (Σy)²]} = ${f(Sxy)} ÷ √(${f(Sxx)} × ${f(Syy)}) = <strong>${f(r, 6)}</strong></li>
                <li><strong>a</strong> = [nΣxy − Σx·Σy] ÷ [nΣx² − (Σx)²] = ${f(Sxy)} ÷ ${f(Sxx)} = <strong>${f(a, 6)}</strong></li>
                <li><strong>b</strong> = ȳ − a·x̄ = ${f(sy / n)} − (${f(a)}) × ${f(sx / n)} = <strong>${f(b, 6)}</strong></li>
                <li><strong>${M.esc(ny)} em função de ${M.esc(nx)}:</strong> y = ${f(a)}x${sinal(b)}</li>
                <li><strong>${M.esc(nx)} em função de ${M.esc(ny)}:</strong> x = ${f(a2)}y${sinal(b2)} <span class="calc-note">(outra reta: só coincide com a primeira se |r| = 1)</span></li>
            </ul>
            <details class="passos"><summary>Tabela de cálculo (x, y, x², y², x·y)</summary><div class="mat-wrap"><table class="prob-table">
                <thead><tr><th>i</th><th>x</th><th>y</th><th>x²</th><th>y²</th><th>x·y</th><th>ŷ = ax + b</th><th>resíduo y − ŷ</th></tr></thead><tbody>${
                x.map((v, i) => `<tr><td>${i + 1}</td><td>${f(v)}</td><td>${f(y[i])}</td><td>${f(v * v)}</td><td>${f(y[i] * y[i])}</td><td>${f(v * y[i])}</td><td>${f(a * v + b)}</td><td>${f(residuos[i])}</td></tr>`).join("")}
                <tr class="tot"><td><strong>Σ</strong></td><td class="res">${f(sx)}</td><td class="res">${f(sy)}</td><td class="res">${f(sxx)}</td><td class="res">${f(syy)}</td><td class="res">${f(sxy)}</td><td></td><td></td></tr></tbody></table></div></details>
            ${M.legenda(LEGENDA)}`;
        out.innerHTML = h;

        const xmin = Math.min(...x), xmax = Math.max(...x);
        const pad = (xmax - xmin) * 0.08 || 1;
        const pts = x.map((v, i) => ({ x: v, y: y[i], color: "#3b82f6" }));
        if (Number.isFinite(prev)) pts.push({ x: prev, y: a * prev + b, color: "#f59e0b", r: 6, label: `ŷ(${M.fmtTxt(prev, 2)}) = ${M.fmtTxt(a * prev + b, 2)}` });
        const lo = Math.min(xmin, Number.isFinite(prev) ? prev : xmin) - pad, hi = Math.max(xmax, Number.isFinite(prev) ? prev : xmax) + pad;
        graf.innerHTML = `<p class="plot-cap">Dispersão de ${M.esc(ny)} (vertical) × ${M.esc(nx)} (horizontal) e a reta de regressão</p>` +
            M.plot({ fns: [{ f: (t) => a * t + b }], points: pts, xmin: lo, xmax: hi });
    };

    ["co-nx", "co-ny", "co-x", "co-y", "co-prev"].forEach((id) => $(id).addEventListener("input", render));
    $("co-casas").addEventListener("change", render);
    $("co-troca").addEventListener("click", () => {
        [$("co-x").value, $("co-y").value] = [$("co-y").value, $("co-x").value];
        [$("co-nx").value, $("co-ny").value] = [$("co-ny").value, $("co-nx").value];
        ["co-x", "co-y", "co-nx", "co-ny"].forEach((id) => $(id).dispatchEvent(new Event("input")));
    });
    $("co-exemplo").addEventListener("change", () => {
        const ex = EXEMPLOS[$("co-exemplo").value];
        $("co-exemplo").value = "";
        if (!ex) return;
        $("co-nx").value = ex.nx; $("co-ny").value = ex.ny; $("co-x").value = ex.x; $("co-y").value = ex.y; $("co-prev").value = ex.prev;
        ["co-nx", "co-ny", "co-x", "co-y", "co-prev"].forEach((id) => $(id).dispatchEvent(new Event("input")));
    });
    render();
})();
