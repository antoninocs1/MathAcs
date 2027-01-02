// Busca da tela inicial: acha cartões por título, descrição e palavras-chave.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { ler } = require("./apoio");
const { Documento, Evento } = require("./pagina");

const abrir = () => {
    const document = new Documento(ler("index.html"));
    vm.runInContext(ler("hub/busca.js"), vm.createContext({ document }));
    const campo = document.getElementById("busca");
    return {
        document,
        buscar: (texto) => {
            campo.value = texto;
            campo.dispatchEvent(new Evento("input"));
            return document.querySelectorAll("#home .card").filter((c) => !c.hidden).map((c) => c.getAttribute("href"));
        },
        tecla: (key) => campo.dispatchEvent(new Evento("keydown", { key })),
        aviso: () => document.getElementById("busca-aviso").textContent,
    };
};

test("busca: ignora acentos e maiúsculas, aceita começo de palavra e exige todos os termos", () => {
    const { buscar } = abrir();
    assert.deepEqual(buscar("REDACAO"), ["#tutorial-redacao"]);
    assert.deepEqual(buscar("polimorf"), ["#tutorial-poo"]);
    assert.deepEqual(buscar("tutorial de python"), buscar("python"));
    assert.ok(buscar("python").includes("#tutorial-python"));
    assert.ok(buscar("sql").length >= 5);
    assert.deepEqual(buscar("sql deadlock"), ["#tutorial-transacoes"]);
});

test("busca: esconde grupos vazios, avisa quando não acha e volta ao normal ao limpar", () => {
    const p = abrir();
    const total = p.buscar("").length;
    const grupos = () => p.document.querySelectorAll("#home .home-grupo").filter((g) => !g.hidden).length;
    const antes = grupos();
    p.buscar("redação");
    assert.equal(grupos(), 1);
    assert.match(p.aviso(), /^1 resultado\. Enter abre: .*Redação/);
    assert.deepEqual(p.buscar("xyzxyz"), []);
    assert.match(p.aviso(), /Nada encontrado/);
    p.tecla("Escape");
    assert.equal(p.buscar("").length, total);
    assert.equal(grupos() >= antes, true);
    assert.equal(p.aviso(), "");
});

test("busca: Enter abre o tutorial com a palavra no título", () => {
    const p = abrir();
    for (const [texto, href] of [["java", "#tutorial-java"], ["javascript", "#tutorial-javascript"], ["orientada objetos", "#tutorial-poo"], ["scrum", "#tutorial-agil"], ["caso de uso", "#tutorial-analise"], ["trigger", "#tutorial-banco"], ["procedure", "#tutorial-banco"], ["flexbox", "#tutorial-web"], ["bootstrap", "#tutorial-web"]]) {
        let aberto = null;
        p.document.querySelectorAll("#home .card").forEach((c) => (c.click = () => { aberto ??= c.getAttribute("href"); }));
        p.buscar(texto);
        p.tecla("Enter");
        assert.equal(aberto, href, texto);
    }
});

test("busca: todo tutorial tem palavras-chave", () => {
    const { document } = abrir();
    const sem = document.querySelectorAll("#home .card").filter((c) => c.getAttribute("href").startsWith("#tutorial") && !c.dataset.busca);
    assert.deepEqual(sem.map((c) => c.getAttribute("href")), []);
});
