// Tutorial de Álgebra Relacional: avaliador de expressões (σ π ρ γ ∪ ∩ − × ⨝ ⟕ ÷) com o passo a passo.
// Trabalha com conjuntos: nunca há linhas repetidas. Sem eval.
(() => {
    class ErroAlgebra extends Error {}
    const falha = (m) => { throw new ErroAlgebra(m); };
    const igual = (a, b) => a.toLowerCase() === b.toLowerCase();

    const RELACOES = {
        Clientes: { cols: ["ClienteID", "Nome", "Cidade"], linhas: [[1, "João", "Salvador"], [2, "Maria", "Aracaju"], [3, "José", "Salvador"], [4, "Ana", "Recife"], [5, "Carla", "São Paulo"]] },
        Pedidos: { cols: ["PedidoID", "ClienteID", "ProdutoID", "FuncionarioID", "DataPedido", "Valor"], linhas: [[101, 1, 201, 301, "2025-03-01", 3000], [102, 2, 202, 302, "2025-03-02", 1500], [103, 3, 203, 301, "2025-03-03", 1200], [104, 4, 204, 303, "2025-03-04", 2000]] },
        Produtos: { cols: ["ProdutoID", "Produto", "Categoria"], linhas: [[201, "Laptop", "Eletrônicos"], [202, "Smartphone", "Eletrônicos"], [203, "Tablet", "Eletrônicos"], [204, "Smartwatch", "Acessórios"], [205, "Fone", "Acessórios"]] },
        Funcionarios: { cols: ["FuncionarioID", "Nome", "Cargo"], linhas: [[301, "Carlos", "Vendedor"], [302, "João", "Vendedor"], [303, "Ana", "Gerente"]] },
        Pagamentos: { cols: ["PagamentoID", "PedidoID", "DataPagamento", "ValorPago"], linhas: [[501, 101, "2025-03-01", 3000], [502, 102, "2025-03-02", 1500], [503, 103, "2025-03-03", 1200]] },
        Habilidades: { cols: ["Pessoa", "Curso"], linhas: [["Bia", "SQL"], ["Bia", "Java"], ["Bia", "Redes"], ["Caio", "SQL"], ["Davi", "Java"], ["Davi", "SQL"]] },
        Exigidos: { cols: ["Curso"], linhas: [["SQL"], ["Java"]] },
    };

    // ---------- Léxico ----------
    const NOMES = { sel: "σ", sigma: "σ", proj: "π", pi: "π", ren: "ρ", rho: "ρ", grupo: "γ", gama: "γ", uniao: "∪", união: "∪", inter: "∩", menos: "−", vezes: "×", junta: "⨝", juntaesq: "⟕", div: "÷" };
    const RE = /(\s+)|('(?:[^']|'')*')|(\d+(?:\.\d+)?)|((?![σπργ])[\p{L}_][\p{L}\p{N}_]*)|(->|→|<>|!=|<=|>=|≠|≤|≥|[σπργ∪∩−\-×*⨝⋈⟕÷()[\],;.=<>∧∨¬])/uy;
    const TROCA = { "->": "→", "!=": "<>", "≠": "<>", "≤": "<=", "≥": ">=", "-": "−", "*": "×", "⋈": "⨝" };
    const tokens = (texto) => {
        const l = [];
        RE.lastIndex = 0;
        while (RE.lastIndex < texto.length) {
            const ini = RE.lastIndex, m = RE.exec(texto);
            if (!m) falha(/['‘’“”"]/.test(texto[ini]) ? "Escreva os textos entre aspas simples retas: 'Salvador'." : `Caractere inesperado: ${texto[ini]}`);
            if (m[1]) continue;
            const fim = RE.lastIndex;
            if (m[2]) l.push({ t: "txt", v: m[2].slice(1, -1).replace(/''/g, "'"), ini, fim });
            else if (m[3]) l.push({ t: "num", v: Number(m[3]), ini, fim });
            else if (m[4]) {
                const op = NOMES[m[4].toLowerCase()];
                l.push(op ? { t: "op", v: op, ini, fim } : { t: "id", v: m[4], ini, fim });
            } else l.push({ t: "op", v: TROCA[m[5]] || m[5], ini, fim });
        }
        return l;
    };

    // ---------- Sintático ----------
    // Precedência: ∪ e − (menor), ∩, depois × ⨝ ⟕ ÷ (maior); da esquerda para a direita.
    const analisar = (texto) => {
        const tk = tokens(texto);
        let i = 0;
        const op = (...o) => tk[i]?.t === "op" && o.includes(tk[i].v);
        const kw = (p) => tk[i]?.t === "id" && igual(tk[i].v, p);
        const perto = () => (tk[i] ? `perto de “${texto.slice(tk[i].ini, tk[i].fim)}”` : "no fim da expressão");
        const exige = (o) => (op(o) ? i++ : falha(`Esperava “${o}” ${perto()}.`));
        const id = (oque) => (tk[i]?.t === "id" ? tk[i++].v : falha(`Esperava ${oque} ${perto()}.`));
        const coluna = () => {
            const a = id("um atributo");
            if (!op(".")) return { t: null, n: a };
            i++;
            return { t: a, n: id("um atributo") };
        };
        const lista = (f) => { const r = [f()]; while (op(",")) { i++; r.push(f()); } return r; };
        const binaria = (f, ops) => () => {
            let a = f();
            while (op(...ops)) {
                const o = tk[i++].v;
                let cond = null;
                if ((o === "⨝" || o === "⟕") && op("[")) { i++; cond = condicao(); exige("]"); }
                a = { o, cond, a, b: f() };
            }
            return a;
        };
        // Condições: ou, e, não, comparações e IS [NOT] NULL
        const condicao = () => { let a = eCond(); while (kw("or") || kw("ou") || op("∨")) { i++; a = { c: "ou", a, b: eCond() }; } return a; };
        const eCond = () => { let a = naoCond(); while (kw("and") || kw("e") || op("∧")) { i++; a = { c: "e", a, b: naoCond() }; } return a; };
        const naoCond = () => {
            if (kw("not") || kw("não") || op("¬")) { i++; return { c: "nao", a: naoCond() }; }
            if (op("(")) { i++; const a = condicao(); exige(")"); return a; }
            const a = operando();
            if (kw("is")) {
                i++;
                const nao = kw("not") && !!++i;
                if (!kw("null")) falha(`Esperava NULL ${perto()}.`);
                i++;
                return { c: "nulo", a, nao };
            }
            if (!op("=", "<>", "<", ">", "<=", ">=")) falha(`Esperava uma comparação ${perto()}.`);
            return { c: "cmp", o: tk[i++].v, a, b: operando() };
        };
        const operando = () => {
            if (op("−") && tk[i + 1]?.t === "num") { i += 2; return { v: -tk[i - 1].v }; }
            const x = tk[i];
            if (x?.t === "num" || x?.t === "txt") { i++; return { v: x.v }; }
            return { col: coluna() };
        };
        const FUN = ["count", "sum", "avg", "min", "max"];
        const agregacao = () => {
            const f = id("COUNT, SUM, AVG, MIN ou MAX").toLowerCase();
            if (!FUN.includes(f)) falha(`Função de agregação desconhecida: ${f}.`);
            exige("(");
            let col = null;
            if (op("×")) { if (f !== "count") falha(`${f.toUpperCase()} precisa de um atributo.`); i++; } else col = coluna();
            exige(")");
            let nome = `${f.toUpperCase()}(${col ? col.n : "*"})`;
            if (op("→")) { i++; nome = id("o nome do resultado"); }
            return { f, col, nome };
        };
        const parametro = {
            "σ": condicao,
            "π": () => lista(coluna),
            "ρ": () => lista(() => { const c = coluna(); if (op("→")) { i++; return { de: c, para: id("o novo nome") }; } return { rel: c.t ? falha("O nome da relação não pode ter ponto.") : c.n }; }),
            "γ": () => {
                const por = kw("count") || kw("sum") || kw("avg") || kw("min") || kw("max") ? [] : lista(coluna);
                if (por.length) exige(";");
                return { por, aggs: lista(agregacao) };
            },
        };
        const unaria = () => {
            if (op("σ", "π", "ρ", "γ")) {
                const o = tk[i++].v;
                const fecha = op("[") ? "]" : op("(") ? ")" : null;
                if (fecha) i++;
                const p = parametro[o]();
                if (fecha) exige(fecha);
                if (!op("(")) falha(`Ponha a relação entre parênteses: ${o}[…](Relação). O problema está ${perto()}.`);
                i++;
                const a = expressao();
                exige(")");
                return { o, p, a };
            }
            if (op("(")) { i++; const a = expressao(); exige(")"); return a; }
            return { rel: id("uma relação") };
        };
        const produto = binaria(unaria, ["×", "⨝", "⟕", "÷"]);
        const intersecao = binaria(produto, ["∩"]);
        const expressao = binaria(intersecao, ["∪", "−"]);
        if (!tk.length) falha("Escreva uma expressão.");
        const e = expressao();
        if (i < tk.length) falha(`Não entendi a expressão ${perto()}.`);
        return e;
    };

    // ---------- Texto de volta ----------
    const nomeCol = (c) => (c.t ? `${c.t}.${c.n}` : c.n);
    const txtVal = (x) => (x.col ? nomeCol(x.col) : typeof x.v === "string" ? `'${x.v}'` : String(x.v));
    const txtCond = (c) => (c.c === "cmp" ? `${txtVal(c.a)} ${{ "<>": "≠", "<=": "≤", ">=": "≥" }[c.o] || c.o} ${txtVal(c.b)}`
        : c.c === "nulo" ? `${txtVal(c.a)} IS ${c.nao ? "NOT " : ""}NULL` : c.c === "nao" ? `¬(${txtCond(c.a)})`
            : `${c.c === "e" && c.a.c === "ou" ? `(${txtCond(c.a)})` : txtCond(c.a)} ${c.c === "e" ? "∧" : "∨"} ${c.c === "e" && c.b.c === "ou" ? `(${txtCond(c.b)})` : txtCond(c.b)}`);
    const rotulo = (e) => {
        if (e.rel) return e.rel;
        if (e.o === "σ") return `σ ${txtCond(e.p)}`;
        if (e.o === "π") return `π ${e.p.map(nomeCol).join(", ")}`;
        if (e.o === "ρ") return `ρ ${e.p.map((x) => (x.rel ? x.rel : `${nomeCol(x.de)}→${x.para}`)).join(", ")}`;
        if (e.o === "γ") return `γ ${e.p.por.length ? `${e.p.por.map(nomeCol).join(", ")}; ` : ""}${e.p.aggs.map((g) => g.nome).join(", ")}`;
        return e.cond ? `${e.o} ${txtCond(e.cond)}` : e.o;
    };

    // ---------- Avaliação ----------
    // Relação = { cols: [{ t: relação de origem, n: nome }], linhas }
    const achar = (cols, c) => {
        const k = cols.map((x, j) => (igual(x.n, c.n) && (!c.t || (x.t && igual(x.t, c.t))) ? j : -1)).filter((j) => j >= 0);
        if (k.length > 1) falha(`“${nomeCol(c)}” é ambíguo: existe em ${k.map((j) => `${cols[j].t}.${cols[j].n}`).join(" e ")}. Escreva com o nome da relação ou renomeie com ρ.`);
        return k.length ? k[0] : falha(`Não existe o atributo “${nomeCol(c)}”. Disponíveis: ${cols.map((x) => x.n).join(", ")}.`);
    };
    const unicas = (linhas) => { const v = new Set(); return linhas.filter((l) => { const c = JSON.stringify(l); return !v.has(c) && v.add(c); }); };
    const comparar = (a, b) => {
        if (typeof a !== typeof b) falha(`Tipos diferentes na comparação: ${a} e ${b}.`);
        return typeof a === "number" ? a - b : a === b ? 0 : a.localeCompare(b, "pt-BR") || (a < b ? -1 : 1);
    };
    const TESTE = { "=": (c) => c === 0, "<>": (c) => c !== 0, "<": (c) => c < 0, ">": (c) => c > 0, "<=": (c) => c <= 0, ">=": (c) => c >= 0 };
    // Prepara a condição (confere os nomes uma vez só) e devolve linha → true, false ou null.
    const compilar = (c, cols) => {
        const v = (x) => { if (!x.col) return () => x.v; const k = achar(cols, x.col); return (l) => l[k]; };
        if (c.c === "cmp") { const a = v(c.a), b = v(c.b); return (l) => { const x = a(l), y = b(l); return x === null || y === null ? null : TESTE[c.o](comparar(x, y)); }; }
        if (c.c === "nulo") { const a = v(c.a); return (l) => (a(l) === null) !== c.nao; }
        const a = compilar(c.a, cols);
        if (c.c === "nao") return (l) => { const x = a(l); return x === null ? null : !x; };
        const b = compilar(c.b, cols), curto = c.c === "ou";
        return (l) => { const x = a(l), y = b(l); return x === curto || y === curto ? curto : x === null || y === null ? null : !curto; };
    };
    const compativeis = (a, b, o) => {
        if (a.cols.length !== b.cols.length) falha(`${o} exige relações compatíveis: a primeira tem ${a.cols.length} atributo(s) (${a.cols.map((c) => c.n).join(", ")}) e a segunda, ${b.cols.length} (${b.cols.map((c) => c.n).join(", ")}). Use π para igualar.`);
        a.cols.forEach((c, k) => {
            const tipo = (r) => typeof (r.linhas.find((l) => l[k] !== null) || [])[k];
            const x = tipo(a), y = tipo(b);
            if (x !== y && x !== "undefined" && y !== "undefined") falha(`${o} exige o mesmo domínio em cada posição: ${c.n} e ${b.cols[k].n} têm tipos diferentes.`);
        });
    };

    const avaliar = (e, passos = []) => {
        const fim = (cols, linhas, nota = "") => {
            const r = { cols, linhas: unicas(linhas), rotulo: rotulo(e), nota };
            if (!e.rel) passos.push(r);
            return r;
        };
        if (e.rel) {
            const nome = Object.keys(RELACOES).find((n) => igual(n, e.rel) || (n === "Funcionarios" && igual(e.rel, "Funcionários")));
            if (!nome) falha(`Relação desconhecida: “${e.rel}”. Disponíveis: ${Object.keys(RELACOES).join(", ")}.`);
            return fim(RELACOES[nome].cols.map((n) => ({ t: nome, n })), RELACOES[nome].linhas);
        }
        const a = avaliar(e.a, passos);
        if (e.o === "σ") { const f = compilar(e.p, a.cols); return fim(a.cols, a.linhas.filter((l) => f(l) === true)); }
        if (e.o === "π") {
            const ks = e.p.map((c) => achar(a.cols, c));
            const r = fim(ks.map((k) => a.cols[k]), a.linhas.map((l) => ks.map((k) => l[k])));
            const some = a.linhas.length - r.linhas.length;
            if (some) r.nota = `${some} ${some === 1 ? "linha repetida eliminada" : "linhas repetidas eliminadas"}`;
            return r;
        }
        if (e.o === "ρ") {
            let cols = a.cols.map((c) => ({ ...c }));
            e.p.forEach((x) => { if (x.rel) cols = cols.map((c) => ({ ...c, t: x.rel })); else cols[achar(cols, x.de)].n = x.para; });
            return fim(cols, a.linhas);
        }
        if (e.o === "γ") {
            const ks = e.p.por.map((c) => achar(a.cols, c));
            const ag = e.p.aggs.map((g) => ({ ...g, k: g.col ? achar(a.cols, g.col) : -1 }));
            const grupos = new Map();
            if (!ks.length) grupos.set("", []);
            a.linhas.forEach((l) => { const c = ks.length ? JSON.stringify(ks.map((k) => l[k])) : ""; if (!grupos.has(c)) grupos.set(c, []); grupos.get(c).push(l); });
            const linhas = [...grupos.values()].map((g) => [...ks.map((k) => g[0][k]), ...ag.map(({ f, k }) => {
                if (k < 0) return g.length;
                const vs = g.map((l) => l[k]).filter((v) => v !== null);
                if (f === "count") return vs.length;
                if (!vs.length) return null;
                if (f === "min" || f === "max") return vs.reduce((m, v) => ((f === "min" ? comparar(v, m) < 0 : comparar(v, m) > 0) ? v : m));
                if (typeof vs[0] !== "number") falha(`${f.toUpperCase()} exige um atributo numérico.`);
                const s = vs.reduce((x, v) => x + v, 0);
                return Number((f === "sum" ? s : s / vs.length).toPrecision(14));
            })]);
            return fim([...ks.map((k) => a.cols[k]), ...ag.map((g) => ({ t: null, n: g.nome }))], linhas);
        }
        const b = avaliar(e.b, passos);
        if ("∪∩−".includes(e.o)) {
            compativeis(a, b, e.o);
            const emB = new Set(b.linhas.map((l) => JSON.stringify(l)));
            const linhas = e.o === "∪" ? [...a.linhas, ...b.linhas] : a.linhas.filter((l) => emB.has(JSON.stringify(l)) === (e.o === "∩"));
            return fim(a.cols, linhas);
        }
        if (e.o === "÷") {
            const kb = b.cols.map((c) => achar(a.cols, { t: null, n: c.n }));
            const ks = a.cols.map((_, k) => k).filter((k) => !kb.includes(k));
            if (!ks.length) falha("Na divisão R ÷ S, R precisa ter algum atributo que não esteja em S.");
            const tem = new Set(a.linhas.map((l) => JSON.stringify([ks.map((k) => l[k]), kb.map((k) => l[k])])));
            return fim(ks.map((k) => a.cols[k]), a.linhas.map((l) => ks.map((k) => l[k])).filter((q) => b.linhas.every((s) => tem.has(JSON.stringify([q, s])))));
        }
        // × ⨝ ⟕
        const todas = [...a.cols, ...b.cols];
        let combina = () => true, tiraB = [], nota = "";
        if (e.cond) { const f = compilar(e.cond, todas); combina = (l) => f(l) === true; }
        else if (e.o !== "×") {
            const comuns = b.cols.map((c, k) => ({ k, j: a.cols.findIndex((x) => igual(x.n, c.n)), n: c.n })).filter((x) => x.j >= 0);
            comuns.forEach((x) => achar(a.cols, { t: null, n: x.n }));
            combina = (l) => comuns.every(({ j, k }) => l[j] !== null && l[j] === l[a.cols.length + k]);
            tiraB = comuns.map((x) => x.k);
            nota = comuns.length ? `juntou por ${comuns.map((x) => x.n).join(" e ")}` : "sem atributo em comum: virou produto cartesiano";
        }
        const juntar = (la, lb) => [...la, ...lb.filter((_, k) => !tiraB.includes(k))];
        const linhas = a.linhas.flatMap((la) => {
            const r = b.linhas.filter((lb) => combina([...la, ...lb])).map((lb) => juntar(la, lb));
            return r.length || e.o !== "⟕" ? r : [juntar(la, b.cols.map(() => null))];
        });
        return fim(juntar(a.cols, b.cols), linhas, nota);
    };

    /** Avalia o texto. Devolve { cols, linhas, passos, arvore } ou { erro }. */
    const rodar = (texto) => {
        try {
            const arvore = analisar(texto), passos = [];
            const r = avaliar(arvore, passos);
            return { ...r, passos, arvore };
        } catch (e) {
            if (e instanceof ErroAlgebra) return { erro: e.message };
            throw e;
        }
    };
    const titulos = (cols) => cols.map((c) => (cols.filter((x) => igual(x.n, c.n)).length > 1 && c.t ? `${c.t}.${c.n}` : c.n));

    const DESAFIOS = [
        ["Uma operação", "Os clientes de Salvador (todos os atributos).", "σ[Cidade = 'Salvador'](Clientes)"],
        ["Uma operação", "As cidades dos clientes, sem repetição.", "π[Cidade](Clientes)"],
        ["Uma operação", "Os pedidos com valor de 1500 a 2500, incluindo os limites.", "σ[Valor >= 1500 ∧ Valor <= 2500](Pedidos)"],
        ["Combinando", "O nome e a cidade dos clientes que não são de Salvador.", "π[Nome, Cidade](σ[Cidade ≠ 'Salvador'](Clientes))"],
        ["Combinando", "O nome do cliente e o valor de cada pedido.", "π[Nome, Valor](Clientes ⨝ Pedidos)"],
        ["Combinando", "O nome dos clientes que fizeram pedidos acima de 1800.", "π[Nome](Clientes ⨝ σ[Valor > 1800](Pedidos))"],
        ["Combinando", "O número do pedido e o nome do funcionário que o atendeu.", "π[PedidoID, Nome](Pedidos ⨝ Funcionarios)"],
        ["Conjuntos", "O ClienteID dos clientes sem nenhum pedido.", "π[ClienteID](Clientes) − π[ClienteID](Pedidos)"],
        ["Conjuntos", "O nome dos clientes sem nenhum pedido.", "π[Nome]((π[ClienteID](Clientes) − π[ClienteID](Pedidos)) ⨝ Clientes)"],
        ["Conjuntos", "Os nomes que aparecem tanto em Clientes quanto em Funcionarios.", "π[Nome](Clientes) ∩ π[Nome](Funcionarios)"],
        ["Desafios", "O nome do cliente e o nome do funcionário de cada pedido (duas colunas, nessa ordem).", "π[Nome, Funcionario](Clientes ⨝ Pedidos ⨝ ρ[Nome→Funcionario](Funcionarios))"],
        ["Desafios", "O PedidoID dos pedidos ainda sem pagamento.", "π[PedidoID](Pedidos) − π[PedidoID](Pagamentos)"],
        ["Desafios", "Cada categoria de produto e o valor total dos pedidos dela.", "γ[Categoria; SUM(Valor)→Total](Pedidos ⨝ Produtos)"],
        ["Desafios", "As pessoas que têm todos os cursos exigidos.", "Habilidades ÷ Exigidos"],
    ].map(([tema, pergunta, sol]) => ({ tema, pergunta, sol }));
    const corrigir = (d, texto) => {
        const r = rodar(texto), g = rodar(d.sol);
        const ruim = (msg) => ({ ok: false, msg, r });
        if (r.erro) return ruim("A expressão tem um erro.");
        const c = (x) => x.linhas.map((l) => JSON.stringify(l)).sort().join("\n");
        if (r.cols.length !== g.cols.length) return ruim(`Esperava ${g.cols.length} atributo(s), mas vieram ${r.cols.length}.`);
        if (r.linhas.length !== g.linhas.length) return ruim(`Esperava ${g.linhas.length} linha(s), mas vieram ${r.linhas.length}.`);
        if (c(r) !== c(g)) return ruim("A quantidade está certa, mas os valores ou a ordem dos atributos são diferentes.");
        return { ok: true, msg: "Resposta certa!", r };
    };

    globalThis.MATHACS_ALGEBRA = { rodar, corrigir, DESAFIOS, RELACOES, titulos, rotulo };
    if (typeof document === "undefined") return;
    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS, UI = globalThis.MATHACS_SQL.ui;

    // ---------- Exibição ----------
    const tabela = (r) => UI.mostrar([{ cols: titulos(r.cols), linhas: r.linhas }]);
    const no = (e) => `<li><span>${M.esc(rotulo(e))}</span>${e.a ? `<ul>${no(e.a)}${e.b ? no(e.b) : ""}</ul>` : ""}</li>`;
    const mostrar = (r) => {
        if (r.erro) return `<p class="calc-err">${M.esc(r.erro)}</p>`;
        const passos = r.passos.map((p, k) => `<li><code>${M.esc(p.rotulo)}</code>: ${p.linhas.length} ${p.linhas.length === 1 ? "linha" : "linhas"} × ${p.cols.length} ${p.cols.length === 1 ? "atributo" : "atributos"}${p.nota ? ` <em>(${M.esc(p.nota)})</em>` : ""}${k < r.passos.length - 1 ? `<details><summary>Ver a relação intermediária</summary>${tabela(p)}</details>` : ""}</li>`).join("");
        return `${tabela(r)}${r.passos.length ? `<details class="alg-detalhe"><summary>Passo a passo e árvore</summary><p>A execução vai das folhas (relações) para a raiz:</p><ol class="alg-passos">${passos}</ol><div class="mat-wrap"><ul class="alg-arvore">${no(r.arvore)}</ul></div></details>` : ""}`;
    };

    M.aoCarregar("tutorial-algebra", (pagina) => {
        const campo = $("alg-texto"), out = $("alg-out");
        const executar = () => (out.innerHTML = mostrar(rodar(campo.value)));
        const abrir = (texto) => {
            campo.value = texto;
            M.store.set("campo:alg-texto", texto);
            executar();
            $("al-lab").scrollIntoView({ behavior: "smooth", block: "start" });
        };
        M.persist(["alg-texto"]);
        $("alg-rodar").addEventListener("click", executar);
        const teclado = (destino) => (s) => UI.botao(s, "btn-ghost", () => {
            const c = $(destino), ini = c.selectionStart, meio = s.indexOf("]") > 0 ? s.indexOf("[") + 1 : s.length;
            c.setRangeText(s, ini, c.selectionEnd, "end");
            c.focus();
            c.setSelectionRange(ini + meio, ini + meio);
            c.dispatchEvent(new Event("input"));
        });
        const SIMBOLOS = ["σ[]()", "π[]()", "ρ[→]()", "γ[; ]()", "⨝", "⟕", "×", "∪", "∩", "−", "÷", "∧", "∨", "¬", "≠", "→"];
        $("alg-teclas").append(...SIMBOLOS.map(teclado("alg-texto")));
        $("ex-alg-teclas").append(...SIMBOLOS.map(teclado("ex-alg-resposta")));
        $("alg-tabelas").append(...Object.keys(RELACOES).map((t) => UI.botao(t, "btn-ghost", () => { campo.value = t; M.store.set("campo:alg-texto", t); executar(); })));
        campo.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); executar(); } });

        // Exemplos dos capítulos
        pagina.querySelectorAll("pre[data-algebra]").forEach((pre) => {
            const texto = pre.textContent.trim();
            const saida = document.createElement("div");
            saida.className = "sql-saida";
            saida.hidden = true;
            saida.setAttribute("aria-live", "polite");
            const barra = document.createElement("div");
            barra.className = "sql-barra";
            barra.append(UI.botao("▶ Calcular", "btn-ghost", (b) => {
                saida.hidden = !saida.hidden;
                if (!saida.hidden) saida.innerHTML = mostrar(rodar(texto));
                b.textContent = saida.hidden ? "▶ Calcular" : "Fechar resultado";
            }), UI.botao("✎ Abrir na calculadora", "btn-ghost", () => abrir(texto)));
            pre.after(barra, saida);
        });
        UI.exemplos(pagina, () => undefined, () => {});
        UI.exercicios("ex-alg", DESAFIOS, (d, texto) => { const c = corrigir(d, texto); return { ...c, html: mostrar(c.r) }; },
            (d) => `<pre class="sql-code">${M.esc(d.sol)}</pre>${mostrar(rodar(d.sol))}`);
    });
})();
