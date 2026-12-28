// Mini-interpretador SQL (sem dependências e sem eval) para o laboratório do tutorial de Banco de Dados.
// Aceita: SELECT (JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT, subconsultas, UNION/INTERSECT/EXCEPT),
// INSERT, UPDATE, DELETE, CREATE/DROP VIEW e BEGIN/COMMIT/ROLLBACK. Os dados ficam só na memória.
// NULL segue a lógica de três valores: true, false e null (desconhecido).
(() => {
    class ErroSQL extends Error {}
    const falha = (msg) => { throw new ErroSQL(msg); };
    const MAX_LINHAS = 200000;

    // ---------- Banco de exemplo ----------
    const N = "número", T = "texto";
    // Cada tabela: cols [nome, tipo], pk, obrigatorias (NOT NULL), fks [coluna, tabela, chave] e linhas.
    // Opcionais: auto (chave numérica automática), unicas (UNIQUE), padrao (DEFAULT) e valores (ENUM).
    const EXEMPLO = {
        departamento: {
            cols: [["cod", N], ["nome", T], ["localizacao", T], ["matgerente", N]],
            pk: ["cod"], obrigatorias: ["nome"], fks: [["matgerente", "empregado", "matricula"]],
            linhas: [
                [1, "Administração", "Salvador", 111],
                [2, "Recursos Humanos", "Salvador", 112],
                [3, "Informática", "Recife", 115],
                [4, "Financeiro", "Salvador", null],
                [5, "Marketing", "Recife", null],
            ],
        },
        empregado: {
            cols: [["matricula", N], ["nome", T], ["bairro", T], ["funcao", T], ["salario", N], ["comissao", N], ["dataadm", T], ["coddepart", N]],
            pk: ["matricula"], obrigatorias: ["nome", "salario"], fks: [["coddepart", "departamento", "cod"]],
            linhas: [
                [111, "Maria Souza", "Centro", "Gerente", 2800, 300, "1995-03-15", 1],
                [112, "Carlos Lima", "Jardins", "Gerente", 3200, null, "1999-07-10", 2],
                [113, "Joana Alves", "Centro", "Analista", 4500, null, "1997-01-01", 3],
                [114, "Marcos Reis", "Vila Nova", "Programador", 2500, 200, "1998-09-15", 3],
                [115, "Ana Santos", "Centro", "Gerente", 3700, 500, "1996-04-12", 3],
                [116, "João Costa", "Bela Vista", "Auxiliar", 1200, null, "2001-02-25", 4],
                [117, "Marta Dias", "Jardins", "Analista", 3100, null, "2000-08-08", 2],
                [118, "Mario Nunes", "Centro", "Auxiliar", 900, null, "2005-06-06", 1],
                [119, "Luis Inácio", "Pituba", "Programador", 2600, 150, "2003-11-20", 3],
                [120, "Ana Maria", "Pituba", "Analista", 3900, 400, "2002-05-14", 3],
                [121, "Pedro Rocha", "Pituba", "Estagiário", 800, null, "2010-02-01", null],
            ],
        },
        projeto: {
            cols: [["cod", N], ["nome", T], ["situacao", T], ["coddepart", N]],
            pk: ["cod"], obrigatorias: ["nome"], fks: [["coddepart", "departamento", "cod"]],
            linhas: [
                [101, "Gestão do Conhecimento", "Em andamento", 2],
                [102, "Sistema de Pagamento", "Concluído", 3],
                [103, "Portal do Cliente", "Em andamento", 3],
                [104, "Engenharia de Processos", "Concluído", 1],
                [105, "Campanha Digital", "Planejado", 5],
            ],
        },
        trabalhaem: {
            cols: [["matricula", N], ["codproj", N], ["papel", T], ["horas", N]],
            pk: ["matricula", "codproj"], obrigatorias: [], fks: [["matricula", "empregado", "matricula"], ["codproj", "projeto", "cod"]],
            linhas: [
                [111, 104, "Coordenação", 20],
                [112, 101, "Coordenação", 35],
                [113, 102, "Desenvolvimento", 40],
                [113, 103, "Desenvolvimento", 12],
                [114, 102, "Desenvolvimento", 30],
                [115, 102, "Coordenação", 45],
                [115, 103, "Coordenação", 32],
                [117, 101, "Análise", 25],
                [119, 103, "Desenvolvimento", 38],
                [120, 102, "Análise", 40],
            ],
        },
        dependente: {
            cols: [["matricula", N], ["num", N], ["nome", T], ["sexo", T], ["parentesco", T]],
            pk: ["matricula", "num"], obrigatorias: ["nome"], fks: [["matricula", "empregado", "matricula"]],
            linhas: [
                [111, 1, "Ana Souza", "F", "Filha"],
                [111, 2, "Antonio Carlos", "M", "Filho"],
                [112, 1, "Pedro Lima", "M", "Filho"],
                [113, 1, "Clara Alves", "F", "Mãe"],
                [114, 1, "Rita Reis", "F", "Mãe"],
                [120, 1, "Lucas Prado", "M", "Filho"],
                [120, 2, "Helena Prado", "F", "Filha"],
            ],
        },
    };

    // ---------- Análise léxica ----------
    const RE = /(\s+|--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^']|'')*')|("[^"]+")|(\d+(?:\.\d+)?|\.\d+)|([\p{L}_][\p{L}\p{N}_]*)|(<>|!=|<=|>=|\|\||[=<>+\-*/(),.;])/uy;
    const tokens = (texto) => {
        const lista = [];
        RE.lastIndex = 0;
        while (RE.lastIndex < texto.length) {
            const ini = RE.lastIndex;
            const m = RE.exec(texto);
            if (!m) {
                const c = texto[ini];
                falha(c === "'" ? "Texto sem a aspa simples de fechamento." : /[‘’“”]/.test(c) ? "Use aspas simples retas (') nos textos, não aspas curvas." : `Caractere inesperado: ${c}`);
            }
            const fim = RE.lastIndex;
            if (m[1] !== undefined) continue;
            if (m[2] !== undefined) lista.push({ t: "txt", v: m[2].slice(1, -1).replace(/''/g, "'"), ini, fim });
            else if (m[3] !== undefined) lista.push({ t: "id", v: m[3].slice(1, -1), aspas: true, ini, fim });
            else if (m[4] !== undefined) lista.push({ t: "num", v: Number(m[4]), ini, fim });
            else if (m[5] !== undefined) lista.push({ t: "id", v: m[5], ini, fim });
            else lista.push({ t: "op", v: m[6], ini, fim });
        }
        return lista;
    };

    // Palavras que não podem ser apelido sem AS.
    const RESERVADAS = new Set(("select from where group having order by limit offset union intersect except minus join inner left right full outer cross natural on using as and or not in is null like between exists any some all case when then else end distinct asc desc set values insert into update delete create drop view with begin commit rollback").split(" "));
    const AGREGADAS = new Set(["count", "sum", "avg", "min", "max"]);

    // ---------- Análise sintática ----------
    const analisar = (texto) => {
        const tk = tokens(texto);
        let i = 0;
        const kw = (p, k = 0) => tk[i + k]?.t === "id" && !tk[i + k].aspas && tk[i + k].v.toLowerCase() === p;
        const op = (o, k = 0) => tk[i + k]?.t === "op" && tk[i + k].v === o;
        const aceita = (p) => kw(p) && !!++i;
        const aceitaOp = (o) => op(o) && !!++i;
        const perto = () => (tk[i] ? `perto de “${texto.slice(tk[i].ini, tk[i].fim)}”` : "no fim do comando");
        const exige = (p) => aceita(p) || falha(`Esperava ${p.toUpperCase()} ${perto()}.`);
        const exigeOp = (o) => aceitaOp(o) || falha(`Esperava “${o}” ${perto()}.`);
        const ident = (oque) => {
            const x = tk[i];
            if (x?.t !== "id" || (!x.aspas && RESERVADAS.has(x.v.toLowerCase()))) falha(`Esperava ${oque} ${perto()}.`);
            i++;
            return x.v;
        };
        const lista = (f) => { const r = [f()]; while (aceitaOp(",")) r.push(f()); return r; };
        const apelido = () => {
            if (aceita("as")) return ident("um apelido");
            const x = tk[i];
            return x?.t === "id" && (x.aspas || !RESERVADAS.has(x.v.toLowerCase())) ? (i++, x.v) : null;
        };
        const inteiro = () => (tk[i]?.t === "num" && Number.isInteger(tk[i].v) ? tk[i++].v : falha(`Esperava um número inteiro ${perto()}.`));

        // Expressões, da menor para a maior precedência.
        const expr = () => { let e = conj(); while (aceita("or")) e = { k: "or", a: e, b: conj() }; return e; };
        const conj = () => { let e = neg(); while (aceita("and")) e = { k: "and", a: e, b: neg() }; return e; };
        const neg = () => (aceita("not") ? { k: "not", a: neg() } : pred());
        const pred = () => {
            let e = soma();
            for (;;) {
                const x = tk[i];
                if (x?.t === "op" && ["=", "<>", "!=", "<", ">", "<=", ">="].includes(x.v)) {
                    i++;
                    const o = x.v === "!=" ? "<>" : x.v;
                    if (kw("any") || kw("some") || kw("all")) {
                        const todos = kw("all");
                        i++;
                        exigeOp("(");
                        const q = consulta();
                        exigeOp(")");
                        e = { k: "quant", o, a: e, q, todos };
                    } else {
                        if ((kw("null"))) falha(`Comparar com NULL usando “${o}” nunca é verdadeiro: use IS NULL ou IS NOT NULL.`);
                        e = { k: "cmp", o, a: e, b: soma() };
                    }
                } else if (aceita("is")) {
                    const nao = aceita("not");
                    exige("null");
                    e = { k: "nulo", a: e, nao };
                } else {
                    const nao = kw("not") && (kw("in", 1) || kw("like", 1) || kw("between", 1)) && !!++i;
                    if (aceita("between")) {
                        const a = soma();
                        exige("and");
                        e = { k: "entre", a: e, min: a, max: soma() };
                    } else if (aceita("like")) e = { k: "like", a: e, b: soma() };
                    else if (aceita("in")) {
                        exigeOp("(");
                        if (kw("select")) e = { k: "in", a: e, q: consulta() };
                        else e = { k: "in", a: e, lista: lista(expr) };
                        exigeOp(")");
                    } else return e;
                    if (nao) e = { k: "not", a: e };
                }
            }
        };
        const soma = () => {
            let e = produto();
            while (op("+") || op("-") || op("||")) { const o = tk[i++].v; e = { k: "arit", o, a: e, b: produto() }; }
            return e;
        };
        const produto = () => {
            let e = unario();
            while (op("*") || op("/")) { const o = tk[i++].v; e = { k: "arit", o, a: e, b: unario() }; }
            return e;
        };
        const unario = () => (aceitaOp("-") ? { k: "arit", o: "-", a: { k: "val", v: 0 }, b: unario() } : (aceitaOp("+"), primario()));
        const primario = () => {
            const x = tk[i];
            if (!x) falha("O comando terminou antes da hora: falta uma expressão.");
            if (x.t === "num" || x.t === "txt") { i++; return { k: "val", v: x.v }; }
            if (aceita("null")) return { k: "val", v: null };
            if (aceitaOp("(")) {
                if (kw("select")) { const q = consulta(); exigeOp(")"); return { k: "sub", q }; }
                const l = lista(expr);
                exigeOp(")");
                return l.length === 1 ? l[0] : { k: "linha", l };
            }
            if (aceita("exists")) { exigeOp("("); const q = consulta(); exigeOp(")"); return { k: "existe", q }; }
            if (aceita("case")) {
                const base = kw("when") ? null : expr();
                const casos = [];
                while (aceita("when")) { const c = expr(); exige("then"); casos.push([base ? { k: "cmp", o: "=", a: base, b: c } : c, expr()]); }
                if (!casos.length) falha("O CASE precisa de pelo menos um WHEN.");
                const senao = aceita("else") ? expr() : { k: "val", v: null };
                exige("end");
                return { k: "caso", casos, senao };
            }
            if (aceita("current_date")) return { k: "func", f: "current_date", args: [] };
            if (x.t === "op") falha(`Símbolo fora do lugar ${perto()}.`);
            const aspas = x.aspas;
            const nome = ident("uma coluna ou valor");
            if (op("(") && !x.aspas) {
                i++;
                const f = nome.toLowerCase();
                if (AGREGADAS.has(f)) {
                    let e;
                    if (f === "count" && aceitaOp("*")) e = { k: "agg", f, arg: null };
                    else { const distinto = aceita("distinct"); e = { k: "agg", f, distinto, arg: expr() }; }
                    exigeOp(")");
                    return e;
                }
                const args = op(")") ? [] : lista(expr);
                exigeOp(")");
                if (!FUNCOES[f]) falha(`Função não disponível no laboratório: ${nome.toUpperCase()}.`);
                return { k: "func", f, args };
            }
            if (aceitaOp(".")) return { k: "col", t: nome, n: ident("o nome da coluna") };
            return { k: "col", t: null, n: nome, aspas };
        };

        // SELECT
        const item = () => {
            if (aceitaOp("*")) return { tudo: true, t: null };
            if (tk[i]?.t === "id" && op(".", 1) && op("*", 2)) { const t = tk[i].v; i += 3; return { tudo: true, t }; }
            const ini = tk[i]?.ini;
            const e = expr();
            const rotulo = texto.slice(ini, tk[i - 1].fim).replace(/\s+/g, " ");
            const ap = apelido();
            return { e, nome: ap ?? (e.k === "col" ? e.n : rotulo) };
        };
        const fonte = () => {
            if (aceitaOp("(")) {
                const q = consulta();
                exigeOp(")");
                return { q, ap: apelido() ?? falha("A subconsulta no FROM precisa de um apelido.") };
            }
            const nome = ident("o nome de uma tabela");
            return { nome, ap: apelido() ?? nome };
        };
        const origem = () => {
            let r = fonte();
            for (;;) {
                let tipo = null;
                if (kw("natural")) falha("NATURAL JOIN não está disponível no laboratório: escreva a condição com ON.");
                if (aceita("cross")) tipo = "cross";
                else if (aceita("inner")) tipo = "inner";
                else if (kw("left") || kw("right") || kw("full")) { tipo = tk[i++].v.toLowerCase(); aceita("outer"); }
                if (!tipo && !kw("join")) return r;
                exige("join");
                const b = fonte();
                let on = null;
                if (tipo !== "cross") {
                    if (kw("using")) falha("USING não está disponível no laboratório: escreva a condição com ON.");
                    if (!aceita("on")) falha(`Falta a condição ON da junção ${perto()}.`);
                    on = expr();
                }
                r = { junta: tipo || "inner", a: r, b, on };
            }
        };
        const bloco = () => {
            if (op("(") && kw("select", 1)) { i++; const q = consulta(); exigeOp(")"); return q; }
            exige("select");
            const distinto = aceita("distinct") || (aceita("all"), false);
            const itens = lista(item);
            const q = { k: "select", distinto, itens, de: null, onde: null, grupo: null, tendo: null };
            if (aceita("from")) q.de = lista(origem).reduce((a, b) => ({ junta: "cross", a, b, on: null }));
            if (aceita("where")) q.onde = expr();
            if (aceita("group")) { exige("by"); q.grupo = lista(expr); }
            if (aceita("having")) q.tendo = expr();
            return q;
        };
        const conjuntos = (f, ops) => () => {
            let a = f();
            for (;;) {
                const o = ops.find((p) => kw(p));
                if (!o) return a;
                i++;
                const todos = aceita("all");
                if (todos && o !== "union") falha(`${o.toUpperCase()} ALL não está disponível no laboratório.`);
                a = { k: "conj", o: o === "minus" ? "except" : o, todos, a, b: f() };
            }
        };
        const consulta = () => {
            let q = conjuntos(conjuntos(bloco, ["intersect"]), ["union", "except", "minus"])();
            if (kw("order") || kw("limit")) {
                q = { k: "ordem", q, por: [], limite: null, pula: 0 };
                if (aceita("order")) {
                    exige("by");
                    q.por = lista(() => { const e = expr(); const desc = aceita("desc"); if (!desc) aceita("asc"); return { e, desc }; });
                }
                if (aceita("limit")) { q.limite = inteiro(); if (aceita("offset")) q.pula = inteiro(); }
            }
            return q;
        };

        const comando = () => {
            if (kw("select") || op("(")) return { k: "consulta", q: consulta() };
            if (aceita("insert")) {
                exige("into");
                const tab = ident("o nome da tabela");
                let cols = null;
                if (aceitaOp("(")) { cols = lista(() => ident("o nome da coluna")); exigeOp(")"); }
                if (kw("select")) return { k: "insert", tab, cols, q: consulta() };
                exige("values");
                return { k: "insert", tab, cols, valores: lista(() => { exigeOp("("); const l = lista(expr); exigeOp(")"); return l; }) };
            }
            if (aceita("update")) {
                const tab = ident("o nome da tabela");
                exige("set");
                const sets = lista(() => { const c = ident("o nome da coluna"); exigeOp("="); return [c, expr()]; });
                return { k: "update", tab, sets, onde: aceita("where") ? expr() : null };
            }
            if (aceita("delete")) { exige("from"); const tab = ident("o nome da tabela"); return { k: "delete", tab, onde: aceita("where") ? expr() : null }; }
            if (kw("create") && kw("view", 1)) {
                i += 2;
                const nome = ident("o nome da visão");
                let cols = null;
                if (aceitaOp("(")) { cols = lista(() => ident("o nome da coluna")); exigeOp(")"); }
                exige("as");
                const q = consulta();
                if (kw("with")) falha("WITH CHECK OPTION não está disponível no laboratório: as visões aqui são só para consulta.");
                return { k: "criavisao", nome, cols, q };
            }
            if (kw("drop") && kw("view", 1)) { i += 2; return { k: "apagavisao", nome: ident("o nome da visão") }; }
            if (aceita("begin")) { aceita("transaction"); return { k: "begin" }; }
            if (aceita("commit")) return { k: "commit" };
            if (aceita("rollback")) return { k: "rollback" };
            if (["create", "alter", "drop", "grant", "revoke", "truncate"].some((p) => kw(p))) falha(`O laboratório não executa ${tk[i].v.toUpperCase()} (exceto CREATE VIEW e DROP VIEW).`);
            return falha(`Comando desconhecido ${perto()}.`);
        };
        const cmds = [];
        while (i < tk.length) {
            if (aceitaOp(";")) continue;
            cmds.push(comando());
            if (i < tk.length && !op(";")) falha(`Não entendi o comando ${perto()}.`);
        }
        return cmds.length ? cmds : falha("Digite um comando SQL.");
    };

    // ---------- Valores ----------
    const arred = (x) => Number(x.toPrecision(14)); // tira o ruído do ponto flutuante
    const igualTexto = (a, b) => a.toLowerCase() === b.toLowerCase();
    const compara = (a, b) => {
        if (typeof a === "number" && typeof b === "number") return a - b;
        if (typeof a === "string" && typeof b === "string") return a === b ? 0 : a.localeCompare(b, "pt-BR") || (a < b ? -1 : 1);
        const [s, n] = typeof a === "string" ? [a, b] : [b, a];
        if (typeof s === "string" && typeof n === "number" && s.trim() !== "" && !Number.isNaN(Number(s))) return Number(a) - Number(b);
        return falha(`Tipos diferentes na comparação: ${mostra(a)} e ${mostra(b)}.`);
    };
    const mostra = (v) => (v === null ? "NULL" : typeof v === "string" ? `'${v}'` : typeof v === "boolean" ? String(v).toUpperCase() : String(v));
    const numero = (v, o) => (typeof v === "number" ? v : falha(`${o} exige número, mas recebeu ${mostra(v)}.`));
    const TESTE = { "=": (c) => c === 0, "<>": (c) => c !== 0, "<": (c) => c < 0, ">": (c) => c > 0, "<=": (c) => c <= 0, ">=": (c) => c >= 0 };
    const comp = (o, a, b) => (a === null || b === null ? null : TESTE[o](compara(a, b)));
    const nao = (v) => (v === null ? null : !v);
    const curinga = (p) => new RegExp(`^${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, "[\\s\\S]*").replace(/_/g, "[\\s\\S]")}$`, "u");

    const comNulo = (f) => (...a) => (a.some((v) => v === null || v === undefined) ? null : f(...a));
    const FUNCOES = {
        coalesce: (...a) => a.find((v) => v !== null) ?? null,
        ifnull: (a, b = null) => a ?? b,
        concat: comNulo((...a) => a.join("")),
        upper: comNulo((s) => String(s).toUpperCase()),
        lower: comNulo((s) => String(s).toLowerCase()),
        length: comNulo((s) => [...String(s)].length),
        abs: comNulo((x) => Math.abs(numero(x, "ABS"))),
        round: (x, c = 0) => (x === null || c === null ? null : (Math.sign(x) * Math.round(arred(Math.abs(numero(x, "ROUND")) * 10 ** c))) / 10 ** c),
        substr: (s, a, n) => (s === null || a === null || n === null ? null : [...String(s)].slice(a - 1, n === undefined ? undefined : a - 1 + n).join("")),
        year: comNulo((d) => Number(String(d).slice(0, 4))),
        month: comNulo((d) => Number(String(d).slice(5, 7))),
        current_date: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; },
    };

    // ---------- Execução ----------
    // amb = { cols: [{t, n}], linha, grupo, pai }: o "pai" é a consulta de fora (subconsulta correlacionada).
    const procura = (e, cols) => {
        const achadas = [];
        cols.forEach((c, k) => { if (igualTexto(c.n, e.n) && (!e.t || (c.t && igualTexto(c.t, e.t)))) achadas.push(k); });
        if (achadas.length > 1) falha(`A coluna “${e.t ? `${e.t}.` : ""}${e.n}” é ambígua: existe em mais de uma tabela. Use o apelido (ex.: ${cols[achadas[0]].t}.${e.n}).`);
        return achadas.length ? achadas[0] : -1;
    };
    const semColuna = (e, amb) => {
        const cols = amb?.cols || [];
        if (e.aspas) falha(`Não existe a coluna "${e.n}". Se for um texto, use aspas simples: '${e.n}'. Aspas duplas são para nomes de colunas e apelidos.`);
        if (e.t && !cols.some((c) => c.t && igualTexto(c.t, e.t))) falha(`Tabela ou apelido desconhecido: “${e.t}”.`);
        const nomes = [...new Set(cols.filter((c) => !e.t || igualTexto(c.t || "", e.t)).map((c) => c.n))];
        falha(`Coluna desconhecida: “${e.t ? `${e.t}.` : ""}${e.n}”.${nomes.length ? ` Disponíveis: ${nomes.join(", ")}.` : ""}`);
    };
    const filhos = (e) => [e.a, e.b, e.min, e.max, e.arg, e.senao, ...(e.l || []), ...(e.lista || []), ...(e.args || []), ...(e.casos || []).flat()].filter((x) => x && x.k);
    const temAgg = (e) => e.k === "agg" || filhos(e).some(temAgg);

    /** Cria um banco em memória. Sem argumento, usa o banco de exemplo do tutorial. */
    const criar = (ESQUEMA = EXEMPLO) => {
        let tabelas, visoes, salvo = null;
        const copia = (t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.map((l) => [...l])]));
        const restaurar = () => {
            tabelas = Object.fromEntries(Object.entries(ESQUEMA).map(([k, v]) => [k, v.linhas.map((l) => [...l])]));
            visoes = {};
            salvo = null;
        };
        restaurar();

        const nomeTabela = (nome) => {
            const n = nome.toLowerCase();
            if (visoes[n]) falha(`“${nome}” é uma visão: no laboratório, altere a tabela de origem.`);
            return ESQUEMA[n] ? n : falha(`Tabela desconhecida: “${nome}”. Disponíveis: ${Object.keys(ESQUEMA).join(", ")}.`);
        };

        const val = (e, amb) => {
            switch (e.k) {
                case "val": return e.v;
                case "col": {
                    for (let a = amb; a; a = a.pai) {
                        const k = procura(e, a.cols);
                        if (k >= 0) return a.linha[k];
                    }
                    return semColuna(e, amb);
                }
                case "and": { const a = val(e.a, amb); if (a === false) return false; const b = val(e.b, amb); return b === false ? false : a === null || b === null ? null : true; }
                case "or": { const a = val(e.a, amb); if (a === true) return true; const b = val(e.b, amb); return b === true ? true : a === null || b === null ? null : false; }
                case "not": return nao(val(e.a, amb));
                case "nulo": return (val(e.a, amb) === null) !== e.nao;
                case "cmp": return comp(e.o, val(e.a, amb), val(e.b, amb));
                case "entre": return val({ k: "and", a: { k: "cmp", o: ">=", a: e.a, b: e.min }, b: { k: "cmp", o: "<=", a: e.a, b: e.max } }, amb);
                case "like": { const a = val(e.a, amb), b = val(e.b, amb); return a === null || b === null ? null : curinga(String(b)).test(String(a)); }
                case "arit": {
                    const a = val(e.a, amb), b = val(e.b, amb);
                    if (a === null || b === null) return null;
                    if (e.o === "||") return String(a) + String(b);
                    const x = numero(a, `“${e.o}”`), y = numero(b, `“${e.o}”`);
                    if (e.o === "/" && y === 0) falha("Divisão por zero.");
                    return arred(e.o === "+" ? x + y : e.o === "-" ? x - y : e.o === "*" ? x * y : x / y);
                }
                case "func": return FUNCOES[e.f](...e.args.map((a) => val(a, amb)));
                case "caso": { const c = e.casos.find(([se]) => val(se, amb) === true); return val(c ? c[1] : e.senao, amb); }
                case "linha": return falha("Uma lista entre parênteses só pode ser usada com IN.");
                case "sub": {
                    const r = consultar(e.q, amb);
                    if (r.cols.length !== 1) falha("A subconsulta usada como valor deve devolver uma única coluna.");
                    if (r.linhas.length > 1) falha(`A subconsulta usada como valor devolveu ${r.linhas.length} linhas: use IN, ANY ou ALL.`);
                    return r.linhas.length ? r.linhas[0][0] : null;
                }
                case "existe": return consultar(e.q, amb).linhas.length > 0;
                case "in": {
                    const esq = e.a.k === "linha" ? e.a.l.map((x) => val(x, amb)) : [val(e.a, amb)];
                    let linhas;
                    if (e.q) {
                        const r = consultar(e.q, amb);
                        if (r.cols.length !== esq.length) falha(`A subconsulta do IN deve devolver ${esq.length} coluna(s), mas devolveu ${r.cols.length}.`);
                        linhas = r.linhas;
                    } else linhas = e.lista.map((x) => (x.k === "linha" ? x.l.map((y) => val(y, amb)) : [val(x, amb)]));
                    let duvida = false;
                    for (const l of linhas) {
                        if (l.length !== esq.length) falha("As listas do IN têm quantidades diferentes de valores.");
                        const cs = l.map((v, k) => comp("=", esq[k], v));
                        if (cs.every((c) => c === true)) return true;
                        if (!cs.includes(false)) duvida = true;
                    }
                    return duvida ? null : false;
                }
                case "quant": {
                    const a = val(e.a, amb);
                    const r = consultar(e.q, amb);
                    if (r.cols.length !== 1) falha("A subconsulta de ANY/ALL deve devolver uma única coluna.");
                    const cs = r.linhas.map((l) => comp(e.o, a, l[0]));
                    if (e.todos) return cs.includes(false) ? false : cs.includes(null) ? null : true;
                    return cs.includes(true) ? true : cs.includes(null) ? null : false;
                }
                case "agg": {
                    if (!amb.grupo) falha(`${e.f.toUpperCase()} não pode ser usada aqui: no WHERE ainda não há grupos. Use HAVING ou uma subconsulta.`);
                    if (!e.arg) return amb.grupo.length;
                    let vs = amb.grupo.map((linha) => val(e.arg, { ...amb, linha, grupo: null })).filter((v) => v !== null);
                    if (e.distinto) vs = [...new Set(vs)];
                    if (e.f === "count") return vs.length;
                    if (!vs.length) return null;
                    if (e.f === "min" || e.f === "max") return vs.reduce((m, v) => ((e.f === "min" ? compara(v, m) < 0 : compara(v, m) > 0) ? v : m));
                    const s = arred(vs.reduce((x, v) => x + numero(v, e.f.toUpperCase()), 0));
                    return e.f === "sum" ? s : arred(s / vs.length);
                }
                default: return falha("Expressão não reconhecida.");
            }
        };

        // Confere os nomes antes de executar, para o erro aparecer mesmo sem linhas.
        const conferir = (e, amb) => {
            if (e.k === "col") {
                let a = amb;
                while (a && procura(e, a.cols) < 0) a = a.pai;
                if (!a) semColuna(e, amb);
            }
            filhos(e).forEach((f) => conferir(f, amb));
        };

        const ler = (f, pai) => {
            if (f.junta) {
                const a = ler(f.a, pai), b = ler(f.b, pai);
                const repetida = b.cols.find((c) => a.cols.some((d) => igualTexto(d.t, c.t)));
                if (repetida) falha(`O nome “${repetida.t}” aparece duas vezes no FROM: dê apelidos diferentes.`);
                const cols = [...a.cols, ...b.cols];
                if (a.linhas.length * b.linhas.length > MAX_LINHAS) falha("A junção geraria linhas demais. Falta alguma condição ON?");
                if (f.on) {
                    if (temAgg(f.on)) falha("Funções de agregação não podem ser usadas no ON.");
                    conferir(f.on, { cols, pai });
                }
                const linhas = [], usadas = new Set();
                const vazio = (n) => Array(n).fill(null);
                for (const la of a.linhas) {
                    let achou = false;
                    b.linhas.forEach((lb, k) => {
                        const linha = [...la, ...lb];
                        if (f.on && val(f.on, { cols, linha, pai }) !== true) return;
                        achou = true;
                        usadas.add(k);
                        linhas.push(linha);
                    });
                    if (!achou && (f.junta === "left" || f.junta === "full")) linhas.push([...la, ...vazio(b.cols.length)]);
                }
                if (f.junta === "right" || f.junta === "full") b.linhas.forEach((lb, k) => usadas.has(k) || linhas.push([...vazio(a.cols.length), ...lb]));
                return { cols, linhas };
            }
            if (f.q) { const r = consultar(f.q, null); return { cols: r.cols.map((n) => ({ t: f.ap, n })), linhas: r.linhas }; }
            const visao = visoes[f.nome.toLowerCase()];
            if (visao) { const r = consultar(visao.q, null); return { cols: (visao.cols || r.cols).map((n) => ({ t: f.ap, n })), linhas: r.linhas }; }
            const nome = nomeTabela(f.nome);
            return { cols: ESQUEMA[nome].cols.map(([n]) => ({ t: f.ap, n })), linhas: tabelas[nome] };
        };

        // Texto canônico da expressão, para saber se ela está no GROUP BY.
        const chave = (e, cols) => JSON.stringify(e, (k, v) => (v && v.k === "col" ? `#${procura(v, cols)}:${v.n.toLowerCase()}` : v));

        const selecionar = (q, pai) => {
            const { cols, linhas } = q.de ? ler(q.de, pai) : { cols: [], linhas: [[]] };
            const base = { cols, pai };
            const itens = q.itens.flatMap((it) => {
                if (!it.tudo) return [it];
                const l = cols.filter((c) => !it.t || igualTexto(c.t, it.t));
                if (!l.length) falha(it.t ? `Tabela ou apelido desconhecido: “${it.t}”.` : "SELECT * precisa de um FROM.");
                return l.map((c) => ({ e: { k: "col", t: c.t, n: c.n }, nome: c.n }));
            });
            // GROUP BY aceita o apelido do SELECT quando não há coluna com esse nome.
            const grupo = q.grupo?.map((g) => (g.k === "col" && !g.t && procura(g, cols) < 0 ? itens.find((it) => igualTexto(it.nome, g.n))?.e : null) || g);
            [...itens.map((it) => it.e), q.onde, q.tendo, ...(grupo || [])].forEach((e) => e && conferir(e, base));
            if (q.onde && temAgg(q.onde)) falha("Funções de agregação não podem ser usadas no WHERE: use HAVING ou uma subconsulta.");
            if (grupo?.some(temAgg)) falha("Funções de agregação não podem ser usadas no GROUP BY.");

            let ambs = linhas.map((linha) => ({ cols, linha, pai }));
            if (q.onde) ambs = ambs.filter((a) => val(q.onde, a) === true);

            const agrupada = !!grupo || !!q.tendo || itens.some((it) => temAgg(it.e));
            let exigeGrupo = () => {};
            if (agrupada) {
                const chaves = new Set((grupo || []).map((g) => chave(g, cols)));
                exigeGrupo = (e) => {
                    if (e.k === "agg" || chaves.has(chave(e, cols))) return;
                    if (e.k === "col" && procura(e, cols) >= 0) falha(`A coluna “${e.t ? `${e.t}.` : ""}${e.n}” precisa estar no GROUP BY ou dentro de uma função de agregação.`);
                    filhos(e).forEach(exigeGrupo);
                };
                itens.forEach((it) => exigeGrupo(it.e));
                if (q.tendo) exigeGrupo(q.tendo);
                const grupos = new Map();
                if (!grupo) grupos.set("", []);
                ambs.forEach((a) => {
                    const c = grupo ? JSON.stringify(grupo.map((g) => val(g, a))) : "";
                    if (!grupos.has(c)) grupos.set(c, []);
                    grupos.get(c).push(a.linha);
                });
                ambs = [...grupos.values()].map((g) => ({ cols, linha: g[0] || cols.map(() => null), grupo: g, pai }));
                if (q.tendo) ambs = ambs.filter((a) => val(q.tendo, a) === true);
            }
            let saida = ambs.map((amb) => ({ linha: itens.map((it) => val(it.e, amb)), amb }));
            if (q.distinto) saida = unicos(saida);
            return { cols: itens.map((it) => it.nome), saida, base, exigeGrupo };
        };
        const unicos = (saida) => {
            const vistos = new Set();
            return saida.filter(({ linha }) => { const c = JSON.stringify(linha); return !vistos.has(c) && vistos.add(c); });
        };

        const avaliar = (q, pai) => {
            if (q.k === "select") return selecionar(q, pai);
            if (q.k === "ordem") {
                const r = consultar(q, pai);
                return { cols: r.cols, saida: r.linhas.map((linha) => ({ linha })) };
            }
            const a = avaliar(q.a, pai), b = avaliar(q.b, pai);
            if (a.cols.length !== b.cols.length) falha(`${q.o.toUpperCase()}: as duas consultas precisam ter o mesmo número de colunas (${a.cols.length} e ${b.cols.length}).`);
            const sa = a.saida.map(({ linha }) => ({ linha })), sb = b.saida.map(({ linha }) => ({ linha }));
            if (q.o === "union") return { cols: a.cols, saida: q.todos ? [...sa, ...sb] : unicos([...sa, ...sb]) };
            const emB = new Set(sb.map((x) => JSON.stringify(x.linha)));
            return { cols: a.cols, saida: unicos(sa).filter((x) => emB.has(JSON.stringify(x.linha)) === (q.o === "intersect")) };
        };

        const consultar = (q, pai) => {
            if (q.k !== "ordem") { const r = avaliar(q, pai); return { cols: r.cols, linhas: r.saida.map((s) => s.linha) }; }
            const r = avaliar(q.q, pai);
            const criterios = q.por.map(({ e, desc }) => {
                if (e.k === "val" && Number.isInteger(e.v)) {
                    if (e.v < 1 || e.v > r.cols.length) falha(`ORDER BY ${e.v}: o SELECT tem ${r.cols.length} coluna(s).`);
                    return { f: (s) => s.linha[e.v - 1], desc };
                }
                const k = e.k === "col" && !e.t ? r.cols.findIndex((n) => igualTexto(n, e.n)) : -1;
                if (k >= 0) return { f: (s) => s.linha[k], desc };
                if (!r.base) falha("Depois de UNION, INTERSECT ou EXCEPT, ordene por uma coluna do resultado.");
                conferir(e, r.base);
                r.exigeGrupo(e);
                return { f: (s) => val(e, s.amb), desc };
            });
            const linhas = r.saida.map((s) => ({ s, c: criterios.map((x) => x.f(s)) }));
            // NULL vem primeiro na ordem crescente (como no MySQL, SQL Server e SQLite).
            linhas.sort((x, y) => {
                for (let k = 0; k < criterios.length; k++) {
                    const a = x.c[k], b = y.c[k];
                    const c = a === null || b === null ? (a === null ? 0 : 1) - (b === null ? 0 : 1) : compara(a, b);
                    if (c) return criterios[k].desc ? -c : c;
                }
                return 0;
            });
            const fim = q.limite === null ? undefined : q.pula + q.limite;
            return { cols: r.cols, linhas: linhas.slice(q.pula, fim).map((x) => x.s.linha) };
        };

        // Confere todas as restrições depois de cada alteração.
        const validar = (t) => {
            for (const [nome, esq] of Object.entries(ESQUEMA)) {
                const pos = (c) => esq.cols.findIndex(([n]) => n === c);
                const vistos = new Set();
                for (const l of t[nome]) {
                    esq.cols.forEach(([c, tipo], k) => {
                        if (l[k] === null) { if (esq.pk.includes(c) || esq.obrigatorias.includes(c)) falha(`NOT NULL: ${nome}.${c} não aceita NULL.`); }
                        else if ((typeof l[k] === "number") !== (tipo === N)) falha(`Domínio: ${nome}.${c} é do tipo ${tipo}, mas recebeu ${mostra(l[k])}.`);
                        else if (esq.valores?.[c] && !esq.valores[c].includes(l[k])) falha(`Domínio: ${nome}.${c} só aceita ${esq.valores[c].map(mostra).join(", ")}, mas recebeu ${mostra(l[k])}.`);
                    });
                    const c = JSON.stringify(esq.pk.map((p) => l[pos(p)]));
                    if (vistos.has(c)) falha(`Chave primária repetida em ${nome}: ${esq.pk.map((p) => `${p} = ${l[pos(p)]}`).join(", ")}.`);
                    vistos.add(c);
                }
                (esq.unicas || []).forEach((u) => {
                    const usados = new Set();
                    t[nome].map((l) => l[pos(u)]).filter((v) => v !== null).forEach((v) => {
                        if (usados.has(v)) falha(`UNIQUE: já existe ${nome}.${u} = ${mostra(v)}.`);
                        usados.add(v);
                    });
                });
            }
            for (const [nome, esq] of Object.entries(ESQUEMA)) {
                for (const [c, alvo, pk] of esq.fks) {
                    const k = esq.cols.findIndex(([n]) => n === c), p = ESQUEMA[alvo].cols.findIndex(([n]) => n === pk);
                    const existe = new Set(t[alvo].map((l) => l[p]));
                    const orfa = t[nome].find((l) => l[k] !== null && !existe.has(l[k]));
                    if (orfa) falha(`Integridade referencial: ${nome}.${c} = ${orfa[k]} não teria correspondente em ${alvo}.${pk}.`);
                }
            }
        };

        const coluna = (nome, c) => {
            const k = ESQUEMA[nome].cols.findIndex(([n]) => igualTexto(n, c));
            return k >= 0 ? k : falha(`Coluna desconhecida em ${nome}: “${c}”.`);
        };
        const executar = (c) => {
            if (c.k === "consulta") return consultar(c.q, null);
            if (c.k === "begin") { if (salvo) falha("Já existe uma transação aberta."); salvo = { t: copia(tabelas), v: { ...visoes } }; return { msg: "Transação iniciada. Termine com COMMIT ou ROLLBACK." }; }
            if (c.k === "commit") { if (!salvo) falha("Não há transação aberta: comece com BEGIN."); salvo = null; return { msg: "COMMIT: alterações confirmadas." }; }
            if (c.k === "rollback") { if (!salvo) falha("Não há transação aberta: sem BEGIN, cada comando é confirmado na hora."); tabelas = salvo.t; visoes = salvo.v; salvo = null; return { msg: "ROLLBACK: alterações desfeitas." }; }
            if (c.k === "criavisao") {
                const n = c.nome.toLowerCase();
                if (ESQUEMA[n] || visoes[n]) falha(`Já existe uma tabela ou visão chamada “${c.nome}”.`);
                const r = consultar(c.q, null);
                if (c.cols && c.cols.length !== r.cols.length) falha(`A visão declara ${c.cols.length} coluna(s), mas a consulta devolve ${r.cols.length}.`);
                visoes[n] = c;
                return { msg: `Visão ${c.nome} criada. Consulte com SELECT * FROM ${c.nome}.` };
            }
            if (c.k === "apagavisao") { const n = c.nome.toLowerCase(); if (!visoes[n]) falha(`Visão desconhecida: “${c.nome}”.`); delete visoes[n]; return { msg: `Visão ${c.nome} excluída.` }; }

            const nome = nomeTabela(c.tab);
            const esq = ESQUEMA[nome];
            const cols = esq.cols.map(([n]) => ({ t: c.tab, n }));
            const novas = copia(tabelas);
            let n = 0;
            if (c.k === "insert") {
                const alvo = c.cols ? c.cols.map((x) => coluna(nome, x)) : esq.cols.map((_, k) => k);
                if (new Set(alvo).size !== alvo.length) falha("Há coluna repetida na lista do INSERT.");
                const linhas = c.q ? consultar(c.q, null).linhas : c.valores.map((l) => l.map((e) => val(e, { cols: [], linha: [], pai: null })));
                linhas.forEach((l) => {
                    if (l.length !== alvo.length) falha(`O INSERT espera ${alvo.length} valor(es), mas recebeu ${l.length}.`);
                    const linha = esq.cols.map(([x]) => esq.padrao?.[x] ?? null);
                    alvo.forEach((k, j) => (linha[k] = l[j]));
                    if (esq.auto) {
                        const k = coluna(nome, esq.pk[0]);
                        linha[k] ??= novas[nome].reduce((m, x) => Math.max(m, x[k]), 0) + 1;
                    }
                    novas[nome].push(linha);
                });
                n = linhas.length;
            } else {
                const amb = (linha) => ({ cols, linha, pai: null });
                if (c.onde) {
                    conferir(c.onde, { cols });
                    if (temAgg(c.onde)) falha("Funções de agregação não podem ser usadas no WHERE: use uma subconsulta.");
                }
                const atinge = (l) => (!c.onde || val(c.onde, amb(l)) === true) && !!++n;
                if (c.k === "delete") novas[nome] = novas[nome].filter((l) => !atinge(l));
                else {
                    const sets = c.sets.map(([x, e]) => { conferir(e, { cols }); return [coluna(nome, x), e]; });
                    novas[nome] = novas[nome].map((l) => {
                        if (!atinge(l)) return l;
                        const nova = [...l];
                        sets.forEach(([k, e]) => (nova[k] = val(e, amb(l))));
                        return nova;
                    });
                }
            }
            validar(novas);
            tabelas = novas;
            const verbo = { insert: "inserida", update: "alterada", delete: "excluída" }[c.k];
            return { msg: `${n} linha${n === 1 ? "" : "s"} ${verbo}${n === 1 ? "" : "s"} em ${nome}.`, aviso: !c.onde && c.k !== "insert" ? "Atenção: sem WHERE, o comando atingiu a tabela inteira." : "" };
        };

        return {
            restaurar,
            /** Executa um ou mais comandos. Devolve [{cols, linhas} | {msg, aviso} | {erro}]; para no primeiro erro. */
            rodar(texto) {
                const saida = [];
                try {
                    for (const c of analisar(texto)) saida.push(executar(c));
                } catch (e) {
                    if (e instanceof RangeError) saida.push({ erro: "A consulta é complexa demais para o laboratório." });
                    else if (e instanceof ErroSQL) saida.push({ erro: e.message });
                    else throw e;
                }
                return saida;
            },
        };
    };

    globalThis.MATHACS_SQL = { criar, ESQUEMA: EXEMPLO, RESERVADAS, RE };
})();
