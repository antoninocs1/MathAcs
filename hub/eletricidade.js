// Eletricidade básica: lei de Ohm e potência (com duas grandezas calcula as outras), associação de resistores
// e capacitores (série e paralelo, com divisor de tensão e corrente), código de cores de resistores (nos dois
// sentidos), consumo de energia em kWh com custo na conta de luz e conversão de múltiplos e submúltiplos.
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    if (!$("el-modo")) return;

    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;
    const erro = (el, msg) => { $(el).innerHTML = `<p class="calc-err">${msg}</p>`; };
    const moeda = (x) => (Number.isFinite(x) ? "R$ " + x.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—");
    const f = (x, c = 6) => (Number.isFinite(x) ? M.fmt(x, c) : "—");

    // ----- Prefixos do SI -----
    const PREF = [["T", 12, "tera"], ["G", 9, "giga"], ["M", 6, "mega"], ["k", 3, "quilo"], ["", 0, ""], ["m", -3, "mili"], ["µ", -6, "micro"], ["n", -9, "nano"], ["p", -12, "pico"]];
    const EXP = Object.fromEntries(PREF.map(([p, e]) => [p, e]));
    const NOME_PREF = Object.fromEntries(PREF.map(([p, , n]) => [p, n]));
    const POT = (e) => `10<sup>${String(e).replace("-", "−")}</sup>`;

    /** Formata com o prefixo de engenharia mais adequado: 0,0047 → "4,7 m" + unidade. */
    const eng = (x, u = "", sig = 4) => {
        if (!Number.isFinite(x)) return "—";
        if (x === 0) return `0 ${u}`;
        let e = Math.floor(Math.log10(Math.abs(x)) / 3) * 3;
        e = Math.max(-12, Math.min(12, e));
        let m = Number((x / 10 ** e).toPrecision(sig));
        if (Math.abs(m) >= 1000 && e < 12) { e += 3; m = Number((x / 10 ** e).toPrecision(sig)); }
        const p = PREF.find((q) => q[1] === e)[0];
        return `${m.toLocaleString("pt-BR", { maximumFractionDigits: 3 }).replace("-", "−")} ${p}${u}`;
    };

    /** Lê "4,7k", "4k7", "2.2 MΩ", "100n", "10u", "1e3", "4R7" → número na unidade base. NaN se inválido. */
    const lerEng = (texto) => {
        let s = String(texto).trim().replace(/\s+/g, "").replace(/(Ω|ohms?|F|V|A|W|Hz)$/i, "");
        if (!s) return NaN;
        s = s.replace(/u/g, "µ").replace(/K/g, "k");
        const meio = /^(\d+)([TGMkmµnpR])(\d+)$/.exec(s); // 4k7, 4R7
        if (meio) return Number(`${meio[1]}.${meio[3]}`) * 10 ** (meio[2] === "R" ? 0 : EXP[meio[2]]);
        const m = /^([+-]?[\d.,]+(?:e[+-]?\d+)?)([TGMkmµnpR]?)$/.exec(s);
        if (!m) return NaN;
        let n = m[1];
        if (n.includes(",")) n = n.replace(/\./g, "").replace(",", ".");
        const v = Number(n);
        return Number.isFinite(v) && /\d/.test(n) ? v * 10 ** (m[2] && m[2] !== "R" ? EXP[m[2]] : 0) : NaN;
    };

    document.querySelectorAll("#page-eletricidade select[data-pref]").forEach((s) => {
        const u = s.dataset.pref;
        const lista = u === "Ω" ? ["G", "M", "k", "", "m"] : u === "" ? PREF.map((p) => p[0]) : ["M", "k", "", "m", "µ", "n"];
        s.innerHTML = lista.map((p) => `<option value="${p}"${p === (s.dataset.sel || "") ? " selected" : ""}>${u ? p + u : p ? `${p} (${NOME_PREF[p]}, × 10^${EXP[p]})` : "nenhum (× 1)"}</option>`).join("");
    });
    const lerCampo = (id) => M.num($(id).value) * 10 ** EXP[$(`${id}u`).value];

    // ----- Legendas -----
    const LEG_OHM = [
        ["Lei de Ohm", "V = R·I", "V = tensão (volt, V), R = resistência (ohm, Ω), I = corrente (ampère, A)"],
        ["Corrente", "I = V ÷ R", ""],
        ["Resistência", "R = V ÷ I", ""],
        ["Potência", "P = V·I", "P em watt (W): energia por segundo"],
        ["Potência com R e I", "P = R·I²", "efeito Joule: o calor dissipado no resistor"],
        ["Potência com V e R", "P = V² ÷ R", ""],
        ["Corrente pela potência", "I = P ÷ V · I = √(P ÷ R)", ""],
        ["Condutância", "G = 1 ÷ R", "em siemens (S)"],
        ["Energia em 1 hora", "E = P·t", "Wh = W × h; 1 kWh = 1.000 Wh"],
        ["Resistor recomendado", "potência nominal ≥ 2 × P", "margem de segurança para não aquecer demais"],
    ];
    const LEG_ASSOC_R = [
        ["Série", "R<sub>eq</sub> = R₁ + R₂ + … + Rₙ", "a mesma corrente passa por todos"],
        ["Paralelo", "1/R<sub>eq</sub> = 1/R₁ + 1/R₂ + … + 1/Rₙ", "todos ficam com a mesma tensão; R<sub>eq</sub> é menor que o menor resistor"],
        ["Dois em paralelo", "R<sub>eq</sub> = R₁·R₂ ÷ (R₁ + R₂)", "produto pela soma"],
        ["Corrente total", "I = V ÷ R<sub>eq</sub>", ""],
        ["Divisor de tensão (série)", "V<sub>k</sub> = V·R<sub>k</sub> ÷ R<sub>eq</sub> = I·R<sub>k</sub>", "a tensão se divide na proporção das resistências"],
        ["Divisor de corrente (paralelo)", "I<sub>k</sub> = V ÷ R<sub>k</sub> = I·R<sub>eq</sub> ÷ R<sub>k</sub>", "o menor resistor leva a maior corrente"],
        ["Potência em cada um", "P<sub>k</sub> = V<sub>k</sub>·I<sub>k</sub>", "Σ P<sub>k</sub> = V·I"],
    ];
    const LEG_ASSOC_C = [
        ["Paralelo", "C<sub>eq</sub> = C₁ + C₂ + … + Cₙ", "o contrário dos resistores: em paralelo, soma"],
        ["Série", "1/C<sub>eq</sub> = 1/C₁ + 1/C₂ + … + 1/Cₙ", "C<sub>eq</sub> é menor que o menor capacitor"],
        ["Carga", "Q = C·V", "Q em coulomb (C)"],
        ["Série: tensão em cada um", "V<sub>k</sub> = Q ÷ C<sub>k</sub>", "todos têm a mesma carga; o menor capacitor fica com a maior tensão"],
        ["Paralelo: carga em cada um", "Q<sub>k</sub> = C<sub>k</sub>·V", "todos têm a mesma tensão"],
        ["Energia armazenada", "E = ½·C·V²", "em joule (J)"],
    ];
    const LEG_CORES = [
        ["Algarismos", "1ª, 2ª (e 3ª) faixas", "preto 0, marrom 1, vermelho 2, laranja 3, amarelo 4, verde 5, azul 6, violeta 7, cinza 8, branco 9"],
        ["Multiplicador", "× 10<sup>cor</sup>", "ouro × 0,1 e prata × 0,01"],
        ["Valor", "R = algarismos × multiplicador", "ex.: amarelo, violeta, vermelho = 47 × 100 = 4,7 kΩ"],
        ["Tolerância", "R<sub>mín</sub> = R·(1 − t) · R<sub>máx</sub> = R·(1 + t)", "ouro 5%, prata 10%, marrom 1%, vermelho 2%, sem faixa 20%"],
        ["Série E12 (10%)", "10 12 15 18 22 27 33 39 47 56 68 82", "valores comerciais em cada década"],
        ["Série E24 (5%)", "E12 + 11 13 16 20 24 30 36 43 51 62 75 91", ""],
    ];
    const LEG_CONSUMO = [
        ["Energia de um aparelho", "E (kWh) = P (W) × horas × dias × quantidade ÷ 1.000", "1 kWh = 1.000 W funcionando por 1 hora"],
        ["Custo", "R$ = E (kWh) × tarifa (R$/kWh)", "use a tarifa com impostos e bandeira da sua conta"],
        ["Participação", "% = E do aparelho ÷ E total × 100", ""],
        ["Média diária", "E total ÷ 30", ""],
        ["Corrente do aparelho", "I = P ÷ V", "em 127 V e 220 V: para escolher fio e disjuntor"],
    ];

    // ----- Abas -----
    const ABAS = ["ohm", "assoc", "cores", "consumo", "multiplos"];
    let aba = M.store.get("el:aba", "ohm");
    const mostrarAba = (nome) => {
        aba = ABAS.includes(nome) ? nome : "ohm";
        M.store.set("el:aba", aba);
        ABAS.forEach((a) => ($(`el-${a}`).hidden = a !== aba));
        $("el-modo").querySelectorAll("button").forEach((b) => {
            b.classList.toggle("active", b.dataset.modo === aba);
            b.setAttribute("aria-selected", String(b.dataset.modo === aba));
        });
        render();
    };
    $("el-modo").addEventListener("click", (e) => {
        const b = e.target.closest("[data-modo]");
        if (b) mostrarAba(b.dataset.modo);
    });

    // ==================== Lei de Ohm e potência ====================
    const POTENCIAS = [0.125, 0.25, 0.5, 1, 2, 3, 5, 10, 20, 50];
    const renderOhm = () => {
        const par = $("oh-par").value;
        const usa = { V: par.includes("V"), I: par.includes("I"), R: par.includes("R"), P: par.includes("P") };
        ["v", "i", "r", "p"].forEach((k) => ($(`oh-${k}-lab`).hidden = !usa[k.toUpperCase()]));
        const x = { V: lerCampo("oh-v"), I: lerCampo("oh-i"), R: lerCampo("oh-r"), P: lerCampo("oh-p") };
        const nomes = { V: "tensão", I: "corrente", R: "resistência", P: "potência" };
        const ruins = Object.keys(usa).filter((k) => usa[k] && !(x[k] > 0));
        if (ruins.length) return erro("oh-out", `Informe ${ruins.map((k) => nomes[k]).join(" e ")} (número maior que zero).`), ($("oh-graf").innerHTML = "");
        let { V, I, R, P } = x;
        const e = (v, u) => eng(v, u);
        const passos = [];
        switch (par) {
            case "VI": R = V / I; P = V * I;
                passos.push(`R = V ÷ I = ${e(V, "V")} ÷ ${e(I, "A")} = <strong>${e(R, "Ω")}</strong>`, `P = V·I = ${e(V, "V")} × ${e(I, "A")} = <strong>${e(P, "W")}</strong>`); break;
            case "VR": I = V / R; P = V * V / R;
                passos.push(`I = V ÷ R = ${e(V, "V")} ÷ ${e(R, "Ω")} = <strong>${e(I, "A")}</strong>`, `P = V² ÷ R = (${e(V, "V")})² ÷ ${e(R, "Ω")} = <strong>${e(P, "W")}</strong>`); break;
            case "IR": V = I * R; P = I * I * R;
                passos.push(`V = R·I = ${e(R, "Ω")} × ${e(I, "A")} = <strong>${e(V, "V")}</strong>`, `P = R·I² = ${e(R, "Ω")} × (${e(I, "A")})² = <strong>${e(P, "W")}</strong>`); break;
            case "PV": I = P / V; R = V * V / P;
                passos.push(`I = P ÷ V = ${e(P, "W")} ÷ ${e(V, "V")} = <strong>${e(I, "A")}</strong>`, `R = V² ÷ P = (${e(V, "V")})² ÷ ${e(P, "W")} = <strong>${e(R, "Ω")}</strong>`); break;
            case "PI": V = P / I; R = P / (I * I);
                passos.push(`V = P ÷ I = ${e(P, "W")} ÷ ${e(I, "A")} = <strong>${e(V, "V")}</strong>`, `R = P ÷ I² = ${e(P, "W")} ÷ (${e(I, "A")})² = <strong>${e(R, "Ω")}</strong>`); break;
            case "PR": I = Math.sqrt(P / R); V = Math.sqrt(P * R);
                passos.push(`I = √(P ÷ R) = √(${e(P, "W")} ÷ ${e(R, "Ω")}) = <strong>${e(I, "A")}</strong>`, `V = √(P·R) = √(${e(P, "W")} × ${e(R, "Ω")}) = <strong>${e(V, "V")}</strong>`); break;
        }
        passos.push(`Conferência: V = R·I = ${e(R, "Ω")} × ${e(I, "A")} = ${e(R * I, "V")}; P = V·I = ${e(V * I, "W")}.`);
        const nominal = POTENCIAS.find((w) => w >= 2 * P);
        const destaque = (k) => (usa[k] ? "" : " res-card-calc");
        $("oh-out").innerHTML = `<div class="res-cards">
            ${card("Tensão V", e(V, "V"), usa.V ? "informada" : "calculada").replace("res-card", "res-card" + destaque("V"))}
            ${card("Corrente I", e(I, "A"), usa.I ? "informada" : "calculada").replace("res-card", "res-card" + destaque("I"))}
            ${card("Resistência R", e(R, "Ω"), usa.R ? "informada" : "calculada").replace("res-card", "res-card" + destaque("R"))}
            ${card("Potência P", e(P, "W"), usa.P ? "informada" : "calculada").replace("res-card", "res-card" + destaque("P"))}
            ${card("Condutância G = 1/R", e(1 / R, "S"))}
            ${card("Energia em 1 hora", e(P, "Wh"), `em 30 dias, 1 h/dia: ${f(P * 30 / 1000, 3)} kWh`)}
            ${card("Potência do resistor", nominal ? (nominal < 1 ? `${M.fmt(nominal)} W (1/${1 / nominal} W)` : `${nominal} W`) : "acima de 50 W", "≥ 2 × P, para trabalhar frio")}</div>
            <details class="passos" open><summary>Passo a passo</summary><ol>${passos.map((p) => `<li>${p}</li>`).join("")}</ol></details>${M.legenda(LEG_OHM)}`;
        // Gráfico: reta I × V do resistor (curva característica).
        const ei = Math.floor(Math.log10(I) / 3) * 3, esc = 10 ** Math.max(-12, Math.min(12, ei));
        const ui = PREF.find((q) => q[1] === Math.max(-12, Math.min(12, ei)))[0] + "A";
        $("oh-graf").innerHTML = `<p class="plot-cap">Curva característica do resistor: corrente (${ui}) × tensão (V) — a inclinação é 1/R</p>` + M.plot({
            fns: [{ f: (v) => v / R / esc, color: "#84cc16" }],
            points: [{ x: V, y: I / esc, r: 6, color: "#84cc16", label: `${e(V, "V")}; ${e(I, "A")}` }],
            xmin: 0, xmax: V * 1.5, ymin: 0, ymax: (I / esc) * 1.6,
        });
    };

    // ==================== Associação ====================
    const LISTA_PADRAO = { r: "1k; 2,2k; 4k7", c: "100n; 220n; 470n" };
    let tipoAtual = $("as-tipo").value;
    const renderAssoc = () => {
        const tipo = $("as-tipo").value, serie = $("as-lig").value === "serie";
        if (tipo !== tipoAtual) {
            M.store.set(`as:lista:${tipoAtual}`, $("as-lista").value);
            $("as-lista").value = M.store.get(`as:lista:${tipo}`, LISTA_PADRAO[tipo]);
            M.store.set("campo:as-lista", $("as-lista").value);
            tipoAtual = tipo;
        }
        $("as-lista-lab").textContent = tipo === "r"
            ? "Resistências separadas por ponto e vírgula (aceita prefixos: 4k7, 2,2k, 1M, 470)"
            : "Capacitâncias separadas por ponto e vírgula (aceita prefixos: 100n, 4,7µ ou 4u7, 10p)";
        const partes = $("as-lista").value.split(/[;\n]+/).map((t) => t.trim()).filter(Boolean);
        const vals = partes.map(lerEng);
        const ruim = partes.filter((_, k) => !(vals[k] > 0));
        $("as-lista").classList.toggle("bad", ruim.length > 0);
        if (!partes.length) return erro("as-out", "Digite pelo menos um valor.");
        if (ruim.length) return erro("as-out", `Valor inválido: ${ruim.map(M.esc).join(", ")}.`);
        const V = M.num($("as-v").value);
        const temV = Number.isFinite(V);
        const somaInv = vals.reduce((s, v) => s + 1 / v, 0), soma = vals.reduce((s, v) => s + v, 0);
        const nomeK = (k) => `${tipo === "r" ? "R" : "C"}${String(k + 1).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d])}`;
        let h = "";
        if (tipo === "r") {
            const Req = serie ? soma : 1 / somaInv;
            const conta = serie ? vals.map((v) => eng(v, "Ω")).join(" + ")
                : vals.length === 2 ? `${eng(vals[0], "Ω")} × ${eng(vals[1], "Ω")} ÷ (${eng(vals[0], "Ω")} + ${eng(vals[1], "Ω")})`
                    : `1 ÷ (${vals.map((v) => `1/${eng(v, "Ω")}`).join(" + ")})`;
            const I = V / Req;
            h += `<div class="res-banner ok"><strong>R<sub>eq</sub> = ${eng(Req, "Ω")}</strong><span>${serie ? "Série" : "Paralelo"}: ${conta}</span></div>`;
            h += `<div class="res-cards">${card("Resistência equivalente", eng(Req, "Ω"))}${card(serie ? "Se fosse em paralelo" : "Se fosse em série", eng(serie ? 1 / somaInv : soma, "Ω"))}
                ${temV ? card("Corrente total I = V ÷ R<sub>eq</sub>", eng(I, "A")) + card("Potência total P = V·I", eng(V * I, "W")) : ""}</div>`;
            if (temV) {
                const linhas = vals.map((r, k) => {
                    const vk = serie ? I * r : V, ik = serie ? I : V / r;
                    return `<tr><td>${nomeK(k)}</td><td>${eng(r, "Ω")}</td><td class="res">${eng(vk, "V")}</td><td>${eng(ik, "A")}</td><td>${eng(vk * ik, "W")}</td><td>${f((serie ? vk / V : ik / I) * 100, 2)}%</td></tr>`;
                });
                h += `<div class="mat-wrap"><table class="prob-table"><thead><tr><th>Resistor</th><th>Valor</th><th>Tensão</th><th>Corrente</th><th>Potência</th><th>${serie ? "% da tensão" : "% da corrente"}</th></tr></thead><tbody>${linhas.join("")}
                    <tr><td><strong>Total</strong></td><td>${eng(Req, "Ω")}</td><td>${eng(V, "V")}</td><td>${eng(I, "A")}</td><td>${eng(V * I, "W")}</td><td>100%</td></tr></tbody></table></div>
                    <p class="calc-note">${serie ? "Divisor de tensão: a corrente é a mesma em todos e a tensão se divide na proporção das resistências (V<sub>k</sub> = V·R<sub>k</sub> ÷ R<sub>eq</sub>)." : "Divisor de corrente: a tensão é a mesma em todos e a corrente se divide na proporção inversa das resistências (I<sub>k</sub> = V ÷ R<sub>k</sub>)."}</p>`;
            }
            h += M.legenda(LEG_ASSOC_R);
        } else {
            const Ceq = serie ? 1 / somaInv : soma;
            const Q = Ceq * V;
            h += `<div class="res-banner ok"><strong>C<sub>eq</sub> = ${eng(Ceq, "F")}</strong><span>${serie ? "Série" : "Paralelo"}: ${serie ? `1 ÷ (${vals.map((v) => `1/${eng(v, "F")}`).join(" + ")})` : vals.map((v) => eng(v, "F")).join(" + ")}</span></div>`;
            h += `<div class="res-cards">${card("Capacitância equivalente", eng(Ceq, "F"))}${card(serie ? "Se fosse em paralelo" : "Se fosse em série", eng(serie ? soma : 1 / somaInv, "F"))}
                ${temV ? card("Carga total Q = C<sub>eq</sub>·V", eng(Q, "C")) + card("Energia E = ½·C<sub>eq</sub>·V²", eng(Ceq * V * V / 2, "J")) : ""}</div>`;
            if (temV) {
                const linhas = vals.map((c, k) => {
                    const vk = serie ? Q / c : V, qk = serie ? Q : c * V;
                    return `<tr><td>${nomeK(k)}</td><td>${eng(c, "F")}</td><td class="res">${eng(vk, "V")}</td><td>${eng(qk, "C")}</td><td>${eng(c * vk * vk / 2, "J")}</td></tr>`;
                });
                h += `<div class="mat-wrap"><table class="prob-table"><thead><tr><th>Capacitor</th><th>Valor</th><th>Tensão</th><th>Carga</th><th>Energia</th></tr></thead><tbody>${linhas.join("")}</tbody></table></div>
                    <p class="calc-note">${serie ? "Em série todos ficam com a mesma carga; o menor capacitor recebe a maior tensão — confira a tensão máxima de cada um." : "Em paralelo todos ficam com a mesma tensão; a carga se divide na proporção das capacitâncias."}</p>`;
            }
            h += M.legenda(LEG_ASSOC_C);
        }
        $("as-out").innerHTML = h;
    };

    // ==================== Código de cores ====================
    const CORES = [
        { n: "preto", c: "#1c1c1c", d: 0, m: 0 }, { n: "marrom", c: "#7c4a1e", d: 1, m: 1, t: 1 }, { n: "vermelho", c: "#dc2626", d: 2, m: 2, t: 2 },
        { n: "laranja", c: "#f97316", d: 3, m: 3 }, { n: "amarelo", c: "#facc15", d: 4, m: 4 }, { n: "verde", c: "#16a34a", d: 5, m: 5, t: 0.5 },
        { n: "azul", c: "#2563eb", d: 6, m: 6, t: 0.25 }, { n: "violeta", c: "#7c3aed", d: 7, m: 7, t: 0.1 }, { n: "cinza", c: "#9ca3af", d: 8, m: 8, t: 0.05 },
        { n: "branco", c: "#f5f5f4", d: 9, m: 9 }, { n: "ouro", c: "#c9a227", m: -1, t: 5 }, { n: "prata", c: "#c0c0c0", m: -2, t: 10 },
    ];
    const SEM = { n: "sem faixa", c: "", t: 20 };
    const porDig = (d) => CORES.find((c) => c.d === d);
    const porMult = (m) => CORES.find((c) => c.m === m);
    const porTol = (t) => (t === 20 ? SEM : CORES.find((c) => c.t === t));
    document.querySelectorAll("select[data-cor]").forEach((s) => {
        const tipo = s.dataset.cor;
        const ops = tipo === "dig" ? CORES.filter((c) => c.d !== undefined).map((c) => [c.d, `${c.n} — ${c.d}`])
            : tipo === "mult" ? CORES.map((c) => [c.m, `${c.n} — × ${M.fmt(10 ** c.m)}`])
                : [...CORES.filter((c) => c.t !== undefined).map((c) => [c.t, `${c.n} — ± ${M.fmt(c.t)}%`]), [20, "sem faixa — ± 20%"]];
        s.innerHTML = ops.map(([v, t]) => `<option value="${v}"${String(v) === s.dataset.sel ? " selected" : ""}>${t}</option>`).join("");
    });

    /** Desenho do resistor com as faixas (a última, de tolerância, fica afastada). */
    const resistorSvg = (faixas) => {
        const n = faixas.length;
        const ini = 112, passo = n >= 5 ? 26 : 30;
        const bandas = faixas.map((c, k) => {
            if (!c.c) return "";
            const x = k === n - 1 ? 300 : ini + k * passo;
            return `<rect x="${x}" y="22" width="15" height="56" fill="${c.c}" stroke="rgba(0,0,0,.25)"><title>${c.n}</title></rect>`;
        }).join("");
        return `<svg class="resistor" viewBox="0 0 420 100" role="img" aria-label="Resistor: ${faixas.map((c) => c.n).join(", ")}">
            <line x1="0" y1="50" x2="420" y2="50" stroke="#9ca3af" stroke-width="5"/>
            <path d="M80 26 Q80 14 100 14 L130 14 Q140 22 150 22 L270 22 Q280 22 290 14 L320 14 Q340 14 340 26 L340 74 Q340 86 320 86 L290 86 Q280 78 270 78 L150 78 Q140 78 130 86 L100 86 Q80 86 80 74 Z" fill="#e8c89a" stroke="#a8875a" stroke-width="2"/>
            ${bandas}</svg>`;
    };

    const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
    const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91];
    const maisProximo = (R, serie) => {
        const dec = 10 ** (Math.floor(Math.log10(R)) - 1);
        const cand = [...serie.map((v) => v * dec), 100 * dec, serie[serie.length - 1] * dec / 10];
        return cand.reduce((a, b) => (Math.abs(Math.log(b / R)) < Math.abs(Math.log(a / R)) ? b : a));
    };
    const naSerie = (R, serie) => {
        const e = Math.floor(Math.log10(R)) - 1;
        const m = Math.round(R / 10 ** e * 1e6) / 1e6;
        return serie.includes(m);
    };

    const renderCores = () => {
        const nf = Number($("cr-nf").value);
        $("cr-f3-lab").hidden = nf === 4;
        const d = [$("cr-f1"), $("cr-f2"), $("cr-f3")].slice(0, nf - 2).map((s) => Number(s.value));
        const mult = Number($("cr-mult").value), tol = Number($("cr-tol").value);
        const base = d.reduce((s, x) => s * 10 + x, 0);
        const R = base * 10 ** mult;
        const faixas = [...d.map(porDig), porMult(mult), porTol(tol)];
        const comercial = naSerie(R, E24) ? "sim (série E24)" : naSerie(R, E12) ? "sim (série E12)" : R > 0 ? `não — mais próximo na E24: ${eng(maisProximo(R, E24), "Ω")}` : "—";
        $("cr-out").innerHTML = `<div class="resistor-box">${resistorSvg(faixas)}</div>
            <div class="res-banner ok"><strong>${eng(R, "Ω")} ± ${M.fmt(tol)}%</strong><span>${faixas.map((c) => c.n).join(" · ")}</span></div>
            <div class="res-cards">${card("Valor", eng(R, "Ω"), `${base} × ${M.fmt(10 ** mult)} = ${f(R)} Ω`)}
            ${card("Faixa de valores reais", `${eng(R * (1 - tol / 100), "Ω")} a ${eng(R * (1 + tol / 100), "Ω")}`, `± ${M.fmt(tol)}%`)}
            ${card("Valor comercial?", comercial)}</div>${M.legenda(LEG_CORES)}`;

        // Do valor para as cores
        const Rv = M.num($("cr-valor").value) * 10 ** EXP[$("cr-valu").value];
        if (!(Rv > 0)) return erro("cr-out2", "Informe uma resistência maior que zero.");
        const opcao = (alg, tolPadrao) => {
            const e = Math.floor(Math.log10(Rv)) - (alg - 1);
            let m = Math.round(Rv / 10 ** e);
            let ex = e;
            if (m >= 10 ** alg) { m /= 10; ex += 1; }
            if (ex < -2 || ex > 9) return `<p class="calc-note">${alg + 2} faixas: valor fora do alcance do código.</p>`;
            const real = m * 10 ** ex;
            const digs = String(m).padStart(alg, "0").split("").map(Number);
            const fx = [...digs.map(porDig), porMult(ex), porTol(tolPadrao)];
            const exato = Math.abs(real - Rv) / Rv < 1e-9;
            return `<div class="cores-opcao"><h4>${alg + 2} faixas</h4><div class="resistor-box">${resistorSvg(fx)}</div>
                <p><strong>${fx.map((c) => c.n).join(", ")}</strong> = ${eng(real, "Ω")} ± ${tolPadrao}%${exato ? "" : ` <span class="calc-note">(arredondado de ${eng(Rv, "Ω", 8)})</span>`}</p></div>`;
        };
        $("cr-out2").innerHTML = `<div class="cores-duas">${opcao(2, 5)}${opcao(3, 1)}</div>
            <div class="res-cards">${card("Mais próximo na E12 (± 10%)", eng(maisProximo(Rv, E12), "Ω"))}${card("Mais próximo na E24 (± 5%)", eng(maisProximo(Rv, E24), "Ω"))}</div>`;
    };

    // ==================== Consumo ====================
    const renderConsumo = () => {
        const tarifa = M.num($("cs-tarifa").value);
        const linhas = $("cs-lista").value.split("\n").map((l) => l.trim()).filter(Boolean);
        const itens = [], ruins = [];
        linhas.forEach((l, k) => {
            const c = l.split(";").map((t) => t.trim());
            const nome = c.length >= 5 || !Number.isFinite(M.num(c[0])) ? c.shift() : `Aparelho ${k + 1}`;
            const [P, h, d, q] = [c[0], c[1], c[2] ?? "30", c[3] ?? "1"].map(M.num);
            if (![P, h, d, q].every((x) => Number.isFinite(x) && x >= 0)) ruins.push(k + 1);
            else itens.push({ nome: nome || `Aparelho ${k + 1}`, P, h, d, q, kwh: (P * h * d * q) / 1000 });
        });
        $("cs-lista").classList.toggle("bad", ruins.length > 0);
        if (ruins.length) return erro("cs-out", `Confira a(s) linha(s) ${ruins.join(", ")}: nome; potência (W); horas por dia; dias por mês; quantidade.`);
        if (!itens.length) return erro("cs-out", "Digite pelo menos um aparelho.");
        const total = itens.reduce((s, x) => s + x.kwh, 0);
        const temT = Number.isFinite(tarifa) && tarifa >= 0;
        const maior = itens.reduce((a, b) => (b.kwh > a.kwh ? b : a));
        const linhasT = itens.map((x) => {
            const pc = total > 0 ? (x.kwh / total) * 100 : 0;
            return `<tr><td>${M.esc(x.nome)}</td><td>${f(x.P, 2)} W${x.q !== 1 ? ` × ${f(x.q)}` : ""}</td><td>${f(x.h, 2)} h × ${f(x.d)} d</td><td class="res">${f(x.kwh, 2)} kWh</td><td>${temT ? moeda(x.kwh * tarifa) : "—"}</td>
                <td class="barra-cel"><span class="barra" style="width:${pc.toFixed(1)}%"></span><small>${f(pc, 1)}%</small></td><td>${f(x.P / 127, 2)} A / ${f(x.P / 220, 2)} A</td></tr>`;
        });
        $("cs-out").innerHTML = `<div class="res-banner ok"><strong>${f(total, 2)} kWh por mês${temT ? ` = ${moeda(total * tarifa)}` : ""}</strong><span>Quem mais consome: ${M.esc(maior.nome)} (${f(maior.kwh / total * 100, 1)}%).</span></div>
            <div class="res-cards">${card("Consumo mensal", `${f(total, 2)} kWh`)}${card("Média por dia", `${f(total / 30, 3)} kWh`)}
            ${temT ? card("Custo mensal", moeda(total * tarifa)) + card("Custo anual", moeda(total * tarifa * 12)) : ""}</div>
            <div class="mat-wrap"><table class="prob-table consumo-tab"><thead><tr><th>Aparelho</th><th>Potência</th><th>Uso no mês</th><th>Energia</th><th>Custo</th><th>Participação</th><th>Corrente 127 V / 220 V</th></tr></thead><tbody>${linhasT.join("")}</tbody></table></div>
            <p class="calc-note">A conta real também tem taxa de iluminação pública, bandeira tarifária e consumo mínimo; a tarifa por kWh com impostos está impressa na sua fatura.</p>${M.legenda(LEG_CONSUMO)}`;
    };

    // ==================== Múltiplos ====================
    const renderMultiplos = () => {
        const v = M.num($("mu-v").value), p = $("mu-p").value, g = $("mu-g").value;
        if (!Number.isFinite(v)) return erro("mu-out", "Informe um valor.");
        const base = v * 10 ** EXP[p];
        const linhas = PREF.map(([q, e, nome]) => `<tr${q === p ? ' class="sel"' : ""}><td>${nome || "—"}</td><td>${q || "—"}</td><td>${POT(e)}</td><td class="res">${f(base / 10 ** e, 12)} ${q}${g}</td></tr>`).join("");
        const extra = g === "Wh" ? card("Em joules (1 Wh = 3.600 J)", eng(base * 3600, "J")) + card("Em kWh", `${f(base / 1000, 9)} kWh`) : "";
        $("mu-out").innerHTML = `<div class="res-banner ok"><strong>${f(v)} ${p}${g} = ${f(base, 15)} ${g}</strong><span>Notação de engenharia: ${eng(base, g, 6)} · científica: ${M.fmt(base, 6).includes("10<sup>") ? M.fmt(base, 6) : base.toExponential(4).replace(".", ",").replace(/e([+-]\d+)/, (m, x) => ` × 10<sup>${Number(x)}</sup>`)}</span></div>
            ${extra ? `<div class="res-cards">${extra}</div>` : ""}
            <div class="mat-wrap"><table class="prob-table"><thead><tr><th>Prefixo</th><th>Símbolo</th><th>Fator</th><th>Valor</th></tr></thead><tbody>${linhas}</tbody></table></div>
            <p class="calc-note">Para passar de um prefixo para o vizinho, multiplique ou divida por 1.000. Cuidado: <strong>m</strong> (mili) é minúsculo e <strong>M</strong> (mega) é maiúsculo; micro é <strong>µ</strong> (na falta do símbolo escreve-se u).</p>`;
    };

    const render = () => ({ ohm: renderOhm, assoc: renderAssoc, cores: renderCores, consumo: renderConsumo, multiplos: renderMultiplos })[aba]();

    // ----- Eventos -----
    const ids = [...document.querySelectorAll("#page-eletricidade input, #page-eletricidade select, #page-eletricidade textarea")].map((el) => el.id).filter(Boolean);
    M.persist(ids);
    tipoAtual = $("as-tipo").value;
    ids.forEach((id) => $(id).addEventListener($(id).tagName === "SELECT" ? "change" : "input", render));
    mostrarAba(aba);
})();
