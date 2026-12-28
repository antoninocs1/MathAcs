// Aritmética de ponto flutuante: representação de um número num sistema F(β, t, m, M) normalizado
// (x = ± 0,d1d2…dt × β^e, d1 ≠ 0, m ≤ e ≤ M), arredondamento ou truncamento, overflow e underflow,
// erros absoluto e relativo, limites do sistema e a palavra binária do "modelo hipotético"
// (sinal da mantissa | mantissa | sinal do expoente | expoente). Contas exatas com BigInt.
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    if (!$("pf-x")) return;

    const DIG = "0123456789ABCDEF";
    const abs = (a) => (a < 0n ? -a : a);
    const gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a || 1n; };
    const red = (n, d) => { if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; };
    const pot = (b, k) => BigInt(b) ** BigInt(k);
    const sub = (stxt) => String(stxt).split("").map((c) => "₀₁₂₃₄₅₆₇₈₉"[c] || c).join("");
    const menos = (k) => String(k).replace("-", "−");
    const supE = (k) => `<sup>${String(k).replace("-", "−")}</sup>`;

    /** Lê "1234,56", "-0.00054962", "1e-7", "2/3" como fração exata [n, d]. */
    const lerRacional = (txt) => {
        const s = txt.trim().replace(/\s/g, "").replace("−", "-");
        const fr = /^([+-]?\d+)\/(\d+)$/.exec(s);
        if (fr) { if (fr[2] === "0") throw new Error("divisão por zero"); return red(BigInt(fr[1]), BigInt(fr[2])); }
        const m = /^([+-]?)(\d*)(?:[.,](\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
        if (!m || (!m[2] && !m[3])) throw new Error("digite um número (ex.: 1234,56 ou -0,00054962 ou 1e-7)");
        const frac = m[3] || "";
        let n = BigInt((m[2] || "0") + frac), d = pot(10, frac.length);
        const ex = Number(m[4] || 0);
        if (Math.abs(ex) > 400) throw new Error("expoente grande demais");
        if (ex > 0) n *= pot(10, ex); else d *= pot(10, -ex);
        if (m[1] === "-") n = -n;
        return red(n, d);
    };
    /** Fração → decimal exato (ou com "…" se não terminar em `casas` casas). */
    const dec = ([n, d], casas = 30) => {
        const neg = n < 0n;
        n = abs(n);
        const int = n / d;
        let r = n % d, s = "";
        for (let i = 0; i < casas && r; i++) { r *= 10n; s += (r / d).toString(); r %= d; }
        const intTxt = int.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        return (neg ? "−" : "") + intTxt + (s ? "," + s : "") + (r ? "…" : "");
    };
    const aprox = ([n, d]) => {
        if (n === 0n) return "0";
        const x = Number(n) / Number(d);
        if (Number.isFinite(x) && x !== 0) return M.fmt(x, 8);
        return dec([n, d], 20);
    };
    /** Compara n/d com β^k. */
    const cmpPot = (n, d, b, k) => {
        const [l, r] = k >= 0 ? [n, d * pot(b, k)] : [n * pot(b, -k), d];
        return l === r ? 0 : l > r ? 1 : -1;
    };

    /** Dígitos de |x| na base b, normalizado: |x| = 0,d1d2… × b^e. */
    const normalizar = (n, d, b, quantos) => {
        let e = 0, guard = 0;
        while (cmpPot(n, d, b, e) >= 0 && guard++ < 5000) e++;
        while (cmpPot(n, d, b, e - 1) < 0 && guard++ < 5000) e--;
        let mn, md;
        if (e >= 0) { mn = n; md = d * pot(b, e); } else { mn = n * pot(b, -e); md = d; }
        const B = BigInt(b), dig = [];
        for (let i = 0; i < quantos; i++) { mn *= B; dig.push(Number(mn / md)); mn %= md; }
        return { e, dig, rn: mn, md };
    };

    const lerSistema = () => {
        const b = Number($("pf-b").value), t = Math.trunc(Number($("pf-t").value));
        const m = Math.trunc(Number($("pf-m").value)), Mx = Math.trunc(Number($("pf-M").value));
        if (!(t >= 1 && t <= 60)) throw new Error("t (dígitos da mantissa) deve estar entre 1 e 60");
        if (!Number.isFinite(m) || !Number.isFinite(Mx) || m > Mx) throw new Error("o menor expoente m deve ser ≤ ao maior expoente M");
        if (Math.abs(m) > 400 || Math.abs(Mx) > 400) throw new Error("expoentes entre −400 e 400");
        return { b, t, m, M: Mx };
    };
    const nomeF = (S) => `F(${S.b}, ${S.t}, ${S.m}, ${S.M})`.replace(/-/g, "−");
    const bitsExp = (S) => Math.max(1, Math.max(Math.abs(S.m), Math.abs(S.M)).toString(2).length);
    const mantTxt = (dig) => `0,${dig.map((x) => DIG[x]).join("")}`;
    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;
    const palavra = (S, neg, dig, e) => {
        const k = bitsExp(S);
        const eb = Math.abs(e).toString(2).padStart(k, "0");
        const cel = (c, cls, tit) => `<span class="${cls}" title="${tit}">${c}</span>`;
        return `<div class="pf-word">${cel(neg ? 1 : 0, "pf-s", "sinal da mantissa")}${dig.map((x) => cel(x, "pf-m", "mantissa")).join("")}${cel(e < 0 ? 1 : 0, "pf-es", "sinal do expoente")}${eb.split("").map((x) => cel(x, "pf-e", "expoente")).join("")}</div>
            <div class="pf-leg"><span><i class="pf-s" style="background:#f9731655"></i>sinal da mantissa (0 = +, 1 = −)</span><span><i style="background:#0ea5e955"></i>mantissa (${S.t} bits)</span><span><i style="background:#d946ef55"></i>sinal do expoente</span><span><i style="background:#22c55e55"></i>expoente (${k} bits: ${e < 0 ? "−" : ""}${Math.abs(e)} = ${eb}${sub(2)})</span><span>Total: ${S.t + k + 2} bits</span></div>`;
    };

    const render = () => {
        const out = $("pf-out");
        let S, x;
        try { S = lerSistema(); } catch (err) { out.innerHTML = `<p class="calc-err">${M.esc(err.message)}</p>`; return; }
        try { x = lerRacional($("pf-x").value); $("pf-x").classList.remove("bad"); } catch (err) { $("pf-x").classList.add("bad"); out.innerHTML = `<p class="calc-err">${M.esc(err.message)}</p>`; return; }
        const { b, t } = S;
        const trunc = $("pf-arr").value === "trunc";

        // Limites do sistema.
        const maior = red((pot(b, t) - 1n) * (S.M - t >= 0 ? pot(b, S.M - t) : 1n), S.M - t >= 0 ? 1n : pot(b, t - S.M));
        const menor = S.m - 1 >= 0 ? [pot(b, S.m - 1), 1n] : [1n, pot(b, 1 - S.m)];
        const qtd = 2n * BigInt(b - 1) * pot(b, t - 1) * BigInt(S.M - S.m + 1) + 1n;
        const eps = trunc ? `${b}${supE(1 - t)}` : `½·${b}${supE(1 - t)}`;
        const sistema = `<div class="res-cards">
            ${card(`Maior número de ${nomeF(S)}`, `${mantTxt(Array(t).fill(b - 1))} × ${b}${supE(S.M)} = ${dec(maior)}`, "todos os dígitos iguais a β − 1 e o maior expoente")}
            ${card("Menor positivo (normalizado)", `0,1 × ${b}${supE(S.m)} = ${dec(menor)}`, `β^(m−1); abaixo disso: underflow`)}
            ${card("Quantidade de números", M.fmt(qtd), "2·(β−1)·β^(t−1)·(M−m+1) + 1 (com o zero)")}
            ${card("Precisão da máquina", eps, trunc ? "erro relativo máximo no truncamento" : "erro relativo máximo no arredondamento")}
        </div>`;

        const [n, d] = x;
        if (n === 0n) {
            out.innerHTML = `<div class="res-banner ok"><strong>x = 0 = 0,${"0".repeat(t)} × ${b}${supE(0)}</strong><span>O zero pertence a qualquer sistema: mantissa e expoente nulos.</span></div>${sistema}`;
            return;
        }
        const neg = n < 0n, N = abs(n);
        const nr = normalizar(N, d, b, t + 14);
        // Arredonda ou trunca em t dígitos (resto exato após o t-ésimo dígito).
        let dig = nr.dig.slice(0, t), e = nr.e;
        const z = normalizar(N, d, b, t); // resto exato depois de t dígitos
        const resto = [z.rn, z.md];
        const sobe = !trunc && 2n * resto[0] >= resto[1];
        const proximo = nr.dig[t];
        if (sobe) {
            let i = t - 1;
            while (i >= 0 && dig[i] === b - 1) dig[i--] = 0;
            if (i >= 0) dig[i]++;
            else { dig = [1, ...Array(t - 1).fill(0)]; e++; }
        }
        const I = dig.reduce((s, v) => s * BigInt(b) + BigInt(v), 0n);
        let rep = e - t >= 0 ? [I * pot(b, e - t), 1n] : red(I, pot(b, t - e));
        if (neg) rep = [-rep[0], rep[1]];

        // Expansão de |x| na base β (antes de arredondar).
        const todos = nr.dig;
        const fim = nr.rn === 0n ? todos.length - [...todos].reverse().findIndex((v) => v !== 0) : todos.length;
        const usados = todos.slice(0, Math.max(fim, 1)).map((v) => DIG[v]);
        let expansao;
        if (nr.e > 0) {
            const ip = usados.slice(0, nr.e).join("").padEnd(nr.e, "0");
            const fp = usados.slice(nr.e).join("");
            expansao = ip + (fp ? "," + fp : "");
        } else expansao = "0," + "0".repeat(-nr.e) + usados.join("");
        if (nr.rn !== 0n) expansao += "…";

        const sinal = neg ? "−" : "";
        let html = "";
        const passos = [];
        passos.push(`x = ${dec(x, 20)}${b !== 10 ? ` = (${sinal}${expansao})${sub(b)}` : ""}`);
        passos.push(`Normalizando (d₁ ≠ 0): x = ${sinal}${mantTxt(nr.dig.slice(0, Math.min(fim || 1, t + 6)))}${nr.rn !== 0n || fim > t + 6 ? "…" : ""} × ${b}${supE(nr.e)}`);
        if (fim > t || nr.rn !== 0n) {
            passos.push(trunc
                ? `Truncando em ${t} dígitos: descarta-se o que vem depois do ${t}º dígito.`
                : `Arredondando em ${t} dígitos: o dígito seguinte é ${DIG[proximo]}${b === 10 ? (proximo >= 5 ? " (≥ 5): soma 1 ao último" : " (< 5): o último não muda") : sobe ? " (resto ≥ meia unidade): soma 1 ao último" : " (resto < meia unidade): o último não muda"}.`);
        } else passos.push(`Cabe exatamente em ${t} dígitos: não há erro de representação.`);

        if (e > S.M || e < S.m) {
            const over = e > S.M;
            html = `<div class="res-banner bad"><strong>${over ? "Overflow" : "Underflow"}</strong><span>x = ${sinal}${mantTxt(dig)} × ${b}${supE(e)}: o expoente ${menos(e)} está ${over ? `acima do maior expoente M = ${menos(S.M)}` : `abaixo do menor expoente m = ${menos(S.m)}`}. O número ${over ? "é grande demais" : "é pequeno demais (em módulo)"} para ${nomeF(S)}.</span></div>
                <ol class="lg-passos">${passos.map((p) => `<li>${p}</li>`).join("")}</ol>${sistema}`;
            out.innerHTML = html;
            return;
        }
        const ea = (() => { const [a1, b1] = red(abs(x[0] * rep[1] - rep[0] * x[1]), x[1] * rep[1]); return [a1, b1]; })();
        const er = red(ea[0] * abs(rep[1]), ea[1] * abs(rep[0]));
        const erPct = red(er[0] * 100n, er[1]);
        passos.push(`Resultado: x̄ = ${sinal}${mantTxt(dig)} × ${b}${supE(e)} = ${dec(rep)}`);
        html = `<div class="res-banner ${ea[0] === 0n ? "ok" : "warn"}"><strong>x̄ = ${sinal}${mantTxt(dig)} × ${b}${supE(e)}</strong><span>${ea[0] === 0n ? "Representação exata em " + nomeF(S) + "." : `Valor guardado: ${dec(rep)} (o x digitado era ${dec(x, 20)}).`}</span></div>
            <ol class="lg-passos">${passos.map((p) => `<li>${p}</li>`).join("")}</ol>
            <div class="res-cards">
                ${card("Mantissa (significando)", `${sinal}${mantTxt(dig)}`, `${t} dígito(s) na base ${b}`)}
                ${card("Expoente", menos(e), `${menos(S.m)} ≤ e ≤ ${menos(S.M)}`)}
                ${card("Erro absoluto E<sub>A</sub> = |x − x̄|", ea[0] === 0n ? "0" : `${dec(ea, 24)}`, ea[0] === 0n ? "" : `≈ ${aprox(ea)}`)}
                ${card("Erro relativo E<sub>R</sub> = |x − x̄| / |x̄|", er[0] === 0n ? "0" : aprox(er), er[0] === 0n ? "" : `E<sub>R</sub>% = ${aprox(erPct)} %`)}
            </div>
            ${b === 2 ? `<h4>Palavra no modelo hipotético</h4>${palavra(S, neg, dig, e)}` : ""}
            ${sistema}`;
        out.innerHTML = html;
    };

    // ---------- Palavra binária → número ----------
    const renderPalavra = () => {
        const out = $("pf-w-out");
        let S;
        try { S = lerSistema(); } catch (err) { out.innerHTML = `<p class="calc-err">${M.esc(err.message)}</p>`; return; }
        if (S.b !== 2) { out.innerHTML = `<p class="calc-note">A palavra de bits vale para a base β = 2. Mude a base acima para 2.</p>`; return; }
        const k = bitsExp(S), tot = S.t + k + 2;
        const w = $("pf-w").value.replace(/[^01]/g, "");
        if ($("pf-w").value.replace(/[\s|]/g, "").replace(/[01]/g, "")) { out.innerHTML = `<p class="calc-err">Use só 0 e 1 (espaços são ignorados).</p>`; return; }
        if (w.length !== tot) { out.innerHTML = `<p class="calc-err">${nomeF(S)} usa palavras de ${tot} bits (1 + ${S.t} + 1 + ${k}); esta tem ${w.length}.</p>`; return; }
        const neg = w[0] === "1";
        const mant = w.slice(1, 1 + S.t);
        const es = w[1 + S.t] === "1";
        const eb = w.slice(2 + S.t);
        const e = (es ? -1 : 1) * parseInt(eb, 2);
        const I = BigInt("0b" + mant);
        let v = e - S.t >= 0 ? [I * pot(2, e - S.t), 1n] : red(I, pot(2, S.t - e));
        if (neg) v = [-v[0], v[1]];
        const avisos = [];
        if (mant[0] !== "1" && I !== 0n) avisos.push("a mantissa não está normalizada (o 1º bit deveria ser 1)");
        if (e > S.M || e < S.m) avisos.push(`o expoente ${menos(e)} está fora da faixa ${menos(S.m)}…${menos(S.M)}`);
        // Desloca a vírgula e expoente vezes.
        let posicional;
        if (e >= 0) {
            const ip = mant.slice(0, e).padEnd(e, "0") || "0";
            const fp = mant.slice(e).replace(/0+$/, "");
            posicional = ip.replace(/^0+(?=\d)/, "") + (fp ? "," + fp : "");
        } else posicional = "0," + "0".repeat(-e) + mant.replace(/0+$/, "");
        out.innerHTML = `<div class="res-banner ${avisos.length ? "warn" : "ok"}"><strong>${dec(v)}</strong><span>${avisos.length ? "Atenção: " + avisos.join("; ") + "." : "Número decimal representado pela palavra."}</span></div>
            ${palavra(S, neg, mant.split("").map(Number), e)}
            <ol class="lg-passos">
                <li>Sinal da mantissa ${w[0]} → ${neg ? "negativo" : "positivo"}; mantissa 0,${mant}; sinal do expoente ${w[1 + S.t]} → ${es ? "negativo" : "positivo"}; expoente ${eb}${sub(2)} = ${Math.abs(e)}.</li>
                <li>x = ${neg ? "−" : ""}0,${mant} × 2${supE(e)} = ${neg ? "−" : ""}(${posicional})${sub(2)}</li>
                <li>Convertendo para decimal (parte inteira com potências 2⁰, 2¹…; parte fracionária com 2⁻¹ = 0,5, 2⁻² = 0,25…): <strong>${dec(v)}</strong></li>
            </ol>`;
    };

    const tudo = () => { render(); renderPalavra(); };
    const EX = {
        "pf-ex1": { b: "10", t: 3, m: -5, M: 5, x: "1234,56" },
        "pf-ex2": { b: "10", t: 3, m: -5, M: 5, x: "-0,00054962" },
        "pf-ex3": { b: "10", t: 3, m: -5, M: 5, x: "0,9995" },
        "pf-ex4": { b: "10", t: 3, m: -5, M: 5, x: "123456,7" },
        "pf-ex5": { b: "10", t: 3, m: -5, M: 5, x: "-0,0000001" },
        "pf-ex6": { b: "2", t: 8, m: -4, M: 4, x: "2,8" },
        "pf-ex7": { b: "2", t: 10, m: -15, M: 15, x: "141" },
        "pf-ex8": { b: "2", t: 10, m: -15, M: 15, x: "-13,375" },
        "pf-ex9": { b: "2", t: 4, m: -1, M: 2, x: "3,75" },
        "pf-w1": { b: "2", t: 10, m: -15, M: 15, w: "1 1010101100 0 1000" },
        "pf-w2": { b: "2", t: 10, m: -15, M: 15, w: "0 1101110100 0 0100" },
        "pf-w3": { b: "2", t: 10, m: -15, M: 15, w: "0 1110111110 0 1000" },
    };
    document.querySelectorAll("[data-pf-ex]").forEach((btn) => btn.addEventListener("click", () => {
        const ex = EX[btn.dataset.pfEx];
        $("pf-b").value = ex.b; $("pf-t").value = ex.t; $("pf-m").value = ex.m; $("pf-M").value = ex.M;
        if (ex.x !== undefined) $("pf-x").value = ex.x;
        if (ex.w !== undefined) $("pf-w").value = ex.w;
        ["pf-b", "pf-t", "pf-m", "pf-M", "pf-x", "pf-w"].forEach((id) => $(id).dispatchEvent(new Event($(id).tagName === "SELECT" ? "change" : "input")));
        tudo();
    }));
    const ids = ["pf-b", "pf-t", "pf-m", "pf-M", "pf-x", "pf-arr", "pf-w"];
    M.persist(ids);
    ids.forEach((id) => $(id).addEventListener($(id).tagName === "SELECT" ? "change" : "input", tudo));
    tudo();
})();
