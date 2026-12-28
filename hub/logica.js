// Lógica proposicional: tabela-verdade de qualquer expressão (com as colunas intermediárias), classificação
// (tautologia, contradição ou contingência), negação pelas leis de De Morgan, equivalência entre duas
// proposições, validade de argumentos (premissas ⊢ conclusão), valoração passo a passo, circuitos com
// interruptores e portas lógicas (soma de produtos e simplificação por Quine-McCluskey) e quantificadores
// (∀, ∃, ∃!) num universo finito. Analisadores próprios, sem eval.
(() => {
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS;
    if (!$("lg-modo")) return;

    const MAX_VARS = 7; // 128 linhas
    let bin = M.store.get("lg:bin", false); // mostrar 1 e 0 em vez de V e F

    // ---------- Analisador ----------
    // Precedência (da mais forte para a mais fraca): ¬, ∧ (e ↑), ∨ (e ⊻, ↓), →, ↔. A condicional associa à direita.
    const SIMB = { not: "¬", and: "∧", or: "∨", xor: "⊻", imp: "→", bic: "↔", nand: "↑", nor: "↓" };
    const PALAVRAS = { e: "and", ou: "or", v: "or", xor: "xor", nao: "not", "não": "not", and: "and", or: "or", not: "not", nand: "nand", nor: "nor" };

    const tokenizar = (s) => {
        const toks = [];
        let i = 0;
        const ops = [
            ["<->", "bic"], ["<=>", "bic"], ["↔", "bic"], ["⇔", "bic"], ["≡", "bic"],
            ["->", "imp"], ["=>", "imp"], ["→", "imp"], ["⇒", "imp"], ["⊃", "imp"],
            ["&&", "and"], ["&", "and"], ["^", "and"], ["∧", "and"], ["·", "and"], ["•", "and"], ["*", "and"], [".", "and"],
            ["||", "or"], ["|", "or"], ["∨", "or"], ["+", "or"],
            ["⊻", "xor"], ["⊕", "xor"], ["↑", "nand"], ["↓", "nor"],
            ["~", "not"], ["¬", "not"], ["!", "not"], ["-", "not"], ["'", "postnot"], ["’", "postnot"],
        ];
        while (i < s.length) {
            const c = s[i];
            if (/\s/.test(c)) { i++; continue; }
            if ("([{".includes(c)) { toks.push({ t: "(" }); i++; continue; }
            if (")]}".includes(c)) { toks.push({ t: ")" }); i++; continue; }
            const op = ops.find(([o]) => s.startsWith(o, i));
            if (op) { toks.push({ t: op[1] }); i += op[0].length; continue; }
            if (c === "0" || c === "1") { toks.push({ t: "const", v: c === "1" }); i++; continue; }
            const m = /^[A-Za-zÀ-ÿ]+/.exec(s.slice(i));
            if (m) {
                const w = m[0];
                const low = w.toLowerCase();
                if (PALAVRAS[w] || (low !== "v" && PALAVRAS[low])) toks.push({ t: PALAVRAS[w] || PALAVRAS[low] });
                else if (w === "V") toks.push({ t: "const", v: true });
                else if (w === "F") toks.push({ t: "const", v: false });
                else if (w.length === 1) toks.push({ t: "var", n: w });
                else throw new Error(`“${w}”: use uma letra para cada proposição (p, q, r…) e os conectivos entre elas`);
                i += w.length;
                continue;
            }
            throw new Error(`símbolo não reconhecido: “${c}”`);
        }
        return toks;
    };

    const analisar = (texto) => {
        const toks = tokenizar(texto);
        if (!toks.length) throw new Error("expressão vazia");
        let p = 0;
        const ver = () => toks[p]?.t;
        const bic = () => {
            let a = imp();
            while (ver() === "bic") { p++; a = { t: "bic", a, b: imp() }; }
            return a;
        };
        const imp = () => {
            const a = disj();
            if (ver() === "imp") { p++; return { t: "imp", a, b: imp() }; }
            return a;
        };
        const disj = () => {
            let a = conj();
            while (["or", "xor", "nor"].includes(ver())) { const t = toks[p++].t; a = { t, a, b: conj() }; }
            return a;
        };
        const conj = () => {
            let a = un();
            while (ver() === "and" || ver() === "nand") { const t = toks[p++].t; a = { t, a, b: un() }; }
            return a;
        };
        const un = () => {
            if (ver() === "not") { p++; return { t: "not", a: un() }; }
            let a = atomo();
            while (ver() === "postnot") { p++; a = { t: "not", a }; }
            return a;
        };
        const atomo = () => {
            const k = toks[p];
            if (!k) throw new Error("expressão incompleta: falta uma proposição no fim");
            if (k.t === "var") { p++; return { t: "var", n: k.n }; }
            if (k.t === "const") { p++; return { t: "const", v: k.v }; }
            if (k.t === "(") {
                p++;
                const e = bic();
                if (ver() !== ")") throw new Error("falta fechar um parêntese");
                p++;
                return e;
            }
            if (k.t === ")") throw new Error("parêntese fechado sem ter sido aberto (ou vazio)");
            throw new Error(`falta uma proposição antes de “${SIMB[k.t] || k.t}”`);
        };
        const e = bic();
        if (p < toks.length) {
            const k = toks[p];
            throw new Error(k.t === ")" ? "parêntese fechado sem ter sido aberto" : "falta um conectivo entre duas proposições");
        }
        return e;
    };

    const V_ = () => (bin ? "1" : "V");
    const F_ = () => (bin ? "0" : "F");
    const binario = (n) => n.t !== "var" && n.t !== "const" && n.t !== "not";
    const str = (n) => {
        if (n.t === "var") return n.n;
        if (n.t === "const") return n.v ? V_() : F_();
        const w = (c) => (binario(c) ? `(${str(c)})` : str(c));
        if (n.t === "not") return `¬${w(n.a)}`;
        return `${w(n.a)} ${SIMB[n.t]} ${w(n.b)}`;
    };
    const op2 = (t, a, b) => {
        switch (t) {
            case "and": return a && b;
            case "or": return a || b;
            case "xor": return a !== b;
            case "imp": return !a || b;
            case "bic": return a === b;
            case "nand": return !(a && b);
            case "nor": return !(a || b);
        }
        return false;
    };
    const avaliar = (n, env) => {
        if (n.t === "var") return env[n.n];
        if (n.t === "const") return n.v;
        if (n.t === "not") return !avaliar(n.a, env);
        return op2(n.t, avaliar(n.a, env), avaliar(n.b, env));
    };
    const variaveis = (nodes) => {
        const s = new Set();
        const walk = (n) => { if (n.t === "var") s.add(n.n); if (n.a) walk(n.a); if (n.b) walk(n.b); };
        nodes.forEach(walk);
        return [...s].sort((x, y) => x.toLowerCase().localeCompare(y.toLowerCase()) || x.localeCompare(y));
    };
    /** Subexpressões em pós-ordem (as colunas intermediárias da tabela), sem repetir. */
    const subexpr = (n, lista = [], vistos = new Set()) => {
        if (n.a) subexpr(n.a, lista, vistos);
        if (n.b) subexpr(n.b, lista, vistos);
        if (n.t !== "var" && n.t !== "const") {
            const k = str(n);
            if (!vistos.has(k)) { vistos.add(k); lista.push(n); }
        }
        return lista;
    };
    /** Todas as valorações, começando com tudo verdadeiro (ordem usada nos livros e nas provas). */
    const linhas = (vars) => Array.from({ length: 2 ** vars.length }, (_, i) =>
        Object.fromEntries(vars.map((v, j) => [v, !((i >> (vars.length - 1 - j)) & 1)])));

    // Negação "empurrada" pelas leis de De Morgan (só até onde precisa).
    const neg = (n) => {
        switch (n.t) {
            case "var": return { t: "not", a: n };
            case "const": return { t: "const", v: !n.v };
            case "not": return n.a;
            case "and": return { t: "or", a: neg(n.a), b: neg(n.b) };
            case "or": return { t: "and", a: neg(n.a), b: neg(n.b) };
            case "imp": return { t: "and", a: n.a, b: neg(n.b) };
            case "bic": return { t: "xor", a: n.a, b: n.b };
            case "xor": return { t: "bic", a: n.a, b: n.b };
            case "nand": return { t: "and", a: n.a, b: n.b };
            case "nor": return { t: "or", a: n.a, b: n.b };
        }
        return { t: "not", a: n };
    };

    const VF = (b) => `<td class="${b ? "lg-v" : "lg-f"}">${b ? V_() : F_()}</td>`;
    const erro = (out, msg) => { $(out).innerHTML = `<p class="calc-err">${M.esc(msg)}</p>`; };
    const card = (rot, val, nota = "") => `<div class="res-card"><span>${rot}</span><strong>${val}${nota ? `<span class="calc-note">${nota}</span>` : ""}</strong></div>`;
    const limiteVars = (vars) => {
        if (vars.length > MAX_VARS) throw new Error(`até ${MAX_VARS} proposições diferentes (${2 ** MAX_VARS} linhas); esta tem ${vars.length}`);
    };
    const classifica = (vals) => (vals.every(Boolean) ? ["tautologia", "ok", "verdadeira em todas as linhas"]
        : vals.some(Boolean) ? ["contingência", "warn", "às vezes V, às vezes F"]
            : ["contradição", "bad", "falsa em todas as linhas"]);
    const lerExp = (id, out) => {
        try {
            const e = analisar($(id).value);
            $(id).classList.remove("bad");
            return e;
        } catch (err) {
            $(id).classList.add("bad");
            erro(out, err.message);
            return null;
        }
    };

    // ---------- Abas ----------
    const ABAS = ["tabela", "valor", "equiv", "arg", "circ", "quant"];
    let aba = M.store.get("lg:aba", "tabela");
    const mostrarAba = (n) => {
        aba = ABAS.includes(n) ? n : "tabela";
        M.store.set("lg:aba", aba);
        ABAS.forEach((a) => ($(`lg-${a}`).hidden = a !== aba));
        $("lg-modo").querySelectorAll("button").forEach((b) => {
            b.classList.toggle("active", b.dataset.modo === aba);
            b.setAttribute("aria-selected", String(b.dataset.modo === aba));
        });
        $("lg-teclas").hidden = aba === "quant";
        render();
    };
    $("lg-modo").addEventListener("click", (e) => {
        const b = e.target.closest("[data-modo]");
        if (b) mostrarAba(b.dataset.modo);
    });

    // ==================== Tabela-verdade ====================
    const renderTabela = () => {
        const e = lerExp("lg-exp", "lg-t-out");
        if (!e) return;
        const vars = variaveis([e]);
        try { limiteVars(vars); } catch (err) { erro("lg-t-out", err.message); return; }
        const cols = subexpr(e);
        const rows = linhas(vars);
        const res = rows.map((env) => avaliar(e, env));
        const [cls, tom, expl] = classifica(res);
        const nV = res.filter(Boolean).length;

        const corpo = rows.map((env, i) => `<tr>${vars.map((v) => VF(env[v])).join("")}${cols.map((c) => {
            const v = avaliar(c, env);
            return c === cols[cols.length - 1] ? VF(v).replace('class="', 'class="res ') : VF(v);
        }).join("")}${cols.length ? "" : VF(res[i]).replace('class="', 'class="res ')}</tr>`).join("");
        const cab = `<tr>${vars.map((v) => `<th>${v}</th>`).join("")}${cols.length ? cols.map((c) => `<th>${M.esc(str(c))}</th>`).join("") : `<th>${M.esc(str(e))}</th>`}</tr>`;

        // Forma normal disjuntiva (uma parcela por linha verdadeira).
        const lit = (env, v) => (env[v] ? v : `¬${v}`);
        let fnd = "";
        if (vars.length && nV && nV < rows.length && nV <= 16) {
            fnd = rows.filter((_, i) => res[i]).map((env) => `(${vars.map((v) => lit(env, v)).join(" ∧ ")})`).join(" ∨ ");
        }

        // Formas equivalentes úteis em provas.
        const eq = [];
        if (e.t === "imp") {
            eq.push(["Contrapositiva (equivalente)", str({ t: "imp", a: neg(e.b), b: neg(e.a) })]);
            eq.push(["Como disjunção (equivalente)", str({ t: "or", a: neg(e.a), b: e.b })]);
            eq.push(["Recíproca (<em>não</em> é equivalente)", str({ t: "imp", a: e.b, b: e.a })]);
            eq.push(["Contrária ou inversa (<em>não</em> é equivalente)", str({ t: "imp", a: neg(e.a), b: neg(e.b) })]);
        } else if (e.t === "bic") {
            eq.push(["Duas condicionais (equivalente)", str({ t: "and", a: { t: "imp", a: e.a, b: e.b }, b: { t: "imp", a: e.b, b: e.a } })]);
            eq.push(["Como disjunção (equivalente)", str({ t: "or", a: { t: "and", a: e.a, b: e.b }, b: { t: "and", a: neg(e.a), b: neg(e.b) } })]);
        } else if (e.t === "or") {
            eq.push(["Como condicional (equivalente)", str({ t: "imp", a: neg(e.a), b: e.b })]);
        }
        const min = vars.length && nV && nV < rows.length ? simplificaExp(e, vars) : null;

        $("lg-t-out").innerHTML = `
            <div class="res-banner ${tom}"><strong>${M.esc(str(e))} é uma ${cls}</strong><span>${expl}: ${V_()} em ${nV} de ${rows.length} linha(s) · ${vars.length} proposição(ões) simples → 2${vars.length ? `<sup>${vars.length}</sup>` : "⁰"} = ${rows.length} linha(s).</span></div>
            <div class="mat-wrap"><table class="prob-table lg-tab"><thead>${cab}</thead><tbody>${corpo}</tbody></table></div>
            <div class="res-cards">
                ${card("Negação (De Morgan)", M.esc(str(neg(e))), "¬(" + M.esc(str(e)) + ") sem o “não” na frente")}
                ${eq.map(([r, v]) => card(r, M.esc(v))).join("")}
                ${min ? card("Forma simplificada (equivalente)", M.esc(min), "soma de produtos mínima — veja a aba Circuitos e portas") : ""}
                ${fnd ? card("Forma normal disjuntiva", M.esc(fnd), "uma parcela para cada linha V") : ""}
            </div>`;
    };

    // ==================== Valoração passo a passo ====================
    let vals = M.store.get("lg:vals", {});
    const substituir = (n, env) => {
        if (n.t === "var") return { t: "const", v: env[n.n] };
        if (n.t === "const") return n;
        return { ...n, a: substituir(n.a, env), b: n.b ? substituir(n.b, env) : undefined };
    };
    // Um passo: resolve todas as operações cujos operandos já são valores.
    const reduzir = (n) => {
        if (n.t === "const" || n.t === "var") return n;
        const pronto = n.a.t === "const" && (!n.b || n.b.t === "const");
        if (pronto) return { t: "const", v: n.t === "not" ? !n.a.v : op2(n.t, n.a.v, n.b.v) };
        return { ...n, a: reduzir(n.a), b: n.b ? reduzir(n.b) : undefined };
    };
    const renderValor = () => {
        const e = lerExp("lg-v-exp", "lg-v-out");
        if (!e) { $("lg-v-vars").innerHTML = ""; return; }
        const vars = variaveis([e]);
        const env = Object.fromEntries(vars.map((v) => [v, vals[v] ?? true]));
        $("lg-v-vars").innerHTML = vars.length
            ? vars.map((v) => `<button type="button" class="lg-val ${env[v] ? "lg-on" : "lg-off"}" data-var="${M.esc(v)}" title="Tocar para trocar o valor de ${M.esc(v)}">${M.esc(v)} = ${env[v] ? V_() : F_()}</button>`).join("")
            : `<span class="calc-note">Sem proposições simples: só constantes.</span>`;
        const passos = [str(e)];
        let atual = substituir(e, env);
        if (vars.length) passos.push(str(atual));
        let guard = 0;
        while (atual.t !== "const" && guard++ < 60) {
            atual = reduzir(atual);
            passos.push(str(atual));
        }
        const r = atual.v;
        const cols = subexpr(e);
        $("lg-v-out").innerHTML = `
            <div class="res-banner ${r ? "ok" : "bad"}"><strong>Valor lógico: ${r ? `${V_()} (verdadeira)` : `${F_()} (falsa)`}</strong><span>com ${vars.map((v) => `${v} = ${env[v] ? V_() : F_()}`).join(", ") || "constantes"}</span></div>
            <h4>Passo a passo (de dentro para fora)</h4>
            <ol class="lg-passos">${passos.map((p, i) => `<li><code>${M.esc(p)}</code>${i === 1 && vars.length ? ` <span class="calc-note">substituindo os valores</span>` : ""}</li>`).join("")}</ol>
            ${cols.length > 1 ? `<div class="mat-wrap"><table class="prob-table lg-tab"><thead><tr>${cols.map((c) => `<th>${M.esc(str(c))}</th>`).join("")}</tr></thead><tbody><tr>${cols.map((c, i) => (i === cols.length - 1 ? VF(avaliar(c, env)).replace('class="', 'class="res ') : VF(avaliar(c, env)))).join("")}</tr></tbody></table></div>` : ""}`;
    };
    $("lg-v-vars").addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-var]");
        if (!b) return;
        const v = b.dataset.var;
        vals = { ...vals, [v]: !(vals[v] ?? true) };
        M.store.set("lg:vals", vals);
        renderValor();
    });

    // ==================== Equivalência ====================
    const renderEquiv = () => {
        let a, b;
        try { a = analisar($("lg-e1").value); $("lg-e1").classList.remove("bad"); } catch (err) { $("lg-e1").classList.add("bad"); erro("lg-e-out", "1ª proposição: " + err.message); return; }
        try { b = analisar($("lg-e2").value); $("lg-e2").classList.remove("bad"); } catch (err) { $("lg-e2").classList.add("bad"); erro("lg-e-out", "2ª proposição: " + err.message); return; }
        const vars = variaveis([a, b]);
        try { limiteVars(vars); } catch (err) { erro("lg-e-out", err.message); return; }
        const rows = linhas(vars);
        const ra = rows.map((env) => avaliar(a, env)), rb = rows.map((env) => avaliar(b, env));
        const iguais = ra.every((v, i) => v === rb[i]);
        const aImpB = ra.every((v, i) => !v || rb[i]);
        const bImpA = rb.every((v, i) => !v || ra[i]);
        const negacao = ra.every((v, i) => v !== rb[i]);
        const sa = M.esc(str(a)), sb = M.esc(str(b));
        let msg;
        if (iguais) msg = [`${sa} ⇔ ${sb}`, "ok", "São equivalentes: têm a mesma tabela-verdade (o bicondicional entre elas é tautologia)."];
        else if (negacao) msg = [`${sb} é a negação de ${sa}`, "warn", "Valores opostos em todas as linhas: uma é a negação da outra."];
        else if (aImpB) msg = [`${sa} ⇒ ${sb}`, "warn", "Não são equivalentes, mas a 1ª implica logicamente a 2ª (sempre que a 1ª é V, a 2ª também é: a condicional entre elas é tautologia)."];
        else if (bImpA) msg = [`${sb} ⇒ ${sa}`, "warn", "Não são equivalentes, mas a 2ª implica logicamente a 1ª."];
        else msg = ["Não são equivalentes", "bad", "As linhas destacadas mostram onde os valores diferem."];
        const corpo = rows.map((env, i) => `<tr class="${ra[i] !== rb[i] ? "lg-bad" : ""}">${vars.map((v) => VF(env[v])).join("")}${VF(ra[i])}${VF(rb[i])}${VF(ra[i] === rb[i]).replace('class="', 'class="res ')}</tr>`).join("");
        $("lg-e-out").innerHTML = `
            <div class="res-banner ${msg[1]}"><strong>${msg[0]}</strong><span>${msg[2]}</span></div>
            <div class="mat-wrap"><table class="prob-table lg-tab"><thead><tr>${vars.map((v) => `<th>${v}</th>`).join("")}<th>${sa}</th><th>${sb}</th><th>${sa} ↔ ${sb}</th></tr></thead><tbody>${corpo}</tbody></table></div>`;
    };

    // ==================== Argumento ====================
    const renderArg = () => {
        const textos = $("lg-prem").value.split(/\n|;/).map((s) => s.trim()).filter(Boolean);
        if (!textos.length) { erro("lg-a-out", "Escreva ao menos uma premissa (uma por linha)."); return; }
        let prem, conc;
        try {
            prem = textos.map((t, i) => { try { return analisar(t); } catch (err) { throw new Error(`premissa ${i + 1}: ${err.message}`); } });
            $("lg-prem").classList.remove("bad");
        } catch (err) { $("lg-prem").classList.add("bad"); erro("lg-a-out", err.message); return; }
        try { conc = analisar($("lg-conc").value); $("lg-conc").classList.remove("bad"); } catch (err) { $("lg-conc").classList.add("bad"); erro("lg-a-out", "conclusão: " + err.message); return; }
        const vars = variaveis([...prem, conc]);
        try { limiteVars(vars); } catch (err) { erro("lg-a-out", err.message); return; }
        const rows = linhas(vars);
        let criticas = 0;
        const contra = [];
        const corpo = rows.map((env) => {
            const pv = prem.map((p) => avaliar(p, env));
            const cv = avaliar(conc, env);
            const todas = pv.every(Boolean);
            if (todas) { criticas++; if (!cv) contra.push(env); }
            const cls = todas ? (cv ? "lg-crit" : "lg-bad") : "";
            return `<tr class="${cls}">${vars.map((v) => VF(env[v])).join("")}${pv.map(VF).join("")}${VF(cv).replace('class="', 'class="res ')}<td class="calc-note">${todas ? (cv ? "premissas V → conclusão V" : "contraexemplo") : ""}</td></tr>`;
        }).join("");
        const valido = !contra.length;
        const sP = prem.map((p) => M.esc(str(p))).join(" ; ");
        // Método do fluxograma: as premissas V determinam os valores das proposições simples?
        const crit = rows.filter((env) => prem.every((p) => avaliar(p, env)));
        const fixos = vars.filter((v) => crit.length && crit.every((env) => env[v] === crit[0][v]));
        const fluxo = crit.length && fixos.length
            ? `<p class="calc-note"><strong>Pelo método do fluxograma</strong> (premissas todas V): ${fixos.map((v) => `${v} = ${crit[0][v] ? V_() : F_()}`).join(", ")}${fixos.length < vars.length ? `; ${vars.filter((v) => !fixos.includes(v)).join(", ")} fica(m) indeterminado(s)` : ""}.</p>`
            : "";
        const banner = !criticas
            ? `<div class="res-banner warn"><strong>Válido (premissas incompatíveis)</strong><span>As premissas nunca são verdadeiras ao mesmo tempo; por definição, o argumento é válido, mas não prova nada.</span></div>`
            : valido
                ? `<div class="res-banner ok"><strong>Argumento válido: ${sP} ⊢ ${M.esc(str(conc))}</strong><span>Em todas as ${criticas} linha(s) com as premissas verdadeiras, a conclusão também é verdadeira.</span></div>`
                : `<div class="res-banner bad"><strong>Argumento inválido (falácia)</strong><span>Há ${contra.length} linha(s) com todas as premissas V e a conclusão F. Contraexemplo: ${vars.map((v) => `${v} = ${contra[0][v] ? V_() : F_()}`).join(", ")}.</span></div>`;
        $("lg-a-out").innerHTML = `${banner}${fluxo}
            <div class="mat-wrap"><table class="prob-table lg-tab"><thead><tr>${vars.map((v) => `<th>${v}</th>`).join("")}${prem.map((p, i) => `<th title="Premissa ${i + 1}">P${i + 1}: ${M.esc(str(p))}</th>`).join("")}<th>C: ${M.esc(str(conc))}</th><th></th></tr></thead><tbody>${corpo}</tbody></table></div>
            <p class="calc-note">Linhas verdes: premissas todas V (linhas críticas). Linhas vermelhas: contraexemplos. O argumento é válido quando não há nenhuma linha vermelha — ou seja, quando (P1 ∧ P2 ∧ …) → C é uma tautologia.</p>`;
    };

    // ==================== Circuitos, portas e simplificação ====================
    // Quine-McCluskey: implicantes {v: valor, m: máscara dos bits livres}.
    const popcount = (x) => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };
    const quine = (n, minterms) => {
        let grupo = minterms.map((v) => ({ v, m: 0 }));
        const primos = [];
        const chave = (t) => `${t.v}/${t.m}`;
        while (grupo.length) {
            const usados = new Set(), prox = new Map();
            for (let i = 0; i < grupo.length; i++) {
                for (let j = i + 1; j < grupo.length; j++) {
                    const a = grupo[i], b = grupo[j];
                    if (a.m !== b.m) continue;
                    const d = a.v ^ b.v;
                    if (popcount(d) !== 1) continue;
                    usados.add(i); usados.add(j);
                    const t = { v: a.v & ~d, m: a.m | d };
                    prox.set(chave(t), t);
                }
            }
            grupo.forEach((t, i) => { if (!usados.has(i)) primos.push(t); });
            grupo = [...prox.values()];
        }
        const unicos = [...new Map(primos.map((t) => [chave(t), t])).values()];
        const cobre = (t, x) => (x & ~t.m) === t.v;
        const lits = (t) => n - popcount(t.m);
        // Essenciais.
        const escolhidos = new Set();
        minterms.forEach((x) => {
            const q = unicos.filter((t) => cobre(t, x));
            if (q.length === 1) escolhidos.add(q[0]);
        });
        let falta = minterms.filter((x) => ![...escolhidos].some((t) => cobre(t, x)));
        const resto = unicos.filter((t) => !escolhidos.has(t) && falta.some((x) => cobre(t, x)));
        if (falta.length) {
            let melhor = null;
            if (resto.length <= 16) {
                for (let mask = 1; mask < 1 << resto.length; mask++) {
                    const sel = resto.filter((_, i) => mask & (1 << i));
                    if (!falta.every((x) => sel.some((t) => cobre(t, x)))) continue;
                    const custo = sel.length * 100 + sel.reduce((s, t) => s + lits(t), 0);
                    if (!melhor || custo < melhor.custo) melhor = { sel, custo };
                }
            }
            if (melhor) melhor.sel.forEach((t) => escolhidos.add(t));
            else {
                while (falta.length) {
                    const t = resto.reduce((b, t2) => (falta.filter((x) => cobre(t2, x)).length > falta.filter((x) => cobre(b, x)).length ? t2 : b));
                    escolhidos.add(t);
                    falta = falta.filter((x) => !cobre(t, x));
                }
            }
        }
        return [...escolhidos].sort((a, b) => lits(a) - lits(b) || b.v - a.v);
    };
    // Termo (implicante) → lista de literais {v: nome, n: negado}.
    const termoLits = (t, vars) => vars.map((v, j) => {
        const bit = 1 << (vars.length - 1 - j);
        return t.m & bit ? null : { v, n: !(t.v & bit) };
    }).filter(Boolean);
    const minterms = (fn, n) => Array.from({ length: 2 ** n }, (_, i) => i).filter(fn);
    const envDe = (i, vars) => Object.fromEntries(vars.map((v, j) => [v, !!((i >> (vars.length - 1 - j)) & 1)]));
    const termoTxt = (lits) => lits.map((l) => (l.n ? `¬${l.v}` : l.v)).join(" ∧ ");
    const sopTxt = (termos) => (termos.length === 1 ? termoTxt(termos[0]) : termos.map((l) => (l.length > 1 ? `(${termoTxt(l)})` : termoTxt(l))).join(" ∨ "));
    const barra = (l) => (l.n ? `<span class="lg-bar">${M.esc(l.v)}</span>` : M.esc(l.v));
    const sopAlg = (termos) => termos.map((l) => l.map(barra).join("·")).join(" + ");
    const simplificaExp = (e, vars) => {
        const mt = minterms((i) => avaliar(e, envDe(i, vars)), vars.length);
        if (!mt.length || mt.length === 2 ** vars.length) return null;
        const s = sopTxt(quine(vars.length, mt).map((t) => termoLits(t, vars)));
        return s.replace(/\s/g, "") === str(e).replace(/\s/g, "") ? null : s;
    };

    // Forma só com ∧, ∨ e ¬ nas letras (para desenhar o circuito de interruptores).
    const nnf = (n, negado = false) => {
        switch (n.t) {
            case "var": return { t: "lit", v: n.n, n: negado };
            case "const": return { t: "const", v: n.v !== negado };
            case "not": return nnf(n.a, !negado);
            case "and": case "or": {
                const t = (n.t === "and") !== negado ? "and" : "or";
                return { t, a: nnf(n.a, negado), b: nnf(n.b, negado) };
            }
            case "nand": return nnf({ t: "or", a: { t: "not", a: n.a }, b: { t: "not", a: n.b } }, negado);
            case "nor": return nnf({ t: "and", a: { t: "not", a: n.a }, b: { t: "not", a: n.b } }, negado);
            case "imp": return nnf({ t: "or", a: { t: "not", a: n.a }, b: n.b }, negado);
            case "bic": return nnf({ t: "or", a: { t: "and", a: n.a, b: n.b }, b: { t: "and", a: { t: "not", a: n.a }, b: { t: "not", a: n.b } } }, negado);
            case "xor": return nnf({ t: "or", a: { t: "and", a: n.a, b: { t: "not", a: n.b } }, b: { t: "and", a: { t: "not", a: n.a }, b: n.b } }, negado);
        }
        return n;
    };
    // Achata em listas: {t:"ser"|"par", f:[...]} ou folha.
    const achata = (n) => {
        if (n.t !== "and" && n.t !== "or") return n;
        const t = n.t === "and" ? "ser" : "par";
        const f = [];
        [n.a, n.b].forEach((c) => {
            const k = achata(c);
            if (k.t === t) f.push(...k.f); else f.push(k);
        });
        return { t, f };
    };
    const folhas = (n) => (n.f ? n.f.reduce((s, c) => s + folhas(c), 0) : 1);

    // Desenho do circuito de interruptores (série = ∧, paralelo = ∨).
    const ROT = (l) => (l.n ? `~${l.v}` : l.v);
    const layout = (n) => {
        if (n.t === "lit" || n.t === "const") {
            const w = 64, h = 40;
            return {
                w, h, draw: (x, y) => {
                    const m = y + h / 2;
                    if (n.t === "const") {
                        return n.v ? `<line x1="${x}" y1="${m}" x2="${x + w}" y2="${m}"/>`
                            : `<line x1="${x}" y1="${m}" x2="${x + 24}" y2="${m}"/><line x1="${x + 40}" y1="${m}" x2="${x + w}" y2="${m}"/><text x="${x + 32}" y="${m - 8}" class="lg-sw-t">aberto</text>`;
                    }
                    return `<line x1="${x}" y1="${m}" x2="${x + 18}" y2="${m}"/><circle cx="${x + 18}" cy="${m}" r="2.6" class="lg-sw-p"/><line x1="${x + 18}" y1="${m}" x2="${x + 42}" y2="${m - 11}"/><circle cx="${x + 45}" cy="${m}" r="2.6" class="lg-sw-p"/><line x1="${x + 45}" y1="${m}" x2="${x + w}" y2="${m}"/><text x="${x + 32}" y="${m + 15}" class="lg-sw-t">${M.esc(ROT(n))}</text>`;
                },
            };
        }
        const filhos = n.f.map(layout);
        if (n.t === "ser") {
            const w = filhos.reduce((s, c) => s + c.w, 0), h = Math.max(...filhos.map((c) => c.h));
            return {
                w, h, draw: (x, y) => {
                    let s = "", cx = x;
                    filhos.forEach((c) => { s += c.draw(cx, y + (h - c.h) / 2); cx += c.w; });
                    return s;
                },
            };
        }
        const gap = 6, pad = 12;
        const w = Math.max(...filhos.map((c) => c.w)) + 2 * pad;
        const h = filhos.reduce((s, c) => s + c.h, 0) + gap * (filhos.length - 1);
        return {
            w, h, draw: (x, y) => {
                let s = "", cy = y;
                const mids = [];
                filhos.forEach((c) => {
                    const m = cy + c.h / 2;
                    mids.push(m);
                    s += c.draw(x + pad, cy);
                    if (x + pad + c.w < x + w - pad) s += `<line x1="${x + pad + c.w}" y1="${m}" x2="${x + w - pad}" y2="${m}"/>`;
                    s += `<line x1="${x}" y1="${m}" x2="${x + pad}" y2="${m}"/><line x1="${x + w - pad}" y1="${m}" x2="${x + w}" y2="${m}"/>`;
                    cy += c.h + gap;
                });
                s += `<line x1="${x}" y1="${mids[0]}" x2="${x}" y2="${mids[mids.length - 1]}"/><line x1="${x + w}" y1="${mids[0]}" x2="${x + w}" y2="${mids[mids.length - 1]}"/>`;
                return s;
            },
        };
    };
    const svgInterruptores = (arv) => {
        const L = layout(arv);
        const ml = 22, W = L.w + 2 * ml, H = L.h + 16;
        const m = 8 + L.h / 2;
        return `<svg class="lg-svg" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Circuito de interruptores">
            <g class="lg-sw">${L.draw(ml, 8)}<line x1="4" y1="${m}" x2="${ml}" y2="${m}"/><line x1="${ml + L.w}" y1="${m}" x2="${W - 4}" y2="${m}"/><circle cx="4" cy="${m}" r="3.5" class="lg-sw-p"/><circle cx="${W - 4}" cy="${m}" r="3.5" class="lg-sw-p"/></g></svg>`;
    };

    // Desenho com portas lógicas para uma soma de produtos (ANDs → OR).
    const svgPortas = (termos) => {
        const LBL = 40, G = 46;
        const rows = termos.map((l) => ({ l, h: Math.max(34, 16 * l.length + 8) }));
        const gap = 12;
        const H = rows.reduce((s, r) => s + r.h, 0) + gap * (rows.length - 1) + 16;
        const gw = (r) => Math.max(G, (r.h - 8) / 2 + 14);
        const xAnd = LBL + 16, xOr = xAnd + Math.max(...rows.map(gw)) + 30, W = xOr + (rows.length > 1 ? 120 : 50);
        let s = "", y = 8;
        const saidas = [];
        rows.forEach((r) => {
            const m = y + r.h / 2;
            if (r.l.length === 1) {
                const l = r.l[0];
                s += `<text x="${LBL - 4}" y="${m + 4}" class="lg-g-t" text-anchor="end">${M.esc(l.v)}</text>`;
                if (l.n) {
                    s += `<line x1="${LBL}" y1="${m}" x2="${xAnd}" y2="${m}"/><path d="M${xAnd} ${m - 10} L${xAnd + 22} ${m} L${xAnd} ${m + 10} Z" class="lg-g"/><circle cx="${xAnd + 26}" cy="${m}" r="4" class="lg-g"/><line x1="${xAnd + 30}" y1="${m}" x2="${xOr}" y2="${m}"/>`;
                } else s += `<line x1="${LBL}" y1="${m}" x2="${xOr}" y2="${m}"/>`;
                saidas.push(m);
            } else {
                const top = y + 4, hh = r.h - 8;
                const g = gw(r);
                s += `<path d="M${xAnd} ${top} h${g - hh / 2} a${hh / 2} ${hh / 2} 0 0 1 0 ${hh} h${-(g - hh / 2)} Z" class="lg-g"/>`;
                r.l.forEach((l, k) => {
                    const yy = top + (hh * (k + 1)) / (r.l.length + 1);
                    s += `<text x="${LBL - 4}" y="${yy + 4}" class="lg-g-t" text-anchor="end">${M.esc(l.v)}</text>`;
                    s += l.n ? `<line x1="${LBL}" y1="${yy}" x2="${xAnd - 8}" y2="${yy}"/><circle cx="${xAnd - 4}" cy="${yy}" r="4" class="lg-g"/>` : `<line x1="${LBL}" y1="${yy}" x2="${xAnd}" y2="${yy}"/>`;
                });
                s += `<line x1="${xAnd + g}" y1="${m}" x2="${xOr}" y2="${m}"/>`;
                saidas.push(m);
            }
            y += r.h + gap;
        });
        if (saidas.length === 1) {
            const m = saidas[0];
            s += `<line x1="${xOr}" y1="${m}" x2="${W - 30}" y2="${m}"/><text x="${W - 26}" y="${m + 4}" class="lg-g-t">S</text>`;
        } else {
            const t0 = saidas[0] - 10, t1 = saidas[saidas.length - 1] + 10, hh = t1 - t0, x0 = xOr + 10;
            // Linhas até a curva de entrada do OR.
            s += saidas.map((m) => `<line x1="${xOr}" y1="${m}" x2="${x0 + 5}" y2="${m}"/>`).join("");
            s += `<path d="M${x0} ${t0} Q${x0 + 14} ${t0 + hh / 2} ${x0} ${t1} Q${x0 + 40} ${t1} ${x0 + 56} ${t0 + hh / 2} Q${x0 + 40} ${t0} ${x0} ${t0} Z" class="lg-g lg-g-or"/>`;
            s += `<line x1="${x0 + 56}" y1="${t0 + hh / 2}" x2="${W - 30}" y2="${t0 + hh / 2}"/><text x="${W - 26}" y="${t0 + hh / 2 + 4}" class="lg-g-t">S</text>`;
        }
        return `<svg class="lg-svg" viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Circuito com portas lógicas"><g class="lg-sw">${s}</g></svg>`;
    };

    const nPortas = (termos) => {
        const nots = new Set(termos.flat().filter((l) => l.n).map((l) => l.v)).size;
        const ands = termos.filter((l) => l.length > 1).length;
        return { nots, ands, ors: termos.length > 1 ? 1 : 0, total: nots + ands + (termos.length > 1 ? 1 : 0) };
    };

    let saida = M.store.get("lg:saida", "01101001");
    const renderGrade = (n) => {
        const nomes = "ABCD".slice(0, n).split("");
        const tot = 2 ** n;
        if (saida.length !== tot) saida = saida.padEnd(tot, "0").slice(0, tot);
        $("lg-c-grade").innerHTML = `<div class="mat-wrap"><table class="prob-table lg-tab lg-grade"><thead><tr>${nomes.map((v) => `<th>${v}</th>`).join("")}<th>S</th></tr></thead><tbody>${Array.from({ length: tot }, (_, i) => `<tr>${nomes.map((_, j) => `<td>${(i >> (n - 1 - j)) & 1}</td>`).join("")}<td><button type="button" class="lg-bit ${saida[i] === "1" ? "lg-on" : "lg-off"}" data-i="${i}">${saida[i]}</button></td></tr>`).join("")}</tbody></table></div><p class="calc-note">Toque na saída S de cada linha para trocar entre 0 e 1.</p>`;
        return nomes;
    };
    $("lg-c-grade").addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-i]");
        if (!b) return;
        const i = Number(b.dataset.i);
        saida = saida.slice(0, i) + (saida[i] === "1" ? "0" : "1") + saida.slice(i + 1);
        M.store.set("lg:saida", saida);
        renderCirc();
    });

    const renderCirc = () => {
        const fonte = $("lg-c-fonte").value;
        $("lg-c-expbox").hidden = fonte !== "exp";
        $("lg-c-tabbox").hidden = fonte !== "tab";
        let vars, fn, original = null, titulo;
        if (fonte === "exp") {
            const e = lerExp("lg-c-exp", "lg-c-out");
            if (!e) return;
            vars = variaveis([e]);
            try { limiteVars(vars); } catch (err) { erro("lg-c-out", err.message); return; }
            fn = (i) => avaliar(e, envDe(i, vars));
            original = e;
            titulo = M.esc(str(e));
        } else {
            vars = renderGrade(Number($("lg-c-n").value));
            fn = (i) => saida[i] === "1";
            titulo = "S";
        }
        const n = vars.length;
        const mt = minterms(fn, n);
        let html = "";
        if (original) {
            const arv = achata(nnf(original));
            html += `<h4>Circuito de interruptores da expressão</h4>`;
            html += folhas(arv) <= 40 ? `<div class="lg-draw">${svgInterruptores(arv)}</div><p class="calc-note">Interruptores em <strong>série</strong> = “e” (∧); em <strong>paralelo</strong> = “ou” (∨); ~p é um interruptor que fica fechado quando p está aberto. →, ↔ e ⊻ foram reescritos só com ∧, ∨ e ~.</p>` : `<p class="calc-note">Circuito grande demais para desenhar (${folhas(arv)} interruptores).</p>`;
        }
        if (!mt.length || mt.length === 2 ** n) {
            const v = !!mt.length;
            html = `<div class="res-banner ${v ? "ok" : "bad"}"><strong>${titulo} = ${v ? "1 (sempre)" : "0 (nunca)"}</strong><span>${v ? "Tautologia: o circuito equivale a um fio ligado direto — a lâmpada fica sempre acesa." : "Contradição: o circuito equivale a um interruptor sempre aberto — a lâmpada nunca acende."}</span></div>` + html;
            $("lg-c-out").innerHTML = html;
            return;
        }
        const canon = mt.map((i) => vars.map((v, j) => ({ v, n: !((i >> (n - 1 - j)) & 1) })));
        const mini = quine(n, mt).map((t) => termoLits(t, vars));
        const pc = nPortas(canon), pm = nPortas(mini);
        html = `<div class="res-banner ok"><strong>${titulo} ≡ ${M.esc(sopTxt(mini))}</strong><span>Forma simplificada (soma de produtos mínima, por Quine-McCluskey): ${pm.total} porta(s) contra ${pc.total} da forma canônica.</span></div>
            <div class="res-cards">
                ${card("Soma de produtos simplificada", `<span class="lg-alg">S = ${sopAlg(mini)}</span>`, M.esc(sopTxt(mini)))}
                ${card(`Soma de produtos canônica (${mt.length} mintermo${mt.length > 1 ? "s" : ""})`, `<span class="lg-alg">S = ${sopAlg(canon)}</span>`, `uma parcela “e” para cada linha com S = 1: m(${mt.join(", ")})`)}
                ${card("Portas (simplificado)", `${pm.nots} NOT · ${pm.ands} AND · ${pm.ors} OR`, `canônica: ${pc.nots} NOT · ${pc.ands} AND · ${pc.ors} OR`)}
            </div>
            <h4>Circuito simplificado com portas lógicas</h4>
            <div class="lg-draw">${svgPortas(mini)}</div>
            <p class="calc-note">A bolinha na entrada é um inversor (NOT). Cada porta AND faz um produto; a porta OR soma os produtos.</p>
            <h4>Circuito simplificado com interruptores</h4>
            <div class="lg-draw">${svgInterruptores(achata(mini.map((l) => l.map((x) => ({ t: "lit", v: x.v, n: x.n }))).map((l) => l.reduce((a, b) => ({ t: "and", a, b }))).reduce((a, b) => ({ t: "or", a, b }))))}</div>`
            + html;
        $("lg-c-out").innerHTML = html;
    };
    $("lg-c-fonte").addEventListener("change", renderCirc);
    $("lg-c-n").addEventListener("change", renderCirc);

    // ==================== Quantificadores ====================
    // Predicado com aritmética, comparações e conectivos: x^2 < y + 1, -1 < x < 1, x + 2 = 7 ∧ x > 0…
    const Q_OPS = [
        ["<->", "bic"], ["<=>", "bic"], ["↔", "bic"], ["->", "imp"], ["→", "imp"],
        ["&&", "and"], ["∧", "and"], ["||", "or"], ["∨", "or"], ["⊻", "xor"],
        ["!=", "ne"], ["≠", "ne"], ["<>", "ne"], ["<=", "le"], ["≤", "le"], [">=", "ge"], ["≥", "ge"], ["==", "eq"], ["=", "eq"], ["<", "lt"], [">", "gt"],
        ["**", "pow"], ["^", "pow"], ["*", "mul"], ["×", "mul"], ["·", "mul"], ["/", "div"], ["÷", "div"], ["%", "mod"],
        ["+", "add"], ["-", "sub"], ["−", "sub"], ["¬", "not"], ["~", "not"], ["!", "not"], ["√", "sqrt"], ["²", "sq"], ["³", "cube"],
    ];
    const Q_PAL = { e: "and", and: "and", ou: "or", or: "or", xor: "xor", nao: "not", "não": "not", not: "not", mod: "mod", sqrt: "sqrt", raiz: "sqrt", abs: "abs" };
    const qTok = (s) => {
        const out = [];
        let i = 0;
        while (i < s.length) {
            const c = s[i];
            if (/\s/.test(c)) { i++; continue; }
            if ("([".includes(c)) { out.push({ t: "(" }); i++; continue; }
            if (")]".includes(c)) { out.push({ t: ")" }); i++; continue; }
            const nm = /^\d+(?:[.,]\d+)?/.exec(s.slice(i));
            if (nm) { out.push({ t: "num", v: Number(nm[0].replace(",", ".")) }); i += nm[0].length; continue; }
            const op = Q_OPS.find(([o]) => s.startsWith(o, i));
            if (op) { out.push({ t: op[1] }); i += op[0].length; continue; }
            const m = /^[A-Za-zÀ-ÿ]+/.exec(s.slice(i));
            if (m) {
                const w = m[0], low = w.toLowerCase();
                if (Q_PAL[low]) out.push({ t: Q_PAL[low] });
                else if (/^[a-z]$/.test(w)) out.push({ t: "var", n: w });
                else throw new Error(`“${w}”: as variáveis são letras minúsculas (x, y, z…)`);
                i += w.length;
                continue;
            }
            throw new Error(`símbolo não reconhecido: “${c}”`);
        }
        return out;
    };
    const REL = { eq: "=", ne: "≠", lt: "<", gt: ">", le: "≤", ge: "≥" };
    const REL_NEG = { eq: "ne", ne: "eq", lt: "ge", ge: "lt", gt: "le", le: "gt" };
    const qParse = (s) => {
        const t = qTok(s);
        if (!t.length) throw new Error("predicado vazio");
        let p = 0;
        const ver = () => t[p]?.t;
        const bic = () => { let a = imp(); while (ver() === "bic") { p++; a = { t: "bic", a, b: imp() }; } return a; };
        const imp = () => { const a = or(); if (ver() === "imp") { p++; return { t: "imp", a, b: imp() }; } return a; };
        const or = () => { let a = and(); while (ver() === "or" || ver() === "xor") { const k = t[p++].t; a = { t: k, a, b: and() }; } return a; };
        const and = () => { let a = not(); while (ver() === "and") { p++; a = { t: "and", a, b: not() }; } return a; };
        const not = () => { if (ver() === "not") { p++; return { t: "not", a: not() }; } return rel(); };
        const rel = () => {
            const termos = [soma()], ops = [];
            while (REL[ver()]) { ops.push(t[p++].t); termos.push(soma()); }
            return ops.length ? { t: "rel", termos, ops } : termos[0];
        };
        const soma = () => {
            let a = prod();
            while (ver() === "add" || ver() === "sub") { const k = t[p++].t; a = { t: k, a, b: prod() }; }
            return a;
        };
        const comeca = () => ["num", "var", "(", "sqrt", "abs"].includes(ver());
        const prod = () => {
            let a = un();
            for (;;) {
                if (["mul", "div", "mod"].includes(ver())) { const k = t[p++].t; a = { t: k, a, b: un() }; } else if (comeca()) a = { t: "mul", a, b: un() }; // 2x, 3(x+1)
                else return a;
            }
        };
        const un = () => {
            if (ver() === "sub") { p++; return { t: "neg", a: un() }; }
            if (ver() === "add") { p++; return un(); }
            return pot();
        };
        const pot = () => {
            const a = pos();
            if (ver() === "pow") { p++; return { t: "pow", a, b: un() }; }
            return a;
        };
        const pos = () => {
            let a = atomo();
            for (;;) {
                if (ver() === "sq") { p++; a = { t: "pow", a, b: { t: "num", v: 2 } }; } else if (ver() === "cube") { p++; a = { t: "pow", a, b: { t: "num", v: 3 } }; } else return a;
            }
        };
        const atomo = () => {
            const k = t[p];
            if (!k) throw new Error("predicado incompleto");
            if (k.t === "num") { p++; return { t: "num", v: k.v }; }
            if (k.t === "var") { p++; return { t: "var", n: k.n }; }
            if (k.t === "sqrt" || k.t === "abs") { p++; return { t: k.t, a: ver() === "(" ? atomo() : pos() }; }
            if (k.t === "(") {
                p++;
                const e = bic();
                if (ver() !== ")") throw new Error("falta fechar um parêntese");
                p++;
                return { t: "par", a: e };
            }
            throw new Error(k.t === ")" ? "parêntese fechado sem ter sido aberto" : "falta um número ou variável");
        };
        const e = bic();
        if (p < t.length) throw new Error(t[p].t === ")" ? "parêntese fechado sem ter sido aberto" : "falta um operador entre dois termos");
        return e;
    };
    const igual = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    const CMP = { eq: (a, b) => igual(a, b), ne: (a, b) => !igual(a, b), lt: (a, b) => a < b && !igual(a, b), gt: (a, b) => a > b && !igual(a, b), le: (a, b) => a < b || igual(a, b), ge: (a, b) => a > b || igual(a, b) };
    const qEval = (n, env) => {
        const numero = (x) => { const v = qEval(x, env); if (typeof v !== "number") throw new Error("conta com um valor lógico (V/F) no lugar de um número"); return v; };
        const logico = (x) => { const v = qEval(x, env); if (typeof v !== "boolean") throw new Error("conectivo lógico aplicado a um número: falta uma comparação (=, <, >…)"); return v; };
        switch (n.t) {
            case "num": return n.v;
            case "var": if (!(n.n in env)) throw new Error(`a variável ${n.n} não foi quantificada (escreva ∀${n.n} ou ∃${n.n})`); return env[n.n];
            case "par": return qEval(n.a, env);
            case "neg": return -numero(n.a);
            case "add": return numero(n.a) + numero(n.b);
            case "sub": return numero(n.a) - numero(n.b);
            case "mul": return numero(n.a) * numero(n.b);
            case "div": return numero(n.a) / numero(n.b);
            case "mod": { const a = numero(n.a), b = numero(n.b); return ((a % b) + b) % b; }
            case "pow": return numero(n.a) ** numero(n.b);
            case "sqrt": return Math.sqrt(numero(n.a));
            case "abs": return Math.abs(numero(n.a));
            case "rel": {
                const v = n.termos.map(numero);
                return n.ops.every((o, i) => CMP[o](v[i], v[i + 1]));
            }
            case "not": return !logico(n.a);
            default: return op2(n.t, logico(n.a), logico(n.b));
        }
    };
    const QP = { bic: 1, imp: 2, or: 3, xor: 3, and: 4, not: 5, rel: 6, add: 7, sub: 7, mul: 8, div: 8, mod: 8, neg: 9, pow: 10 };
    const QS = { add: " + ", sub: " − ", mul: "·", div: "/", mod: " mod ", pow: "^", and: " ∧ ", or: " ∨ ", xor: " ⊻ ", imp: " → ", bic: " ↔ " };
    const qStr = (n) => {
        const pr = (x) => QP[x.t] ?? 99;
        const w = (x, min) => (pr(x) < min ? `(${qStr(x)})` : qStr(x));
        switch (n.t) {
            case "num": return M.fmtTxt(n.v);
            case "var": return n.n;
            case "par": return pr(n.a) >= 99 ? qStr(n.a) : `(${qStr(n.a)})`;
            case "neg": return `−${w(n.a, 9)}`;
            case "sqrt": return `√${w(n.a, 99)}`;
            case "abs": return `|${qStr(n.a)}|`;
            case "not": return `¬${w(n.a, 99)}`;
            case "rel": return n.termos.map((x) => qStr(x)).reduce((s, x, i) => `${s} ${REL[n.ops[i - 1]]} ${x}`);
            case "pow": {
                const b = sem(n.b);
                const sup = b.t === "num" && b.v === 2 ? "²" : b.t === "num" && b.v === 3 ? "³" : null;
                return sup ? `${w(n.a, 11)}${sup}` : `${w(n.a, 11)}^${w(n.b, 10)}`;
            }
            default: {
                const p = QP[n.t];
                const dir = n.t === "sub" || n.t === "div" || n.t === "mod" ? p + 1 : p;
                const esq = n.t === "imp" ? p + 1 : p;
                return `${w(n.a, esq)}${QS[n.t]}${w(n.b, dir)}`;
            }
        }
    };
    const sem = (n) => (n.t === "par" ? sem(n.a) : n);
    const qNeg = (n0) => {
        const n = sem(n0);
        switch (n.t) {
            case "rel":
                if (n.ops.length === 1) return { t: "rel", termos: n.termos, ops: [REL_NEG[n.ops[0]]] };
                return n.ops.map((o, i) => ({ t: "rel", termos: [n.termos[i], n.termos[i + 1]], ops: [REL_NEG[o]] })).reduce((a, b) => ({ t: "or", a, b }));
            case "not": return sem(n.a);
            case "and": return { t: "or", a: qNeg(n.a), b: qNeg(n.b) };
            case "or": return { t: "and", a: qNeg(n.a), b: qNeg(n.b) };
            case "imp": return { t: "and", a: sem(n.a), b: qNeg(n.b) };
            case "bic": return { t: "xor", a: sem(n.a), b: sem(n.b) };
            case "xor": return { t: "bic", a: sem(n.a), b: sem(n.b) };
        }
        return { t: "not", a: n };
    };
    const qUniverso = (s) => {
        let txt = s.replace(/[{}]/g, "").trim();
        if (!txt) throw new Error("informe o universo (ex.: 1, 2, 3 ou -5..5)");
        const partes = txt.includes(";") ? txt.split(";") : txt.split(/[\s,]+/);
        const out = [];
        partes.map((x) => x.trim()).filter(Boolean).forEach((x) => {
            const r = /^(-?\d+)\s*\.\.\s*(-?\d+)$/.exec(x);
            if (r) {
                const a = Number(r[1]), b = Number(r[2]);
                if (Math.abs(b - a) > 2000) throw new Error("intervalo grande demais (até 2001 valores)");
                for (let k = Math.min(a, b); k <= Math.max(a, b); k++) out.push(k);
            } else {
                const v = Number(x.replace("−", "-").replace(",", "."));
                if (!Number.isFinite(v)) throw new Error(`“${x}” não é um número do universo`);
                out.push(v);
            }
        });
        return [...new Set(out)];
    };
    const qPrefixo = (s) => {
        const re = /(∀|∃!|∃\||∃|E!|A|E)\s*([a-z])/g;
        const lista = [];
        let m, resto = s;
        while ((m = re.exec(s))) lista.push({ q: m[1] === "∀" || m[1] === "A" ? "all" : m[1] === "∃" || m[1] === "E" ? "ex" : "one", v: m[2] });
        resto = s.replace(re, "").replace(/[,;∈\sUu]/g, "");
        if (resto) throw new Error("quantificadores: use ∀x, ∃x ou ∃!x (ou A x, E x, E! x), separados por espaço");
        const vs = lista.map((x) => x.v);
        if (new Set(vs).size !== vs.length) throw new Error("a mesma variável foi quantificada duas vezes");
        return lista;
    };
    const QSIMB = { all: "∀", ex: "∃", one: "∃!" };
    const QNOME = { all: "para todo", ex: "existe", one: "existe um único" };
    const renderQuant = () => {
        let U, Q, P;
        try { U = qUniverso($("lg-q-u").value); $("lg-q-u").classList.remove("bad"); } catch (err) { $("lg-q-u").classList.add("bad"); erro("lg-q-out", "Universo: " + err.message); return; }
        try { Q = qPrefixo($("lg-q-pre").value); $("lg-q-pre").classList.remove("bad"); } catch (err) { $("lg-q-pre").classList.add("bad"); erro("lg-q-out", err.message); return; }
        try { P = qParse($("lg-q-pred").value); $("lg-q-pred").classList.remove("bad"); } catch (err) { $("lg-q-pred").classList.add("bad"); erro("lg-q-out", "Predicado: " + err.message); return; }
        // Variáveis livres do predicado.
        const livres = new Set();
        const walk = (n) => { if (n.t === "var") livres.add(n.n); ["a", "b"].forEach((k) => n[k] && walk(n[k])); (n.termos || []).forEach(walk); };
        walk(P);
        const aberta = !Q.length;
        if (aberta) {
            if (livres.size !== 1) { erro("lg-q-out", livres.size ? "Sem quantificador, o predicado deve ter uma só variável (para achar o conjunto-verdade)." : "O predicado não tem variáveis."); return; }
            Q = [{ q: "set", v: [...livres][0] }];
        }
        const faltam = [...livres].filter((v) => !Q.some((q) => q.v === v));
        if (faltam.length) { erro("lg-q-out", `Variável ${faltam.join(", ")} sem quantificador: escreva ∀${faltam[0]} ou ∃${faltam[0]} no campo dos quantificadores.`); return; }
        if (U.length ** Q.length > 3e6) { erro("lg-q-out", "Combinações demais: diminua o universo ou o número de variáveis."); return; }
        const fmtU = (v) => M.fmtTxt(v);
        let erroAval = null;
        const sat = (i, env) => {
            if (i === Q.length) {
                try { return qEval(P, env) === true; } catch (err) { erroAval = err; throw err; }
            }
            const { q, v } = Q[i];
            if (q === "all") return U.every((u) => sat(i + 1, { ...env, [v]: u }));
            if (q === "ex") return U.some((u) => sat(i + 1, { ...env, [v]: u }));
            let c = 0;
            for (const u of U) { if (sat(i + 1, { ...env, [v]: u }) && ++c > 1) return false; }
            return c === 1;
        };
        const v0 = Q[0].v;
        let linhasQ;
        try {
            linhasQ = U.map((u) => ({ u, ok: sat(1, { [v0]: u }) }));
        } catch (err) { erro("lg-q-out", (erroAval || err).message); return; }
        const conj = linhasQ.filter((l) => l.ok).map((l) => l.u);
        const sentenca = `${Q.filter((q) => q.q !== "set").map((q) => `${QSIMB[q.q]}${q.v}`).join(" ")}${aberta ? "" : " ∈ U: "}${qStr(P)}`;
        const Utxt = U.length <= 15 ? `{${U.map(fmtU).join(", ")}}` : `{${U.slice(0, 6).map(fmtU).join(", ")}, …, ${fmtU(U[U.length - 1])}} (${U.length} valores)`;
        const conjTxt = `{${conj.slice(0, 30).map(fmtU).join(", ")}${conj.length > 30 ? ", …" : ""}}`;
        let html;
        if (aberta) {
            html = `<div class="res-banner warn"><strong>Sentença aberta: conjunto-verdade V = ${conj.length ? conjTxt : "∅"}</strong><span>Sem quantificador, ${M.esc(qStr(P))} não é V nem F; depende de ${v0}. Em U = ${Utxt}, ${conj.length} valor(es) a tornam verdadeira.</span></div>`;
        } else {
            const r = Q[0].q === "all" ? conj.length === U.length : Q[0].q === "ex" ? conj.length > 0 : conj.length === 1;
            let porque;
            if (Q[0].q === "all") porque = r ? `vale para todos os ${U.length} valores de ${v0} em U` : `contraexemplo: ${v0} = ${fmtU(linhasQ.find((l) => !l.ok).u)}`;
            else if (Q[0].q === "ex") porque = r ? `por exemplo ${v0} = ${fmtU(conj[0])}${conj.length > 1 ? ` (servem ${conj.length} valores)` : ""}` : `nenhum valor de ${v0} em U serve`;
            else porque = conj.length === 1 ? `só ${v0} = ${fmtU(conj[0])} serve` : conj.length ? `servem ${conj.length} valores (${conjTxt}), não um só` : "nenhum valor serve";
            // Negação: troca os quantificadores e nega o predicado.
            const temUnico = Q.some((q) => q.q === "one");
            const negTxt = temUnico ? `¬(${sentenca})` : `${Q.map((q) => `${q.q === "all" ? "∃" : "∀"}${q.v}`).join(" ")} ∈ U: ${qStr(qNeg(P))}`;
            html = `<div class="res-banner ${r ? "ok" : "bad"}"><strong>${M.esc(sentenca)} é ${r ? "verdadeira (V)" : "falsa (F)"}</strong><span>U = ${Utxt}: ${M.esc(porque)}.</span></div>
                <div class="res-cards">
                    ${card(`Conjunto-verdade de ${v0}${Q.length > 1 ? " (no resto da sentença)" : ""}`, M.esc(conj.length ? conjTxt : "∅"), `${conj.length} de ${U.length} valor(es)`)}
                    ${card("Negação", M.esc(negTxt), temUnico ? "∃! não tem troca simples: “nenhum ou mais de um”" : "troque ∀ por ∃ (e vice-versa) e negue o predicado")}
                    ${card("Leitura", M.esc(Q.map((q) => `${QNOME[q.q]} ${q.v}`).join(", ") + " em U"), "")}
                </div>`;
        }
        // Tabela: valores da 1ª variável e, se houver outra, a testemunha/contraexemplo.
        const Q1 = Q[1];
        const mostra = linhasQ.slice(0, 60);
        const cab = `<tr><th>${v0}</th>${Q1 ? `<th>${Q1.q === "all" ? `contraexemplo ${Q1.v}` : `${Q1.v} que serve`}</th>` : ""}<th>${Q.length > 1 ? M.esc(`${Q.slice(1).map((q) => `${QSIMB[q.q]}${q.v}`).join(" ")}: ${qStr(P)}`) : M.esc(qStr(P))}</th></tr>`;
        const corpo = mostra.map(({ u, ok }) => {
            let t = "";
            if (Q1) {
                const achou = U.find((w) => sat(2, { [v0]: u, [Q1.v]: w }) === (Q1.q !== "all"));
                t = `<td>${achou === undefined ? "—" : fmtU(achou)}</td>`;
            }
            return `<tr class="${ok ? "" : "lg-bad"}"><td>${fmtU(u)}</td>${t}${VF(ok).replace('class="', 'class="res ')}</tr>`;
        }).join("");
        html += `<div class="mat-wrap"><table class="prob-table lg-tab"><thead>${cab}</thead><tbody>${corpo}</tbody></table></div>${linhasQ.length > 60 ? `<p class="calc-note">Mostrando 60 de ${linhasQ.length} valores.</p>` : ""}`;
        $("lg-q-out").innerHTML = html;
    };

    const render = () => ({ tabela: renderTabela, valor: renderValor, equiv: renderEquiv, arg: renderArg, circ: renderCirc, quant: renderQuant })[aba]();

    // ----- Teclado de símbolos: insere no último campo usado -----
    let ultimo = $("lg-exp");
    $("page-logica").addEventListener("focusin", (e) => {
        if (e.target.matches("input[type=text], textarea")) ultimo = e.target;
    });
    $("page-logica").querySelectorAll("[data-ins]").forEach((btn) => btn.addEventListener("click", () => {
        const noQuant = !!btn.closest("#lg-quant");
        let campo = !ultimo.closest("[hidden]") ? ultimo : document.querySelector(`#lg-${aba} input[type=text], #lg-${aba} textarea`);
        if (noQuant && campo.id !== "lg-q-pre" && campo.id !== "lg-q-pred") campo = $("∀∃".includes(btn.dataset.ins.trim()[0]) ? "lg-q-pre" : "lg-q-pred");
        const s = btn.dataset.ins;
        const ini = campo.selectionStart ?? campo.value.length, fim = campo.selectionEnd ?? ini;
        campo.value = campo.value.slice(0, ini) + s + campo.value.slice(fim);
        campo.focus();
        campo.setSelectionRange(ini + s.length, ini + s.length);
        campo.dispatchEvent(new Event("input"));
    }));

    // Exemplos (vários do material de Matemática do curso de ADS).
    const EXEMPLOS = {
        "lg-ex-t1": { "lg-exp": "(p → q) ↔ (¬q → ¬p)" },
        "lg-ex-t2": { "lg-exp": "p ∧ ¬p" },
        "lg-ex-t3": { "lg-exp": "(p ∧ q) → r" },
        "lg-ex-t4": { "lg-exp": "(p ∧ ¬q) → (p ↔ ¬q)" },
        "lg-ex-t5": { "lg-exp": "(¬r → p) ↔ (p ∧ q)" },
        "lg-ex-v1": { "lg-v-exp": "(p ∧ q) ∨ ¬p", vals: { p: false, q: true } },
        "lg-ex-v2": { "lg-v-exp": "(¬p ∨ q) ∧ (p ∨ ¬q)", vals: { p: false, q: true } },
        "lg-ex-v3": { "lg-v-exp": "(p → q) ∧ (¬q ∨ r)", vals: { p: true, q: false, r: true } },
        "lg-ex-v4": { "lg-v-exp": "(p → (¬q ↔ p)) ∨ ¬(p → ¬q) ↔ q ∨ ¬p", vals: { p: false, q: true } },
        "lg-ex-v5": { "lg-v-exp": "¬((x ∧ y) ↔ (y ⊻ z)) → ((k ∨ x) ∧ (¬y → w))", vals: { x: true, y: false, z: false, w: true, k: true } },
        "lg-ex-e1": { "lg-e1": "¬(p ∧ q)", "lg-e2": "¬p ∨ ¬q" },
        "lg-ex-e2": { "lg-e1": "p → q", "lg-e2": "q → p" },
        "lg-ex-e3": { "lg-e1": "¬(p → q)", "lg-e2": "p ∧ ¬q" },
        "lg-ex-e4": { "lg-e1": "p ∧ q", "lg-e2": "p ∨ q" },
        "lg-ex-e5": { "lg-e1": "¬(p ∨ q) ∨ (¬p ∧ q)", "lg-e2": "¬p" },
        "lg-ex-a1": { "lg-prem": "p → q\np", "lg-conc": "q" },
        "lg-ex-a2": { "lg-prem": "p → q\nq → r", "lg-conc": "p → r" },
        "lg-ex-a3": { "lg-prem": "p → q\nq", "lg-conc": "p" },
        "lg-ex-a4": { "lg-prem": "(p ∨ q) → r\n¬p\nq", "lg-conc": "r" },
        "lg-ex-a5": { "lg-prem": "a → p\n¬a", "lg-conc": "¬p" },
        "lg-ex-c1": { "lg-c-exp": "p ∧ (¬p ∨ (q ∧ p))", "lg-c-fonte": "exp" },
        "lg-ex-c2": { "lg-c-exp": "((a ∧ b) ∨ (¬a ∧ b)) ∨ (¬a ∧ ¬b)", "lg-c-fonte": "exp" },
        "lg-ex-c3": { "lg-c-exp": "(¬(a ∧ b)) ∧ (¬(b ∨ c))", "lg-c-fonte": "exp" },
        "lg-ex-c4": { "lg-c-exp": "(a ∨ b) ∧ (a ∨ c)", "lg-c-fonte": "exp" },
        "lg-ex-c5": { "lg-c-fonte": "tab", "lg-c-n": "3", saida: "00110010" },
        "lg-ex-c6": { "lg-c-fonte": "tab", "lg-c-n": "3", saida: "01010111" },
        "lg-ex-q1": { "lg-q-u": "1, 2, 3", "lg-q-pre": "∀x ∃y", "lg-q-pred": "x² < y + 1" },
        "lg-ex-q2": { "lg-q-u": "1, 2, 3", "lg-q-pre": "∀x ∃y", "lg-q-pred": "x² + y² < 12" },
        "lg-ex-q3": { "lg-q-u": "1, 2, 3", "lg-q-pre": "∀z ∃x ∃y", "lg-q-pred": "x² + y² < z²" },
        "lg-ex-q4": { "lg-q-u": "0..6", "lg-q-pre": "∃!x", "lg-q-pred": "x² − 5x + 6 = 0" },
        "lg-ex-q5": { "lg-q-u": "-10..10", "lg-q-pre": "∃x", "lg-q-pred": "2x² − 5x + 2 = 0" },
        "lg-ex-q6": { "lg-q-u": "1, 3, 5, 7", "lg-q-pre": "∀x", "lg-q-pred": "x + 2 ≤ 7" },
        "lg-ex-q7": { "lg-q-u": "-10..10", "lg-q-pre": "", "lg-q-pred": "x² − 2x + 1 = 0" },
    };
    document.querySelectorAll("#page-logica [data-lg-ex]").forEach((btn) => btn.addEventListener("click", () => {
        const ex = EXEMPLOS[btn.dataset.lgEx];
        if (ex.vals) { vals = { ...vals, ...ex.vals }; M.store.set("lg:vals", vals); }
        if (ex.saida) { saida = ex.saida; M.store.set("lg:saida", saida); }
        Object.entries(ex).forEach(([id, v]) => {
            if (id === "vals" || id === "saida") return;
            $(id).value = v;
            $(id).dispatchEvent(new Event($(id).tagName === "SELECT" ? "change" : "input"));
        });
        render();
    }));

    $("lg-bin").checked = bin;
    $("lg-bin").addEventListener("change", () => { bin = $("lg-bin").checked; M.store.set("lg:bin", bin); render(); });

    const ids = ["lg-exp", "lg-v-exp", "lg-e1", "lg-e2", "lg-prem", "lg-conc", "lg-c-exp", "lg-c-fonte", "lg-c-n", "lg-q-u", "lg-q-pre", "lg-q-pred"];
    M.persist(ids);
    ["lg-exp", "lg-v-exp", "lg-e1", "lg-e2", "lg-prem", "lg-conc", "lg-c-exp", "lg-q-u", "lg-q-pre", "lg-q-pred"].forEach((id) => $(id).addEventListener("input", render));
    mostrarAba(aba);
})();
