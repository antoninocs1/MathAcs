// Busca dentro das páginas (hub/recolher.js): onde o termo aparece, sem diferenciar acentos nem maiúsculas.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { ler } = require("./apoio");

const carregar = () => {
    const M = { aoCarregar() {} };
    const nada = { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null };
    vm.runInContext(ler("hub/recolher.js"), vm.createContext({ window: { MATHACS: M, addEventListener() {} }, document: nada, localStorage: { getItem: () => null, setItem() {} }, setTimeout: (f) => f() }));
    const p = M.posicoes;
    M.posicoes = (...a) => [...p(...a)]; // o array vem de outro contexto do vm
    return M;
};

test("busca na página: ignora acentos e maiúsculas e devolve as posições no texto original", () => {
    const { posicoes } = carregar();
    assert.deepEqual(posicoes("Relação e relacao, RELAÇÃO!", "relacao"), [0, 10, 19]);
    assert.deepEqual(posicoes("Herança múltipla", "MULTI"), [8]);
    assert.deepEqual(posicoes("nada aqui", "java"), []);
    assert.deepEqual(posicoes("qualquer", "   "), []);
});

test("busca na página: emoji e letras compostas não deslocam as posições", () => {
    const { posicoes } = carregar();
    const texto = "✔ 😀 ação e açao";
    posicoes(texto, "acao").forEach((i) => assert.equal(texto.slice(i, i + 4).normalize("NFD").replace(/\p{M}/gu, ""), "acao"));
    assert.equal(posicoes(texto, "acao").length, 2);
});
