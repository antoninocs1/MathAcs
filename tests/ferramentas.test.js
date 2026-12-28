"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { comPagina, texto } = require("./apoio");

const tem = (html, ...partes) => partes.forEach((p) => assert.ok(texto(html).includes(p), `esperava "${p}" em: ${texto(html).slice(0, 600)}`));

test("equação do 2º grau", async (t) => {
    const { $ } = comPagina("equacao");
    const resolver = (a, b, c) => {
        Object.entries({ a, b, c }).forEach(([k, v]) => ($(`eq-${k}`).value = v));
        $("eq-a").disparar("input");
        return $("eq-out").innerHTML;
    };
    await t.test("raízes racionais", () => tem(resolver("1", "-5", "6"), "x′ 2 ", "x″ 3 ", "Soma S = −b/a 5", "Produto P = c/a 6"));
    // O n7 multiplicava por a em vez de dividir: com a ≠ 1 o erro apareceria.
    await t.test("divide por 2a", () => tem(resolver("2", "-6", "4"), "x′ 1 ", "x″ 2 "));
    await t.test("raiz dupla", () => tem(resolver("1", "-4", "4"), "Δ = 0", "x′ 2 ", "x″ 2 "));
    await t.test("raízes complexas", () => tem(resolver("1", "2", "5"), "−1 − 2i", "−1 + 2i"));
    await t.test("a = 0 vira 1º grau", () => tem(resolver("0", "2", "-8"), "1º grau", "x = −c/b 4"));
    await t.test("sem solução", () => tem(resolver("0", "0", "3"), "não tem solução"));
});

test("sistemas lineares", async (t) => {
    const { $ } = comPagina("sistemas");
    const exemplo = (nome, metodo = "gauss") => {
        $("sl-metodo").value = metodo;
        $("sl-exemplo").value = nome;
        $("sl-exemplo").disparar("change");
        return $("sl-out").innerHTML;
    };
    for (const metodo of ["pratico", "gauss", "jordan", "cramer"]) {
        // 2x + y = 3 e x − 2y = 4 → x = 2, y = −1
        await t.test(`2 × 2 por ${metodo}`, () => tem(exemplo("2", metodo), "SPD", "det A = −5", "x₁ 2", "x₂ −1"));
    }
    await t.test("possível e indeterminado", () => tem(exemplo("spi"), "SPI", "det A = 0"));
    await t.test("impossível", () => tem(exemplo("si"), "SI", "det A = 0"));
});

test("matemática financeira: juros", async (t) => {
    const { $ } = comPagina("financeira");
    const calcular = (p, calc, valores) => {
        Object.entries({ calc, iu: "mes", nu: "mes", ...valores }).forEach(([k, v]) => ($(`${p}-${k}`).value = v));
        const aba = { js: "simples", jc: "compostos" }[p];
        $("fi-modo").disparar("click", { target: { closest: () => ({ dataset: { modo: aba } }) } });
        return $(`${p}-out`).innerHTML;
    };
    await t.test("simples: montante", () => tem(calcular("js", "m", { c: "1000", i: "2", n: "12" }), "M = R$ 1.240,00"));
    await t.test("compostos: montante", () => tem(calcular("jc", "m", { c: "1000", i: "2", n: "12" }), "M = R$ 1.268,24"));
    await t.test("compostos: taxa", () => tem(calcular("jc", "i", { c: "1000", m: "1210", n: "2" }), "i = 10%"));
    await t.test("prazo em anos com taxa mensal", () => tem(calcular("jc", "m", { c: "1000", i: "1", n: "1", nu: "ano" }), "M = R$ 1.126,83"));
    await t.test("campo vazio avisa", () => tem(calcular("js", "m", { c: "", i: "2", n: "12" }), "Preencha: capital"));
});
