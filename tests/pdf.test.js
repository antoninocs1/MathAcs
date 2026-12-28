"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { comPagina } = require("./apoio");

test("PDF: o botão imprime com tudo aberto em tema claro e depois restaura", () => {
    const p = comPagina("tutorial-algebra", "icons", "pdf");
    const raiz = p.document.documentElement;
    raiz.setAttribute("data-theme", "dark");
    const abertos = () => p.document.querySelectorAll("details").filter((d) => d.hasAttribute("open")).length;
    const total = p.document.querySelectorAll("details").length, antes = abertos();
    assert.ok(total > antes);

    let folha = null;
    p.janela.print = () => {
        p.avisar("beforeprint");
        folha = { tema: raiz.getAttribute("data-theme"), abertos: abertos() };
        p.avisar("afterprint");
    };
    p.clicar(".btn-pdf");
    assert.deepEqual(folha, { tema: "light", abertos: total });
    assert.equal(raiz.getAttribute("data-theme"), "dark");
    assert.equal(abertos(), antes);
});

test("PDF: laboratório e exercícios interativos ficam fora da folha", () => {
    const p = comPagina("tutorial-algebra", "icons", "pdf");
    const fora = p.document.querySelectorAll(".tut").filter((c) => c.classList.contains("so-tela")).map((c) => c.id);
    assert.deepEqual(fora, ["al-exercicios", "al-lab"]);
    assert.ok(p.document.querySelectorAll('.tut-toc [data-ir="al-lab"]').every((a) => a.classList.contains("so-tela")));
});
