// Interpretador didático de Portugol (sintaxe do VisuAlg), sem eval: executa passo a passo e monta o teste de mesa.
// Só a linguagem fica aqui; a página do tutorial está em algoritmos.js.
(() => {
    const MAX_PASSOS = 200000, MAX_CHAMADAS = 150, MAX_TESTE = 300, MAX_VETOR = 10000, MAX_SAIDA = 50000;
    class ErroAlg extends Error {
        constructor(msg, linha) { super(linha ? `Linha ${linha}: ${msg}` : msg); this.linha = linha; }
    }
    const falha = (msg, linha) => { throw new ErroAlg(msg, linha); };
    /** Palavras sem acento e em minúsculas: "Início", "INICIO" e "inicio" são a mesma. */
    const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

    const TIPOS = { inteiro: "i", real: "r", caractere: "c", caracter: "c", literal: "c", logico: "l" };
    const NOME_TIPO = { i: "inteiro", r: "real", c: "caractere", l: "logico" };
    const RESERVADAS = new Set(("algoritmo var const inicio fimalgoritmo escreva escreval leia se entao senao fimse escolha caso outrocaso fimescolha "
        + "enquanto faca fimenquanto repita ate fimrepita para de passo fimpara interrompa retorne funcao fimfuncao procedimento fimprocedimento "
        + "vetor matriz e ou xou nao mod div verdadeiro falso limpatela " + Object.keys(TIPOS).join(" ")).split(" "));

    // ---------- Leitura do texto ----------
    const LEX = /(\/\/[^\n]*)|(["“”][^"“”\n]*["“”])|(\d+(?:\.\d+)?)|([\p{L}_][\p{L}\p{N}_]*)|(<-|←|:=|<>|<=|>=|\.\.|[-–−+*/\\%^=<>()[\],:])|([\s;]+)|([\s\S])/gu;
    const lexer = (texto) => {
        const toks = [];
        let linha = 1;
        for (const m of texto.matchAll(LEX)) {
            const [t, com, txt, num, id, op, , ruim] = m;
            if (txt) toks.push({ k: "txt", v: txt.slice(1, -1), linha });
            else if (num) toks.push({ k: "num", v: num, linha });
            else if (id) {
                const n = norm(id);
                if (id.startsWith("_")) falha(`o nome ${id} deve começar com uma letra.`, linha);
                toks.push({ k: RESERVADAS.has(n) ? "pal" : "id", v: n, nome: id, linha });
            } else if (op) toks.push({ k: "op", v: { "←": "<-", "–": "-", "−": "-" }[op] || op, linha });
            else if (ruim && !com) falha(/["“”]/.test(ruim) ? "o texto começou com aspas e não terminou na mesma linha." : `não reconheço o símbolo ${ruim}`, linha);
            linha += (t.match(/\n/g) || []).length;
        }
        toks.push({ k: "fim", v: "", linha });
        return toks;
    };

    // ---------- Análise sintática ----------
    const mostra = (t) => (t.k === "fim" ? "o fim do texto" : t.k === "txt" ? `"${t.v}"` : t.nome || t.v);
    const compilar = (texto) => {
        const toks = lexer(texto), fontes = texto.split("\n");
        let p = 0;
        const ve = () => toks[p];
        const eh = (v) => (ve().k === "pal" || ve().k === "op") && ve().v === v;
        const pega = (v) => (eh(v) ? toks[p++] : null);
        // Falta algo no fim de uma linha: aponta essa linha, e não a seguinte.
        const linhaFalta = () => (p && ve().linha > toks[p - 1].linha ? toks[p - 1].linha : ve().linha);
        const exige = (v, oque = v.toUpperCase()) => {
            if (eh(v)) return toks[p++];
            if (ve().v === "," && toks[p - 1]?.k === "num") falha("use ponto, e não vírgula, nas casas decimais (3.5).", ve().linha);
            return falha(`esperava ${oque}, mas encontrei ${mostra(ve())}.`, linhaFalta());
        };
        const nome = (oque) => {
            const t = ve();
            if (t.k === "id") return toks[p++];
            return falha(t.k === "pal" ? `${t.nome} é palavra reservada: escolha outro nome para ${oque}.`
                : t.k === "num" ? `o nome de ${oque} não pode começar com número.` : `esperava o nome de ${oque}, mas encontrei ${mostra(t)}.`, linhaFalta());
        };

        // Expressões, da menor para a maior prioridade: XOU, OU, E, NAO, comparações, + -, * / \ MOD, sinal, ^.
        const bin = (sub, ops) => () => {
            let a = sub();
            while (ops.some(eh)) { const t = toks[p++]; a = { op: t.v, a, b: sub(), linha: t.linha }; }
            return a;
        };
        const primario = () => {
            const t = ve();
            if (t.k === "num") { p++; return { lit: t.v.includes(".") ? { t: "r", v: Number(t.v) } : { t: "i", v: Number(t.v) } }; }
            if (t.k === "txt") { p++; return { lit: { t: "c", v: t.v } }; }
            if (pega("verdadeiro")) return { lit: { t: "l", v: true } };
            if (pega("falso")) return { lit: { t: "l", v: false } };
            if (pega("(")) { const e = expr(); exige(")", "fechar o parêntese"); return e; }
            if (t.k === "id") {
                p++;
                if (eh("(")) return { fn: t.v, nome: t.nome, args: argumentos(), linha: t.linha };
                return { ref: t.v, nome: t.nome, idx: indices(), linha: t.linha };
            }
            return falha(`esperava um valor, mas encontrei ${mostra(t)}.`, linhaFalta());
        };
        const potencia = () => {
            const a = primario();
            const t = pega("^");
            return t ? { op: "^", a, b: unario(), linha: t.linha } : a;
        };
        const unario = () => {
            const t = pega("-");
            if (t) return { neg: unario(), linha: t.linha };
            return pega("+") ? unario() : potencia();
        };
        const produto = bin(unario, ["*", "/", "\\", "div", "mod", "%"]);
        const soma = bin(produto, ["+", "-"]);
        const compara = bin(soma, ["=", "<>", "<", "<=", ">", ">="]);
        const negacao = () => { const t = pega("nao"); return t ? { nao: negacao(), linha: t.linha } : compara(); };
        const expr = bin(bin(bin(negacao, ["e"]), ["ou"]), ["xou"]);
        const lista = (fim) => {
            const l = [];
            if (eh(fim)) return l;
            do l.push(expr()); while (pega(","));
            return l;
        };
        function argumentos() { exige("("); const l = lista(")"); exige(")", "fechar o parêntese"); return l; }
        function indices() {
            if (!pega("[")) return null;
            const l = lista("]");
            exige("]", "fechar o colchete");
            return l;
        }
        const alvo = () => { const t = nome("variável"); return { ref: t.v, nome: t.nome, idx: indices(), linha: t.linha }; };

        // Comandos
        const bloco = (fins, abre) => {
            const cmds = [];
            while (!fins.some(eh)) {
                if (ve().k === "fim" || (ve().k === "pal" && /^(fim|senao|ate|caso|outrocaso|inicio|funcao|procedimento)/.test(ve().v))) {
                    falha(`faltou ${fins.map((f) => f.toUpperCase()).join(" ou ")} para fechar ${abre.nome.toUpperCase()}${ve().k === "fim" ? "" : ` (encontrei ${mostra(ve())} na linha ${ve().linha})`}.`, abre.linha);
                }
                cmds.push(comando());
            }
            return cmds;
        };
        const comando = () => {
            const t = ve(), linha = t.linha;
            if (t.k === "id") {
                const prox = toks[p + 1];
                if (!(prox.v === "[" || prox.v === ":=" || prox.v === "<-")) {
                    if (prox.k === "op" && prox.v === "=") falha(`para guardar um valor use := ou <- (o = só compara). Exemplo: ${t.nome} := 10`, linha);
                    if (prox.k === "id" && prox.linha === linha) falha(`não conheço o comando ${t.nome}. Nomes de variáveis não podem ter espaço: use ${t.nome}_${prox.nome}.`, linha);
                    p++;
                    return { c: "chama", fn: t.v, nome: t.nome, args: eh("(") ? argumentos() : [], linha };
                }
                const a = alvo();
                if (!pega(":=") && !pega("<-")) falha("para guardar um valor use := ou <-.", linha);
                const e = expr();
                if (eh(",")) exige("fim do comando");
                return { c: "atrib", alvo: a, e, linha };
            }
            p++;
            switch (t.v) {
                case "escreva": case "escreval": {
                    const itens = [];
                    if (pega("(")) {
                        if (!eh(")")) do {
                            const it = { e: expr() };
                            if (pega(":")) { it.larg = expr(); if (pega(":")) it.casas = expr(); }
                            itens.push(it);
                        } while (pega(","));
                        exige(")", "fechar o parêntese");
                    }
                    return { c: "escreva", itens, nl: t.v === "escreval", linha };
                }
                case "leia": {
                    exige("(");
                    const alvos = [];
                    do alvos.push(alvo()); while (pega(","));
                    exige(")", "fechar o parêntese");
                    return { c: "leia", alvos, linha };
                }
                case "se": {
                    const cond = expr();
                    exige("entao");
                    const sim = bloco(["senao", "fimse"], t);
                    const nao = pega("senao") ? bloco(["fimse"], t) : [];
                    exige("fimse");
                    return { c: "se", cond, sim, nao, linha };
                }
                case "escolha": {
                    const e = expr(), casos = [];
                    let outro = null;
                    while (eh("caso")) {
                        const ct = toks[p++], vals = [];
                        do { const a = expr(); vals.push(pega("ate") ? { de: a, ate: expr() } : { de: a }); } while (pega(","));
                        casos.push({ vals, linha: ct.linha, cmds: bloco(["caso", "outrocaso", "fimescolha"], ct) });
                    }
                    if (pega("outrocaso")) outro = bloco(["fimescolha"], t);
                    exige("fimescolha");
                    return { c: "escolha", e, casos, outro, linha };
                }
                case "enquanto": {
                    const cond = expr();
                    exige("faca");
                    const cmds = bloco(["fimenquanto"], t);
                    p++;
                    return { c: "enquanto", cond, cmds, linha };
                }
                case "repita": {
                    const cmds = bloco(["ate", "fimrepita"], t), f = toks[p++];
                    return { c: "repita", cmds, cond: f.v === "ate" ? expr() : null, linha, linhaFim: f.linha };
                }
                case "para": {
                    const v = alvo();
                    exige("de"); const ini = expr();
                    exige("ate"); const fim = expr();
                    const passo = pega("passo") ? expr() : null;
                    exige("faca");
                    const cmds = bloco(["fimpara"], t);
                    p++;
                    return { c: "para", v, ini, fim, passo, cmds, linha };
                }
                case "interrompa": return { c: "interrompa", linha };
                case "limpatela": return { c: "limpatela", linha };
                case "retorne": return { c: "retorne", e: expr(), linha };
                default: return falha(`não esperava ${mostra(t)} aqui.`, linha);
            }
        };

        // Declarações
        const tipo = () => {
            const t = ve();
            if (t.k === "pal" && TIPOS[t.v]) { p++; return TIPOS[t.v]; }
            return falha(`esperava um tipo (inteiro, real, caractere ou logico), mas encontrei ${mostra(t)}.`, linhaFalta());
        };
        const limite = () => { const s = pega("-") ? -1 : 1, t = toks[p++]; if (t.k !== "num" || t.v.includes(".")) falha("os limites do vetor devem ser números inteiros, como [1..5].", t.linha); return s * Number(t.v); };
        /** "VETOR[1..3, 1..4] DE" -> [[1, 3], [1, 4]]; sem VETOR, null. */
        const dimensoes = () => {
            const vt = pega("vetor") || pega("matriz");
            if (!vt) return null;
            exige("[");
            const dims = [];
            do { const a = limite(); exige("..", "dois pontos seguidos (..) entre os limites"); const b = limite(); if (b < a) falha("o limite final do vetor é menor que o inicial.", vt.linha); dims.push([a, b]); } while (pega(","));
            exige("]", "fechar o colchete");
            exige("de");
            if (dims.reduce((x, [a, b]) => x * (b - a + 1), 1) > MAX_VETOR) falha(`o vetor é grande demais para o simulador (máximo de ${MAX_VETOR} posições).`, vt.linha);
            return dims;
        };
        const declaracoes = () => {
            const l = [];
            while (ve().k === "id") {
                const nomes = [];
                do nomes.push(nome("variável")); while (pega(","));
                if (ve().k === "id" && ve().linha === toks[p - 1].linha) falha(`nomes de variáveis não podem ter espaço: use ${toks[p - 1].nome}_${ve().nome}.`, ve().linha);
                exige(":", "dois-pontos e o tipo");
                const dims = dimensoes(), tp = tipo();
                nomes.forEach((n) => l.push({ n: n.v, nome: n.nome, t: tp, dims, linha: n.linha }));
            }
            return l;
        };
        const repetidos = (l) => { const s = new Set(); l.forEach((d) => { if (s.has(d.n)) falha(`${d.nome} foi declarado duas vezes.`, d.linha); s.add(d.n); }); };
        const parametros = () => {
            const l = [];
            if (!pega("(")) return l;
            while (!eh(")")) {
                const ref = !!pega("var"), nomes = [];
                do nomes.push(nome("parâmetro")); while (pega(","));
                exige(":", "dois-pontos e o tipo");
                const dims = dimensoes(), tp = tipo();
                nomes.forEach((n) => l.push({ n: n.v, nome: n.nome, t: tp, dims, ref, linha: n.linha }));
                pega(",");
            }
            exige(")");
            return l;
        };

        const prog = { nome: "", vars: [], consts: [], subs: {}, cmds: [], fontes };
        exige("algoritmo", "a palavra ALGORITMO no começo");
        if (ve().k === "txt") prog.nome = toks[p++].v;
        else falha('escreva o nome do algoritmo entre aspas: ALGORITMO "nome".', linhaFalta());
        while (!eh("inicio")) {
            const t = ve();
            if (pega("var")) prog.vars.push(...declaracoes());
            else if (pega("const")) {
                while (ve().k === "id") {
                    const n = nome("constante");
                    if (!pega("=") && !pega(":=")) exige("<-", "o sinal = e o valor da constante");
                    prog.consts.push({ n: n.v, nome: n.nome, e: expr(), linha: n.linha });
                }
            } else if (eh("funcao") || eh("procedimento")) {
                p++;
                const n = nome(t.v === "funcao" ? "função" : "procedimento");
                if (prog.subs[n.v]) falha(`${n.nome} foi definido duas vezes.`, n.linha);
                const s = { nome: n.nome, fn: t.v === "funcao", linha: t.linha, params: parametros(), vars: [] };
                if (s.fn) { exige(":", "dois-pontos e o tipo que a função devolve"); s.t = tipo(); }
                while (pega("var")) s.vars.push(...declaracoes());
                repetidos([...s.params, ...s.vars]);
                exige("inicio");
                s.cmds = bloco([s.fn ? "fimfuncao" : "fimprocedimento"], t);
                p++;
                prog.subs[n.v] = s;
            } else falha(t.k === "fim" ? "faltou INICIO antes dos comandos." : `esperava VAR, FUNCAO, PROCEDIMENTO ou INICIO, mas encontrei ${mostra(t)}.`, t.linha);
        }
        repetidos([...prog.vars, ...prog.consts]);
        const ini = toks[p++];
        prog.linhaInicio = ini.linha;
        prog.cmds = bloco(["fimalgoritmo"], ini);
        prog.palavras = new Set(toks.filter((t) => t.k === "pal").map((t) => t.v));
        return prog;
    };

    // ---------- Valores ----------
    const arred = (x) => Number(x.toPrecision(12));
    const texto = ({ t, v }) => (t === "l" ? (v ? "VERDADEIRO" : "FALSO") : t === "c" ? v : String(arred(v)));
    const numero = (v) => v.t === "i" || v.t === "r";
    /** Funções prontas: [tipos dos argumentos (n número, i inteiro, c texto), tipo do resultado ("=" repete o do 1º), cálculo]. */
    const FUNCOES = {
        abs: ["n", "=", Math.abs], int: ["n", "i", Math.trunc], quad: ["n", "=", (x) => x * x],
        raizq: ["n", "r", (x) => (x < 0 ? "não existe raiz quadrada real de número negativo." : Math.sqrt(x))],
        exp: ["nn", "r", (a, b) => a ** b],
        log: ["n", "r", (x) => (x <= 0 ? "o logaritmo só existe para números positivos." : Math.log10(x))],
        logn: ["n", "r", (x) => (x <= 0 ? "o logaritmo só existe para números positivos." : Math.log(x))],
        sen: ["n", "r", Math.sin], cos: ["n", "r", Math.cos], tan: ["n", "r", Math.tan], pi: ["", "r", () => Math.PI],
        randi: ["i", "i", (n) => Math.floor(Math.random() * n)],
        compr: ["c", "i", (s) => [...s].length],
        copia: ["cii", "c", (s, ini, n) => [...s].slice(Math.max(0, ini - 1), Math.max(0, ini - 1 + n)).join("")],
        maiusc: ["c", "c", (s) => s.toUpperCase()], minusc: ["c", "c", (s) => s.toLowerCase()],
        pos: ["cc", "i", (sub, s) => s.indexOf(sub) + 1],
        numpcarac: ["n", "c", (x) => String(arred(x))],
        caracpnum: ["c", "r", (s) => (s.trim() && Number.isFinite(Number(s)) ? Number(s) : `"${s}" não é um número.`)],
    };

    // ---------- Execução ----------
    const INTERROMPA = Symbol("interrompa");
    /** Máquina que executa o programa. passo() anda um comando e devolve "passo", "leia" ou "fim". */
    const criar = (fonte) => {
        const prog = compilar(fonte);
        const m = { prog, saida: [], teste: [], linha: 0, pedido: null, fim: false, passos: 0, cortado: false };
        let tamanho = 0, nivel = 0;
        const global = new Map();
        let escopo = global;

        const sai = (k, s) => {
            tamanho += s.length;
            if (tamanho > MAX_SAIDA) falha("o programa escreveu texto demais. Deve haver um laço sem fim.", m.linha);
            const u = m.saida.at(-1);
            if (u?.k === k) u.s += s; else m.saida.push({ k, s });
        };
        const registra = (linha, vals, extra = {}) => {
            if (m.teste.length >= MAX_TESTE) { m.cortado = true; return; }
            m.teste.push({ linha, vals: vals.map((c) => [c.nome, c.v === null ? "" : texto(c)]), ...extra });
        };
        const celula = (nome, t, v = t === "c" ? "" : t === "l" ? false : 0) => ({ nome, t, v });
        const declara = (mapa, d, prefixo = "") => {
            const nm = prefixo + d.nome;
            if (!d.dims) { mapa.set(d.n, celula(nm, d.t)); return; }
            const itens = new Map();
            mapa.set(d.n, { nome: nm, dims: d.dims, t: d.t, itens });
        };
        const guarda = (c, v, linha) => {
            if (c.constante) falha(`${c.nome} é constante e não pode mudar.`, linha);
            if (c.t === v.t || (c.t === "r" && v.t === "i")) { c.v = v.v; return; }
            falha(c.t === "i" && v.t === "r"
                ? `${c.nome} é inteiro e não pode receber um valor real (${texto(v)}). Declare como real ou use \\ ou INT().`
                : `${c.nome} é ${NOME_TIPO[c.t]} e não pode receber um valor ${NOME_TIPO[v.t]}.`, linha);
        };
        const acha = (n) => escopo.get(n) || global.get(n);

        /** Localiza a variável (ou a posição do vetor) de uma referência. */
        function* lugar(r) {
            const c = acha(r.ref);
            if (!c) falha(prog.subs[r.ref] ? `${r.nome} é um subalgoritmo: chame com parênteses, ${r.nome}().` : `a variável ${r.nome} não foi declarada.`, r.linha);
            if (!c.dims) return r.idx ? falha(`${r.nome} não é vetor: não use colchetes.`, r.linha) : c;
            if (!r.idx) falha(`${r.nome} é um vetor: diga a posição, como em ${r.nome}[${c.dims.map(([a]) => a).join(", ")}].`, r.linha);
            if (r.idx.length !== c.dims.length) falha(`${r.nome} pede ${c.dims.length} ${c.dims.length === 1 ? "índice" : "índices"}.`, r.linha);
            const ks = [];
            for (let j = 0; j < r.idx.length; j++) {
                const v = yield* avalia(r.idx[j]);
                if (v.t !== "i") falha("o índice do vetor deve ser inteiro.", r.linha);
                const [a, b] = c.dims[j];
                if (v.v < a || v.v > b) falha(`o índice ${v.v} está fora de ${r.nome}, que vai de ${a} a ${b}.`, r.linha);
                ks.push(v.v);
            }
            const k = ks.join(",");
            if (!c.itens.has(k)) c.itens.set(k, celula(`${c.nome}[${k}]`, c.t));
            return c.itens.get(k);
        }

        const opera = (op, a, b, linha) => {
            const real = a.t === "r" || b.t === "r", num = numero(a) && numero(b);
            if (op === "e" || op === "ou" || op === "xou") {
                if (a.t !== "l" || b.t !== "l") falha(`${op.toUpperCase()} liga duas condições. Escreva cada uma por inteiro, entre parênteses: (a > 1) ${op.toUpperCase()} (a < 9).`, linha);
                return { t: "l", v: op === "e" ? a.v && b.v : op === "ou" ? a.v || b.v : a.v !== b.v };
            }
            if (["=", "<>", "<", "<=", ">", ">="].includes(op)) {
                if (!num && a.t !== b.t) falha(`não dá para comparar ${NOME_TIPO[a.t]} com ${NOME_TIPO[b.t]}.`, linha);
                // Como no VisuAlg, maiúsculas e minúsculas são iguais na comparação de textos.
                const [x, y] = a.t === "c" ? [a.v.toLowerCase(), b.v.toLowerCase()] : num ? [arred(a.v), arred(b.v)] : [a.v, b.v];
                return { t: "l", v: { "=": x === y, "<>": x !== y, "<": x < y, "<=": x <= y, ">": x > y, ">=": x >= y }[op] };
            }
            if (op === "+" && a.t === "c" && b.t === "c") return { t: "c", v: a.v + b.v };
            if (!num) falha(op === "+" && (a.t === "c" || b.t === "c") ? "o + só junta texto com texto. No ESCREVA, separe texto e número com vírgula." : `a operação ${op.toUpperCase()} precisa de dois números.`, linha);
            if ("/\\%divmod".includes(op) && b.v === 0) falha("divisão por zero.", linha);
            const inteira = op === "\\" || op === "div" || op === "%" || op === "mod";
            if (inteira && real) falha(`${op.toUpperCase()} só funciona com números inteiros.`, linha);
            const v = { "+": () => a.v + b.v, "-": () => a.v - b.v, "*": () => a.v * b.v, "/": () => a.v / b.v, "\\": () => Math.trunc(a.v / b.v), div: () => Math.trunc(a.v / b.v), "%": () => a.v % b.v, mod: () => a.v % b.v, "^": () => a.v ** b.v }[op]();
            if (!Number.isFinite(v)) falha("o resultado é grande demais ou não existe.", linha);
            const t = op === "/" || real || (op === "^" && b.v < 0) ? "r" : "i";
            if (t === "i" && !Number.isSafeInteger(v)) falha("o número inteiro ficou grande demais.", linha);
            return { t, v };
        };

        function* avalia(e) {
            if (e.lit) return e.lit;
            if (e.op) { const a = yield* avalia(e.a), b = yield* avalia(e.b); return opera(e.op, a, b, e.linha); }
            if (e.nao) { const v = yield* avalia(e.nao); return v.t === "l" ? { t: "l", v: !v.v } : falha("NAO precisa de uma condição.", e.linha); }
            if (e.neg) { const v = yield* avalia(e.neg); return numero(v) ? { t: v.t, v: -v.v } : falha("o sinal de menos precisa de um número.", e.linha); }
            if (e.ref) {
                if (e.ref === "pi" && !acha("pi")) return { t: "r", v: Math.PI };
                const c = yield* lugar(e);
                return { t: c.t, v: c.v };
            }
            if (prog.subs[e.fn]) {
                if (!prog.subs[e.fn].fn) falha(`${e.nome} é procedimento e não devolve valor: chame sozinho na linha.`, e.linha);
                return yield* chama(e);
            }
            const f = Object.hasOwn(FUNCOES, e.fn) && FUNCOES[e.fn];
            if (!f) falha(`não conheço a função ${e.nome}.`, e.linha);
            if (e.args.length !== f[0].length) falha(`${e.nome} pede ${f[0].length} ${f[0].length === 1 ? "valor" : "valores"}.`, e.linha);
            const vs = [];
            for (let j = 0; j < e.args.length; j++) {
                const v = yield* avalia(e.args[j]), quer = f[0][j];
                if (quer === "c" ? v.t !== "c" : quer === "i" ? v.t !== "i" : !numero(v)) falha(`o ${j + 1}º valor de ${e.nome} deve ser ${{ c: "caractere", i: "inteiro", n: "número" }[quer]}.`, e.linha);
                vs.push(v);
            }
            const r = f[2](...vs.map((v) => v.v)), t = f[1] === "=" ? vs[0].t : f[1];
            if (t !== "c" && typeof r === "string") falha(r, e.linha);
            return { t, v: r };
        }

        function* chama(e) {
            const s = prog.subs[e.fn];
            if (!s) falha(`não conheço o comando ${e.nome}.`, e.linha);
            if (e.args.length !== s.params.length) falha(`${s.nome} pede ${s.params.length} ${s.params.length === 1 ? "parâmetro" : "parâmetros"} e recebeu ${e.args.length}.`, e.linha);
            if (nivel >= MAX_CHAMADAS) falha(`${s.nome} chamou a si mesmo mais de ${MAX_CHAMADAS} vezes. Falta o caso de parada?`, e.linha);
            const novo = new Map(), cels = [];
            for (let j = 0; j < s.params.length; j++) {
                const q = s.params[j], a = e.args[j];
                if (q.dims) {
                    const c = a.ref && !a.idx && acha(a.ref);
                    if (!c?.dims || c.t !== q.t || String(c.dims) !== String(q.dims)) falha(`${q.nome} pede um vetor do mesmo tamanho e tipo, sem colchetes na chamada.`, e.linha);
                    // Por referência, é o mesmo vetor; por valor, uma cópia.
                    const nm = `${s.nome}.${q.nome}`;
                    novo.set(q.n, q.ref ? c : { ...c, nome: nm, itens: new Map([...c.itens].map(([k, x]) => [k, celula(`${nm}[${k}]`, x.t, x.v)])) });
                } else if (q.ref) {
                    if (!a.ref) falha(`${q.nome} é passado por referência: use uma variável, e não um valor.`, e.linha);
                    const c = yield* lugar(a);
                    if (c.constante || c.t !== q.t) falha(`${q.nome} por referência pede uma variável do tipo ${NOME_TIPO[q.t]}.`, e.linha);
                    novo.set(q.n, c);
                } else {
                    const c = celula(`${s.nome}.${q.nome}`, q.t);
                    guarda(c, yield* avalia(a), e.linha);
                    novo.set(q.n, c);
                    cels.push(c);
                }
            }
            s.vars.forEach((d) => declara(novo, d, `${s.nome}.`));
            if (cels.length) registra(s.linha, cels);
            const antes = escopo;
            escopo = novo;
            nivel++;
            const r = yield* bloco(s.cmds);
            nivel--;
            escopo = antes;
            m.linha = e.linha;
            if (r === INTERROMPA) falha("INTERROMPA só funciona dentro de um laço.", s.linha);
            if (!s.fn) return r ? falha("procedimento não usa RETORNE.", s.linha) : null;
            if (!r) falha(`a função ${s.nome} terminou sem RETORNE.`, s.linha);
            const c = celula(`o retorno de ${s.nome}`, s.t);
            guarda(c, r.valor, r.linha);
            return { t: s.t, v: c.v };
        }

        function* condicao(e, linha, vals = []) {
            const v = yield* avalia(e);
            if (v.t !== "l") falha("a condição deve ser verdadeira ou falsa, como em nota >= 7.", linha);
            registra(linha, vals, { cond: v.v });
            return v.v;
        }
        function* pausa(linha) {
            if (++m.passos > MAX_PASSOS) falha(`o programa passou de ${MAX_PASSOS.toLocaleString("pt-BR")} passos. Deve haver um laço sem fim.`, linha);
            m.linha = linha;
            yield "passo";
        }
        function* bloco(cmds) {
            for (const c of cmds) {
                yield* pausa(c.linha);
                const r = yield* executa(c);
                if (r) return r;
            }
            return null;
        }
        const converte = (t, s) => {
            const x = s.trim().replace(",", ".");
            if (t === "c") return { t, v: s };
            if (t === "l") return /^(v|verdadeiro|f|falso)$/i.test(x) ? { t, v: /^v/i.test(x) } : null;
            if (!/^[-+]?\d+(\.\d+)?$/.test(x) || (t === "i" && x.includes("."))) return null;
            return { t, v: Number(x) };
        };

        function* executa(c) {
            switch (c.c) {
                case "atrib": {
                    const v = yield* avalia(c.e), cel = yield* lugar(c.alvo);
                    guarda(cel, v, c.linha);
                    registra(c.linha, [cel]);
                    return null;
                }
                case "escreva": {
                    let s = "";
                    for (const it of c.itens) {
                        const v = yield* avalia(it.e);
                        const larg = it.larg && (yield* avalia(it.larg)), casas = it.casas && (yield* avalia(it.casas));
                        if (larg && larg.t !== "i") falha("a largura deve ser um número inteiro.", c.linha);
                        if (casas && (!numero(v) || casas.t !== "i" || casas.v < 0 || casas.v > 15)) falha("as casas decimais valem só para números e vão de 0 a 15.", c.linha);
                        const x = casas ? v.v.toFixed(casas.v) : texto(v);
                        // Como no VisuAlg: um espaço antes de números e lógicos; com largura, alinha à direita.
                        s += larg ? (v.t === "c" ? x.padEnd(Math.min(larg.v, 200)) : x.padStart(Math.min(larg.v, 200))) : v.t === "c" ? x : ` ${x}`;
                    }
                    sai("out", s + (c.nl ? "\n" : ""));
                    registra(c.linha, [], { saida: s });
                    return null;
                }
                case "leia": {
                    for (const a of c.alvos) {
                        const cel = yield* lugar(a);
                        if (cel.constante) falha(`${cel.nome} é constante e não pode mudar.`, c.linha);
                        let v = null, erro = "";
                        while (!v) {
                            m.pedido = { nome: cel.nome, tipo: NOME_TIPO[cel.t], erro };
                            const s = yield "leia";
                            v = converte(cel.t, s);
                            erro = `"${s}" não é um valor ${NOME_TIPO[cel.t]} para ${cel.nome}.`;
                            if (v) sai("in", `${s}\n`);
                        }
                        m.pedido = null;
                        cel.v = v.v;
                        registra(c.linha, [cel]);
                    }
                    return null;
                }
                case "se": return yield* bloco((yield* condicao(c.cond, c.linha)) ? c.sim : c.nao);
                case "escolha": {
                    const v = yield* avalia(c.e);
                    for (const k of c.casos) for (const { de, ate } of k.vals) {
                        const a = yield* avalia(de);
                        const bate = ate ? opera(">=", v, a, k.linha).v && opera("<=", v, yield* avalia(ate), k.linha).v : opera("=", v, a, k.linha).v;
                        if (bate) { registra(k.linha, [], { cond: true }); return yield* bloco(k.cmds); }
                    }
                    return c.outro ? yield* bloco(c.outro) : null;
                }
                case "enquanto":
                    while (yield* condicao(c.cond, c.linha)) {
                        const r = yield* bloco(c.cmds);
                        if (r === INTERROMPA) break;
                        if (r) return r;
                        yield* pausa(c.linha);
                    }
                    return null;
                case "repita":
                    for (;;) {
                        const r = yield* bloco(c.cmds);
                        if (r === INTERROMPA) break;
                        if (r) return r;
                        yield* pausa(c.linhaFim);
                        if (c.cond && (yield* condicao(c.cond, c.linhaFim))) break;
                    }
                    return null;
                case "para": {
                    const cel = yield* lugar(c.v), ini = yield* avalia(c.ini), fim = yield* avalia(c.fim);
                    const passo = c.passo ? yield* avalia(c.passo) : { t: "i", v: 1 };
                    if (cel.t !== "i") falha(`a variável do PARA (${cel.nome}) deve ser inteira.`, c.linha);
                    if ([ini, fim, passo].some((x) => x.t !== "i")) falha("o início, o fim e o passo do PARA devem ser inteiros.", c.linha);
                    if (!passo.v) falha("o PASSO não pode ser zero.", c.linha);
                    for (let k = ini.v; passo.v > 0 ? k <= fim.v : k >= fim.v; k += passo.v) {
                        guarda(cel, { t: "i", v: k }, c.linha);
                        registra(c.linha, [cel]);
                        const r = yield* bloco(c.cmds);
                        if (r === INTERROMPA) break;
                        if (r) return r;
                        k = cel.v;
                        yield* pausa(c.linha);
                    }
                    return null;
                }
                case "interrompa": return INTERROMPA;
                case "limpatela": m.saida.length = 0; return null;
                case "retorne": return { valor: yield* avalia(c.e), linha: c.linha };
                default: { // chamada de subalgoritmo sozinha na linha
                    if (!prog.subs[c.fn] && !acha(c.fn)) falha(`não conheço o comando ${c.nome}.`, c.linha);
                    if (!prog.subs[c.fn]) falha(`${c.nome} é uma variável: faltou dizer o que fazer com ela.`, c.linha);
                    yield* chama(c);
                    return null;
                }
            }
        }

        function* principal() {
            for (const k of prog.consts) {
                const v = yield* avalia(k.e);
                global.set(k.n, { nome: k.nome, t: v.t, v: v.v, constante: true });
            }
            prog.vars.forEach((d) => declara(global, d));
            const r = yield* bloco(prog.cmds);
            if (r === INTERROMPA) falha("INTERROMPA só funciona dentro de um laço.", m.linha);
            if (r) falha("RETORNE só funciona dentro de uma função.", m.linha);
        }
        const it = principal();
        const avanca = (x) => {
            if (m.fim) return "fim";
            try {
                const r = it.next(x);
                if (r.done) { m.fim = true; m.pedido = null; return "fim"; }
                return r.value;
            } catch (e) {
                m.fim = true;
                m.pedido = null;
                if (e instanceof RangeError) throw new ErroAlg("o programa ficou grande demais para o simulador.", m.linha);
                throw e;
            }
        };
        m.passo = () => (m.pedido ? "leia" : avanca());
        m.responder = (s) => (m.pedido ? avanca(s) : "passo");
        /** Variáveis visíveis agora: [nome, valor]. */
        m.variaveis = () => {
            const l = [];
            const junta = (mapa) => mapa.forEach((c) => (c.dims ? c.itens.forEach((x) => l.push([x.nome, texto(x)])) : l.push([c.nome, texto(c)])));
            junta(global);
            if (escopo !== global) junta(escopo);
            return l;
        };
        return m;
    };

    /** Executa de uma vez com as entradas dadas. Nunca lança erro: devolve { m, erro, falta }. */
    const rodar = (fonte, entradas = []) => {
        const fila = [...entradas];
        let m = null;
        try {
            m = criar(fonte);
            for (let r = m.passo(); r !== "fim";) {
                if (r !== "leia") { r = m.passo(); continue; }
                if (m.pedido.erro) falha(m.pedido.erro, m.linha);
                if (!fila.length) return { m, erro: "", falta: true };
                r = m.responder(fila.shift());
            }
            return { m, erro: "", falta: false };
        } catch (e) {
            if (!(e instanceof ErroAlg)) throw e;
            return { m, erro: e.message, falta: false };
        }
    };
    const saidaTexto = (m) => m.saida.filter((x) => x.k === "out").map((x) => x.s).join("\n");

    globalThis.MATHACS_ALG = { compilar, criar, rodar, saidaTexto, norm, RESERVADAS, FUNCOES, ErroAlg };
})();
