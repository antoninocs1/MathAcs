// Apoio dos testes: carrega os módulos do hub no Node, sem navegador e sem dependências.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const RAIZ = path.join(__dirname, "..");
const ler = (arquivo) => fs.readFileSync(path.join(RAIZ, arquivo), "utf8");

/** Módulos que funcionam sem página (interpretadores e corretores): devolve o global deles. */
const semPagina = (...modulos) => {
    const ctx = vm.createContext({});
    modulos.forEach((m) => vm.runInContext(ler(`hub/${m}.js`), ctx, { filename: `hub/${m}.js` }));
    return ctx;
};

/**
 * Página mínima para as ferramentas: um elemento falso para cada id do index.html, com o valor inicial.
 * Só tem o que as ferramentas testadas usam. A tabela de coeficientes dos sistemas é lida do HTML gerado.
 */
const comPagina = (...modulos) => {
    const elementos = new Map();
    const novo = (id, value = "") => {
        const ouvintes = {};
        return {
            id, value, innerHTML: "", hidden: false, dataset: {}, selectedOptions: [{ textContent: "" }],
            classList: { add() {}, remove() {}, toggle() {} },
            setAttribute() {},
            addEventListener: (tipo, fn) => (ouvintes[tipo] ??= []).push(fn),
            disparar: (tipo, ev = {}) => (ouvintes[tipo] || []).forEach((fn) => fn(ev)),
            querySelectorAll: () => [],
            querySelector(seletor) {
                const [, i, j] = /data-i="(\d+)"\]\[data-j="(\d+)"/.exec(seletor);
                return { value: new RegExp(`data-i="${i}" data-j="${j}" value="([^"]*)"`).exec(this.innerHTML)[1] };
            },
        };
    };
    for (const [tag, id] of ler("index.html").matchAll(/<\w+[^>]*\sid="([^"]+)"[^>]*>/g)) {
        elementos.set(id, novo(id, /\svalue="([^"]*)"/.exec(tag)?.[1]));
    }
    const document = {
        getElementById: (id) => elementos.get(id) ?? null,
        querySelectorAll: () => [],
        addEventListener() {},
    };
    const ctx = vm.createContext({ document });
    ctx.window = ctx;
    ["numeros", ...modulos].forEach((m) => vm.runInContext(ler(`hub/${m}.js`), ctx, { filename: `hub/${m}.js` }));
    return { M: ctx.MATHACS, $: (id) => elementos.get(id) };
};

/** Texto do HTML, sem as marcações e com espaços simples. */
const texto = (html) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;|\s+/g, " ").trim();

module.exports = { RAIZ, ler, semPagina, comPagina, texto };
