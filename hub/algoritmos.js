// Tutorial de Algoritmos (exemplos que rodam na página, teste de mesa automático e exercícios corrigidos) e a ferramenta Algoritmos (laboratório de Portugol).
(() => {
    const A = globalThis.MATHACS_ALG;

    // ---------- Exercícios ----------
    // casos: entradas digitadas e palavras ou números que devem aparecer na tela, nesta ordem (nao: não podem aparecer).
    // usa: palavras reservadas exigidas.
    const alg = (nome, vars, corpo, subs = "") => `ALGORITMO "${nome}"\n${vars ? `VAR\n${vars.split("\n").map((l) => `  ${l}`).join("\n")}\n` : ""}${subs ? `\n${subs}\n\n` : ""}INICIO\n${corpo.split("\n").map((l) => `  ${l}`).join("\n")}\nFIMALGORITMO`;
    const DESAFIOS = [
        { tema: "Sequência", pergunta: "Leia duas notas e escreva a média.",
            casos: [{ e: ["8", "10"], s: [9] }, { e: ["5", "6"], s: [5.5] }],
            sol: alg("media", "n1, n2, media: REAL", 'ESCREVAL("Digite as duas notas:")\nLEIA(n1, n2)\nmedia := (n1 + n2) / 2\nESCREVAL("Média:", media)') },
        { tema: "Sequência", pergunta: "Leia uma temperatura em Celsius e escreva em Fahrenheit (F = C × 9 / 5 + 32).",
            casos: [{ e: ["25"], s: [77] }, { e: ["-40"], s: [-40] }, { e: ["36.5"], s: [97.7] }],
            sol: alg("celsius", "c, f: REAL", 'ESCREVAL("Temperatura em Celsius:")\nLEIA(c)\nf := c * 9 / 5 + 32\nESCREVAL("Em Fahrenheit:", f)') },
        { tema: "Sequência", pergunta: "Leia A e B, troque os valores com uma variável auxiliar e escreva A e depois B.",
            casos: [{ e: ["8", "6"], s: [6, 8] }, { e: ["15", "40"], s: [40, 15] }],
            sol: alg("troca", "a, b, aux: REAL", 'LEIA(a, b)\naux := a\na := b\nb := aux\nESCREVAL("A:", a)\nESCREVAL("B:", b)') },
        { tema: "Sequência", pergunta: "Leia um total de segundos (inteiro) e escreva as horas, os minutos e os segundos, nesta ordem. Use \\ e MOD.",
            casos: [{ e: ["3725"], s: [1, 2, 5] }, { e: ["7384"], s: [2, 3, 4] }],
            sol: alg("tempo", "total, h, m, s: INTEIRO", 'LEIA(total)\nh := total \\ 3600\nm := (total MOD 3600) \\ 60\ns := total MOD 60\nESCREVAL(h, " h", m, " min", s, " s")') },
        { tema: "Decisão", pergunta: "Leia um número inteiro e escreva PAR ou IMPAR.",
            casos: [{ e: ["4"], s: ["PAR"], nao: ["IMPAR"] }, { e: ["7"], s: ["IMPAR"], nao: ["PAR"] }, { e: ["0"], s: ["PAR"], nao: ["IMPAR"] }],
            sol: alg("paridade", "n: INTEIRO", 'LEIA(n)\nSE n MOD 2 = 0 ENTAO\n  ESCREVAL("PAR")\nSENAO\n  ESCREVAL("IMPAR")\nFIMSE') },
        { tema: "Decisão", pergunta: "Leia uma média e escreva APROVADO (7 ou mais), RECUPERACAO (de 5 até menos de 7) ou REPROVADO (abaixo de 5).",
            casos: [{ e: ["7"], s: ["APROVADO"], nao: ["REPROVADO", "RECUPERACAO"] }, { e: ["6.9"], s: ["RECUPERACAO"], nao: ["APROVADO", "REPROVADO"] }, { e: ["5"], s: ["RECUPERACAO"], nao: ["APROVADO", "REPROVADO"] }, { e: ["4.9"], s: ["REPROVADO"], nao: ["APROVADO", "RECUPERACAO"] }],
            sol: alg("situacao", "media: REAL", 'LEIA(media)\nSE media >= 7 ENTAO\n  ESCREVAL("APROVADO")\nSENAO\n  SE media >= 5 ENTAO\n    ESCREVAL("RECUPERACAO")\n  SENAO\n    ESCREVAL("REPROVADO")\n  FIMSE\nFIMSE') },
        { tema: "Decisão", pergunta: "Leia três números e escreva somente o maior.",
            casos: [{ e: ["12", "35", "27"], s: [35], nao: [12, 27] }, { e: ["-5", "-9", "-7"], s: [-5], nao: [-9, -7] }, { e: ["14", "11", "14"], s: [14], nao: [11] }, { e: ["21", "22", "90"], s: [90], nao: [21, 22] }],
            sol: alg("maior", "a, b, c, maior: REAL", 'LEIA(a, b, c)\nmaior := a\nSE b > maior ENTAO\n  maior := b\nFIMSE\nSE c > maior ENTAO\n  maior := c\nFIMSE\nESCREVAL("Maior:", maior)') },
        { tema: "Decisão", pergunta: "Leia três lados e escreva EQUILATERO, ISOSCELES ou ESCALENO. Se não formarem triângulo, escreva INVALIDO.",
            casos: [{ e: ["3", "3", "3"], s: ["EQUILATERO"], nao: ["ISOSCELES", "ESCALENO", "INVALIDO"] }, { e: ["5", "8", "5"], s: ["ISOSCELES"], nao: ["EQUILATERO", "ESCALENO", "INVALIDO"] }, { e: ["3", "4", "5"], s: ["ESCALENO"], nao: ["EQUILATERO", "ISOSCELES", "INVALIDO"] }, { e: ["1", "2", "3"], s: ["INVALIDO"], nao: ["EQUILATERO", "ISOSCELES", "ESCALENO"] }, { e: ["2", "2", "9"], s: ["INVALIDO"], nao: ["EQUILATERO", "ISOSCELES", "ESCALENO"] }],
            sol: alg("triangulo", "a, b, c: REAL", 'LEIA(a, b, c)\nSE (a >= b + c) OU (b >= a + c) OU (c >= a + b) ENTAO\n  ESCREVAL("INVALIDO")\nSENAO\n  SE (a = b) E (b = c) ENTAO\n    ESCREVAL("EQUILATERO")\n  SENAO\n    SE (a = b) OU (b = c) OU (a = c) ENTAO\n      ESCREVAL("ISOSCELES")\n    SENAO\n      ESCREVAL("ESCALENO")\n    FIMSE\n  FIMSE\nFIMSE') },
        { tema: "Decisão", pergunta: "Com ESCOLHA, leia dois números e um operador (+, -, * ou /) e escreva o resultado. Outro operador: INVALIDO.",
            casos: [{ e: ["6", "3", "+"], s: [9] }, { e: ["6", "3", "-"], s: [3] }, { e: ["6", "3", "*"], s: [18] }, { e: ["6", "4", "/"], s: [1.5] }, { e: ["6", "3", "x"], s: ["INVALIDO"] }], usa: ["escolha"],
            sol: alg("calculadora", "a, b: REAL\nop: CARACTERE", 'LEIA(a, b, op)\nESCOLHA op\nCASO "+"\n  ESCREVAL(a + b)\nCASO "-"\n  ESCREVAL(a - b)\nCASO "*"\n  ESCREVAL(a * b)\nCASO "/"\n  ESCREVAL(a / b)\nOUTROCASO\n  ESCREVAL("INVALIDO")\nFIMESCOLHA') },
        { tema: "Repetição", pergunta: "Leia N e escreva a soma de 1 até N, com um laço.",
            casos: [{ e: ["10"], s: [55] }, { e: ["1"], s: [1] }, { e: ["100"], s: [5050] }],
            sol: alg("soma", "n, i, soma: INTEIRO", 'LEIA(n)\nsoma := 0\nPARA i DE 1 ATE n FACA\n  soma := soma + i\nFIMPARA\nESCREVAL("Soma:", soma)') },
        { tema: "Repetição", pergunta: "Leia um número e escreva os resultados da tabuada dele, de 1 a 10.",
            casos: [{ e: ["7"], s: [7, 14, 21, 28, 35, 42, 49, 56, 63, 70] }, { e: ["12"], s: [12, 24, 36, 48, 60, 72, 84, 96, 108, 120] }],
            sol: alg("tabuada", "n, i: INTEIRO", 'LEIA(n)\nPARA i DE 1 ATE 10 FACA\n  ESCREVAL(n, " x", i, " =", n * i)\nFIMPARA') },
        { tema: "Repetição", pergunta: "Leia notas até digitarem -1 (o flag) e escreva a média delas. Se não houver nota, escreva NENHUMA.",
            casos: [{ e: ["7", "8", "9", "-1"], s: [8] }, { e: ["10", "5", "-1"], s: [7.5] }, { e: ["-1"], s: ["NENHUMA"] }],
            sol: alg("media_flag", "nota, soma: REAL\nqtd: INTEIRO", 'soma := 0\nqtd := 0\nLEIA(nota)\nENQUANTO nota <> -1 FACA\n  soma := soma + nota\n  qtd := qtd + 1\n  LEIA(nota)\nFIMENQUANTO\nSE qtd = 0 ENTAO\n  ESCREVAL("NENHUMA")\nSENAO\n  ESCREVAL("Média:", soma / qtd)\nFIMSE') },
        { tema: "Repetição", pergunta: "Leia uma nota e repita a leitura enquanto ela não estiver entre 0 e 10. No fim, escreva a nota aceita.",
            casos: [{ e: ["15", "-3", "8.5"], s: [8.5] }, { e: ["6"], s: [6] }],
            sol: alg("validar", "nota: REAL", 'REPITA\n  ESCREVAL("Nota:")\n  LEIA(nota)\nATE (nota >= 0) E (nota <= 10)\nESCREVAL("Nota aceita:", nota)') },
        { tema: "Repetição", pergunta: "Leia N e escreva o fatorial de N. Lembre que 0! = 1.",
            casos: [{ e: ["5"], s: [120] }, { e: ["0"], s: [1] }, { e: ["10"], s: [3628800] }],
            sol: alg("fatorial", "n, i, fat: INTEIRO", 'LEIA(n)\nfat := 1\nPARA i DE 2 ATE n FACA\n  fat := fat * i\nFIMPARA\nESCREVAL("Fatorial:", fat)') },
        { tema: "Repetição", pergunta: "Leia um inteiro positivo e escreva SIM se ele for primo ou NAO se não for.",
            casos: [{ e: ["7"], s: ["SIM"], nao: ["NAO"] }, { e: ["9"], s: ["NAO"], nao: ["SIM"] }, { e: ["2"], s: ["SIM"], nao: ["NAO"] }, { e: ["1"], s: ["NAO"], nao: ["SIM"] }, { e: ["97"], s: ["SIM"], nao: ["NAO"] }],
            sol: alg("primo", "n, i, divisores: INTEIRO", 'LEIA(n)\ndivisores := 0\nPARA i DE 1 ATE n FACA\n  SE n MOD i = 0 ENTAO\n    divisores := divisores + 1\n  FIMSE\nFIMPARA\nSE divisores = 2 ENTAO\n  ESCREVAL("SIM")\nSENAO\n  ESCREVAL("NAO")\nFIMSE') },
        { tema: "Vetores e matrizes", pergunta: "Leia 5 números num vetor e escreva-os na ordem inversa.",
            casos: [{ e: ["11", "22", "33", "44", "55"], s: [55, 44, 33, 22, 11] }], usa: ["vetor"],
            sol: alg("inverso", "v: VETOR[1..5] DE REAL\ni: INTEIRO", 'PARA i DE 1 ATE 5 FACA\n  LEIA(v[i])\nFIMPARA\nPARA i DE 5 ATE 1 PASSO -1 FACA\n  ESCREVAL(v[i])\nFIMPARA') },
        { tema: "Vetores e matrizes", pergunta: "Leia 5 números num vetor e escreva o maior e, depois, a posição dele.",
            casos: [{ e: ["10", "50", "30", "20", "40"], s: [50, 2] }, { e: ["-8", "-6", "-9", "-7", "-4"], s: [-4, 5] }], usa: ["vetor"],
            sol: alg("maior_vetor", "v: VETOR[1..5] DE REAL\ni, onde: INTEIRO", 'PARA i DE 1 ATE 5 FACA\n  LEIA(v[i])\nFIMPARA\nonde := 1\nPARA i DE 2 ATE 5 FACA\n  SE v[i] > v[onde] ENTAO\n    onde := i\n  FIMSE\nFIMPARA\nESCREVAL("Maior:", v[onde])\nESCREVAL("Posição:", onde)') },
        { tema: "Vetores e matrizes", pergunta: "Leia uma matriz 2 × 3, linha por linha, e escreva a soma da linha 1 e depois a da linha 2.",
            casos: [{ e: ["8", "9", "10", "20", "30", "40"], s: [27, 90] }], usa: ["vetor"],
            sol: alg("soma_linhas", "m: VETOR[1..2, 1..3] DE REAL\nl, c: INTEIRO\nsoma: REAL", 'PARA l DE 1 ATE 2 FACA\n  PARA c DE 1 ATE 3 FACA\n    LEIA(m[l, c])\n  FIMPARA\nFIMPARA\nPARA l DE 1 ATE 2 FACA\n  soma := 0\n  PARA c DE 1 ATE 3 FACA\n    soma := soma + m[l, c]\n  FIMPARA\n  ESCREVAL("Soma da linha:", soma)\nFIMPARA') },
        { tema: "Vetores e matrizes", pergunta: "Leia 5 números num vetor, coloque em ordem crescente e escreva o vetor ordenado.",
            casos: [{ e: ["50", "10", "40", "20", "30"], s: [10, 20, 30, 40, 50] }, { e: ["5", "4", "3", "2", "2"], s: [2, 2, 3, 4, 5] }], usa: ["vetor"],
            sol: alg("ordenar", "v: VETOR[1..5] DE REAL\naux: REAL\ni, j: INTEIRO", 'PARA i DE 1 ATE 5 FACA\n  LEIA(v[i])\nFIMPARA\nPARA i DE 1 ATE 4 FACA\n  PARA j DE 1 ATE 5 - i FACA\n    SE v[j] > v[j + 1] ENTAO\n      aux := v[j]\n      v[j] := v[j + 1]\n      v[j + 1] := aux\n    FIMSE\n  FIMPARA\nFIMPARA\nPARA i DE 1 ATE 5 FACA\n  ESCREVAL(v[i])\nFIMPARA') },
        { tema: "Subalgoritmos", pergunta: "Crie uma FUNCAO que receba dois números e devolva o maior. Leia dois números e escreva o resultado.",
            casos: [{ e: ["35", "12"], s: [35], nao: [12] }, { e: ["-9", "-4"], s: [-4], nao: [-9] }], usa: ["funcao", "retorne"],
            sol: alg("funcao_maior", "x, y: REAL", 'LEIA(x, y)\nESCREVAL("Maior:", Maior(x, y))', "FUNCAO Maior(a, b: REAL): REAL\nINICIO\n  SE a > b ENTAO\n    RETORNE a\n  FIMSE\n  RETORNE b\nFIMFUNCAO") },
        { tema: "Subalgoritmos", pergunta: "Crie um PROCEDIMENTO que troque dois valores por referência. Leia A e B, chame-o e escreva A e depois B.",
            casos: [{ e: ["8", "6"], s: [6, 8] }, { e: ["15", "40"], s: [40, 15] }], usa: ["procedimento"],
            sol: alg("troca_ref", "a, b: REAL", 'LEIA(a, b)\nTrocar(a, b)\nESCREVAL("A:", a)\nESCREVAL("B:", b)', "PROCEDIMENTO Trocar(VAR x, y: REAL)\nVAR\n  aux: REAL\nINICIO\n  aux := x\n  x := y\n  y := aux\nFIMPROCEDIMENTO") },
        { tema: "Subalgoritmos", pergunta: "Crie uma FUNCAO recursiva para o N-ésimo número de Fibonacci (1, 1, 2, 3, 5, 8…). Leia N e escreva o valor.",
            casos: [{ e: ["1"], s: [1] }, { e: ["6"], s: [8] }, { e: ["12"], s: [144] }], usa: ["funcao", "retorne"],
            sol: alg("fibonacci", "n: INTEIRO", 'LEIA(n)\nESCREVAL("Fibonacci:", Fib(n))', "FUNCAO Fib(n: INTEIRO): INTEIRO\nINICIO\n  SE n <= 2 ENTAO\n    RETORNE 1\n  FIMSE\n  RETORNE Fib(n - 1) + Fib(n - 2)\nFIMFUNCAO") },
    ];
    const itens = (s) => (A.norm(s).match(/-?\d+(?:\.\d+)?|\p{L}+/gu) || []);
    const igual = (item, quer) => (typeof quer === "number" ? /\d/.test(item) && Math.abs(Number(item) - quer) < 0.01 : item === A.norm(quer));
    /** Roda a resposta em todos os casos do exercício. */
    const corrigir = (d, texto) => {
        let prog;
        try { prog = A.compilar(texto); } catch (e) {
            if (e instanceof A.ErroAlg) return { ok: false, msg: e.message };
            throw e;
        }
        const falta = (d.usa || []).find((w) => !prog.palavras.has(w) && !(w === "vetor" && prog.palavras.has("matriz")));
        if (falta) return { ok: false, msg: `O exercício pede o uso de ${falta.toUpperCase()}.` };
        for (const caso of d.casos) {
            const r = A.rodar(texto, caso.e), saida = r.m ? A.saidaTexto(r.m) : "", l = itens(saida);
            const base = { ok: false, caso, r };
            if (r.erro) return { ...base, msg: r.erro };
            if (r.falta) return { ...base, msg: `O programa pediu mais de ${caso.e.length} ${caso.e.length === 1 ? "valor" : "valores"} (variável ${r.m.pedido.nome}).` };
            let k = 0;
            l.forEach((x) => { if (k < caso.s.length && igual(x, caso.s[k])) k++; });
            if (k < caso.s.length) return { ...base, msg: `Com estas entradas, faltou aparecer ${caso.s[k]} na tela.` };
            const sobra = (caso.nao || []).find((q) => l.some((x) => igual(x, q)));
            if (sobra !== undefined) return { ...base, msg: `Com estas entradas, ${sobra} não deveria aparecer na tela.` };
        }
        return { ok: true, msg: `Certo! Passou ${d.casos.length === 1 ? "no teste" : `nos ${d.casos.length} testes`}.` };
    };

    const PRONTOS = {
        "Tabuada": { e: "7", t: DESAFIOS.find((d) => d.sol.includes('"tabuada"')).sol },
        "MDC de Euclides": { e: "48\n36", t: alg("mdc", "a, b, resto: INTEIRO", 'ESCREVAL("Digite dois inteiros:")\nLEIA(a, b)\nENQUANTO b <> 0 FACA\n  resto := a MOD b\n  a := b\n  b := resto\nFIMENQUANTO\nESCREVAL("MDC:", a)') },
        "Decimal para binário": { e: "13", t: alg("binario", "n: INTEIRO\nbin: CARACTERE", 'LEIA(n)\nbin := ""\nREPITA\n  bin := NUMPCARAC(n MOD 2) + bin\n  n := n \\ 2\nATE n = 0\nESCREVAL("Em binário: ", bin)') },
        "Palíndromo": { e: "arara", t: alg("palindromo", "s, inverso: CARACTERE\ni: INTEIRO", 'ESCREVAL("Digite uma palavra:")\nLEIA(s)\ninverso := ""\nPARA i DE COMPR(s) ATE 1 PASSO -1 FACA\n  inverso := inverso + COPIA(s, i, 1)\nFIMPARA\nESCREVAL("Ao contrário: ", inverso)\nSE s = inverso ENTAO\n  ESCREVAL("É palíndromo")\nSENAO\n  ESCREVAL("Não é palíndromo")\nFIMSE') },
        "Triângulo de asteriscos": { e: "5", t: alg("asteriscos", "n, l, c: INTEIRO", 'LEIA(n)\nPARA l DE 1 ATE n FACA\n  PARA c DE 1 ATE l FACA\n    ESCREVA("*")\n  FIMPARA\n  ESCREVAL("")\nFIMPARA') },
        "Adivinhe o número": { e: "", t: alg("adivinhe", "segredo, palpite, tentativas: INTEIRO", 'segredo := RANDI(100) + 1\ntentativas := 0\nESCREVAL("Pensei num número de 1 a 100.")\nREPITA\n  ESCREVAL("Seu palpite:")\n  LEIA(palpite)\n  tentativas := tentativas + 1\n  SE palpite < segredo ENTAO\n    ESCREVAL("É maior.")\n  FIMSE\n  SE palpite > segredo ENTAO\n    ESCREVAL("É menor.")\n  FIMSE\nATE palpite = segredo\nESCREVAL("Acertou! Tentativas:", tentativas)') },
    };
    Object.assign(A, { DESAFIOS, PRONTOS, corrigir });
    if (typeof document === "undefined") return;

    const $ = (id) => document.getElementById(id);
    const M = window.MATHACS, UI = globalThis.MATHACS_SQL.ui;

    // ---------- Peças de tela ----------
    const colorir = (texto) => texto.replace(/(\/\/[^\n]*)|("[^"\n]*")|(\d+(?:\.\d+)?)|([\p{L}_][\p{L}\p{N}_]*)|([\s\S])/gu, (t, com, txt, num, id) =>
        (com ? `<i class="sql-com">${M.esc(t)}</i>` : txt ? `<span class="sql-str">${M.esc(t)}</span>` : num ? `<span class="sql-num">${t}</span>`
            : id && A.RESERVADAS.has(A.norm(t)) ? `<b class="sql-pal">${t}</b>` : M.esc(t)));
    const console_ = (m) => `<pre class="pgl-tela" aria-label="Tela do programa">${m.saida.map((x) => (x.k === "in" ? `<b>${M.esc(x.s)}</b>` : M.esc(x.s))).join("") || " "}</pre>`;
    const testeMesa = (m) => {
        if (!m.teste.length) return "";
        const vistas = new Set(m.teste.flatMap((r) => r.vals.map(([n]) => n)));
        const cols = [...new Set([...m.prog.vars.map((d) => d.nome).filter((n) => vistas.has(n)), ...vistas])];
        const temCond = m.teste.some((r) => "cond" in r), temSaida = m.teste.some((r) => "saida" in r);
        return `<div class="mat-wrap"><table class="prob-table sql-tab pgl-mesa"><thead><tr><th>Linha</th><th>Comando</th>${cols.map((c) => `<th>${M.esc(c)}</th>`).join("")}${temCond ? "<th>Condição</th>" : ""}${temSaida ? "<th>Tela</th>" : ""}</tr></thead><tbody>${
            m.teste.map((r) => {
                const v = new Map(r.vals);
                return `<tr><td>${r.linha}</td><td class="pgl-cmd"><code>${M.esc(m.prog.fontes[r.linha - 1].replace(/\/\/.*/, "").trim())}</code></td>${cols.map((c) => `<td>${v.has(c) ? `<strong>${M.esc(v.get(c))}</strong>` : ""}</td>`).join("")}${
                    temCond ? `<td>${"cond" in r ? (r.cond ? '<span class="pgl-v">V</span>' : '<span class="pgl-f">F</span>') : ""}</td>` : ""}${temSaida ? `<td>${M.esc(r.saida ?? "")}</td>` : ""}</tr>`;
            }).join("")}</tbody></table></div>${m.cortado ? `<p class="calc-note">Só as primeiras ${m.teste.length} linhas aparecem.</p>` : ""}`;
    };
    const mesaAberta = (m, aberta) => (m.teste.length ? `<details class="pgl-det"${aberta ? " open" : ""}><summary>Teste de mesa (${m.teste.length} ${m.teste.length === 1 ? "linha" : "linhas"})</summary>${testeMesa(m)}</details>` : "");
    const resultado = (r, aberta = false) => `${r.m ? console_(r.m) : ""}${r.erro ? `<p class="calc-err">${M.esc(r.erro)}</p>` : ""}${r.falta ? `<p class="calc-err">O programa espera mais um valor, para ${M.esc(r.m.pedido.nome)}.</p>` : ""}${r.m ? mesaAberta(r.m, aberta) : ""}`;

    // ---------- Laboratório (página da ferramenta) ----------
    let preencher;
    /** Leva um algoritmo para o laboratório, também a partir do tutorial. */
    const abrir = async (texto, ent = "") => {
        location.hash = "#algoritmos";
        if (await M.carregar("algoritmos")) preencher(texto, ent);
    };
    M.aoCarregar("algoritmos", () => {
        const campo = $("pgl-texto"), entradas = $("pgl-entradas"), out = $("pgl-out");
        let m = null, fila = [], erro = "", mesa = false;
        const listaEntradas = (s) => (s.trim() ? s.replace(/\n+$/, "").split("\n") : []);
        const desenhar = () => {
            if (!m) { out.innerHTML = erro ? `<p class="calc-err">${M.esc(erro)}</p>` : ""; return; }
            const p = m.pedido, vars = m.variaveis();
            out.innerHTML = `
                <div class="cpu-painel">
                    <div><h4>Programa</h4><div class="mat-wrap"><ol class="cpu-prog pgl-prog">${m.prog.fontes.map((l, k) => `<li${k + 1 === m.linha && !m.fim ? ' class="cpu-atual" aria-current="step"' : ""}><code>${colorir(l) || " "}</code></li>`).join("")}</ol></div></div>
                    <div><h4>Tela</h4>${console_(m)}
                        ${p ? `<form id="pgl-form" class="pgl-form"><label for="pgl-valor">${M.esc(p.nome)} (${p.tipo})</label><input id="pgl-valor" class="sql-area" autocomplete="off" autocapitalize="off"${p.tipo === "inteiro" || p.tipo === "real" ? ' inputmode="text"' : ""}><button type="submit" class="btn-primary">Enter</button></form>` : ""}
                        ${p?.erro ? `<p class="calc-err">${M.esc(p.erro)}</p>` : ""}${erro ? `<p class="calc-err">${M.esc(erro)}</p>` : ""}
                        <h4>Variáveis</h4><div class="cpu-celulas">${vars.map(([n, v]) => `<span><b>${M.esc(n)}</b>${M.esc(v) || '""'}</span>`).join("") || "nenhuma"}</div>
                        ${m.fim && !erro ? '<p class="sql-msg">✔ O programa terminou.</p>' : ""}</div>
                </div>
                ${mesaAberta(m, mesa)}`;
            out.querySelector(".pgl-det")?.addEventListener("toggle", (ev) => (mesa = ev.target.open));
            const lista = out.querySelector(".pgl-prog"), atual = lista.querySelector(".cpu-atual");
            if (atual) lista.parentElement.scrollTop = Math.max(0, atual.offsetTop - lista.offsetTop - 120);
            const tela = out.querySelector(".pgl-tela");
            tela.scrollTop = tela.scrollHeight;
            $("pgl-form")?.addEventListener("submit", (ev) => {
                ev.preventDefault();
                const v = $("pgl-valor").value;
                tentar(() => { m.responder(v); if (!passoAPasso) ateParar(); });
            });
            $("pgl-valor")?.focus({ preventScroll: true });
        };
        let passoAPasso = false;
        /** Um passo; se o programa pede um valor e há entradas prontas, usa a próxima. */
        const andar = () => {
            if (m.pedido && fila.length && !m.pedido.erro) return m.responder(fila.shift());
            return m.passo();
        };
        const ateParar = () => { while (!m.fim) { if (andar() === "leia" && (!fila.length || m.pedido.erro)) break; } };
        const tentar = (f) => {
            erro = "";
            try {
                if (!m || m.fim) { m = null; m = A.criar(campo.value); fila = listaEntradas(entradas.value); }
                f();
            } catch (e) {
                if (!(e instanceof A.ErroAlg)) throw e;
                erro = e.message;
            }
            desenhar();
        };
        const zerar = () => { m = null; erro = ""; out.innerHTML = ""; };
        const executar = () => { passoAPasso = false; if (m && !m.passos) m = null; tentar(ateParar); };
        preencher = (texto, ent) => {
            campo.value = texto;
            entradas.value = ent;
            M.store.set("campo:pgl-texto", texto);
            M.store.set("campo:pgl-entradas", ent);
            zerar();
        };
        M.persist(["pgl-texto", "pgl-entradas"]);
        if (!campo.value.trim()) { campo.value = PRONTOS["MDC de Euclides"].t; entradas.value = PRONTOS["MDC de Euclides"].e; }
        [campo, entradas].forEach((c) => {
            c.addEventListener("input", zerar);
            c.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); zerar(); executar(); } });
        });
        $("pgl-rodar").addEventListener("click", executar);
        $("pgl-passo").addEventListener("click", () => { passoAPasso = true; tentar(() => { andar(); }); });
        $("pgl-reiniciar").addEventListener("click", zerar);
        $("pgl-exemplos").append(...Object.entries(PRONTOS).map(([n, x]) => UI.botao(n, "btn-ghost", () => abrir(x.t, x.e))));
    });

    M.aoCarregar("tutorial-algoritmos", (pagina) => {
        // ---------- Exemplos do tutorial ----------
        pagina.querySelectorAll("pre.sql-code").forEach((pre) => {
            const texto = pre.textContent.trim(), ent = (pre.dataset.entradas || "").split("|").filter(Boolean);
            pre.innerHTML = colorir(texto);
            if (!pre.hasAttribute("data-rodar")) return;
            const saida = document.createElement("div");
            saida.className = "sql-saida";
            saida.setAttribute("aria-live", "polite");
            saida.hidden = true;
            const barra = document.createElement("div");
            barra.className = "sql-barra";
            barra.append(
                UI.botao("▶ Executar", "btn-ghost", (b) => {
                    saida.hidden = !saida.hidden;
                    if (!saida.hidden) saida.innerHTML = `${ent.length ? `<p class="calc-note">Entradas usadas: ${M.esc(ent.join("; "))}</p>` : ""}${resultado(A.rodar(texto, ent), true)}`;
                    b.textContent = saida.hidden ? "▶ Executar" : "Fechar resultado";
                }),
                UI.botao("✎ Abrir no laboratório", "btn-ghost", () => abrir(texto, ent.join("\n"))),
            );
            pre.after(barra, saida);
        });

        // ---------- Exercícios e listas ----------
        const resumo = (e) => (e.length > 24 ? `${e.slice(0, 24).join("; ")}… (${e.length} valores)` : e.join("; ") || "nenhuma");
        [["pgl", DESAFIOS], ["pgll", A.LISTAS]].forEach(([p, lista]) => {
            UI.exercicios(p, lista,
                (d, texto) => {
                    const r = corrigir(d, texto);
                    return { ...r, html: r.caso ? `<p>Entradas do teste: <code>${M.esc(resumo(r.caso.e))}</code></p>${resultado(r.r)}` : "" };
                },
                (d) => `<pre class="sql-code">${colorir(d.sol)}</pre><p class="calc-note">Entradas usadas: ${M.esc(resumo(d.casos[0].e))}</p>${resultado(A.rodar(d.sol, d.casos[0].e))}`);
            $(`${p}-testar`).addEventListener("click", () => {
                const d = lista[Number($(`${p}-desafio`).value) || 0];
                abrir($(`${p}-resposta`).value.trim() || 'ALGORITMO "resposta"\nVAR\n\nINICIO\n\nFIMALGORITMO', d.casos[0].e.join("\n"));
            });
        });
    });
})();
