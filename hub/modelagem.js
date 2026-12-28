// Tutorial de Modelagem e Normalização: analisador de dependências funcionais.
// Os conjuntos de atributos são máscaras de bits.
(() => {
    const MAX = 12;
    class ErroDF extends Error {}
    const bits = (m) => { const r = []; for (let k = 0; m >> k; k++) if ((m >> k) & 1) r.push(k); return r; };
    const conta = (m) => bits(m).length;
    const contem = (a, b) => (a & b) === b;

    /** Lê "A, B, C" (ou "ABC") e uma dependência por linha: "A, B -> C". */
    const ler = (textoAtributos, textoDfs) => {
        const limpa = (s) => s.trim().replace(/^[({]+|[)}]+$/g, "").trim().replace(/\s+/g, " ");
        let nomes = limpa(textoAtributos).split(/[,;\n]+/).map(limpa).filter(Boolean);
        if (nomes.length === 1 && /^[A-Z]{2,}$/.test(nomes[0])) nomes = [...nomes[0]];
        const chave = (s) => s.toLowerCase();
        const pos = new Map();
        nomes.forEach((n) => { if (pos.has(chave(n))) throw new ErroDF(`O atributo “${n}” está repetido.`); pos.set(chave(n), pos.size); });
        if (nomes.length < 2) throw new ErroDF("Escreva pelo menos dois atributos, separados por vírgula.");
        if (nomes.length > MAX) throw new ErroDF(`Use no máximo ${MAX} atributos.`);
        const conjunto = (s) => limpa(s).split(",").map(limpa).filter(Boolean).reduce((m, n) => {
            if (pos.has(chave(n))) return m | (1 << pos.get(chave(n)));
            if (/^[A-Za-z]{2,}$/.test(n) && [...n].every((c) => pos.has(chave(c)))) return [...n].reduce((x, c) => x | (1 << pos.get(chave(c))), m);
            throw new ErroDF(`“${n}” não está na lista de atributos.`);
        }, 0);
        const dfs = textoDfs.split(/[\n;]+/).map((l) => l.trim()).filter(Boolean).map((l) => {
            const p = l.split(/->|→|=>/);
            if (p.length !== 2) throw new ErroDF(`Escreva cada dependência como A, B -> C. Problema em: “${l}”.`);
            const x = conjunto(p[0]), y = conjunto(p[1]);
            if (!x || !y) throw new ErroDF(`Falta um lado da dependência “${l}”.`);
            return [x, y];
        });
        return { nomes, dfs, conjunto };
    };
    const fecho = (x, dfs) => { let r = x; for (let mudou = true; mudou;) { mudou = false; for (const [a, b] of dfs) if (contem(r, a) && !contem(r, b)) { r |= b; mudou = true; } } return r; };
    /** Chaves candidatas de R: os menores conjuntos cujo fecho cobre R. */
    const chaves = (R, dfs) => {
        const subs = [];
        for (let s = R; s; s = (s - 1) & R) subs.push(s);
        subs.sort((a, b) => conta(a) - conta(b) || a - b);
        const r = [];
        subs.forEach((s) => { if (!r.some((k) => contem(s, k)) && contem(fecho(s, dfs), R)) r.push(s); });
        return r;
    };
    /** Cobertura mínima: um atributo à direita, sem sobras à esquerda e sem dependências redundantes. */
    const cobertura = (dfs) => {
        let f = dfs.flatMap(([x, y]) => bits(y & ~x).map((k) => [x, 1 << k]));
        f = f.map(([x, y]) => { let m = x; bits(x).forEach((k) => { const menor = m & ~(1 << k); if (menor && contem(fecho(menor, f), y)) m = menor; }); return [m, y]; });
        f = f.filter(([x, y], i) => f.findIndex(([a, b]) => a === x && b === y) === i);
        for (let i = f.length - 1; i >= 0; i--) { const sem = f.filter((_, j) => j !== i); if (contem(fecho(f[i][0], sem), f[i][1])) f = sem; }
        return f;
    };
    const sintese = (R, dfs, ks) => {
        const grupos = new Map();
        cobertura(dfs).forEach(([x, y]) => grupos.set(x, (grupos.get(x) || x) | y));
        let rel = [...grupos.values()];
        // Quem não está em nenhuma dependência só pode ficar junto da chave.
        if (!rel.some((r) => ks.some((k) => contem(r, k)))) rel.push(ks[0]);
        rel = rel.filter((r, i) => !rel.some((s, j) => j !== i && contem(s, r) && (s !== r || j < i)));
        return rel;
    };
    const fnbc = (R, dfs) => {
        const subs = [];
        for (let s = (R - 1) & R; s; s = (s - 1) & R) subs.push(s);
        subs.sort((a, b) => conta(a) - conta(b) || a - b);
        for (const x of subs) {
            const f = fecho(x, dfs) & R;
            if (f !== x && f !== R) return [...fnbc(f, dfs), ...fnbc(x | (R & ~f), dfs)];
        }
        return [R];
    };
    const preservadas = (dfs, rel) => dfs.filter(([x, y]) => {
        let z = x;
        for (let antes = -1; antes !== z;) { antes = z; rel.forEach((r) => (z |= fecho(z & r, dfs) & r)); }
        return !contem(z, y);
    });

    const analisar = (atributos, texto, pedido = "") => {
        try {
            const { nomes, dfs, conjunto } = ler(atributos, texto);
            const R = (1 << nomes.length) - 1;
            const ks = chaves(R, dfs), primos = ks.reduce((a, k) => a | k, 0);
            const triviais = dfs.filter(([x, y]) => !contem(x, y)).map(([x, y]) => [x, y & ~x]);
            // 2FN: parte de uma chave determina atributo não primo (menor parte primeiro)
            const parciais = [];
            ks.forEach((k) => {
                const partes = [];
                for (let s = (k - 1) & k; s; s = (s - 1) & k) partes.push(s);
                partes.sort((a, b) => conta(a) - conta(b));
                partes.forEach((s) => {
                    const novo = fecho(s, dfs) & ~s & ~primos & ~parciais.filter(([a]) => contem(s, a)).reduce((m, [, y]) => m | y, 0);
                    if (novo && !parciais.some(([a]) => a === s)) parciais.push([s, novo]);
                });
            });
            const naoSuper = triviais.filter(([x]) => !contem(fecho(x, dfs), R));
            const v3 = naoSuper.map(([x, y]) => [x, y & ~primos]).filter(([, y]) => y);
            const forma = parciais.length ? "1FN" : v3.length ? "2FN" : naoSuper.length ? "3FN" : "FNBC";
            const alvo3 = forma === "3FN" || forma === "FNBC" ? [R] : sintese(R, dfs, ks);
            const alvoB = fnbc(R, dfs);
            const comChave = (rel) => rel.map((r) => ({ r, k: chaves(r, dfs)[0] }));
            const x = pedido.trim() ? conjunto(pedido) : 0;
            return { nomes, dfs, R, chaves: ks, primos, parciais, v3, vb: naoSuper, forma, cobertura: cobertura(dfs), rel3: comChave(alvo3), relB: comChave(alvoB), perdidas: preservadas(dfs, alvoB), fecho: x ? { x, f: fecho(x, dfs) } : null };
        } catch (e) {
            if (e instanceof ErroDF) return { erro: e.message };
            throw e;
        }
    };
    globalThis.MATHACS_DF = { analisar, bits };
    if (typeof document === "undefined") return;

    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS, UI = globalThis.MATHACS_SQL.ui;

    const mostrar = (a) => {
        if (a.erro) return `<p class="calc-err">${M.esc(a.erro)}</p>`;
        const nome = (m) => bits(m).map((k) => M.esc(a.nomes[k])).join(", ");
        const df = ([x, y]) => `${nome(x)} → ${nome(y)}`;
        const lista = (v) => `<ul>${v.map((x) => `<li>${x}</li>`).join("")}</ul>`;
        const rel = (v) => lista(v.map(({ r, k }, i) => `R${i + 1}(${bits(r).map((b) => ((k >> b) & 1 ? `<u>${M.esc(a.nomes[b])}</u>` : M.esc(a.nomes[b]))).join(", ")})`));
        const motivo = { "1FN": "um atributo não primo depende só de parte de uma chave candidata", "2FN": "um atributo não primo depende de algo que não é superchave (dependência transitiva)", "3FN": "há um determinante que não é superchave, embora determine só atributos primos", FNBC: "todo determinante é superchave" }[a.forma];
        return `${a.fecho ? `<p>Fecho: {${nome(a.fecho.x)}}⁺ = {${nome(a.fecho.f)}}${a.fecho.f === a.R ? ", ou seja, é uma <strong>superchave</strong>" : ""}.</p>` : ""}
            <p>Chaves candidatas: ${a.chaves.map((k) => `<strong>{${nome(k)}}</strong>`).join(", ")}. Atributos não primos: ${nome(a.R & ~a.primos) || "nenhum"}.</p>
            <p class="${a.forma === "FNBC" ? "sql-certo" : "sql-errado"}">A relação está na <strong>${a.forma}</strong>: ${motivo}.</p>
            ${a.parciais.length ? `<h4>Dependências parciais (violam a 2FN)</h4>${lista(a.parciais.map(df))}` : ""}
            ${!a.parciais.length && a.v3.length ? `<h4>Dependências transitivas (violam a 3FN)</h4>${lista(a.v3.map(df))}` : ""}
            ${a.forma === "3FN" ? `<h4>Violam a FNBC</h4>${lista(a.vb.map(df))}` : ""}
            ${a.forma === "FNBC" ? "" : `<h4>Decomposição em 3FN</h4>${rel(a.rel3)}<p class="calc-note">${a.rel3.length > 1 ? "Sem perda de informação e com todas as dependências preservadas." : "A relação já atende à 3FN."}</p>
            <h4>Decomposição em FNBC</h4>${rel(a.relB)}<p class="calc-note">Sem perda de informação. ${a.perdidas.length ? `<strong>Dependência que deixa de ser garantida pelas chaves:</strong> ${a.perdidas.map(df).join("; ")}.` : "Todas as dependências foram preservadas."}</p>`}
            <details><summary>Cobertura mínima das dependências</summary>${a.cobertura.length ? lista(a.cobertura.map(df)) : "<p>Não há dependências.</p>"}</details>`;
    };
    M.aoCarregar("tutorial-modelagem", () => {
        const campos = ["df-atributos", "df-deps", "df-fecho"];
        M.persist(campos);
        const executar = () => ($("df-out").innerHTML = mostrar(analisar(...campos.map((c) => $(c).value))));
        $("df-rodar").addEventListener("click", executar);
        [
            ["Remessa", "Cod_prod, Cod_forn, Quant, Cidade, Status_F", "Cod_prod, Cod_forn -> Quant\nCod_forn -> Cidade, Status_F"],
            ["Empregado", "Mat, Nome, Endereco, Funcao, Salario_base, Depto", "Mat -> Nome, Endereco, Funcao, Depto\nFuncao -> Salario_base"],
            ["Livro", "ISBN, Titulo, Autor_ID, Nome_Autor, Nacionalidade, Editora_ID, Pais", "ISBN -> Titulo, Autor_ID, Editora_ID\nAutor_ID -> Nome_Autor, Nacionalidade\nEditora_ID -> Pais"],
            ["Turma", "Estudante, Assunto, Professor", "Estudante, Assunto -> Professor\nProfessor -> Assunto"],
            ["R(A, B, C, D, E)", "A, B, C, D, E", "AB -> C\nC -> D\nD -> B\nA -> E"],
        ].forEach(([nome, at, d]) => $("df-exemplos").append(UI.botao(nome, "btn-ghost", () => {
            [at, d, ""].forEach((v, i) => { $(campos[i]).value = v; M.store.set(`campo:${campos[i]}`, v); });
            executar();
        })));
    });
})();
