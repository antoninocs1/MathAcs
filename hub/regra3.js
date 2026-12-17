// Razão, proporção e regra de três:
//  - razão (simplificada, decimal, %), proporção (acha o termo x ou verifica), média e terceira proporcional,
//    dois números pela razão e pela soma/diferença/produto;
//  - regra de três simples e composta: tabela com as setas (direta ↓↓, inversa ↓↑), proporção e passo a passo;
//  - divisão em partes direta/inversamente proporcionais (um ou dois critérios) e regra de sociedade.
// Tudo com frações exatas (BigInt), sem erro de arredondamento.
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    if (!$("r3-modo")) return;

    const { Frac } = M;
    const esc = M.esc;
    const MAX = 4; // grandezas além da incógnita na composta

    /** Valor exato: decimal se a divisão termina, senão fração e aproximação. */
    const vf = (fr) => (fr.isTerminating() ? fr.toDecimal(10) : `${fr.toFracString()} ≈ ${fr.toDecimal(6)}`);
    const dec = (fr) => fr.toDecimal(fr.isTerminating() ? 10 : 6);
    const fracHtml = (a, b) => `<span class="r3-frac"><span>${a}</span><span>${b}</span></span>`;
    const ler = (id) => {
        const f = Frac.parse($(id).value);
        return f instanceof Frac ? f : null;
    };
    const nome = (id, def) => esc($(id).value.trim() || def);
    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;

    // ----- Abas -----
    const ABAS = ["proporcao", "simples", "composta", "divisao"];
    let aba = M.store.get("r3:aba", "simples");
    const mostrarAba = (n) => {
        aba = ABAS.includes(n) ? n : "simples";
        M.store.set("r3:aba", aba);
        ABAS.forEach((a) => ($(`r3-${a}`).hidden = a !== aba));
        $("r3-modo").querySelectorAll("button").forEach((b) => {
            b.classList.toggle("active", b.dataset.modo === aba);
            b.setAttribute("aria-selected", String(b.dataset.modo === aba));
        });
        render();
    };
    $("r3-modo").addEventListener("click", (e) => {
        const b = e.target.closest("[data-modo]");
        if (b) mostrarAba(b.dataset.modo);
    });

    // ==================== Simples ====================
    const renderSimples = () => {
        const out = $("r3s-out");
        const nA = nome("r3s-na", "Grandeza A"), nB = nome("r3s-nb", "Grandeza B");
        const a1 = ler("r3s-a1"), b1 = ler("r3s-b1"), a2 = ler("r3s-a2");
        const inv = $("r3s-rel").value === "inversa";
        if (!a1 || !b1 || !a2) {
            out.innerHTML = `<p class="calc-err">Preencha A₁, B₁ e A₂ com números (ex.: 12, 2,5 ou 3/4).</p>`;
            return;
        }
        if (a1.isZero() || a2.isZero()) {
            out.innerHTML = `<p class="calc-err">A₁ e A₂ precisam ser diferentes de zero.</p>`;
            return;
        }
        const x = inv ? b1.mul(a1).div(a2) : b1.mul(a2).div(a1);
        const outra = inv ? b1.mul(a2).div(a1) : b1.mul(a1).div(a2);
        const sA = dec(a1), sB = dec(b1), sA2 = dec(a2);

        const setaB = "↓";
        const setaA = inv ? "↑" : "↓";
        const tabela = `<div class="mat-wrap"><table class="prob-table r3-tab">
            <thead><tr><th></th><th>${nA} <span class="r3-seta">${setaA}</span></th><th>${nB} <span class="r3-seta">${setaB}</span></th></tr></thead>
            <tbody><tr><td>Situação 1</td><td>${sA}</td><td>${sB}</td></tr>
            <tr><td>Situação 2</td><td>${sA2}</td><td class="res">x</td></tr></tbody></table></div>`;

        const prop = inv
            ? `${fracHtml(sA2, sA)} = ${fracHtml(sB, "x")} &nbsp;(inverte a razão de ${nA})`
            : `${fracHtml(sA, sA2)} = ${fracHtml(sB, "x")}`;
        const cruz = inv
            ? `${sA2} · x = ${sA} · ${sB} &nbsp;⇒&nbsp; x = ${fracHtml(`${sA} · ${sB}`, sA2)}`
            : `${sA} · x = ${sA2} · ${sB} &nbsp;⇒&nbsp; x = ${fracHtml(`${sA2} · ${sB}`, sA)}`;
        const k = inv ? a1.mul(b1) : b1.div(a1);

        out.innerHTML = `
            <div class="res-banner ok"><strong>x = ${vf(x)}</strong><span>${nB} na situação 2 (grandezas ${inv ? "inversamente" : "diretamente"} proporcionais).</span></div>
            ${tabela}
            <details class="passos" open><summary>Passo a passo</summary><ol>
                <li><strong>Relação:</strong> ${inv
                    ? `quando ${nA} aumenta, ${nB} <em>diminui</em> → <strong>inversa</strong>: as setas ficam em sentidos opostos (↑ ↓).`
                    : `quando ${nA} aumenta, ${nB} também <em>aumenta</em> → <strong>direta</strong>: as setas ficam no mesmo sentido (↓ ↓).`}</li>
                <li><strong>Proporção:</strong> <span class="r3-eq">${prop}</span></li>
                <li><strong>Multiplicando em cruz:</strong> <span class="r3-eq">${cruz}</span></li>
                <li><strong>Resultado:</strong> x = ${vf(x)}</li>
            </ol></details>
            <div class="res-cards">
                ${card(inv ? `Constante: ${nA} × ${nB}` : `Constante: ${nB} ÷ ${nA}`, vf(k), inv ? "o produto fica igual nas duas situações" : "valor por unidade de " + nA)}
                ${card("Conferência", inv ? `${sA2} × ${dec(x)} = ${dec(a2.mul(x))}` : `${dec(x)} ÷ ${sA2} = ${dec(x.div(a2))}`, "deve dar a constante")}
                ${card(`Se fosse ${inv ? "direta" : "inversa"}`, vf(outra), "para conferir se a relação escolhida faz sentido")}
            </div>`;
    };

    // ==================== Composta ====================
    const renderComposta = () => {
        const out = $("r3c-out");
        const k = Math.min(MAX, Math.max(1, Number($("r3c-k").value) || 2));
        for (let j = 1; j <= MAX; j++) $(`r3c-l${j}`).hidden = j > k;

        const nX = nome("r3c-nx", "Incógnita");
        const x1 = ler("r3c-x1");
        if (!x1) {
            out.innerHTML = `<p class="calc-err">Informe o valor conhecido de ${nX} na situação 1.</p>`;
            return;
        }
        const gs = [];
        for (let j = 1; j <= k; j++) {
            const v1 = ler(`r3c-a${j}`), v2 = ler(`r3c-b${j}`);
            const n = nome(`r3c-n${j}`, `Grandeza ${j}`);
            if (!v1 || !v2 || v1.isZero() || v2.isZero()) {
                out.innerHTML = `<p class="calc-err">Preencha as duas situações de “${n}” com números diferentes de zero.</p>`;
                return;
            }
            gs.push({ n, v1, v2, inv: $(`r3c-r${j}`).value === "inversa" });
        }

        // x = x1 · Π (direta: v2/v1 · inversa: v1/v2)
        let x = x1;
        const fatores = gs.map((g) => {
            const num = g.inv ? g.v1 : g.v2, den = g.inv ? g.v2 : g.v1;
            const fr = num.div(den);
            x = x.mul(fr);
            return { ...g, num, den, fr };
        });

        const tabela = `<div class="mat-wrap"><table class="prob-table r3-tab">
            <thead><tr><th></th>${gs.map((g) => `<th>${g.n} <span class="r3-seta">${g.inv ? "↑" : "↓"}</span></th>`).join("")}<th>${nX} <span class="r3-seta">↓</span></th></tr></thead>
            <tbody>
                <tr><td>Situação 1</td>${gs.map((g) => `<td>${dec(g.v1)}</td>`).join("")}<td>${dec(x1)}</td></tr>
                <tr><td>Situação 2</td>${gs.map((g) => `<td>${dec(g.v2)}</td>`).join("")}<td class="res">x</td></tr>
                <tr class="r3-rel"><td>Relação com ${nX}</td>${gs.map((g) => `<td>${g.inv ? "inversa" : "direta"}</td>`).join("")}<td>—</td></tr>
            </tbody></table></div>`;

        // Proporção clássica: x1/x = (razões, invertendo as inversas)
        const razoes = fatores.map((f) => fracHtml(dec(f.den), dec(f.num))).join(" · ");
        const conta = `${dec(x1)} · ${fatores.map((f) => fracHtml(dec(f.num), dec(f.den))).join(" · ")}`;
        const numTot = fatores.reduce((p, f) => p.mul(f.num), x1);
        const denTot = fatores.reduce((p, f) => p.mul(f.den), new Frac(1n));

        out.innerHTML = `
            <div class="res-banner ok"><strong>x = ${vf(x)}</strong><span>${nX} na situação 2.</span></div>
            ${tabela}
            <details class="passos" open><summary>Passo a passo</summary><ol>
                <li><strong>Compare cada grandeza com a incógnita (${nX}), uma de cada vez</strong>, imaginando as outras fixas:
                    <ul>${fatores.map((f) => `<li>${f.n}: ${f.inv
                        ? `se aumenta, ${nX} <em>diminui</em> → <strong>inversa</strong> (seta ↑, inverte a razão)`
                        : `se aumenta, ${nX} <em>aumenta</em> → <strong>direta</strong> (seta ↓, razão como está)`}</li>`).join("")}</ul></li>
                <li><strong>Proporção</strong> (razão da incógnita = produto das outras razões, com as inversas invertidas):
                    <span class="r3-eq">${fracHtml(dec(x1), "x")} = ${razoes}</span></li>
                <li><strong>Isolando x:</strong> <span class="r3-eq">x = ${conta} = ${fracHtml(dec(numTot), dec(denTot))}</span></li>
                <li><strong>Resultado:</strong> x = ${vf(x)}</li>
            </ol></details>
            <div class="res-cards">
                ${fatores.map((f) => card(`Efeito de ${f.n}`, `× ${vf(f.fr)}`, `${f.inv ? "inversa" : "direta"}: ${dec(f.v1)} → ${dec(f.v2)}`)).join("")}
            </div>`;
    };

    // ==================== Razão e proporção ====================
    const { gcd } = M;
    const isqrt = (n) => { // raiz quadrada inteira de BigInt ≥ 0
        if (n < 2n) return n;
        let x = BigInt(Math.floor(Math.sqrt(Number(n))));
        while (x * x > n) x--;
        while ((x + 1n) * (x + 1n) <= n) x++;
        return x;
    };
    /** √fr exata quando numerador e denominador são quadrados perfeitos; senão null. */
    const raizExata = (fr) => {
        const rn = isqrt(fr.n), rd = isqrt(fr.d);
        return rn * rn === fr.n && rd * rd === fr.d ? new Frac(rn, rd) : null;
    };
    const ehX = (id) => /^\s*(x|\?)?\s*$/i.test($(id).value);

    const pct = (fr) => { const p = fr.mul(100); return p.isTerminating() ? p.toDecimal(10) : `≈ ${p.toDecimal(4)}`; };
    const renderProporcao = () => {
        const out = $("r3p-out");
        const tipo = $("r3p-tipo").value;
        ["razao", "proporcao", "media", "numeros"].forEach((t) => ($(`r3p-g-${t}`).hidden = t !== tipo));
        const erro = (m) => (out.innerHTML = `<p class="calc-err">${m}</p>`);

        if (tipo === "razao") {
            const a = ler("r3p-ra"), b = ler("r3p-rb");
            if (!a || !b) return erro("Informe a e b (ex.: 12, 2,5 ou 3/4).");
            if (b.isZero()) return erro("O consequente b precisa ser diferente de zero.");
            const r = a.div(b);
            const passos = [];
            if (!a.isInt() || !b.isInt()) passos.push(`<li><strong>Tirando as frações/decimais:</strong> ${dec(a)} : ${dec(b)} = ${fracHtml(dec(a), dec(b))} = ${r.toFracString()}</li>`);
            else {
                const g = gcd(a.n, b.n);
                passos.push(`<li><strong>MDC</strong> dos termos: mdc(${dec(a)}, ${dec(b)}) = ${M.fmtBig(g)}</li>`);
                passos.push(`<li><strong>Dividindo os dois termos pelo MDC:</strong> <span class="r3-eq">${fracHtml(dec(a), dec(b))} = ${fracHtml(`${dec(a)} ÷ ${M.fmtBig(g)}`, `${dec(b)} ÷ ${M.fmtBig(g)}`)} = ${fracHtml(M.fmtBig(r.n), M.fmtBig(r.d))}</span></li>`);
            }
            const inv = a.isZero() ? "—" : vf(b.div(a));
            out.innerHTML = `
                <div class="res-banner ok"><strong>${dec(a)} : ${dec(b)} = ${M.fmtBig(r.n)} : ${M.fmtBig(r.d)}</strong><span>“${M.fmtBig(r.n)} para cada ${M.fmtBig(r.d)}”.</span></div>
                <details class="passos" open><summary>Passo a passo</summary><ol>${passos.join("")}
                    <li><strong>Forma decimal:</strong> ${vf(r)} &nbsp;·&nbsp; <strong>porcentagem:</strong> ${pct(r)}%</li></ol></details>
                <div class="res-cards">
                    ${card("Razão simplificada", r.toFracString())}
                    ${card("Decimal", vf(r))}
                    ${card("Porcentagem", pct(r) + "%", "antecedente em relação ao consequente")}
                    ${card("Razão inversa (b : a)", inv, "o produto das duas dá 1")}
                </div>`;
            return;
        }

        if (tipo === "proporcao") {
            const ids = ["r3p-a", "r3p-b", "r3p-c", "r3p-d"], nomes = ["a", "b", "c", "d"];
            const vazios = ids.filter(ehX);
            const v = ids.map((id) => (ehX(id) ? null : ler(id)));
            if (ids.some((id, i) => !ehX(id) && !v[i])) return erro("Use números (ex.: 12, 2,5 ou 3/4); deixe vazio ou escreva x só no termo procurado.");
            if (vazios.length > 1) return erro("Deixe vazio (ou com x) apenas um dos quatro termos.");
            const t = v.map((f, i) => (f ? dec(f) : "x"));
            const prop = `${fracHtml(t[0], t[1])} = ${fracHtml(t[2], t[3])}`;
            if (vazios.length === 0) {
                const [a, b, c, d] = v;
                if (b.isZero() || d.isZero()) return erro("Os consequentes b e d precisam ser diferentes de zero.");
                const ext = a.mul(d), mei = b.mul(c), ok = ext.eq(mei);
                out.innerHTML = `
                    <div class="res-banner ${ok ? "ok" : "warn"}"><strong>${ok ? "Formam uma proporção" : "Não formam uma proporção"}</strong><span>${ok ? `as duas razões valem ${vf(a.div(b))}` : `${vf(a.div(b))} ≠ ${vf(c.div(d))}`}</span></div>
                    <details class="passos" open><summary>Passo a passo</summary><ol>
                        <li><strong>Proporção:</strong> <span class="r3-eq">${prop}</span></li>
                        <li><strong>Produto dos extremos</strong> (a·d): ${t[0]} · ${t[3]} = ${vf(ext)}</li>
                        <li><strong>Produto dos meios</strong> (b·c): ${t[1]} · ${t[2]} = ${vf(mei)}</li>
                        <li>${ok ? "Os produtos são iguais → <strong>é proporção</strong>." : "Os produtos são diferentes → <strong>não é proporção</strong>."}</li>
                    </ol></details>`;
                return;
            }
            const i = ids.indexOf(vazios[0]);
            const [a, b, c, d] = v;
            // extremos: a e d; meios: b e c. a·d = b·c
            let x, conta;
            if (i === 0) { if (d.isZero()) return erro("d não pode ser zero."); x = b.mul(c).div(d); conta = `x · ${t[3]} = ${t[1]} · ${t[2]} ⇒ x = ${fracHtml(`${t[1]} · ${t[2]}`, t[3])}`; }
            if (i === 3) { if (a.isZero()) return erro("a não pode ser zero."); x = b.mul(c).div(a); conta = `${t[0]} · x = ${t[1]} · ${t[2]} ⇒ x = ${fracHtml(`${t[1]} · ${t[2]}`, t[0])}`; }
            if (i === 1) { if (c.isZero()) return erro("c não pode ser zero."); x = a.mul(d).div(c); conta = `x · ${t[2]} = ${t[0]} · ${t[3]} ⇒ x = ${fracHtml(`${t[0]} · ${t[3]}`, t[2])}`; }
            if (i === 2) { if (b.isZero()) return erro("b não pode ser zero."); x = a.mul(d).div(b); conta = `${t[1]} · x = ${t[0]} · ${t[3]} ⇒ x = ${fracHtml(`${t[0]} · ${t[3]}`, t[1])}`; }
            if ((i === 1 || i === 3) && x.isZero()) return erro("O resultado daria um consequente zero: não há proporção possível.");
            out.innerHTML = `
                <div class="res-banner ok"><strong>${nomes[i]} = x = ${vf(x)}</strong><span>${i === 3 ? "quarta proporcional de a, b e c" : "termo que completa a proporção"}</span></div>
                <details class="passos" open><summary>Passo a passo</summary><ol>
                    <li><strong>Proporção:</strong> <span class="r3-eq">${prop}</span></li>
                    <li><strong>Propriedade fundamental</strong> — extremos (a·d) = meios (b·c): <span class="r3-eq">${conta}</span></li>
                    <li><strong>Resultado:</strong> x = ${vf(x)}</li>
                </ol></details>`;
            return;
        }

        if (tipo === "media") {
            const a = ler("r3p-ma"), b = ler("r3p-mb");
            if (!a || !b) return erro("Informe os dois números.");
            if (a.isZero()) return erro("O primeiro número precisa ser diferente de zero.");
            const p = a.mul(b);
            let media, mediaTxt;
            if (p.sign() < 0) mediaTxt = "não existe (a·c negativo)";
            else {
                media = raizExata(p);
                mediaTxt = media ? vf(media) : `√${dec(p)} ≈ ${M.fmt(Math.sqrt(p.toNumber()), 6)}`;
            }
            const terceira = b.mul(b).div(a);
            const sa = dec(a), sb = dec(b);
            out.innerHTML = `
                <div class="res-cards">
                    ${card(`Média proporcional de ${sa} e ${sb}`, mediaTxt, "b de a/b = b/c: b = √(a·c)")}
                    ${card(`Terceira proporcional de ${sa} e ${sb}`, vf(terceira), "c de a/b = b/c: c = b²/a")}
                </div>
                <details class="passos" open><summary>Passo a passo</summary><ol>
                    <li><strong>Média proporcional</strong> (média geométrica): a proporção contínua ${fracHtml(sa, "b")} = ${fracHtml("b", sb)} dá b² = ${sa} · ${sb} = ${vf(p)} ⇒ b = ${mediaTxt}${media ? ` &nbsp;(confira: ${fracHtml(sa, dec(media))} = ${fracHtml(dec(media), sb)})` : ""}</li>
                    <li><strong>Terceira proporcional</strong>: ${fracHtml(sa, sb)} = ${fracHtml(sb, "c")} ⇒ ${sa} · c = ${sb}² ⇒ c = ${fracHtml(`${sb}²`, sa)} = ${vf(terceira)}</li>
                </ol></details>`;
            return;
        }

        // Dois números pela razão
        const p = ler("r3p-np"), q = ler("r3p-nq"), V = ler("r3p-nv");
        const op = $("r3p-nop").value;
        if (!p || !q || !V) return erro("Informe p, q e o valor conhecido.");
        if (p.isZero() || q.isZero()) return erro("Os termos da razão precisam ser diferentes de zero.");
        const sp = dec(p), sq = dec(q), sV = dec(V);
        let ks = [], passo;
        if (op === "soma" || op === "diferenca") {
            const coef = op === "soma" ? p.add(q) : p.sub(q);
            if (coef.isZero()) return erro("Com p = q a diferença é sempre zero: escolha soma ou produto.");
            ks = [V.div(coef)];
            passo = `${sp}k ${op === "soma" ? "+" : "−"} ${sq}k = ${sV} ⇒ ${dec(coef)}k = ${sV} ⇒ k = ${vf(ks[0])}`;
        } else {
            const k2 = V.div(p.mul(q));
            if (k2.sign() < 0) return erro("Com esse produto e essa razão não há solução real.");
            const k = raizExata(k2);
            if (!k) {
                const kn = Math.sqrt(k2.toNumber());
                const A = p.toNumber() * kn, B = q.toNumber() * kn;
                out.innerHTML = `<div class="res-banner ok"><strong>a ≈ ±${M.fmt(A, 6)} e b ≈ ±${M.fmt(B, 6)}</strong><span>k² = ${vf(k2)} não é quadrado perfeito: k = √${dec(k2)} ≈ ${M.fmt(kn, 6)}</span></div>`;
                return;
            }
            ks = k.isZero() ? [k] : [k, k.neg()];
            passo = `${sp}k · ${sq}k = ${sV} ⇒ ${dec(p.mul(q))}k² = ${sV} ⇒ k² = ${vf(k2)} ⇒ k = ${k.isZero() ? "0" : "±" + vf(k)}`;
        }
        const sol = ks.map((k) => ({ a: p.mul(k), b: q.mul(k) }));
        out.innerHTML = `
            <div class="res-banner ok"><strong>${sol.map((s2) => `a = ${vf(s2.a)} e b = ${vf(s2.b)}`).join(" &nbsp;ou&nbsp; ")}</strong><span>números na razão ${sp} : ${sq}</span></div>
            <details class="passos" open><summary>Passo a passo</summary><ol>
                <li><strong>Constante k:</strong> ${fracHtml("a", "b")} = ${fracHtml(sp, sq)} ⇒ a = ${sp}k e b = ${sq}k</li>
                <li><strong>${op === "soma" ? "Soma" : op === "diferenca" ? "Diferença" : "Produto"}:</strong> ${passo}</li>
                <li><strong>Números:</strong> ${sol.map((s2, i) => `a = ${sp} · (${vf(ks[i])}) = ${vf(s2.a)}; b = ${sq} · (${vf(ks[i])}) = ${vf(s2.b)}`).join(" &nbsp;|&nbsp; ")}</li>
            </ol></details>`;
    };

    // ==================== Divisão proporcional ====================
    const DMAX = 6;
    const renderDivisao = () => {
        const out = $("r3d-out");
        const k = Math.min(DMAX, Math.max(2, Number($("r3d-k").value) || 3));
        const c2 = $("r3d-c2r").value;
        const inv1 = $("r3d-c1r").value === "inversa", inv2 = c2 === "inversa";
        for (let j = 1; j <= DMAX; j++) $(`r3d-l${j}`).hidden = j > k;
        document.querySelectorAll("#r3-divisao .r3d-c2").forEach((el) => (el.hidden = c2 === "nenhum"));
        const n1 = nome("r3d-c1n", "Critério 1"), n2 = nome("r3d-c2n", "Critério 2");
        const N = ler("r3d-n");
        if (!N) { out.innerHTML = `<p class="calc-err">Informe o total a dividir.</p>`; return; }

        const partes = [];
        for (let j = 1; j <= k; j++) {
            const p = nome(`r3d-p${j}`, `Parte ${j}`);
            const a = ler(`r3d-a${j}`), b = c2 === "nenhum" ? new Frac(1n) : ler(`r3d-b${j}`);
            if (!a || !b || a.sign() <= 0 || b.sign() <= 0) {
                out.innerHTML = `<p class="calc-err">Preencha os critérios de “${p}” com números positivos.</p>`;
                return;
            }
            let w = inv1 ? new Frac(1n).div(a) : a;
            if (c2 !== "nenhum") w = w.mul(inv2 ? new Frac(1n).div(b) : b);
            partes.push({ p, a, b, w });
        }
        // Pesos inteiros: multiplica pelo MMC dos denominadores e divide pelo MDC dos numeradores
        const L = partes.reduce((m, x) => (m * x.w.d) / gcd(m, x.w.d), 1n);
        let G = 0n;
        partes.forEach((x) => { x.wi = x.w.n * (L / x.w.d); G = gcd(G, x.wi); });
        partes.forEach((x) => (x.wi /= G));
        const soma = partes.reduce((t, x) => t + x.wi, 0n);
        const kc = N.div(new Frac(soma));
        partes.forEach((x) => (x.parte = kc.mul(new Frac(x.wi))));

        const fatorTxt = (x) => {
            const f1 = inv1 ? `1/${dec(x.a)}` : dec(x.a);
            if (c2 === "nenhum") return f1;
            const f2 = inv2 ? `1/${dec(x.b)}` : dec(x.b);
            return `${f1} · ${f2}`;
        };
        const descr = c2 === "nenhum"
            ? `${inv1 ? "inversamente" : "diretamente"} proporcionais a ${n1}`
            : `${inv1 ? "inversamente" : "diretamente"} a ${n1} e ${inv2 ? "inversamente" : "diretamente"} a ${n2}`;
        const tabela = `<div class="mat-wrap"><table class="prob-table r3-tab">
            <thead><tr><th>Parte</th><th>${n1} (${inv1 ? "inversa" : "direta"})</th>${c2 !== "nenhum" ? `<th>${n2} (${inv2 ? "inversa" : "direta"})</th>` : ""}<th>Fator</th><th>Peso inteiro</th><th>Parte = peso · k</th></tr></thead>
            <tbody>${partes.map((x) => `<tr><td>${x.p}</td><td>${dec(x.a)}</td>${c2 !== "nenhum" ? `<td>${dec(x.b)}</td>` : ""}<td>${fatorTxt(x) === x.w.toFracString() ? fatorTxt(x) : `${fatorTxt(x)} = ${x.w.toFracString()}`}</td><td>${M.fmtBig(x.wi)}</td><td class="res">${vf(x.parte)}</td></tr>`).join("")}
            <tr class="r3-rel"><td>Soma</td><td colspan="${c2 !== "nenhum" ? 3 : 2}"></td><td>${M.fmtBig(soma)}</td><td>${vf(N)}</td></tr></tbody></table></div>`;

        out.innerHTML = `
            <div class="res-banner ok"><strong>${partes.map((x) => `${x.p}: ${vf(x.parte)}`).join(" · ")}</strong><span>${vf(N)} dividido em partes ${descr}.</span></div>
            ${tabela}
            <details class="passos" open><summary>Passo a passo</summary><ol>
                <li><strong>Fator de cada parte:</strong> ${c2 === "nenhum"
                    ? (inv1 ? "inversamente proporcional = diretamente proporcional ao inverso (1/valor)." : "diretamente proporcional = o próprio valor.")
                    : "com dois critérios, multiplicam-se os fatores (o inverso entra como 1/valor)."} Fatores: ${partes.map((x) => x.w.toFracString()).join(" ; ")}.</li>
                <li><strong>Pesos inteiros</strong> (multiplicando pelo MMC dos denominadores, ${M.fmtBig(L)}${G > 1n ? `, e simplificando por ${M.fmtBig(G)}` : ""}): ${partes.map((x) => M.fmtBig(x.wi)).join(" : ")} — soma ${M.fmtBig(soma)}.</li>
                <li><strong>Constante:</strong> k = ${fracHtml(dec(N), M.fmtBig(soma))} = ${vf(kc)}</li>
                <li><strong>Partes:</strong> ${partes.map((x) => `${x.p} = ${M.fmtBig(x.wi)} · ${dec(kc)} = ${vf(x.parte)}`).join("; ")}.</li>
                <li><strong>Conferência:</strong> ${partes.map((x) => dec(x.parte)).join(" + ")} = ${vf(partes.reduce((t, x) => t.add(x.parte), new Frac(0n)))}${!inv1 && c2 === "nenhum" ? "" : inv1 && c2 === "nenhum" ? ` · parte × valor constante: ${partes.map((x) => dec(x.parte.mul(x.a))).join(" = ")}` : ""}</li>
            </ol></details>`;
    };

    const render = () => ({ proporcao: renderProporcao, simples: renderSimples, composta: renderComposta, divisao: renderDivisao })[aba]();

    // ----- Eventos -----
    const ids = [...document.querySelectorAll("#page-regra3 input, #page-regra3 select")].map((el) => el.id).filter(Boolean);
    M.persist(ids);
    ids.forEach((id) => $(id).addEventListener($(id).tagName === "SELECT" ? "change" : "input", render));

    // Exemplos prontos
    const EXEMPLOS = {
        "r3p-ex1": { "r3p-tipo": "razao", "r3p-ra": "12", "r3p-rb": "18" },
        "r3p-ex2": { "r3p-tipo": "proporcao", "r3p-a": "3", "r3p-b": "4", "r3p-c": "x", "r3p-d": "20" },
        "r3p-ex3": { "r3p-tipo": "proporcao", "r3p-a": "6", "r3p-b": "9", "r3p-c": "10", "r3p-d": "15" },
        "r3p-ex4": { "r3p-tipo": "media", "r3p-ma": "4", "r3p-mb": "9" },
        "r3p-ex5": { "r3p-tipo": "numeros", "r3p-np": "3", "r3p-nq": "4", "r3p-nop": "soma", "r3p-nv": "84" },
        "r3d-ex1": { "r3d-n": "2700", "r3d-k": "3", "r3d-c1n": "Idade", "r3d-c1r": "direta", "r3d-c2r": "nenhum",
            "r3d-p1": "Ana", "r3d-a1": "4", "r3d-p2": "Bruno", "r3d-a2": "5", "r3d-p3": "Carla", "r3d-a3": "9" },
        "r3d-ex2": { "r3d-n": "390", "r3d-k": "3", "r3d-c1n": "Valor", "r3d-c1r": "inversa", "r3d-c2r": "nenhum",
            "r3d-p1": "A", "r3d-a1": "2", "r3d-p2": "B", "r3d-a2": "3", "r3d-p3": "C", "r3d-a3": "4" },
        "r3d-ex3": { "r3d-n": "3600", "r3d-k": "3", "r3d-c1n": "Filhos", "r3d-c1r": "direta", "r3d-c2n": "Faltas", "r3d-c2r": "inversa",
            "r3d-p1": "A", "r3d-a1": "2", "r3d-b1": "4", "r3d-p2": "B", "r3d-a2": "3", "r3d-b2": "2", "r3d-p3": "C", "r3d-a3": "5", "r3d-b3": "5" },
        "r3d-ex4": { "r3d-n": "14000", "r3d-k": "2", "r3d-c1n": "Capital (R$)", "r3d-c1r": "direta", "r3d-c2n": "Tempo (meses)", "r3d-c2r": "direta",
            "r3d-p1": "Sócio A", "r3d-a1": "20000", "r3d-b1": "12", "r3d-p2": "Sócio B", "r3d-a2": "30000", "r3d-b2": "6" },
        "r3s-ex1": { "r3s-na": "Quantidade (kg)", "r3s-nb": "Preço (R$)", "r3s-a1": "3", "r3s-b1": "18", "r3s-a2": "5", "r3s-rel": "direta" },
        "r3s-ex2": { "r3s-na": "Operários", "r3s-nb": "Dias", "r3s-a1": "6", "r3s-b1": "10", "r3s-a2": "4", "r3s-rel": "inversa" },
        "r3s-ex3": { "r3s-na": "Velocidade (km/h)", "r3s-nb": "Tempo (h)", "r3s-a1": "80", "r3s-b1": "3", "r3s-a2": "120", "r3s-rel": "inversa" },
        "r3c-ex1": { "r3c-nx": "Dias", "r3c-x1": "8", "r3c-k": "2",
            "r3c-n1": "Pedreiros", "r3c-a1": "5", "r3c-b1": "4", "r3c-r1": "inversa",
            "r3c-n2": "Muro (m)", "r3c-a2": "40", "r3c-b2": "60", "r3c-r2": "direta" },
        "r3c-ex2": { "r3c-nx": "Peças", "r3c-x1": "400", "r3c-k": "3",
            "r3c-n1": "Máquinas", "r3c-a1": "5", "r3c-b1": "8", "r3c-r1": "direta",
            "r3c-n2": "Horas por dia", "r3c-a2": "8", "r3c-b2": "6", "r3c-r2": "direta",
            "r3c-n3": "Dias", "r3c-a3": "10", "r3c-b3": "15", "r3c-r3": "direta" },
        "r3c-ex3": { "r3c-nx": "Dias", "r3c-x1": "12", "r3c-k": "3",
            "r3c-n1": "Operários", "r3c-a1": "10", "r3c-b1": "8", "r3c-r1": "inversa",
            "r3c-n2": "Horas por dia", "r3c-a2": "6", "r3c-b2": "9", "r3c-r2": "inversa",
            "r3c-n3": "Casas", "r3c-a3": "2", "r3c-b3": "3", "r3c-r3": "direta" },
    };
    document.querySelectorAll("#page-regra3 [data-r3-ex]").forEach((btn) => btn.addEventListener("click", () => {
        Object.entries(EXEMPLOS[btn.dataset.r3Ex]).forEach(([id, v]) => {
            const el = $(id);
            el.value = v;
            el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input"));
        });
    }));

    mostrarAba(aba);
})();
