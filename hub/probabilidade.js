// Probabilidade: distribuição normal (probabilidades e inversa, com a área no gráfico),
// garantia e lucro esperado (comparação de produtos), distribuições binomial e de Poisson
// e análise combinatória (fatorial, arranjo, permutação, combinação) com números exatos (BigInt).
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    const E = M.est;
    if (!$("pb-modo") || !E) return;

    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;
    const f = (x, c = 6) => (Number.isFinite(x) ? M.fmt(x, c) : "—");
    const pct = (p, c = 4) => (Number.isFinite(p) ? M.fmt(p * 100, c) + "%" : "—");


    // ----- Legendas: como cada índice é calculado -----
    const LEG_NORMAL = [
        ["Escore z (padronização)", "z = (x − μ) ÷ σ", "a quantos desvios padrão x está da média"],
        ["Probabilidade acumulada", "Φ(z) = área sob a curva normal padrão à esquerda de z", "P(X &lt; x) = Φ(z)"],
        ["Maior que a", "P(X &gt; a) = 1 − Φ(z<sub>a</sub>)", ""],
        ["Entre a e b", "P(a &lt; X &lt; b) = Φ(z<sub>b</sub>) − Φ(z<sub>a</sub>)", ""],
        ["Fora de a e b", "P(X &lt; a ou X &gt; b) = 1 − [Φ(z<sub>b</sub>) − Φ(z<sub>a</sub>)]", ""],
        ["Densidade (altura da curva)", "f(x) = e<sup>−z²/2</sup> ÷ (σ·√(2π))", "não é probabilidade; dá a forma do sino"],
        ["Valor com p% abaixo (inversa)", "x = μ + z·σ, onde Φ(z) = p", "z = Φ⁻¹(p)"],
        ["Valor com p% acima", "x = μ + z·σ, onde Φ(z) = 1 − p", ""],
        ["Intervalo central com p%", "μ ± z·σ, onde z = Φ⁻¹(0,5 + p/2)", "cada cauda fica com (1 − p)/2"],
    ];
    const LEG_GARANTIA = [
        ["Escore z da garantia", "z = (garantia − μ) ÷ σ", "μ = vida média, σ = desvio padrão da vida útil"],
        ["Probabilidade de troca", "P(troca) = P(vida &lt; garantia) = Φ(z)", "fração das unidades que falham dentro da garantia"],
        ["Lucro esperado por unidade", "E = [1 − P(troca)]·lucro − P(troca)·prejuízo", "média do resultado por unidade vendida"],
        ["Garantia máxima", "g = μ + Φ⁻¹(p<sub>máx</sub>)·σ", "maior garantia com no máximo p<sub>máx</sub> de trocas"],
    ];
    const LEG_BINOMIAL = [
        "Binomial (n tentativas, probabilidade p de sucesso em cada)",
        ["Probabilidade de k sucessos", "P(X = k) = C(n, k)·pᵏ·qⁿ⁻ᵏ, com q = 1 − p", "C(n, k) = n! ÷ [k!(n − k)!]"],
        ["Acumuladas", "P(X ≤ k) = P(X = 0) + … + P(X = k) · P(X ≥ k) = 1 − P(X ≤ k − 1)", ""],
        ["Média, variância e desvio", "μ = n·p · σ² = n·p·q · σ = √(n·p·q)", ""],
        ["Aproximação pela normal", "quando n·p ≥ 5 e n·q ≥ 5: P(X ≤ k) ≈ Φ[(k + 0,5 − μ) ÷ σ]", "±0,5 = correção de continuidade"],
        "Poisson (ocorrências num intervalo, média λ)",
        ["Probabilidade de k ocorrências", "P(X = k) = e<sup>−λ</sup>·λᵏ ÷ k!", ""],
        ["Média e variância", "μ = σ² = λ", ""],
    ];
    const LEG_CONTAGEM = [
        ["Fatorial", "n! = n·(n − 1)·…·2·1, com 0! = 1", ""],
        ["Permutação simples", "P<sub>n</sub> = n!", "ordenar n elementos distintos"],
        ["Arranjo simples", "A(n, p) = n! ÷ (n − p)!", "escolher p em ordem (a ordem importa)"],
        ["Combinação simples", "C(n, p) = n! ÷ [p!·(n − p)!]", "escolher p sem ordem"],
        ["Arranjo com repetição", "AR(n, p) = nᵖ", "cada uma das p posições tem n opções"],
        ["Combinação com repetição", "CR(n, p) = C(n + p − 1, p)", "escolher p podendo repetir"],
        ["Permutação circular", "PC(n) = (n − 1)!", "posições em roda"],
        ["Permutação com repetição", "P = N! ÷ (a!·b!·…), N = a + b + …", "a, b, … = quantas vezes cada elemento se repete"],
        ["Princípio fundamental da contagem", "total = n₁ × n₂ × … × n<sub>k</sub>", "n<sub>i</sub> = opções da etapa i"],
    ];

    // ----- Abas -----
    const ABAS = ["normal", "garantia", "binomial", "contagem"];
    let aba = M.store.get("pb:aba", "normal");
    const mostrarAba = (nome) => {
        aba = ABAS.includes(nome) ? nome : "normal";
        M.store.set("pb:aba", aba);
        ABAS.forEach((a) => ($(`pb-${a}`).hidden = a !== aba));
        $("pb-modo").querySelectorAll("button").forEach((b) => {
            b.classList.toggle("active", b.dataset.modo === aba);
            b.setAttribute("aria-selected", String(b.dataset.modo === aba));
        });
        render();
    };
    $("pb-modo").addEventListener("click", (e) => {
        const b = e.target.closest("[data-modo]");
        if (b) mostrarAba(b.dataset.modo);
    });

    // ==================== Normal ====================
    /** Curva normal com regiões sombreadas [[lo, hi], …] (use ±Infinity nas caudas). */
    const curvaNormal = (mu, sg, regioes, marcas = []) => {
        const w = 640, h = 300, L = 14, R = 14, T = 14, B = 34;
        let xmin = mu - 4 * sg, xmax = mu + 4 * sg;
        marcas.forEach((m) => { if (Number.isFinite(m)) { xmin = Math.min(xmin, m - sg * 0.5); xmax = Math.max(xmax, m + sg * 0.5); } });
        const ymax = E.normPdf(0) / sg * 1.1;
        const sx = (x) => L + ((x - xmin) / (xmax - xmin)) * (w - L - R);
        const sy = (y) => T + ((ymax - y) / ymax) * (h - T - B);
        const pdf = (x) => E.normPdf((x - mu) / sg) / sg;
        const N = 300;
        const caminho = (a, b) => {
            a = Math.max(a, xmin); b = Math.min(b, xmax);
            if (!(b > a)) return "";
            let d = `M${sx(a).toFixed(1)} ${sy(0).toFixed(1)}`;
            for (let i = 0; i <= N; i++) { const x = a + ((b - a) * i) / N; d += `L${sx(x).toFixed(1)} ${sy(pdf(x)).toFixed(1)}`; }
            return `${d}L${sx(b).toFixed(1)} ${sy(0).toFixed(1)}Z`;
        };
        let g = regioes.map(([a, b]) => `<path class="pl-area" d="${caminho(a, b)}"/>`).join("");
        let d = "";
        for (let i = 0; i <= N; i++) { const x = xmin + ((xmax - xmin) * i) / N; d += `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(pdf(x)).toFixed(1)}`; }
        g += `<path class="pl-curve" d="${d}"/>`;
        g += `<line class="pl-axis" x1="${L}" x2="${w - R}" y1="${sy(0)}" y2="${sy(0)}"/>`;
        for (let k = -4; k <= 4; k++) {
            const x = mu + k * sg;
            if (x < xmin || x > xmax) continue;
            g += `<line class="pl-grid" x1="${sx(x)}" x2="${sx(x)}" y1="${sy(0)}" y2="${sy(0) + 5}"/><text class="pl-tick" x="${sx(x)}" y="${h - B + 16}" text-anchor="middle">${M.esc(M.fmtTxt(x, 4))}</text>`;
            g += `<text class="pl-tick pl-z" x="${sx(x)}" y="${h - B + 29}" text-anchor="middle">${k === 0 ? "μ" : (k > 0 ? "+" : "−") + Math.abs(k) + "σ"}</text>`;
        }
        marcas.filter(Number.isFinite).forEach((m) => {
            g += `<line class="pl-mark" x1="${sx(m)}" x2="${sx(m)}" y1="${T}" y2="${sy(0)}"/><text class="pl-label" x="${sx(m) + 4}" y="${T + 12}">${M.esc(M.fmtTxt(m, 4))}</text>`;
        });
        return `<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="Curva normal">${g}</svg>`;
    };

    const EX_NORMAL = {
        lig1: { mu: "8", s: "2", tipo: "menor", a: "5" },
        lig2: { mu: "8", s: "2", tipo: "maior", a: "9,5" },
        lig3: { mu: "8", s: "2", tipo: "entre", a: "7", b: "10" },
        lig4: { mu: "8", s: "2", tipo: "inversa", p: "75" },
        qi: { mu: "100", s: "15", tipo: "central", p: "95" },
    };

    const atualizaCamposNormal = () => {
        const t = $("nm-tipo").value;
        const inv = t === "inversa" || t === "inversa-sup" || t === "central";
        $("nm-a-lab").hidden = inv;
        $("nm-b-lab").hidden = !(t === "entre" || t === "fora");
        $("nm-p-lab").hidden = !inv;
        $("nm-a-txt").textContent = t === "entre" || t === "fora" ? "a (limite inferior)" : "a";
    };

    const renderNormal = () => {
        atualizaCamposNormal();
        const out = $("nm-out"), graf = $("nm-graf");
        const mu = M.num($("nm-mu").value), sg = M.num($("nm-s").value);
        const t = $("nm-tipo").value;
        if (!Number.isFinite(mu) || !(sg > 0)) { out.innerHTML = `<p class="calc-err">Informe a média μ e um desvio padrão σ maior que zero.</p>`; graf.innerHTML = ""; return; }
        const z = (x) => (x - mu) / sg;
        const ztxt = (x, nome) => `z${nome ? "<sub>" + nome + "</sub>" : ""} = (${f(x)} − ${f(mu)}) ÷ ${f(sg)} = <strong>${f(z(x), 4)}</strong>`;
        let h = "";
        if (t === "inversa" || t === "inversa-sup" || t === "central") {
            const p = M.num($("nm-p").value) / 100;
            if (!(p > 0 && p < 1)) { out.innerHTML = `<p class="calc-err">A probabilidade deve estar entre 0 e 100% (sem incluir).</p>`; graf.innerHTML = ""; return; }
            if (t === "central") {
                const zc = E.normInv(0.5 + p / 2);
                const a = mu - zc * sg, b = mu + zc * sg;
                h = `<div class="res-banner ok"><strong>${pct(p, 2)} dos valores ficam entre ${f(a, 4)} e ${f(b, 4)}</strong><span>Intervalo central: μ ± z·σ = ${f(mu)} ± ${f(zc, 4)} × ${f(sg)}</span></div>
                    <div class="res-cards">${card("z (cada cauda com " + pct((1 - p) / 2, 3) + ")", f(zc, 4))}${card("Limite inferior", f(a, 4))}${card("Limite superior", f(b, 4))}</div>`;
                graf.innerHTML = curvaNormal(mu, sg, [[a, b]], [a, b]);
            } else {
                const pe = t === "inversa" ? p : 1 - p;
                const zc = E.normInv(pe);
                const x = mu + zc * sg;
                h = `<div class="res-banner ok"><strong>x = ${f(x, 4)}</strong><span>${t === "inversa" ? `${pct(p, 2)} dos valores ficam abaixo de ${f(x, 4)}` : `${pct(p, 2)} dos valores ficam acima de ${f(x, 4)}`}.</span></div>
                    <div class="res-cards">${card(`z tal que Φ(z) = ${pct(pe, 2)}`, f(zc, 4))}${card("x = μ + z·σ", `${f(mu)} + (${f(zc, 4)}) × ${f(sg)} = ${f(x, 4)}`)}</div>`;
                graf.innerHTML = curvaNormal(mu, sg, [t === "inversa" ? [-Infinity, x] : [x, Infinity]], [x]);
            }
            out.innerHTML = h + M.legenda(LEG_NORMAL);
            return;
        }
        const a = M.num($("nm-a").value);
        if (!Number.isFinite(a)) { out.innerHTML = `<p class="calc-err">Informe o valor de a.</p>`; graf.innerHTML = ""; return; }
        let p, passos, reg, marcas = [a], titulo;
        const Fa = E.normCdf(z(a));
        if (t === "menor") {
            p = Fa; reg = [[-Infinity, a]];
            titulo = `P(X < ${f(a)})`;
            passos = [ztxt(a), `P(X < ${f(a)}) = Φ(${f(z(a), 4)}) = <strong>${f(p, 6)}</strong>`];
        } else if (t === "maior") {
            p = 1 - Fa; reg = [[a, Infinity]];
            titulo = `P(X > ${f(a)})`;
            passos = [ztxt(a), `Φ(${f(z(a), 4)}) = ${f(Fa, 6)}`, `P(X > ${f(a)}) = 1 − Φ(z) = 1 − ${f(Fa, 6)} = <strong>${f(p, 6)}</strong>`];
        } else {
            const b = M.num($("nm-b").value);
            if (!Number.isFinite(b)) { out.innerHTML = `<p class="calc-err">Informe o valor de b.</p>`; graf.innerHTML = ""; return; }
            const lo = Math.min(a, b), hi = Math.max(a, b);
            const Flo = E.normCdf(z(lo)), Fhi = E.normCdf(z(hi));
            marcas = [lo, hi];
            if (t === "entre") {
                p = Fhi - Flo; reg = [[lo, hi]];
                titulo = `P(${f(lo)} < X < ${f(hi)})`;
                passos = [ztxt(lo, "1"), ztxt(hi, "2"), `Φ(z₂) − Φ(z₁) = ${f(Fhi, 6)} − ${f(Flo, 6)} = <strong>${f(p, 6)}</strong>`];
            } else {
                p = 1 - (Fhi - Flo); reg = [[-Infinity, lo], [hi, Infinity]];
                titulo = `P(X < ${f(lo)} ou X > ${f(hi)})`;
                passos = [ztxt(lo, "1"), ztxt(hi, "2"), `1 − [Φ(z₂) − Φ(z₁)] = 1 − (${f(Fhi, 6)} − ${f(Flo, 6)}) = <strong>${f(p, 6)}</strong>`];
            }
        }
        h = `<div class="res-banner ok"><strong>${titulo} = ${f(p, 6)} = ${pct(p)}</strong><span>Área sombreada sob a curva normal com μ = ${f(mu)} e σ = ${f(sg)}.</span></div>
            <ol class="formas">${passos.map((s) => `<li>${s}</li>`).join("")}</ol>
            <div class="res-cards">${card("Probabilidade", pct(p))}${card("Densidade f(a) (altura da curva)", f(E.normPdf(z(a)) / sg, 6), "e^(−z²/2) ÷ (σ·√2π)")}${card("Acumulada Φ(z) até a", f(Fa, 6), `z = ${f(z(a), 4)}`)}</div>`;
        out.innerHTML = h + M.legenda(LEG_NORMAL);
        graf.innerHTML = curvaNormal(mu, sg, reg, marcas);
    };

    // ==================== Garantia ====================
    let prods = M.store.get("pb:prod", null);
    if (!Array.isArray(prods) || prods.length < 1) prods = [["A (comum)", "10", "2", "6", "1200", "2500"], ["B (luxo)", "11", "3", "6", "2100", "7000"]];
    const ggrid = $("ga-grid");
    const montarGar = () => {
        $("ga-n").value = String(prods.length);
        ggrid.innerHTML = `<thead><tr><th>#</th><th>Produto</th><th>Vida média μ</th><th>Desvio σ</th><th>Garantia</th><th>Lucro (sem troca)</th><th>Prejuízo (troca)</th></tr></thead><tbody>${
            prods.map((p, i) => `<tr><th>${i + 1}</th>${[0, 1, 2, 3, 4, 5].map((c) => `<td><input type="text" ${c ? 'inputmode="decimal"' : ""} data-i="${i}" data-c="${c}" value="${M.esc(p[c] ?? "")}"></td>`).join("")}</tr>`).join("")}</tbody>`;
    };
    const renderGar = () => {
        ggrid.querySelectorAll("input").forEach((inp) => (prods[inp.dataset.i][inp.dataset.c] = inp.value));
        M.store.set("pb:prod", prods);
        const out = $("ga-out");
        const maxT = M.num($("ga-max").value) / 100;
        const itens = prods.map((p, i) => ({ nome: p[0] || `Produto ${i + 1}`, mu: M.num(p[1]), s: M.num(p[2]), g: M.num(p[3]), L: M.num(p[4]), P: M.num(p[5]) }))
            .filter((p) => [p.mu, p.s, p.g].every(Number.isFinite) && p.s > 0);
        if (!itens.length) { out.innerHTML = `<p class="calc-note">Preencha vida média, desvio padrão (> 0) e garantia de pelo menos um produto.</p>`; return; }
        itens.forEach((p) => {
            p.z = (p.g - p.mu) / p.s;
            p.pf = E.normCdf(p.z);
            p.E = Number.isFinite(p.L) && Number.isFinite(p.P) ? (1 - p.pf) * p.L - p.pf * p.P : NaN;
            p.gmax = maxT > 0 && maxT < 1 ? p.mu + E.normInv(maxT) * p.s : NaN;
        });
        const comE = itens.filter((p) => Number.isFinite(p.E));
        const melhor = comE.length ? comE.reduce((m, p) => (p.E > m.E ? p : m)) : null;
        out.innerHTML = `${melhor ? `<div class="res-banner ok"><strong>Mais vantajoso: ${M.esc(melhor.nome)} — lucro esperado de ${f(melhor.E, 2)} por unidade</strong>
            <span>Lucro esperado = (1 − P(troca)) × lucro − P(troca) × prejuízo, com P(troca) = P(vida &lt; garantia).</span></div>` : ""}
            <div class="mat-wrap"><table class="prob-table"><thead><tr><th>Produto</th><th>z = (garantia − μ) ÷ σ</th><th>P(troca na garantia)</th><th>Lucro esperado</th>${Number.isFinite(maxT) && maxT > 0 && maxT < 1 ? `<th>Garantia máx. p/ ${pct(maxT, 2)} de trocas</th>` : ""}</tr></thead><tbody>${
            itens.map((p) => `<tr${p === melhor ? ' class="modal-row"' : ""}><td><strong>${M.esc(p.nome)}</strong></td><td>(${f(p.g)} − ${f(p.mu)}) ÷ ${f(p.s)} = ${f(p.z, 4)}</td><td class="res">${pct(p.pf, 2)}</td>
                <td class="res">${Number.isFinite(p.E) ? `(1 − ${f(p.pf, 4)}) × ${f(p.L)} − ${f(p.pf, 4)} × ${f(p.P)} = <strong>${f(p.E, 2)}</strong>` : "—"}</td>
                ${Number.isFinite(p.gmax) ? `<td>${f(p.gmax, 3)}</td>` : ""}</tr>`).join("")}</tbody></table></div>
            <p class="calc-note">Supõe que a vida útil segue a distribuição normal. A última coluna diz qual garantia (no máximo) mantém a proporção de trocas no limite informado: garantia = μ + z·σ.</p>${M.legenda(LEG_GARANTIA)}`;
    };

    // ==================== Binomial / Poisson ====================
    const lnC = (n, k) => E.lgamma(n + 1) - E.lgamma(k + 1) - E.lgamma(n - k + 1);
    const pmfBin = (n, p, k) => {
        if (k < 0 || k > n) return 0;
        if (p === 0) return k === 0 ? 1 : 0;
        if (p === 1) return k === n ? 1 : 0;
        return Math.exp(lnC(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
    };
    const pmfPoi = (l, k) => (k < 0 ? 0 : l === 0 ? (k === 0 ? 1 : 0) : Math.exp(-l + k * Math.log(l) - E.lgamma(k + 1)));
    const combBig = (n, k) => {
        n = BigInt(n); k = BigInt(k);
        if (k < 0n || k > n) return 0n;
        if (k > n - k) k = n - k;
        let r = 1n;
        for (let i = 1n; i <= k; i++) r = (r * (n - k + i)) / i;
        return r;
    };

    const atualizaCamposBin = () => {
        const poi = $("bi-dist").value === "poisson";
        $("bi-n-lab").hidden = poi;
        $("bi-p-lab").hidden = poi;
        $("bi-l-lab").hidden = !poi;
        $("bi-k2-lab").hidden = $("bi-tipo").value !== "entre";
    };

    const renderBin = () => {
        atualizaCamposBin();
        const out = $("bi-out"), graf = $("bi-graf");
        const poi = $("bi-dist").value === "poisson";
        const tipo = $("bi-tipo").value;
        const k1 = M.num($("bi-k").value), k2 = M.num($("bi-k2").value);
        let n = 0, p = 0, lam = 0, pmf, media, vari, kmax;
        if (poi) {
            lam = M.num($("bi-l").value);
            if (!(lam >= 0) || lam > 1e6) { out.innerHTML = `<p class="calc-err">Informe λ (média de ocorrências) ≥ 0.</p>`; graf.innerHTML = ""; return; }
            pmf = (k) => pmfPoi(lam, k); media = lam; vari = lam;
            kmax = Math.ceil(lam + 6 * Math.sqrt(lam) + 6);
        } else {
            n = M.num($("bi-n").value);
            p = M.num($("bi-p").value);
            if ($("bi-p").value.includes("%")) p = M.num($("bi-p").value.replace("%", "")) / 100;
            if (!(Number.isInteger(n) && n >= 1 && n <= 100000)) { out.innerHTML = `<p class="calc-err">n deve ser um inteiro entre 1 e 100.000.</p>`; graf.innerHTML = ""; return; }
            if (!(p >= 0 && p <= 1)) { out.innerHTML = `<p class="calc-err">p deve estar entre 0 e 1 (ex.: 0,3 ou 30%).</p>`; graf.innerHTML = ""; return; }
            pmf = (k) => pmfBin(n, p, k); media = n * p; vari = n * p * (1 - p);
            kmax = n;
        }
        if (!(Number.isInteger(k1) && k1 >= 0) || (tipo === "entre" && !(Number.isInteger(k2) && k2 >= 0))) {
            out.innerHTML = `<p class="calc-err">k deve ser um inteiro ≥ 0.</p>`; graf.innerHTML = ""; return;
        }
        const lo = tipo === "entre" ? Math.min(k1, k2) : k1, hi = tipo === "entre" ? Math.max(k1, k2) : k1;
        const dentro = (k) => ({ igual: k === k1, ate: k <= k1, menor: k < k1, maior: k > k1, pelo: k >= k1, entre: k >= lo && k <= hi }[tipo]);
        const lim = Math.max(kmax, hi);
        let prob = 0;
        // Soma pelo lado com menos termos (o resto vem de 1 − soma)
        for (let k = 0; k <= Math.min(lim, 200000); k++) if (dentro(k)) prob += pmf(k);
        if (tipo === "maior" || tipo === "pelo") {
            let comp = 0;
            for (let k = 0; k < (tipo === "maior" ? k1 + 1 : k1); k++) comp += pmf(k);
            prob = Math.max(0, 1 - comp);
        }
        const rot = { igual: `P(X = ${k1})`, ate: `P(X ≤ ${k1})`, menor: `P(X < ${k1})`, maior: `P(X > ${k1})`, pelo: `P(X ≥ ${k1})`, entre: `P(${lo} ≤ X ≤ ${hi})` }[tipo];
        const sd = Math.sqrt(vari);
        let h = `<div class="res-banner ok"><strong>${rot} = ${f(prob, 8)} = ${pct(prob)}</strong>
            <span>${poi ? `Poisson com λ = ${f(lam)}` : `Binomial com n = ${n} tentativas e p = ${f(p)} de sucesso em cada uma`}.</span></div>`;
        const formula = poi
            ? `P(X = k) = e<sup>−λ</sup>·λ<sup>k</sup> ÷ k! &nbsp;→&nbsp; P(X = ${k1}) = e<sup>−${f(lam)}</sup> × ${f(lam)}<sup>${k1}</sup> ÷ ${k1}! = ${f(pmf(k1), 8)}`
            : `P(X = k) = C(n, k)·p<sup>k</sup>·q<sup>n−k</sup> &nbsp;→&nbsp; P(X = ${k1}) = C(${n}, ${k1}) × ${f(p)}<sup>${k1}</sup> × ${f(1 - p)}<sup>${n - k1}</sup> = ${f(pmf(k1), 8)}`;
        h += `<p class="formula small-formula">${formula}</p>
            <div class="res-cards">${card("Média (esperança)", f(media, 4), poi ? "λ" : "n·p")}${card("Variância", f(vari, 4), poi ? "λ" : "n·p·q")}${card("Desvio padrão", f(sd, 4))}
            ${card(`P(X = ${k1})`, pct(pmf(k1)))}${!poi && n <= 5000 && k1 <= n ? card(`C(${n}, ${k1})`, grande(combBig(n, k1)), "modos de escolher os k sucessos") : ""}</div>`;
        if (!poi && n * p >= 5 && n * (1 - p) >= 5) {
            const zc = (x) => (x - media) / sd;
            const aprox = { igual: E.normCdf(zc(k1 + 0.5)) - E.normCdf(zc(k1 - 0.5)), ate: E.normCdf(zc(k1 + 0.5)), menor: E.normCdf(zc(k1 - 0.5)), maior: 1 - E.normCdf(zc(k1 + 0.5)), pelo: 1 - E.normCdf(zc(k1 - 0.5)), entre: E.normCdf(zc(hi + 0.5)) - E.normCdf(zc(lo - 0.5)) }[tipo];
            h += `<p class="calc-note">Como n·p ≥ 5 e n·q ≥ 5, a normal com μ = ${f(media, 4)} e σ = ${f(sd, 4)} (com correção de continuidade ±0,5) aproxima: ${pct(aprox)}.</p>`;
        }
        // Tabela e gráfico em torno da média
        let a0 = Math.max(0, Math.floor(media - 4.5 * sd) - 1), a1 = Math.min(lim, Math.ceil(media + 4.5 * sd) + 1);
        if (a1 - a0 > 60) { a0 = Math.max(0, Math.round(media - 30)); a1 = a0 + 60; }
        a0 = Math.min(a0, lo); a1 = Math.max(a1, hi);
        if (a1 - a0 > 80) { a0 = Math.max(0, lo - 10); a1 = a0 + 80; }
        let acum = 0;
        for (let k = 0; k < a0; k++) acum += pmf(k);
        const linhas = [];
        const itens = [];
        for (let k = a0; k <= a1; k++) {
            const pk = pmf(k);
            acum += pk;
            linhas.push(`<tr${dentro(k) ? ' class="modal-row"' : ""}><td>${k}</td><td>${f(pk, 8)}</td><td>${pct(pk, 4)}</td><td>${f(Math.min(1, acum), 8)}</td></tr>`);
            itens.push({ a: k - 0.4, b: k + 0.4, v: pk, rot: String(k), tit: `P(X = ${k}) = ${M.fmtTxt(pk, 6)}`, k });
        }
        h += `<details class="passos"><summary>Tabela da distribuição (k de ${a0} a ${a1})</summary><table class="prob-table"><thead><tr><th>k</th><th>P(X = k)</th><th>%</th><th>P(X ≤ k)</th></tr></thead><tbody>${linhas.join("")}</tbody></table></details>`;
        out.innerHTML = h + M.legenda(LEG_BINOMIAL);
        graf.innerHTML = E.barras({ itens, rotY: "P(X = k)", destaque: (it) => dentro(it.k) });
    };

    // ==================== Contagem ====================
    const fatBig = (n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
    const grande = (b) => {
        const s = (b < 0n ? -b : b).toString();
        if (s.length <= 40) return M.fmtBig(b);
        return `≈ ${s[0]},${s.slice(1, 6)} × 10<sup>${s.length - 1}</sup> <span class="calc-note">(${s.length} algarismos)</span>`;
    };
    const renderCont = () => {
        const out = $("ct-out");
        const n = M.num($("ct-n").value), p = M.num($("ct-p").value);
        const blocos = [];
        if (Number.isInteger(n) && n >= 0 && n <= 5000 && Number.isInteger(p) && p >= 0) {
            const N = BigInt(n), P = BigInt(p);
            const linhas = [
                ["Fatorial / Permutação simples", "n! = n·(n−1)·…·1", `${n}!`, grande(fatBig(n)), "ordenar n elementos distintos"],
                ["Arranjo simples", "A(n, p) = n! ÷ (n − p)!", `${n}! ÷ ${n - p}!`, p <= n ? grande(fatBig(n) / fatBig(n - p)) : "0 (p > n)", "escolher p e a ordem importa"],
                ["Combinação simples", "C(n, p) = n! ÷ [p!·(n − p)!]", `${n}! ÷ (${p}!·${n - p}!)`, p <= n ? grande(combBig(n, p)) : "0 (p > n)", "escolher p e a ordem não importa"],
                ["Arranjo com repetição", "AR(n, p) = nᵖ", `${n}<sup>${p}</sup>`, p <= 20000 ? grande(N ** P) : "muito grande", "p posições, cada uma com n opções"],
                ["Combinação com repetição", "CR(n, p) = C(n + p − 1, p)", `C(${n + p - 1}, ${p})`, n + p - 1 >= 0 ? grande(combBig(n + p - 1, p)) : "—", "escolher p podendo repetir"],
                ["Permutação circular", "PC(n) = (n − 1)!", `${Math.max(n - 1, 0)}!`, n >= 1 ? grande(fatBig(n - 1)) : "—", "n elementos em roda"],
            ];
            blocos.push(`<table class="prob-table op-table"><thead><tr><th>Tipo</th><th>Fórmula</th><th>Conta</th><th>Resultado</th><th>Quando usar</th></tr></thead><tbody>${
                linhas.map((l) => `<tr><td>${l[0]}</td><td class="mono">${l[1]}</td><td class="mono">${l[2]}</td><td class="res">${l[3]}</td><td class="calc-note">${l[4]}</td></tr>`).join("")}</tbody></table>`);
            if (p <= n && p <= 60) {
                const cn = combBig(n, p);
                blocos.push(`<p class="calc-note">Conta da combinação simplificada: C(${n}, ${p}) = ${p ? Array.from({ length: p }, (_, i) => n - i).join("·") : "1"} ÷ ${p ? Array.from({ length: p }, (_, i) => p - i).join("·") : "1"} = ${grande(cn)}.</p>`);
            }
        } else {
            blocos.push(`<p class="calc-err">n e p devem ser inteiros ≥ 0 (n até 5.000).</p>`);
        }
        // Princípio multiplicativo
        const etapas = $("ct-etapas").value.split(/[;×x*\s]+/).map((s) => s.trim()).filter(Boolean);
        if (etapas.length) {
            const nums = etapas.map((s) => M.num(s));
            if (nums.every((v) => Number.isInteger(v) && v >= 0)) {
                const prod = nums.reduce((a, v) => a * BigInt(v), 1n);
                blocos.push(`<h4>Princípio fundamental da contagem</h4><div class="res-cards">${card(`${nums.join(" × ")}`, grande(prod), "multiplica as possibilidades de cada etapa")}</div>`);
            } else blocos.push(`<p class="calc-err">Etapas: use inteiros separados por ponto e vírgula ou ×.</p>`);
        }
        // Permutação com repetição
        const reps = $("ct-reps").value.split(/[;\s]+/).map((s) => s.trim()).filter(Boolean).map((s) => M.num(s));
        if (reps.length) {
            if (reps.every((v) => Number.isInteger(v) && v >= 1) && reps.reduce((a, b) => a + b, 0) <= 5000) {
                const tot = reps.reduce((a, b) => a + b, 0);
                const r = reps.reduce((acc, v) => acc / fatBig(v), fatBig(tot));
                blocos.push(`<h4>Permutação com repetição</h4><div class="res-cards">${card(`P = ${tot}! ÷ (${reps.map((v) => v + "!").join("·")})`, grande(r), `${tot} elementos, com grupos repetidos de ${reps.join(", ")}`)}</div>`);
            } else blocos.push(`<p class="calc-err">Repetições: use inteiros ≥ 1 (ex.: para ARARA: 3; 2).</p>`);
        }
        out.innerHTML = blocos.join("") + M.legenda(LEG_CONTAGEM);
    };

    const render = () => {
        if (aba === "normal") renderNormal();
        else if (aba === "garantia") renderGar();
        else if (aba === "binomial") renderBin();
        else renderCont();
    };

    // ----- Eventos -----
    const ids = ["nm-mu", "nm-s", "nm-tipo", "nm-a", "nm-b", "nm-p", "ga-max", "bi-dist", "bi-tipo", "bi-n", "bi-p", "bi-l", "bi-k", "bi-k2", "ct-n", "ct-p", "ct-etapas", "ct-reps"];
    M.persist(ids);
    ids.forEach((id) => $(id).addEventListener($(id).tagName === "SELECT" ? "change" : "input", render));
    $("nm-exemplo").addEventListener("change", () => {
        const ex = EX_NORMAL[$("nm-exemplo").value];
        $("nm-exemplo").value = "";
        if (!ex) return;
        const mapa = { mu: "nm-mu", s: "nm-s", tipo: "nm-tipo", a: "nm-a", b: "nm-b", p: "nm-p" };
        Object.entries(ex).forEach(([k, v]) => { const el = $(mapa[k]); el.value = v; el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input")); });
    });
    ggrid.addEventListener("input", render);
    ggrid.addEventListener("focusin", (e) => e.target.select?.());
    $("ga-n").innerHTML = Array.from({ length: 8 }, (_, i) => `<option>${i + 1}</option>`).join("");
    $("ga-n").addEventListener("change", () => {
        const k = Number($("ga-n").value);
        prods = Array.from({ length: k }, (_, i) => prods[i] || [`Produto ${i + 1}`, "", "", "", "", ""]);
        montarGar();
        render();
    });
    montarGar();
    mostrarAba(aba);
})();
