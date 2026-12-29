"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { inspect } = require("node:util");
const vm = require("node:vm");
const { semPagina, comPagina } = require("./apoio");

const { MATHACS_SQL: SQL, MATHACS_ALGEBRA: ALGEBRA, MATHACS_DF: DF, MATHACS_ESCALA: ESCALA, MATHACS_CPU: CPU } =
    semPagina("sqlmini", "banco", "casos", "algebra", "modelagem", "transacoes", "arquitetura");
const { MATHACS_ALG: ALG } = semPagina("portugol", "listas", "algoritmos");

/** Toda solução do gabarito tem de passar na própria correção. */
const gabarito = (nome, lista, corrigir, solucao) => test(`gabarito: ${nome} (${lista.length} exercícios)`, () => {
    assert.ok(lista.length > 0);
    lista.forEach((d) => {
        const r = corrigir(d, d[solucao]);
        assert.ok(r.ok, `${d.pergunta}\n${r.msg}`);
    });
});
gabarito("SQL", SQL.DESAFIOS, SQL.corrigir, "sql");
gabarito("estudos de caso", SQL.CASOS.DESAFIOS, SQL.corrigir, "sql");
gabarito("álgebra relacional", ALGEBRA.DESAFIOS, ALGEBRA.corrigir, "sol");
gabarito("algoritmos", ALG.DESAFIOS, ALG.corrigir, "sol");
gabarito("listas do curso", ALG.LISTAS, ALG.corrigir, "sol");

test("respostas erradas são recusadas", () => {
    assert.equal(SQL.corrigir(SQL.DESAFIOS[0], "SELECT nome FROM empregado;").ok, false);
    assert.equal(SQL.corrigir(SQL.DESAFIOS[0], "SELEC nome").ok, false);
    assert.equal(ALG.corrigir(ALG.DESAFIOS[0], 'ALGORITMO "x"\nINICIO\nESCREVAL(0)\nFIMALGORITMO').ok, false);
});

test("SQL: alterações, restauração e NULL", () => {
    const banco = SQL.criar(SQL.ESQUEMA);
    const total = () => banco.rodar("SELECT COUNT(*) FROM dependente;")[0].linhas[0][0];
    const antes = total();
    assert.ok(antes > 0);
    banco.rodar("BEGIN; DELETE FROM dependente;");
    assert.equal(total(), 0);
    banco.rodar("ROLLBACK;");
    assert.equal(total(), antes);
    banco.rodar("DELETE FROM dependente;");
    banco.restaurar();
    assert.equal(total(), antes);
    // "= NULL" é um erro comum: o laboratório explica. No "<> 1", os sem gerente (NULL) ficam de fora.
    assert.match(banco.rodar("SELECT nome FROM empregado WHERE salario = NULL;")[0].erro, /IS NULL/);
    assert.equal(banco.rodar("SELECT nome FROM departamento WHERE matgerente <> 1;")[0].linhas.length, 3);
    assert.ok(banco.rodar("SELECT * FROM nao_existe;")[0].erro);
});

test("Portugol: laço, entrada e erro com a linha", () => {
    const rodar = (corpo, entradas = [], vars = "n, i, s: INTEIRO") => ALG.rodar(`ALGORITMO "t"\nVAR\n${vars}\nINICIO\n${corpo}\nFIMALGORITMO`, entradas);
    const soma = rodar("LEIA(n)\nPARA i DE 1 ATE n FACA\ns := s + i\nFIMPARA\nESCREVAL(s)", ["10"]);
    assert.equal(ALG.saidaTexto(soma.m).trim(), "55");
    assert.match(rodar("x := 1").erro, /Linha 5/);
    assert.equal(rodar("LEIA(n)").falta, true);
});

test("normalização: chave candidata e forma normal", () => {
    const r = DF.analisar("A, B, C", "A -> B\nB -> C", "");
    assert.equal(r.forma, "2FN");
    assert.equal(r.chaves.length, 1);
    assert.equal(DF.analisar("A, B", "A -> B", "").forma, "FNBC");
});

test("transações: ciclo no grafo de precedência", () => {
    assert.ok(ESCALA.rodar("R1(X) R2(X) W1(X) W2(X) C1 C2").ciclo);
    assert.ok(!ESCALA.rodar("R1(X) W1(X) C1 R2(X) W2(X) C2").ciclo);
});

test("CPU: programas de exemplo", () => {
    const executar = (nome) => {
        const cpu = CPU.criar(CPU.EXEMPLOS[nome]);
        while (cpu.passo());
        return cpu.mem;
    };
    assert.equal(executar("Soma C = A + B").C, 12);
    assert.equal(executar("Soma de 1 a N").TOTAL, 55);
    assert.equal(executar("Fatorial").FAT, 120);
});

test("Laboratório de JavaScript: mostra os valores como o console do Node.js", () => {
    const { janela } = comPagina("tutorial-javascript", "jslab");
    const valores = vm.runInContext(`
        class Conta { #saldo = 1; constructor() { this.dono = "Ana"; } get saldo() { return this.#saldo; } }
        class Especial extends Conta {}
        [1.5, -0, 10n, null, undefined, true, [], {}, [1, "a", "d'água", [2, [3, [4]]]], { a: 1, "b c": "x", lápis: 30, f() {} },
         new Map([["azul", 2]]), new Set([1, 2]), new Set(), new Conta(), Conta, Especial, () => 1, { get x() { return 1; } },
         [{ nome: "Ana", nota: 9, turma: "A" }, { nome: "Bia", nota: 4, turma: "B" }], { a: { b: { c: { d: 1 } } } }]`, janela);
    for (const v of valores) assert.equal(janela.MATHACS.jslab.mostrar(v), inspect(v));
    assert.equal(janela.MATHACS.jslab.mostrar("solto"), "solto");
    const ciclo = {};
    ciclo.eu = ciclo;
    assert.equal(janela.MATHACS.jslab.mostrar(ciclo), "{ eu: [Circular] }");
});
