// Matemática financeira: juros simples e compostos (calcula qualquer incógnita), taxas (proporcional,
// equivalente, nominal × efetiva, real), descontos, séries de pagamentos (prestação, valor presente e futuro,
// número de parcelas e taxa), sistemas de amortização Price e SAC e fluxo de caixa (VPL, TIR e payback).
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    if (!$("fi-modo")) return;

    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;
    const moeda = (x) => (Number.isFinite(x) ? (x < 0 ? "−" : "") + "R$ " + Math.abs(x).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—");
    const f = (x, c = 6) => (Number.isFinite(x) ? M.fmt(x, c) : "—");
    const taxa = (i, c = 4) => (Number.isFinite(i) ? M.fmt(i * 100, c) + "%" : "—");
    const erro = (el, msg) => { $(el).innerHTML = `<p class="calc-err">${msg}</p>`; };

    // Períodos em dias (ano comercial de 360 dias).
    const DIAS = { dia: 1, mes: 30, bim: 60, tri: 90, sem: 180, ano: 360 };
    const NOME = { dia: "dia", mes: "mês", bim: "bimestre", tri: "trimestre", sem: "semestre", ano: "ano" };
    const NOMES = { dia: "dias", mes: "meses", bim: "bimestres", tri: "trimestres", sem: "semestres", ano: "anos" };
    const SIGLA = { dia: "a.d.", mes: "a.m.", bim: "a.b.", tri: "a.t.", sem: "a.s.", ano: "a.a." };
    const opcoesPeriodo = (sel, plural) => Object.keys(DIAS).map((k) => `<option value="${k}"${k === sel ? " selected" : ""}>${plural ? NOMES[k] : "ao " + NOME[k] + " (" + SIGLA[k] + ")"}</option>`).join("");
    document.querySelectorAll("select[data-periodo]").forEach((s) => (s.innerHTML = opcoesPeriodo(s.dataset.periodo, s.dataset.plural === "1")));


    // ----- Legendas: como cada índice é calculado -----
    const LEG_PRAZO = ["Prazo na unidade da taxa", "n = prazo × dias da unidade do prazo ÷ dias da unidade da taxa", "ano comercial: mês = 30 dias, ano = 360 dias"];
    const LEG_SIMPLES = [
        ["Juros", "J = C·i·n", "C = capital, i = taxa (decimal: 2% = 0,02), n = prazo"],
        ["Montante", "M = C·(1 + i·n) = C + J", ""],
        ["Capital", "C = M ÷ (1 + i·n)", ""],
        ["Taxa", "i = (M ÷ C − 1) ÷ n", ""],
        ["Prazo", "n = (M ÷ C − 1) ÷ i", ""],
        ["Taxa acumulada no prazo", "i·n", ""],
        ["Juros de cada período", "C·i (sempre sobre o capital inicial)", "o montante cresce em linha reta"],
        LEG_PRAZO,
    ];
    const LEG_COMPOSTOS = [
        ["Montante", "M = C·(1 + i)ⁿ", "C = capital, i = taxa (decimal), n = prazo"],
        ["Juros", "J = M − C", ""],
        ["Capital (valor presente)", "C = M ÷ (1 + i)ⁿ", ""],
        ["Taxa", "i = (M ÷ C)<sup>1/n</sup> − 1", ""],
        ["Prazo", "n = ln(M ÷ C) ÷ ln(1 + i)", ""],
        ["Taxa acumulada no prazo", "(1 + i)ⁿ − 1", ""],
        ["Juros de cada período", "saldo do início do período × i", "juros sobre juros"],
        LEG_PRAZO,
    ];
    const LEG_TAXAS = [
        ["Taxa equivalente (compostos)", "i<sub>q</sub> = (1 + i<sub>t</sub>)<sup>q/t</sup> − 1", "q e t = duração dos períodos em dias; mesmo montante no mesmo prazo"],
        ["Taxa proporcional (simples)", "i<sub>q</sub> = i<sub>t</sub> × q ÷ t", ""],
        ["Taxa por período de capitalização", "i<sub>c</sub> = taxa nominal ÷ k", "k = quantas capitalizações cabem no período da taxa"],
        ["Taxa efetiva", "i<sub>ef</sub> = (1 + i<sub>c</sub>)ᵏ − 1", ""],
        ["Taxa real (Fisher)", "i<sub>real</sub> = (1 + i<sub>aparente</sub>) ÷ (1 + inflação) − 1", "ganho acima da inflação"],
        ["Conta aproximada", "i<sub>real</sub> ≈ i<sub>aparente</sub> − inflação", "só serve para taxas pequenas"],
    ];
    const LEG_DESCONTO = [
        ["Desconto comercial simples (por fora)", "D = N·d·n · A = N − D = N·(1 − d·n)", "N = valor nominal, d = taxa de desconto, n = prazo"],
        ["Desconto racional simples (por dentro)", "A = N ÷ (1 + i·n) · D = N − A", ""],
        ["Desconto racional composto", "A = N ÷ (1 + i)ⁿ", ""],
        ["Desconto comercial composto", "A = N·(1 − d)ⁿ", ""],
        ["Taxa efetiva do desconto comercial", "i = (N ÷ A − 1) ÷ n", "custo real de quem desconta o título"],
        LEG_PRAZO,
    ];
    const LEG_SERIES = [
        ["Fator de valor presente", "a = [1 − (1 + i)⁻ⁿ] ÷ i (com i = 0: a = n)", "i = taxa por período, n = número de pagamentos"],
        ["Fator de acumulação", "s = [(1 + i)ⁿ − 1] ÷ i (com i = 0: s = n)", ""],
        ["Ajuste da entrada", "e = 1 sem entrada (0 + n) · e = (1 + i) com entrada (1 + n)", ""],
        ["Valor presente", "PV = PMT·a·e", ""],
        ["Prestação", "PMT = PV ÷ (a·e)", ""],
        ["Coeficiente de financiamento", "CF = 1 ÷ (a·e)", "PMT = valor financiado × CF"],
        ["Valor futuro dos depósitos", "FV = PMT·s·e", ""],
        ["Depósito para juntar FV", "PMT = FV ÷ (s·e)", ""],
        ["Número de prestações", "n = −ln[1 − PV·i ÷ (PMT·e)] ÷ ln(1 + i)", ""],
        ["Taxa", "i tal que PMT·a(i, n)·e = PV (por bisseção)", "não há fórmula fechada"],
        ["Total pago e juros", "total = PMT·n · juros = total − PV", ""],
        ["Taxa anual equivalente", "(1 + i)¹² − 1", "quando i é mensal"],
    ];
    const LEG_AMORT = [
        "Tabela Price (prestações iguais)",
        ["Prestação", "PMT = PV·i ÷ [1 − (1 + i)⁻ⁿ]", "PV = valor financiado"],
        ["Juros do período k", "J<sub>k</sub> = i·Saldo<sub>k−1</sub>", ""],
        ["Amortização", "A<sub>k</sub> = PMT − J<sub>k</sub>", "cresce a cada período"],
        ["Saldo devedor", "Saldo<sub>k</sub> = Saldo<sub>k−1</sub> − A<sub>k</sub>", ""],
        "SAC (amortizações iguais)",
        ["Amortização", "A = PV ÷ n", "constante"],
        ["Juros do período k", "J<sub>k</sub> = i·Saldo<sub>k−1</sub>", ""],
        ["Prestação", "P<sub>k</sub> = A + J<sub>k</sub>", "cai A·i a cada período"],
        ["Total de juros", "i·PV·(n + 1) ÷ 2", ""],
        "Os dois sistemas",
        ["Totais", "total pago = Σ prestações · total de juros = Σ J<sub>k</sub>", "Σ amortizações = PV"],
    ];
    const LEG_FLUXO = [
        ["Valor presente de cada fluxo", "VP<sub>t</sub> = CF<sub>t</sub> ÷ (1 + TMA)ᵗ", "CF₀ = investimento (negativo), TMA = taxa mínima de atratividade"],
        ["Valor presente líquido", "VPL = Σ VP<sub>t</sub>, t = 0, 1, …, n", "&gt; 0: viável · &lt; 0: inviável"],
        ["Taxa interna de retorno", "TIR = taxa i tal que Σ CF<sub>t</sub> ÷ (1 + i)ᵗ = 0 (por bisseção)", "TIR &gt; TMA: aceitar"],
        ["Payback simples", "t − 1 + (falta no início do período t) ÷ CF<sub>t</sub>, no período t em que Σ CF fica ≥ 0", "tempo para recuperar o investimento"],
        ["Payback descontado", "o mesmo, com os valores presentes VP<sub>t</sub>", ""],
        ["Índice de lucratividade", "IL = (Σ VP<sub>t</sub>, t ≥ 1) ÷ |CF₀|", "&gt; 1: o projeto devolve mais do que custa"],
    ];

    // ----- Abas -----
    const ABAS = ["simples", "compostos", "taxas", "desconto", "series", "amortizacao", "fluxo"];
    let aba = M.store.get("fi:aba", "simples");
    const mostrarAba = (nome) => {
        aba = ABAS.includes(nome) ? nome : "simples";
        M.store.set("fi:aba", aba);
        ABAS.forEach((a) => ($(`fi-${a}`).hidden = a !== aba));
        $("fi-modo").querySelectorAll("button").forEach((b) => {
            b.classList.toggle("active", b.dataset.modo === aba);
            b.setAttribute("aria-selected", String(b.dataset.modo === aba));
        });
        render();
    };
    $("fi-modo").addEventListener("click", (e) => {
        const b = e.target.closest("[data-modo]");
        if (b) mostrarAba(b.dataset.modo);
    });

    // ==================== Juros simples e compostos ====================
    const renderJuros = (px, composto) => {
        const out = `${px}-out`;
        const calc = $(`${px}-calc`).value;
        ["c", "m", "i", "n"].forEach((k) => ($(`${px}-${k}-lab`).hidden = k === calc));
        let C = M.num($(`${px}-c`).value), Mt = M.num($(`${px}-m`).value);
        let i = M.num($(`${px}-i`).value) / 100;
        const ui = $(`${px}-iu`).value, un = $(`${px}-nu`).value;
        let nP = M.num($(`${px}-n`).value);
        const conv = DIAS[un] / DIAS[ui]; // 1 unidade do prazo = conv períodos da taxa
        let n = nP * conv;
        const falta = { c: !Number.isFinite(C), m: !Number.isFinite(Mt), i: !Number.isFinite(i), n: !Number.isFinite(nP) };
        const precisa = ["c", "m", "i", "n"].filter((k) => k !== calc && falta[k]);
        if (precisa.length) return erro(out, `Preencha: ${precisa.map((k) => ({ c: "capital", m: "montante", i: "taxa", n: "prazo" }[k])).join(", ")}.`);
        const passos = [];
        if (conv !== 1 && calc !== "n") passos.push(`Prazo na unidade da taxa: ${f(nP)} ${NOMES[un]} = ${f(nP)} × ${f(DIAS[un])} ÷ ${f(DIAS[ui])} = <strong>${f(n)}</strong> ${NOMES[ui]}.`);
        try {
            if (calc === "m") {
                Mt = composto ? C * (1 + i) ** n : C * (1 + i * n);
                passos.push(composto ? `M = C·(1 + i)ⁿ = ${f(C, 2)} × (1 + ${f(i)})<sup>${f(n)}</sup> = ${f(C, 2)} × ${f((1 + i) ** n)} = <strong>${f(Mt, 2)}</strong>`
                    : `M = C·(1 + i·n) = ${f(C, 2)} × (1 + ${f(i)} × ${f(n)}) = <strong>${f(Mt, 2)}</strong>`);
            } else if (calc === "c") {
                C = composto ? Mt / (1 + i) ** n : Mt / (1 + i * n);
                passos.push(composto ? `C = M ÷ (1 + i)ⁿ = ${f(Mt, 2)} ÷ ${f((1 + i) ** n)} = <strong>${f(C, 2)}</strong>`
                    : `C = M ÷ (1 + i·n) = ${f(Mt, 2)} ÷ ${f(1 + i * n)} = <strong>${f(C, 2)}</strong>`);
            } else if (calc === "i") {
                if (!(C > 0) || !(n > 0)) return erro(out, "Para achar a taxa, capital e prazo devem ser maiores que zero.");
                i = composto ? (Mt / C) ** (1 / n) - 1 : (Mt / C - 1) / n;
                passos.push(composto ? `i = (M ÷ C)<sup>1/n</sup> − 1 = (${f(Mt, 2)} ÷ ${f(C, 2)})<sup>1/${f(n)}</sup> − 1 = <strong>${taxa(i)}</strong> ${SIGLA[ui]}`
                    : `i = (M ÷ C − 1) ÷ n = (${f(Mt / C)} − 1) ÷ ${f(n)} = <strong>${taxa(i)}</strong> ${SIGLA[ui]}`);
            } else {
                if (!(C > 0) || !(i > 0) || !(Mt > C)) return erro(out, "Para achar o prazo: capital > 0, taxa > 0 e montante maior que o capital.");
                n = composto ? Math.log(Mt / C) / Math.log(1 + i) : (Mt / C - 1) / i;
                nP = n / conv;
                passos.push(composto ? `n = ln(M ÷ C) ÷ ln(1 + i) = ln(${f(Mt / C)}) ÷ ln(${f(1 + i)}) = <strong>${f(n, 4)}</strong> ${NOMES[ui]}`
                    : `n = (M ÷ C − 1) ÷ i = (${f(Mt / C)} − 1) ÷ ${f(i)} = <strong>${f(n, 4)}</strong> ${NOMES[ui]}`);
                if (conv !== 1) passos.push(`Em ${NOMES[un]}: ${f(n, 4)} × ${f(DIAS[ui])} ÷ ${f(DIAS[un])} = <strong>${f(nP, 4)}</strong> ${NOMES[un]}.`);
            }
        } catch { return erro(out, "Não foi possível calcular com esses valores."); }
        const J = Mt - C;
        let h = `<div class="res-banner ok"><strong>${{ m: "Montante M = " + moeda(Mt), c: "Capital C = " + moeda(C), i: "Taxa i = " + taxa(i) + " " + SIGLA[ui], n: "Prazo n = " + f(nP, 4) + " " + NOMES[un] }[calc]}</strong>
            <span>Juros J = M − C = ${moeda(J)} · regime de juros ${composto ? "compostos (juros sobre juros)" : "simples (juros só sobre o capital)"}.</span></div>
            <ol class="formas">${passos.map((p) => `<li>${p}</li>`).join("")}</ol>
            <div class="res-cards">${card("Capital C", moeda(C))}${card("Juros J", moeda(J))}${card("Montante M", moeda(Mt))}${card("Taxa", taxa(i) + " " + SIGLA[ui])}${card("Prazo", `${f(nP, 4)} ${NOMES[un]}`)}
            ${composto ? card("Taxa acumulada no prazo", taxa((1 + i) ** n - 1), "(1 + i)ⁿ − 1") : card("Taxa acumulada no prazo", taxa(i * n), "i·n")}</div>`;
        // Evolução período a período
        const nInt = Math.ceil(n - 1e-9);
        if (Number.isFinite(n) && n > 0 && nInt <= 600 && C > 0) {
            let lin = "", ant = C;
            for (let k = 1; k <= nInt; k++) {
                const t = Math.min(k, n);
                const v = composto ? C * (1 + i) ** t : C * (1 + i * t);
                lin += `<tr><td>${k === nInt && t !== k ? f(t, 4) : k}</td><td>${moeda(ant)}</td><td>${moeda(v - ant)}</td><td class="res">${moeda(v)}</td></tr>`;
                ant = v;
            }
            h += `<details class="passos"><summary>Evolução ${NOME[ui] === "mês" ? "mês a mês" : "por " + NOME[ui]}</summary><table class="prob-table"><thead><tr><th>Período</th><th>Saldo inicial</th><th>Juros do período</th><th>Saldo final</th></tr></thead><tbody>${lin}</tbody></table></details>`;
        }
        $(out).innerHTML = h + M.legenda(composto ? LEG_COMPOSTOS : LEG_SIMPLES);
        const graf = $(`${px}-graf`);
        if (Number.isFinite(n) && n > 0 && C > 0 && Number.isFinite(i)) {
            graf.innerHTML = `<p class="plot-cap">Montante ao longo do tempo: <span class="leg leg-a">juros compostos</span> <span class="leg leg-b">juros simples</span></p>` + M.plot({
                fns: [{ f: (t) => C * (1 + i) ** t, color: "#eab308" }, { f: (t) => C * (1 + i * t), color: "#3b82f6" }],
                points: [{ x: n, y: Mt, color: composto ? "#eab308" : "#3b82f6", r: 6, label: moeda(Mt) }],
                xmin: 0, xmax: n * 1.15,
            });
        } else graf.innerHTML = "";
    };

    // ==================== Taxas ====================
    const renderTaxas = () => {
        const h = [];
        // Equivalente e proporcional
        const i = M.num($("tx-i").value) / 100, de = $("tx-de").value, para = $("tx-para").value;
        if (Number.isFinite(i) && i > -1) {
            const r = DIAS[para] / DIAS[de];
            const eq = (1 + i) ** r - 1, prop = i * r;
            $("tx-out1").innerHTML = `<div class="res-cards">
                ${card(`Equivalente (juros compostos) ${SIGLA[para]}`, taxa(eq), `(1 + ${f(i)})<sup>${f(DIAS[para])}/${f(DIAS[de])}</sup> − 1`)}
                ${card(`Proporcional (juros simples) ${SIGLA[para]}`, taxa(prop), `${f(i)} × ${f(DIAS[para])} ÷ ${f(DIAS[de])}`)}
                ${card("Diferença", taxa(eq - prop), eq > prop ? "a composta rende mais em prazos maiores que 1 período" : "a simples rende mais em prazos menores que 1 período")}</div>
                <details class="passos"><summary>Equivalência para todos os períodos</summary><table class="prob-table"><thead><tr><th>Período</th><th>Equivalente (composta)</th><th>Proporcional (simples)</th></tr></thead><tbody>${
                Object.keys(DIAS).map((k) => `<tr><td>${SIGLA[k]}</td><td class="res">${taxa((1 + i) ** (DIAS[k] / DIAS[de]) - 1)}</td><td>${taxa(i * DIAS[k] / DIAS[de])}</td></tr>`).join("")}</tbody></table></details>`;
        } else $("tx-out1").innerHTML = `<p class="calc-note">Informe a taxa.</p>`;
        // Nominal → efetiva
        const nom = M.num($("tx-nom").value) / 100, nu = $("tx-nomu").value, cap = $("tx-cap").value;
        if (Number.isFinite(nom) && DIAS[cap] <= DIAS[nu]) {
            const k = DIAS[nu] / DIAS[cap];
            const ip = nom / k, ef = (1 + ip) ** k - 1;
            $("tx-out2").innerHTML = `<div class="res-cards">
                ${card(`Taxa por ${NOME[cap]}`, taxa(ip), `${taxa(nom, 2)} ÷ ${f(k)}`)}
                ${card(`Taxa efetiva ${SIGLA[nu]}`, taxa(ef), `(1 + ${f(ip)})<sup>${f(k)}</sup> − 1`)}
                ${card("Efetiva anual", taxa((1 + ip) ** (360 / DIAS[cap]) - 1))}</div>`;
        } else $("tx-out2").innerHTML = `<p class="calc-note">Informe a taxa nominal; a capitalização deve ser em período menor ou igual ao da taxa.</p>`;
        // Real (Fisher)
        const ia = M.num($("tx-ap").value) / 100, inf = M.num($("tx-inf").value) / 100;
        if (Number.isFinite(ia) && Number.isFinite(inf) && inf > -1) {
            const real = (1 + ia) / (1 + inf) - 1;
            $("tx-out3").innerHTML = `<div class="res-cards">
                ${card("Taxa real", taxa(real), `(1 + ${f(ia)}) ÷ (1 + ${f(inf)}) − 1`)}
                ${card("Conta simplificada (aproximada)", taxa(ia - inf), "aparente − inflação")}
                ${card("Ganho de poder de compra", real >= 0 ? "sim" : "não: perdeu para a inflação")}</div>`;
        } else $("tx-out3").innerHTML = `<p class="calc-note">Informe a taxa aparente e a inflação do mesmo período.</p>`;
        $("tx-out3").innerHTML += M.legenda(LEG_TAXAS);
        return h;
    };

    // ==================== Desconto ====================
    const renderDesconto = () => {
        const N = M.num($("dc-n").value), d = M.num($("dc-i").value) / 100;
        const ui = $("dc-iu").value, un = $("dc-nu").value;
        const n = M.num($("dc-p").value) * DIAS[un] / DIAS[ui];
        if (![N, d, n].every(Number.isFinite)) return erro("dc-out", "Preencha valor nominal, taxa e prazo.");
        const Dc = N * d * n, Vc = N - Dc;
        const Vr = N / (1 + d * n), Dr = N - Vr;
        const Vrc = N / (1 + d) ** n, Vcc = N * (1 - d) ** n;
        const ief = Vc > 0 && n > 0 ? (N / Vc - 1) / n : NaN;
        $("dc-out").innerHTML = `${Vc <= 0 ? `<p class="calc-err">No desconto comercial simples o desconto passou do valor nominal (d·n ≥ 1): não faz sentido.</p>` : ""}
            <table class="prob-table op-table"><thead><tr><th>Modalidade</th><th>Fórmula</th><th>Valor atual (líquido)</th><th>Desconto</th></tr></thead><tbody>
            <tr><td>Comercial simples (“por fora”, bancário)</td><td class="mono">D = N·d·n; A = N − D</td><td class="res">${moeda(Vc)}</td><td>${moeda(Dc)}</td></tr>
            <tr><td>Racional simples (“por dentro”)</td><td class="mono">A = N ÷ (1 + i·n)</td><td class="res">${moeda(Vr)}</td><td>${moeda(Dr)}</td></tr>
            <tr><td>Racional composto</td><td class="mono">A = N ÷ (1 + i)ⁿ</td><td class="res">${moeda(Vrc)}</td><td>${moeda(N - Vrc)}</td></tr>
            <tr><td>Comercial composto</td><td class="mono">A = N·(1 − d)ⁿ</td><td class="res">${moeda(Vcc)}</td><td>${moeda(N - Vcc)}</td></tr>
            </tbody></table>
            <div class="res-cards">${card("Prazo na unidade da taxa", `${f(n, 4)} ${NOMES[ui]}`)}${card("Taxa efetiva do desconto comercial simples", Number.isFinite(ief) ? taxa(ief) + " " + SIGLA[ui] : "—", "i = (N ÷ A − 1) ÷ n: o custo real para quem desconta")}</div>${M.legenda(LEG_DESCONTO)}`;
    };

    // ==================== Séries de pagamentos ====================
    const fatorA = (i, n) => (i === 0 ? n : (1 - (1 + i) ** -n) / i);
    const fatorS = (i, n) => (i === 0 ? n : ((1 + i) ** n - 1) / i);
    const renderSeries = () => {
        const calc = $("se-calc").value;
        const ant = $("se-tipo").value === "ant";
        const vis = { pmt: ["pv", "i", "n"], pv: ["pmt", "i", "n"], fv: ["pmt", "i", "n"], dep: ["fv", "i", "n"], n: ["pv", "pmt", "i"], i: ["pv", "pmt", "n"] }[calc];
        ["pv", "pmt", "fv", "i", "n"].forEach((k) => ($(`se-${k}-lab`).hidden = !vis.includes(k)));
        const v = { pv: M.num($("se-pv").value), pmt: M.num($("se-pmt").value), fv: M.num($("se-fv").value), i: M.num($("se-i").value) / 100, n: M.num($("se-n").value) };
        const falta = vis.filter((k) => !Number.isFinite(v[k]));
        if (falta.length) return erro("se-out", "Preencha os campos visíveis.");
        let { pv, pmt, fv, i, n } = v;
        const k = (ii) => (ant ? 1 + ii : 1);
        const passos = [];
        if (calc !== "i" && i <= -1) return erro("se-out", "Taxa inválida.");
        if (calc === "pmt") {
            const a = fatorA(i, n);
            pmt = pv / (a * k(i));
            passos.push(`Fator de valor presente: a = [1 − (1 + i)<sup>−n</sup>] ÷ i = [1 − (1 + ${f(i)})<sup>−${f(n)}</sup>] ÷ ${f(i)} = ${f(a)}`);
            passos.push(`PMT = PV ÷ (a${ant ? "·(1 + i)" : ""}) = ${f(pv, 2)} ÷ ${f(a * k(i))} = <strong>${moeda(pmt)}</strong>`);
            passos.push(`Coeficiente de financiamento: 1 ÷ (a${ant ? "·(1 + i)" : ""}) = ${f(1 / (a * k(i)))} (multiplique o valor financiado por ele para achar a parcela)`);
        } else if (calc === "pv") {
            const a = fatorA(i, n);
            pv = pmt * a * k(i);
            passos.push(`a = [1 − (1 + i)<sup>−n</sup>] ÷ i = ${f(a)}`, `PV = PMT·a${ant ? "·(1 + i)" : ""} = ${f(pmt, 2)} × ${f(a * k(i))} = <strong>${moeda(pv)}</strong>`);
        } else if (calc === "fv") {
            const s = fatorS(i, n);
            fv = pmt * s * k(i);
            passos.push(`Fator de acumulação: s = [(1 + i)ⁿ − 1] ÷ i = ${f(s)}`, `FV = PMT·s${ant ? "·(1 + i)" : ""} = ${f(pmt, 2)} × ${f(s * k(i))} = <strong>${moeda(fv)}</strong>`);
        } else if (calc === "dep") {
            const s = fatorS(i, n);
            pmt = fv / (s * k(i));
            passos.push(`s = [(1 + i)ⁿ − 1] ÷ i = ${f(s)}`, `PMT = FV ÷ (s${ant ? "·(1 + i)" : ""}) = ${f(fv, 2)} ÷ ${f(s * k(i))} = <strong>${moeda(pmt)}</strong>`);
        } else if (calc === "n") {
            const x = (pv * i) / (pmt * k(i));
            if (i === 0) n = pv / pmt;
            else if (x >= 1) return erro("se-out", "A parcela não cobre nem os juros: a dívida nunca seria paga.");
            else n = -Math.log(1 - x) / Math.log(1 + i);
            passos.push(i === 0 ? `n = PV ÷ PMT = ${f(n, 4)}` : `n = −ln[1 − PV·i ÷ (PMT${ant ? "·(1 + i)" : ""})] ÷ ln(1 + i) = −ln(1 − ${f(x)}) ÷ ln(${f(1 + i)}) = <strong>${f(n, 4)}</strong> parcelas`);
        } else {
            if (!(pv > 0 && pmt > 0 && n >= 1)) return erro("se-out", "Valor presente, prestação e n devem ser positivos.");
            if (pmt * n < pv) return erro("se-out", "A soma das parcelas é menor que o valor presente: a taxa seria negativa.");
            const g = (ii) => pmt * fatorA(ii, n) * k(ii) - pv;
            let lo = 0, hi = 1;
            while (g(hi) > 0 && hi < 1e6) hi *= 2;
            for (let t = 0; t < 200; t++) { const mid = (lo + hi) / 2; if (g(mid) > 0) lo = mid; else hi = mid; }
            i = (lo + hi) / 2;
            passos.push(`Não há fórmula fechada para a taxa: ela é achada por tentativas (bisseção) até PMT·a(i, n)${ant ? "·(1 + i)" : ""} = PV. Resultado: <strong>${taxa(i)}</strong> por período.`);
        }
        const nn = calc === "n" ? n : n;
        const totalPago = pmt * nn;
        let h = `<div class="res-banner ok"><strong>${{ pmt: "Prestação PMT = " + moeda(pmt), pv: "Valor presente PV = " + moeda(pv), fv: "Valor futuro FV = " + moeda(fv), dep: "Depósito PMT = " + moeda(pmt), n: "n = " + f(n, 4) + " parcelas", i: "Taxa i = " + taxa(i) + " por período" }[calc]}</strong>
            <span>Série ${ant ? "antecipada (1ª parcela no ato, “1 + n”)" : "postecipada (1ª parcela 1 período depois, “0 + n”)"}.</span></div>
            <ol class="formas">${passos.map((p) => `<li>${p}</li>`).join("")}</ol>`;
        if (calc === "fv" || calc === "dep") {
            h += `<div class="res-cards">${card("Total depositado", moeda(pmt * n))}${card("Juros ganhos", moeda(fv - pmt * n))}${card("Valor futuro", moeda(fv))}</div>`;
        } else {
            h += `<div class="res-cards">${card("Valor presente (à vista)", moeda(pv))}${card("Prestação", moeda(pmt))}${card("Total pago", moeda(totalPago), `${f(nn, 4)} × ${moeda(pmt)}`)}${card("Juros pagos", moeda(totalPago - pv))}${card("Taxa por período", taxa(i))}${card("Taxa anual equivalente (se mensal)", taxa((1 + i) ** 12 - 1))}</div>`;
        }
        $("se-out").innerHTML = h + M.legenda(LEG_SERIES);
    };

    // ==================== Amortização ====================
    const tabelaAmort = (pv, i, n, sist) => {
        const linhas = [];
        let saldo = pv;
        const pmtPrice = i === 0 ? pv / n : (pv * i) / (1 - (1 + i) ** -n);
        const amSac = pv / n;
        for (let k = 1; k <= n; k++) {
            const j = saldo * i;
            const am = sist === "price" ? pmtPrice - j : amSac;
            const p = am + j;
            saldo = k === n ? 0 : saldo - am;
            linhas.push({ k, p, j, am, saldo: Math.abs(saldo) < 1e-9 ? 0 : saldo });
        }
        return linhas;
    };
    const renderAmort = () => {
        const pv = M.num($("am-pv").value), i = M.num($("am-i").value) / 100, n = M.num($("am-n").value);
        const sist = $("am-sist").value;
        if (!(pv > 0) || !(i >= 0) || !(Number.isInteger(n) && n >= 1 && n <= 600)) return erro("am-out", "Informe valor financiado > 0, taxa ≥ 0 e n inteiro de 1 a 600.");
        const sistemas = sist === "ambos" ? ["price", "sac"] : [sist];
        const NOMS = { price: "Tabela Price (prestações iguais)", sac: "SAC (amortizações iguais)" };
        let h = "";
        const res = {};
        sistemas.forEach((s) => {
            const L = tabelaAmort(pv, i, n, s);
            const totP = L.reduce((a, r) => a + r.p, 0), totJ = L.reduce((a, r) => a + r.j, 0);
            res[s] = { L, totP, totJ };
        });
        if (sist === "ambos") {
            const d = res.price.totJ - res.sac.totJ;
            h += `<div class="res-banner ok"><strong>O SAC paga ${moeda(d)} a menos de juros que a Price</strong>
                <span>No SAC a 1ª prestação é maior (${moeda(res.sac.L[0].p)} contra ${moeda(res.price.L[0].p)}), mas o saldo cai mais rápido.</span></div>`;
        }
        sistemas.forEach((s) => {
            const { L, totP, totJ } = res[s];
            h += `<h4>${NOMS[s]}</h4><div class="res-cards">
                ${card(s === "price" ? "Prestação fixa" : "1ª prestação", moeda(L[0].p), s === "price" ? "PV·i ÷ [1 − (1 + i)⁻ⁿ]" : "PV ÷ n + juros do 1º mês")}
                ${s === "sac" ? card("Última prestação", moeda(L[n - 1].p)) + card("Amortização fixa", moeda(pv / n), "PV ÷ n") + card("Redução mensal da prestação", moeda(n > 1 ? L[0].p - L[1].p : 0), "amortização × i") : ""}
                ${card("Total pago", moeda(totP))}${card("Total de juros", moeda(totJ))}</div>
                <details class="passos"${n <= 36 ? " open" : ""}><summary>Planilha de amortização (${n} parcelas)</summary><div class="mat-wrap"><table class="prob-table">
                <thead><tr><th>n</th><th>Prestação</th><th>Juros</th><th>Amortização</th><th>Saldo devedor</th></tr></thead><tbody>
                <tr><td>0</td><td></td><td></td><td></td><td>${moeda(pv)}</td></tr>
                ${L.map((r) => `<tr><td>${r.k}</td><td class="res">${moeda(r.p)}</td><td>${moeda(r.j)}</td><td>${moeda(r.am)}</td><td>${moeda(r.saldo)}</td></tr>`).join("")}
                <tr class="tot"><td><strong>Σ</strong></td><td class="res">${moeda(totP)}</td><td class="res">${moeda(totJ)}</td><td class="res">${moeda(pv)}</td><td></td></tr></tbody></table></div></details>`;
        });
        $("am-out").innerHTML = h + M.legenda(LEG_AMORT);
        const cores = { price: "#eab308", sac: "#3b82f6" };
        $("am-graf").innerHTML = `<p class="plot-cap">Valor da prestação por período: ${sistemas.map((s) => `<span class="leg leg-${s === "price" ? "a" : "b"}">${s === "price" ? "Price" : "SAC"}</span>`).join(" ")}</p>` + M.plot({
            fns: sistemas.map((s) => ({ f: (t) => res[s].L[Math.min(n, Math.max(1, Math.round(t))) - 1].p, color: cores[s] })),
            xmin: 0.5, xmax: n + 0.5,
        });
    };

    // ==================== Fluxo de caixa ====================
    const renderFluxo = () => {
        const { vals, ruins } = M.est.lerLista($("fc-cf").value);
        const tma = M.num($("fc-tma").value) / 100;
        if (ruins.length) return erro("fc-out", `Não são números: ${ruins.slice(0, 6).map(M.esc).join(", ")}`);
        if (vals.length < 2) return erro("fc-out", "Informe pelo menos 2 valores: o investimento (negativo) na data 0 e os retornos.");
        if (!Number.isFinite(tma)) return erro("fc-out", "Informe a taxa mínima de atratividade (TMA).");
        const vpl = (r) => vals.reduce((s, c, t) => s + c / (1 + r) ** t, 0);
        const V = vpl(tma);
        // TIR: procura mudanças de sinal do VPL entre −99% e 1000%
        let tir = NaN;
        const trocas = vals.slice(1).filter((c, t) => Math.sign(c) && Math.sign(c) !== Math.sign(vals[t] || c)).length;
        const grade = [-0.99, -0.9, -0.5, -0.2, 0, 0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1, 2, 5, 10];
        for (let g = 0; g < grade.length - 1 && !Number.isFinite(tir); g++) {
            let lo = grade[g], hi = grade[g + 1];
            if (Math.sign(vpl(lo)) === Math.sign(vpl(hi))) continue;
            for (let t = 0; t < 200; t++) { const mid = (lo + hi) / 2; if (Math.sign(vpl(mid)) === Math.sign(vpl(lo))) lo = mid; else hi = mid; }
            tir = (lo + hi) / 2;
        }
        let acum = 0, acumD = 0, pb = NaN, pbd = NaN;
        const linhas = vals.map((c, t) => {
            const vp = c / (1 + tma) ** t;
            const a0 = acum, d0 = acumD;
            acum += c; acumD += vp;
            if (!Number.isFinite(pb) && t > 0 && a0 < 0 && acum >= 0) pb = t - 1 + -a0 / c;
            if (!Number.isFinite(pbd) && t > 0 && d0 < 0 && acumD >= 0) pbd = t - 1 + -d0 / vp;
            return `<tr><td>${t}</td><td>${moeda(c)}</td><td>${f((1 + tma) ** t, 6)}</td><td>${moeda(vp)}</td><td>${moeda(acum)}</td><td class="res">${moeda(acumD)}</td></tr>`;
        });
        const vpRet = vals.slice(1).reduce((s, c, t) => s + c / (1 + tma) ** (t + 1), 0);
        const il = vals[0] < 0 ? vpRet / -vals[0] : NaN;
        $("fc-out").innerHTML = `<div class="res-banner ${V >= 0 ? "ok" : "bad"}"><strong>VPL = ${moeda(V)} — ${V > 0 ? "projeto viável (rende mais que a TMA)" : V === 0 ? "indiferente (rende exatamente a TMA)" : "projeto inviável à TMA informada"}</strong>
            <span>TIR = ${Number.isFinite(tir) ? taxa(tir, 4) : "não encontrada"}${Number.isFinite(tir) ? (tir > tma ? " > TMA: aceitar" : " < TMA: rejeitar") : ""}.</span></div>
            <div class="res-cards">${card("VPL = Σ CFₜ ÷ (1 + TMA)ᵗ", moeda(V))}${card("TIR (taxa que zera o VPL)", Number.isFinite(tir) ? taxa(tir) : "—", trocas > 1 ? "⚠ fluxo com mais de uma troca de sinal: pode haver mais de uma TIR" : "")}
            ${card("Payback simples", Number.isFinite(pb) ? `${f(pb, 2)} períodos` : "não se paga", "tempo para recuperar o investimento")}
            ${card("Payback descontado", Number.isFinite(pbd) ? `${f(pbd, 2)} períodos` : "não se paga", "considerando a TMA")}
            ${card("Índice de lucratividade", f(il, 4), "VP dos retornos ÷ investimento")}</div>
            <div class="mat-wrap"><table class="prob-table"><thead><tr><th>t</th><th>Fluxo CFₜ</th><th>(1 + TMA)ᵗ</th><th>Valor presente</th><th>Acumulado</th><th>Acumulado descontado</th></tr></thead><tbody>${linhas.join("")}</tbody></table></div>${M.legenda(LEG_FLUXO)}`;
        $("fc-graf").innerHTML = `<p class="plot-cap">VPL em função da taxa (a TIR é onde a curva cruza o zero)</p>` + M.plot({
            fns: [{ f: vpl }],
            points: [{ x: tma, y: V, color: "#3b82f6", label: `TMA: ${moeda(V)}` }, ...(Number.isFinite(tir) ? [{ x: tir, y: 0, color: "#f59e0b", r: 6, label: `TIR ${M.fmtTxt(tir * 100, 2)}%` }] : [])],
            xmin: Math.max(-0.5, Math.min(0, (Number.isFinite(tir) ? tir : tma) - 0.1)), xmax: Math.max(tma, Number.isFinite(tir) ? tir : 0) * 1.6 + 0.05,
        }).replace(/(<text class="pl-tick"[^>]*text-anchor="middle">)([^<]+)(<\/text>)/g, (m, a, v, b) => a + (M.fmtTxt(Number(v.replace("−", "-").replace(",", ".")) * 100, 1)) + "%" + b);
    };

    const render = () => {
        ({
            simples: () => renderJuros("js", false),
            compostos: () => renderJuros("jc", true),
            taxas: renderTaxas,
            desconto: renderDesconto,
            series: renderSeries,
            amortizacao: renderAmort,
            fluxo: renderFluxo,
        })[aba]();
    };

    // ----- Eventos -----
    const ids = [...document.querySelectorAll("#page-financeira input, #page-financeira select, #page-financeira textarea")].map((el) => el.id).filter(Boolean);
    M.persist(ids);
    ids.forEach((id) => $(id).addEventListener($(id).tagName === "SELECT" ? "change" : "input", render));
    mostrarAba(aba);
})();
