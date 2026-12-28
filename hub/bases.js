// Bases numéricas: decimal, hexadecimal, octal, binário e qualquer base de 2 a 36 (a conversão
// Decimal/Hexadecimal/Binário do n7, ampliada). Exata (frações com BigInt): aceita negativos, parte
// fracionária (com detecção de dízima periódica) e números de qualquer tamanho.
// Mais: quadro de bits (complemento de 2), passo a passo e operações bit a bit.
window.MATHACS.aoCarregar("bases", () => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    const { Frac } = M;

    const DIG = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const MAXFRAC = 32; // casas fracionárias mostradas nos campos
    const NOMES = { 2: "binário", 8: "octal", 10: "decimal", 16: "hexadecimal" };
    const sub = (b) => String(b).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);

    $("b-base").innerHTML = Array.from({ length: 35 }, (_, i) => i + 2).map((b) => `<option value="${b}">base ${b}</option>`).join("");
    M.persist(["b-base", "b-bits", "b-sinal", "b-passo", "bo-base", "bo-a", "bo-b", "bo-n"]);
    if (!M.store.get("campo:b-base")) $("b-base").value = "3";

    const campos = [...document.querySelectorAll(".base-field input")];
    const baseDe = (inp) => (inp.dataset.base === "custom" ? Number($("b-base").value) : Number(inp.dataset.base));

    /** Lê um número na base b: "-1A,8", "0x1F", "1010.01", "1111 0000". Vazio → null; inválido → undefined. */
    const lerBase = (texto, b) => {
        let s = String(texto).trim().toUpperCase().replace(/[\s_]/g, "").replace(/…$/, "").replace(/−/g, "-");
        if (!s) return null;
        let neg = false;
        if (s[0] === "-" || s[0] === "+") { neg = s[0] === "-"; s = s.slice(1); }
        const pref = { 16: "0X", 2: "0B", 8: "0O" }[b];
        if (pref && s.startsWith(pref)) s = s.slice(2);
        const partes = s.split(/[.,]/);
        if (partes.length > 2 || (!partes[0] && !partes[1])) return undefined;
        const [ip, fp = ""] = partes;
        const val = (c) => DIG.indexOf(c);
        let n = 0n;
        for (const c of ip + fp) {
            const d = val(c);
            if (d < 0 || d >= b) return undefined;
            n = n * BigInt(b) + BigInt(d);
        }
        const f = new Frac(n, BigInt(b) ** BigInt(fp.length));
        return neg ? f.neg() : f;
    };

    /** Escreve na base b. Retorna { txt (para o campo), periodo (texto com a dízima entre parênteses ou "") }. */
    const escrever = (fr, b, maxFrac = MAXFRAC) => {
        const neg = fr.sign() < 0;
        const a = fr.abs();
        const ip = a.trunc();
        let rem = a.n - ip * a.d; // numerador da parte fracionária (sobre a.d)
        let inteiro = ip.toString(b).toUpperCase();
        if (b === 2) inteiro = inteiro.replace(/\B(?=(\d{4})+(?!\d))/g, " ");
        const vistos = new Map();
        const digs = [];
        let periodoIni = -1;
        while (rem !== 0n && digs.length < 400) {
            if (vistos.has(rem)) { periodoIni = vistos.get(rem); break; }
            vistos.set(rem, digs.length);
            rem *= BigInt(b);
            digs.push(DIG[Number(rem / a.d)]);
            rem %= a.d;
        }
        const sinal = neg ? "-" : "";
        let txt = sinal + inteiro;
        let periodo = "";
        if (digs.length) {
            const mostra = digs.slice(0, maxFrac).join("");
            const corta = periodoIni >= 0 || digs.length > maxFrac || rem !== 0n;
            txt += "," + mostra + (corta ? "…" : "");
            if (periodoIni >= 0) periodo = `${sinal}${inteiro},${digs.slice(0, periodoIni).join("")}(${digs.slice(periodoIni).join("")})`;
        }
        return { txt, periodo };
    };

    // ---------- Campos ----------
    let atual = Frac.parse(M.store.get("b:valor", "2006")) || new Frac(2006);

    const atualizar = (origem) => {
        campos.forEach((inp) => {
            if (inp === origem) return;
            inp.value = escrever(atual, baseDe(inp)).txt;
            inp.classList.remove("bad");
        });
        M.store.set("b:valor", atual.toFracString().replace(/\./g, "").replace(/−/g, "-"));
        const info = [];
        campos.forEach((inp) => {
            const { periodo } = escrever(atual, baseDe(inp));
            if (periodo) info.push(`${NOMES[baseDe(inp)] || `base ${baseDe(inp)}`}: ${periodo}`);
        });
        $("b-erro").innerHTML = info.length
            ? `<p class="calc-note">Dízima periódica (período entre parênteses) — ${info.map(M.esc).join(" · ")}</p>`
            : atual.isInt() ? "" : `<p class="calc-note">Valor exato: ${atual.toFracString()}</p>`;
        bits();
        passos();
    };

    campos.forEach((inp) => inp.addEventListener("input", () => {
        const v = lerBase(inp.value, baseDe(inp));
        inp.classList.toggle("bad", v === undefined);
        if (v === undefined) {
            $("b-erro").innerHTML = `<p class="calc-err">“${M.esc(inp.value)}” não é um número válido na base ${baseDe(inp)} (algarismos de 0 a ${DIG[baseDe(inp) - 1]}).</p>`;
            return;
        }
        atual = v || new Frac(0);
        atualizar(inp);
    }));
    $("b-base").addEventListener("change", () => atualizar(null));

    // ---------- Quadro de bits ----------
    const bits = () => {
        const view = $("b-bitview");
        const w = Number($("b-bits").value);
        const sinal = $("b-sinal").checked;
        if (!atual.isInt()) { view.innerHTML = `<p class="calc-note">O quadro de bits é só para inteiros.</p>`; return; }
        const v = atual.n;
        const W = BigInt(w), mod = 1n << W;
        const min = sinal ? -(1n << (W - 1n)) : 0n, max = sinal ? (1n << (W - 1n)) - 1n : mod - 1n;
        const cabe = v >= min && v <= max;
        const u = ((v % mod) + mod) % mod;
        const s = u.toString(2).padStart(w, "0");
        let h = `<div class="bitgrid" style="--cols:${Math.min(w, 16)}">`;
        for (let i = 0; i < w; i++) {
            const pos = w - 1 - i;
            h += `<button type="button" class="bit ${s[i] === "1" ? "on" : ""} ${pos % 4 === 3 && i ? "nib" : ""}" data-pos="${pos}" title="bit ${pos} (peso ${pos === w - 1 && sinal ? "−" : ""}2${sup(pos)})"><span>${s[i]}</span><small>${pos}</small></button>`;
        }
        h += `</div>`;
        const signed = u >= 1n << (W - 1n) ? u - mod : u;
        h += `<div class="res-cards">
            <div class="res-card"><span>Hexadecimal (${w / 4} dígitos)</span><strong class="mono">${u.toString(16).toUpperCase().padStart(w / 4, "0")}</strong></div>
            <div class="res-card"><span>Sem sinal</span><strong>${M.fmtBig(u)}</strong></div>
            <div class="res-card"><span>Com sinal (compl. de 2)</span><strong>${M.fmtBig(signed)}</strong></div>
            <div class="res-card"><span>Faixa em ${w} bits ${sinal ? "com" : "sem"} sinal</span><strong>${M.fmtBig(min)} a ${M.fmtBig(max)}</strong></div>
        </div>`;
        if (!cabe) h += `<p class="calc-err">${M.fmtBig(v)} não cabe em ${w} bits ${sinal ? "com" : "sem"} sinal: o quadro mostra só os ${w} bits de baixo (estouro).</p>`;
        if (v < 0n && cabe) {
            const abs = (-v).toString(2).padStart(w, "0");
            const inv = [...abs].map((c) => (c === "1" ? "0" : "1")).join("");
            h += `<p class="calc-note">Negativo em complemento de 2: |${M.fmtBig(v)}| = ${abs} → inverte os bits (NOT) = ${inv} → soma 1 = <strong>${s}</strong>.</p>`;
        }
        if (v >= 32n && v <= 0x10ffffn) {
            const ch = String.fromCodePoint(Number(v));
            h += `<p class="calc-note">Caractere Unicode U+${v.toString(16).toUpperCase().padStart(4, "0")}: <strong class="char">${M.esc(ch)}</strong>${v < 127n ? " (tabela ASCII)" : ""}</p>`;
        }
        view.innerHTML = h;
    };
    const sup = (i) => String(i).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);

    $("b-bitview").addEventListener("click", (event) => {
        const btn = event.target.closest(".bit");
        if (!btn || !atual.isInt()) return;
        const w = BigInt($("b-bits").value), mod = 1n << w;
        let u = ((atual.n % mod) + mod) % mod;
        u ^= 1n << BigInt(btn.dataset.pos);
        if ($("b-sinal").checked && u >= 1n << (w - 1n)) u -= mod;
        atual = new Frac(u);
        atualizar(null);
    });
    ["b-bits", "b-sinal"].forEach((id) => $(id).addEventListener("change", bits));

    // ---------- Passo a passo ----------
    const passos = () => {
        const out = $("b-passos");
        const B = Number($("b-passo").value);
        const neg = atual.sign() < 0;
        const a = atual.abs();
        const ip = a.trunc();
        const fracP = a.sub(new Frac(ip));
        let h = "";
        if (B === 10) {
            const bin = escrever(a, 2, 24).txt.replace(/\s/g, "").replace("…", "");
            const [i2, f2 = ""] = bin.split(",");
            if (i2.length > 64) { out.innerHTML = `<p class="calc-note">Número grande demais para mostrar a soma das potências (mais de 64 bits).</p>`; return; }
            const termos = [];
            [...i2].forEach((c, k) => c === "1" && termos.push(`2${sup(i2.length - 1 - k)}`));
            [...f2].forEach((c, k) => c === "1" && termos.push(`2⁻${sup(k + 1)}`));
            const valores = [];
            [...i2].forEach((c, k) => c === "1" && valores.push(M.fmtBig(1n << BigInt(i2.length - 1 - k))));
            [...f2].forEach((c, k) => c === "1" && valores.push(M.fmt(2 ** -(k + 1), 12)));
            h = `<p>Cada algarismo vale o seu valor vezes a potência de 2 da sua posição:</p>
                 <p class="mono">${neg ? "−" : ""}(${bin})₂ = ${neg ? "−(" : ""}${termos.join(" + ") || "0"}${neg ? ")" : ""}</p>
                 <p class="mono">= ${neg ? "−(" : ""}${valores.join(" + ") || "0"}${neg ? ")" : ""} = <strong>${M.fmt(atual, 12)}</strong>${f2.length >= 24 ? " (aproximado: fração binária cortada)" : ""}</p>`;
        } else {
            const linhas = [];
            let q = ip;
            if (q === 0n) linhas.push(["0", "0", "0", "0"]);
            while (q > 0n && linhas.length < 200) {
                const nq = q / BigInt(B), r = q % BigInt(B);
                linhas.push([M.fmtBig(q), M.fmtBig(nq), M.fmtBig(r), DIG[Number(r)]]);
                q = nq;
            }
            const intTxt = ip.toString(B).toUpperCase();
            h = `<p><strong>Parte inteira — divisões sucessivas por ${B}:</strong> divide até o quociente dar 0; os restos, lidos <em>de baixo para cima</em>, formam o número.</p>
                 <table class="prob-table"><thead><tr><th>Dividendo</th><th>÷ ${B} = quociente</th><th>Resto</th><th>Algarismo</th></tr></thead><tbody>${
                     linhas.map((l) => `<tr><td>${l[0]}</td><td>${l[1]}</td><td>${l[2]}</td><td class="res">${l[3]}</td></tr>`).join("")}</tbody></table>
                 <p>Lendo os restos de baixo para cima: ${M.fmtBig(ip)} = <strong class="mono">${intTxt}${sub(B)}</strong></p>`;
            if (!fracP.isZero()) {
                const rows = [];
                let f = fracP;
                for (let k = 0; k < 16 && !f.isZero(); k++) {
                    const m = f.mul(B);
                    const d = m.trunc();
                    rows.push(`<tr><td>${f.toDecimal(12)} × ${B}</td><td>${m.toDecimal(12)}</td><td class="res">${DIG[Number(d)]}</td></tr>`);
                    f = m.sub(new Frac(d));
                }
                h += `<p><strong>Parte fracionária — multiplicações sucessivas por ${B}:</strong> a parte inteira de cada produto é o próximo algarismo (lidos <em>de cima para baixo</em>).</p>
                      <table class="prob-table"><thead><tr><th>Fração × ${B}</th><th>Produto</th><th>Algarismo</th></tr></thead><tbody>${rows.join("")}</tbody></table>
                      ${f.isZero() ? "" : `<p class="calc-note">A fração não termina na base ${B} (mostradas 16 casas).</p>`}`;
            }
            if (B === 16 || B === 8) {
                const g = B === 16 ? 4 : 3;
                const bin = ip.toString(2);
                const pad = bin.padStart(Math.ceil(bin.length / g) * g, "0");
                const grupos = pad.match(new RegExp(`.{${g}}`, "g")) || [];
                h += `<p><strong>Atalho pelo binário:</strong> agrupe os bits de ${g} em ${g} a partir da direita (${B} = 2${sup(g)}):</p>
                      <p class="mono">${grupos.join(" ")} → ${grupos.map((x) => DIG[parseInt(x, 2)]).join(" ")}</p>`;
            }
            if (neg) h += `<p class="calc-note">O número é negativo: converte-se o valor absoluto e põe-se o sinal de menos.</p>`;
        }
        out.innerHTML = h;
    };
    $("b-passo").addEventListener("change", passos);

    // ---------- Operações bit a bit ----------
    const ops = () => {
        const out = $("bo-out");
        const B = Number($("bo-base").value);
        const A = lerBase($("bo-a").value, B), Bv = lerBase($("bo-b").value, B);
        const n = BigInt(Math.max(0, Math.min(256, Math.trunc(Number($("bo-n").value) || 0))));
        if (!A || !Bv || !A.isInt() || !Bv.isInt()) {
            out.innerHTML = `<p class="calc-err">Digite dois inteiros na base ${B}.</p>`;
            return;
        }
        const a = A.n, b = Bv.n;
        const w = BigInt($("b-bits").value);
        const mascara = (1n << w) - 1n;
        const linhas = [
            ["A AND B", a & b], ["A OR B", a | b], ["A XOR B", a ^ b],
            [`NOT A (${w} bits)`, ~a & mascara], [`A << ${n}`, a << n], [`A >> ${n}`, a >> n],
            ["A + B", a + b], ["A − B", a - b], ["A × B", a * b],
        ];
        if (b !== 0n) linhas.push(["A div B", a / b], ["A mod B", a % b]);
        const em = (v, base) => (v < 0n ? "−" : "") + (v < 0n ? -v : v).toString(base).toUpperCase();
        out.innerHTML = `<p class="calc-note">A = ${M.fmtBig(a)} e B = ${M.fmtBig(b)} em decimal. NOT usa o tamanho escolhido no quadro de bits (${w} bits).</p>
            <table class="prob-table"><thead><tr><th>Operação</th><th>Decimal</th><th>Hex</th><th>Octal</th><th>Binário</th></tr></thead><tbody>${
                linhas.map(([nome, v]) => `<tr><td>${nome}</td><td class="res">${M.fmtBig(v)}</td><td class="mono">${em(v, 16)}</td><td class="mono">${em(v, 8)}</td><td class="mono bin">${em(v, 2)}</td></tr>`).join("")
            }</tbody></table>`;
    };
    ["bo-a", "bo-b", "bo-n"].forEach((id) => $(id).addEventListener("input", ops));
    $("bo-base").addEventListener("change", () => {
        // Mantém os valores, só reescreve na nova base.
        const old = Number(M.store.get("bo:base", "16"));
        const nova = Number($("bo-base").value);
        ["bo-a", "bo-b"].forEach((id) => {
            const v = lerBase($(id).value, old);
            if (v && v.isInt()) $(id).value = escrever(v, nova).txt.replace(/\s/g, "");
            $(id).dispatchEvent(new Event("input"));
        });
        M.store.set("bo:base", String(nova));
        ops();
    });
    M.store.set("bo:base", $("bo-base").value);
    $("b-bits").addEventListener("change", ops);

    atualizar(null);
    $("b-dec").value = escrever(atual, 10).txt;
    ops();
});
