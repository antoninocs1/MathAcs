// Sistemas de equações lineares (2 a 8 incógnitas) com frações exatas (BigInt).
// Métodos com passo a passo: prático (multiplicação em cruz, sem frações), Gauss com multiplicadores,
// Gauss-Jordan e regra de Cramer. Sempre: classificação (SPD/SPI/SI), determinante e verificação.
window.MATHACS.aoCarregar("sistemas", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    const { Frac } = M;

    const MAX = 8;
    const grid = $("sl-grid");
    const out = $("sl-out");
    const ZERO = new Frac(0), ONE = new Frac(1);
    const sub = (i) => String(i).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);

    M.persist(["sl-metodo"]);
    let n = Number(M.store.get("sl:n", 4));
    let dados = M.store.get("sl:dados", null);
    const EXEMPLOS = {
        4: [["1", "6", "2", "4", "8"], ["3", "19", "4", "15", "25"], ["1", "4", "8", "-12", "18"], ["5", "33", "9", "3", "72"]],
        3: [["1", "1", "1", "1"], ["1", "-1", "-1", "1"], ["2", "3", "-4", "9"]],
        2: [["2", "1", "3"], ["1", "-2", "4"]],
        spi: [["1", "1", "1", "6"], ["2", "2", "2", "12"], ["1", "-1", "1", "2"]],
        si: [["1", "1", "1", "6"], ["1", "1", "1", "7"], ["1", "-1", "0", "0"]],
    };
    if (!Array.isArray(dados)) dados = EXEMPLOS[4];

    // ---------- Tabela de entrada ----------
    const montarGrid = () => {
        $("sl-n").value = String(n);
        let h = `<thead><tr><th></th>${Array.from({ length: n }, (_, j) => `<th>x${sub(j + 1)}</th>`).join("")}<th class="ti">T.I.</th></tr></thead><tbody>`;
        for (let i = 0; i < n; i++) {
            h += `<tr><th>L${sub(i + 1)}</th>`;
            for (let j = 0; j <= n; j++) {
                const col = j === n ? MAX : j; // T.I. fica guardado na última coluna
                const v = dados[i]?.[j === n ? n : j] ?? "";
                h += `<td${j === n ? ' class="ti"' : ""}><input type="text" inputmode="decimal" data-i="${i}" data-j="${j}" value="${M.esc(v)}" aria-label="${j === n ? `T.I. da linha ${i + 1}` : `coeficiente de x${j + 1} na linha ${i + 1}`}" data-col="${col}"></td>`;
            }
            h += `</tr>`;
        }
        grid.innerHTML = h + "</tbody>";
    };

    const lerGrid = () => {
        const linhas = [];
        for (let i = 0; i < n; i++) {
            const row = [];
            for (let j = 0; j <= n; j++) row.push(grid.querySelector(`input[data-i="${i}"][data-j="${j}"]`).value);
            linhas.push(row);
        }
        return linhas;
    };

    const salvar = () => {
        dados = lerGrid();
        M.store.set("sl:dados", dados);
        M.store.set("sl:n", n);
    };

    // ---------- Álgebra exata ----------
    const clone = (m) => m.map((r) => r.slice());
    const fx = (x) => x.toFracString();
    const showVal = (x) => (x.isInt() ? fx(x) : `${fx(x)} <span class="calc-note">≈ ${x.toDecimal(8)}</span>`);

    const determinante = (A) => {
        const m = clone(A);
        const k = m.length;
        let det = ONE;
        for (let c = 0; c < k; c++) {
            let r = c;
            while (r < k && m[r][c].isZero()) r++;
            if (r === k) return ZERO;
            if (r !== c) { [m[r], m[c]] = [m[c], m[r]]; det = det.neg(); }
            det = det.mul(m[c][c]);
            for (let i = c + 1; i < k; i++) {
                if (m[i][c].isZero()) continue;
                const f = m[i][c].div(m[c][c]);
                for (let j = c; j < k; j++) m[i][j] = m[i][j].sub(f.mul(m[c][j]));
            }
        }
        return det;
    };

    /** Forma escalonada reduzida de [A|b]: posto, colunas pivô e a matriz. */
    const rref = (Ab) => {
        const m = clone(Ab);
        const rows = m.length, cols = m[0].length;
        const piv = [];
        let r = 0;
        for (let c = 0; c < cols - 1 && r < rows; c++) {
            let p = r;
            while (p < rows && m[p][c].isZero()) p++;
            if (p === rows) continue;
            [m[p], m[r]] = [m[r], m[p]];
            const d = m[r][c];
            m[r] = m[r].map((x) => x.div(d));
            for (let i = 0; i < rows; i++) {
                if (i === r || m[i][c].isZero()) continue;
                const f = m[i][c];
                m[i] = m[i].map((x, j) => x.sub(f.mul(m[r][j])));
            }
            piv.push(c);
            r++;
        }
        const rankA = r;
        const inconsistente = m.some((row) => row.slice(0, -1).every((x) => x.isZero()) && !row[row.length - 1].isZero());
        return { m, piv, rankA, rankAb: inconsistente ? rankA + 1 : rankA };
    };

    // ---------- Apresentação das matrizes ----------
    const matHtml = (m, marcar = [], aug = true, colHl = -1) => `<table class="mat">${m.map((row, i) =>
        `<tr class="${marcar.includes(i) ? "hl" : ""}"><th>L${sub(i + 1)}</th>${row.map((x, j) => `<td class="${aug && j === row.length - 1 ? "ti" : ""}${j === colHl ? " col-hl" : ""}">${fx(x)}</td>`).join("")}</tr>`).join("")}</table>`;

    const passo = (titulo, ops, m, marcar) => `<div class="passo"><p class="passo-tit">${titulo}</p>${ops.length ? `<ul class="passo-ops">${ops.map((o) => `<li>${o}</li>`).join("")}</ul>` : ""}${matHtml(m, marcar)}</div>`;

    const fmtCoef = (x) => (x.sign() < 0 ? `(${fx(x)})` : fx(x));

    /** Escalona (prático ou Gauss) e devolve o HTML dos passos e a matriz triangular. */
    const escalonar = (Ab, metodo) => {
        const m = clone(Ab);
        const k = m.length;
        let h = passo("Matriz aumentada [A | T.I.]", [], m, []);
        let etapa = 1;
        for (let c = 0; c < k - 1; c++) {
            let p = c;
            while (p < k && m[p][c].isZero()) p++;
            if (p === k) continue;
            const ops = [];
            if (p !== c) {
                [m[p], m[c]] = [m[c], m[p]];
                ops.push(`Pivô a${sub(c + 1)}${sub(c + 1)} = 0: troca L${sub(c + 1)} ↔ L${sub(p + 1)}`);
            }
            const piv = m[c][c];
            const marcar = [];
            for (let i = c + 1; i < k; i++) {
                const aic = m[i][c];
                if (aic.isZero()) { ops.push(`L${sub(i + 1)} já tem 0 na coluna x${sub(c + 1)}`); continue; }
                if (metodo === "pratico") {
                    m[i] = m[i].map((x, j) => piv.mul(x).sub(aic.mul(m[c][j])));
                    ops.push(`L${sub(i + 1)} ← ${fmtCoef(piv)}·L${sub(i + 1)} − ${fmtCoef(aic)}·L${sub(c + 1)}`);
                } else {
                    const mult = aic.neg().div(piv);
                    m[i] = m[i].map((x, j) => x.add(mult.mul(m[c][j])));
                    ops.push(`M${sub(i + 1)}${sub(c + 1)} = −a${sub(i + 1)}${sub(c + 1)}/a${sub(c + 1)}${sub(c + 1)} = −(${fx(aic)})/(${fx(piv)}) = <strong>${fx(mult)}</strong> → L${sub(i + 1)} ← L${sub(i + 1)} + ${fmtCoef(mult)}·L${sub(c + 1)}`);
                }
                marcar.push(i);
            }
            h += passo(`Etapa ${etapa++}: zerar a coluna x${sub(c + 1)} abaixo do pivô ${fx(m[c][c])}`, ops, m, marcar);
        }
        return { h, m };
    };

    const regressiva = (U) => {
        const k = U.length;
        const x = Array(k).fill(ZERO);
        let h = `<div class="passo"><p class="passo-tit">Substituição regressiva (de baixo para cima)</p><ul class="passo-ops">`;
        for (let i = k - 1; i >= 0; i--) {
            let s = U[i][k];
            const partes = [];
            for (let j = i + 1; j < k; j++) {
                if (U[i][j].isZero()) continue;
                s = s.sub(U[i][j].mul(x[j]));
                partes.push(`${fmtCoef(U[i][j])}·${fmtCoef(x[j])}`);
            }
            x[i] = s.div(U[i][i]);
            h += `<li>x${sub(i + 1)} = ${partes.length ? `(${fx(U[i][k])} − ${partes.join(" − ")})` : fx(U[i][k])} / ${fmtCoef(U[i][i])} = <strong>${fx(x[i])}</strong></li>`;
        }
        return { h: h + "</ul></div>", x };
    };

    const jordan = (Ab) => {
        const m = clone(Ab);
        const k = m.length;
        let h = passo("Matriz aumentada [A | T.I.]", [], m, []);
        for (let c = 0; c < k; c++) {
            let p = c;
            while (p < k && m[p][c].isZero()) p++;
            if (p === k) continue;
            const ops = [];
            if (p !== c) { [m[p], m[c]] = [m[c], m[p]]; ops.push(`troca L${sub(c + 1)} ↔ L${sub(p + 1)}`); }
            const d = m[c][c];
            if (!d.eq(ONE)) { m[c] = m[c].map((x) => x.div(d)); ops.push(`L${sub(c + 1)} ← L${sub(c + 1)} ÷ ${fmtCoef(d)}`); }
            for (let i = 0; i < k; i++) {
                if (i === c || m[i][c].isZero()) continue;
                const f = m[i][c];
                m[i] = m[i].map((x, j) => x.sub(f.mul(m[c][j])));
                ops.push(`L${sub(i + 1)} ← L${sub(i + 1)} − ${fmtCoef(f)}·L${sub(c + 1)}`);
            }
            h += passo(`Coluna x${sub(c + 1)}: pivô 1 e zeros acima e abaixo`, ops, m, [c]);
        }
        return h + `<p class="calc-note">A parte A virou a matriz identidade: a coluna T.I. é a solução.</p>`;
    };

    const cramer = (A, b, det) => {
        const k = A.length;
        let h = `<div class="passo"><p class="passo-tit">Regra de Cramer: xᵢ = det Aᵢ / det A, com det A = ${fx(det)}</p>`;
        for (let c = 0; c < k; c++) {
            const Ai = A.map((row, i) => row.map((x, j) => (j === c ? b[i] : x)));
            const di = determinante(Ai);
            h += `<details class="passos"><summary>x${sub(c + 1)} = det A${sub(c + 1)} / det A = ${fx(di)} / ${fx(det)} = <strong>${fx(di.div(det))}</strong></summary>
                  <p class="calc-note">A${sub(c + 1)}: a coluna x${sub(c + 1)} trocada pelos termos independentes</p>${matHtml(Ai, [], false, c)}</details>`;
        }
        return h + "</div>";
    };

    // ---------- Resolver ----------
    const render = () => {
        salvar();
        const linhas = dados;
        const Ab = [];
        const erros = [];
        linhas.forEach((row, i) => {
            Ab.push(row.map((t, j) => {
                const v = Frac.parse(t);
                if (v === undefined) erros.push(`L${i + 1}, ${j === n ? "T.I." : `x${j + 1}`}: “${t}” não é um número`);
                return v || ZERO; // vazio vale 0
            }));
        });
        grid.querySelectorAll("input").forEach((inp) => inp.classList.toggle("bad", Frac.parse(inp.value) === undefined));
        if (erros.length) { out.innerHTML = `<p class="calc-err">${erros.map(M.esc).join("<br>")}</p>`; return; }
        if (linhas.every((r) => r.every((t) => !String(t).trim()))) { out.innerHTML = `<p class="calc-note">Preencha a tabela.</p>`; return; }

        const A = Ab.map((r) => r.slice(0, n));
        const b = Ab.map((r) => r[n]);
        const det = determinante(A);
        const R = rref(Ab);
        const metodo = $("sl-metodo").value;
        const varNome = (j) => `x${sub(j + 1)}`;

        let h = "";
        let x = null;
        if (R.rankA < R.rankAb) {
            h += `<div class="res-banner bad"><strong>SI — sistema impossível</strong><span>Não há solução: o escalonamento chega a uma linha 0 = c com c ≠ 0 (posto de A = ${R.rankA} &lt; posto de [A|T.I.] = ${R.rankAb}).</span></div>`;
        } else if (R.rankA < n) {
            const livres = Array.from({ length: n }, (_, j) => j).filter((j) => !R.piv.includes(j));
            const expr = R.piv.map((c, r) => {
                const termos = livres.filter((j) => !R.m[r][j].isZero()).map((j) => {
                    const coef = R.m[r][j].neg();
                    return `${coef.sign() < 0 ? "− " : "+ "}${coef.abs().eq(ONE) ? "" : fx(coef.abs()) + "·"}${varNome(j)}`;
                });
                return `<li>${varNome(c)} = ${fx(R.m[r][n])} ${termos.join(" ")}</li>`;
            }).join("");
            h += `<div class="res-banner warn"><strong>SPI — possível e indeterminado</strong><span>Infinitas soluções (posto ${R.rankA} &lt; ${n} incógnitas). Variáveis livres: ${livres.map(varNome).join(", ")}.</span></div>
                  <ul class="formas">${expr}${livres.map((j) => `<li>${varNome(j)} = qualquer número</li>`).join("")}</ul>`;
        } else {
            x = R.m.map((row) => row[n]);
            h += `<div class="res-banner ok"><strong>SPD — possível e determinado</strong><span>Solução única (det A = ${fx(det)} ≠ 0).</span></div>
                  <div class="res-cards">${x.map((v, j) => `<div class="res-card"><span>${varNome(j)}</span><strong>${showVal(v)}</strong></div>`).join("")}</div>
                  <p><button type="button" class="btn-ghost" id="sl-copiar">Copiar solução</button></p>`;
        }
        h += `<p>Determinante da matriz dos coeficientes: <strong>det A = ${fx(det)}</strong></p>`;

        if (x) {
            h += `<h4>Verificação</h4><table class="prob-table"><thead><tr><th>Equação</th><th>Substituindo</th><th>T.I.</th><th></th></tr></thead><tbody>${A.map((row, i) => {
                const s = row.reduce((acc, a, j) => acc.add(a.mul(x[j])), ZERO);
                return `<tr><td>L${sub(i + 1)}</td><td class="mono">${row.map((a, j) => `${fmtCoef(a)}·${fmtCoef(x[j])}`).join(" + ")} = ${fx(s)}</td><td>${fx(b[i])}</td><td class="${s.eq(b[i]) ? "ok" : "calc-err"}"><strong>${s.eq(b[i]) ? "V" : "F"}</strong></td></tr>`;
            }).join("")}</tbody></table>`;
        }

        // Passo a passo
        h += `<h4>Passo a passo — ${$("sl-metodo").selectedOptions[0].textContent}</h4>`;
        if (metodo === "pratico" || metodo === "gauss") {
            const e = escalonar(Ab, metodo);
            h += e.h;
            if (x && e.m.every((row, i) => !row[i].isZero())) h += regressiva(e.m).h;
            if (metodo === "pratico") h += `<p class="calc-note">No método prático cada novo elemento é aₖₖ·aᵢⱼ − aᵢₖ·aₖⱼ (multiplicação em cruz): com coeficientes inteiros, nenhuma fração aparece até a substituição final.</p>`;
        } else if (metodo === "jordan") {
            h += jordan(Ab);
        } else if (det.isZero()) {
            h += `<p class="calc-err">det A = 0: a regra de Cramer não se aplica (o sistema não é SPD).</p>`;
        } else {
            h += cramer(A, b, det);
        }

        out.innerHTML = h;
        $("sl-copiar")?.addEventListener("click", (ev) =>
            M.copiar(x.map((v, j) => `x${j + 1} = ${v.toFracString().replace(/−/g, "-").replace(/\./g, "")}`).join("\n"), ev.target));
    };

    // ---------- Eventos ----------
    grid.addEventListener("input", render);
    // Enter / setas para andar na tabela como numa planilha.
    grid.addEventListener("keydown", (event) => {
        const inp = event.target.closest("input");
        if (!inp) return;
        const i = Number(inp.dataset.i), j = Number(inp.dataset.j);
        const go = (a, c) => grid.querySelector(`input[data-i="${a}"][data-j="${c}"]`)?.focus();
        if (event.key === "Enter" || event.key === "ArrowDown") { event.preventDefault(); go(event.key === "Enter" && i === n - 1 ? 0 : i + 1, event.key === "Enter" && i === n - 1 ? j + 1 : j); }
        else if (event.key === "ArrowUp") { event.preventDefault(); go(i - 1, j); }
    });
    grid.addEventListener("focusin", (e) => e.target.select?.());

    $("sl-n").addEventListener("change", () => {
        salvar();
        n = Number($("sl-n").value);
        // Mantém o que já foi digitado; o T.I. continua na última coluna.
        dados = Array.from({ length: n }, (_, i) => {
            const old = dados[i] || [];
            const oldN = old.length - 1;
            return Array.from({ length: n + 1 }, (_, j) => (j === n ? old[oldN] ?? "" : j < oldN ? old[j] ?? "" : ""));
        });
        montarGrid();
        render();
    });
    $("sl-metodo").addEventListener("change", render);
    $("sl-limpar").addEventListener("click", () => {
        dados = Array.from({ length: n }, () => Array(n + 1).fill(""));
        montarGrid();
        render();
    });

    const aleatorio = () => {
        const r = () => Math.floor(Math.random() * 19) - 9;
        const k = n;
        for (;;) {
            const A = Array.from({ length: k }, () => Array.from({ length: k }, r));
            if (determinante(A.map((row) => row.map((v) => new Frac(v)))).isZero()) continue;
            const sol = Array.from({ length: k }, r);
            return A.map((row) => [...row.map(String), String(row.reduce((s, a, j) => s + a * sol[j], 0))]);
        }
    };

    $("sl-exemplo").addEventListener("change", () => {
        const v = $("sl-exemplo").value;
        if (!v) return;
        if (v === "aleatorio") dados = aleatorio();
        else {
            dados = EXEMPLOS[v].map((r) => r.slice());
            n = dados.length;
        }
        $("sl-exemplo").value = "";
        montarGrid();
        render();
    });

    montarGrid();
    render();
});
