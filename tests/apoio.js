// Apoio dos testes: carrega os módulos do hub no Node, sem navegador e sem dependências.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { Documento, Evento } = require("./pagina");

const RAIZ = path.join(__dirname, "..");
const ler = (arquivo) => fs.readFileSync(path.join(RAIZ, arquivo), "utf8");
const rodar = (ctx, modulos) => modulos.forEach((m) => vm.runInContext(ler(`hub/${m}.js`), ctx, { filename: `hub/${m}.js` }));

/** Seções do index.html cujo texto fica num arquivo à parte. */
const secoes = () => [...ler("index.html").matchAll(/<section[^>]*\sid="page-([\w-]+)"[^>]*\sdata-arquivo="([^"]+)"/g)]
    .map(([, id, arquivo]) => ({ id, arquivo }));

/** Módulos que funcionam sem página (interpretadores e corretores): devolve os globais deles. */
const semPagina = (...modulos) => {
    const ctx = vm.createContext({});
    rodar(ctx, modulos);
    return ctx;
};

/** Abre a página de uma ferramenta com os módulos dados e devolve atalhos para usá-la como uma pessoa usaria. */
const comPagina = (pagina, ...modulos) => {
    const parte = secoes().find((s) => s.id === pagina);
    const inteira = new Documento(ler("index.html"));
    // Só a página testada fica no documento.
    const document = new Documento("");
    const el = inteira.getElementById(`page-${pagina}`);
    if (parte) el.innerHTML = ler(parte.arquivo).replace(/<script>[\s\S]*?<\/script>/g, "");
    el.hidden = false;
    document.append(el);

    const naJanela = {};
    const ctx = vm.createContext({
        document, Event: Evento, setTimeout, clearTimeout, location: { hash: "" }, confirm: () => true,
        matchMedia: () => ({ matches: false }),
        addEventListener: (tipo, fn) => (naJanela[tipo] ??= []).push(fn),
    });
    ctx.window = ctx;
    rodar(ctx, ["numeros"]);
    // No app, quem faz isto é o hub/carregador.js, depois de buscar o arquivo.
    const acoes = [];
    ctx.MATHACS.aoCarregar = (p, fn) => p === pagina && acoes.push(fn);
    ctx.MATHACS.carregar = () => Promise.resolve(true);
    rodar(ctx, modulos);
    acoes.forEach((fn) => fn(el));

    const $ = (id) => document.getElementById(id) ?? (() => { throw new Error(`sem #${id}`); })();
    return {
        M: ctx.MATHACS, $, document, janela: ctx,
        /** Dispara um evento da janela (beforeprint, afterprint…). */
        avisar: (tipo) => (naJanela[tipo] || []).forEach((fn) => fn()),
        /** Preenche os campos ({ id: valor }) e avisa a ferramenta. */
        preencher: (campos) => Object.entries(campos).forEach(([id, v]) => {
            const campo = $(id);
            if (typeof v === "boolean") campo.checked = v; else campo.value = v;
            if (campo.tag === "select" && campo.value !== String(v)) throw new Error(`#${id} não tem a opção ${v}`);
            campo.dispatchEvent(new Evento(campo.tag === "select" || typeof v === "boolean" ? "change" : "input"));
        }),
        clicar: (seletor) => (document.querySelector(seletor) ?? (() => { throw new Error(`sem ${seletor}`); })()).click(),
        texto: (id) => $(id).innerHTML.replace(/<[^>]*>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim(),
    };
};

module.exports = { RAIZ, ler, secoes, semPagina, comPagina };
