// Confere se os arquivos do app combinam entre si: ids, links, lista offline e versão.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, ler } = require("./apoio");

const index = ler("index.html");
const secoes = [...index.matchAll(/<section[^>]*\sid="page-([\w-]+)"[^>]*\sdata-arquivo="([^"]+)"/g)].map(([, id, arquivo]) => ({ id, arquivo }));
const todos = (re, html) => [...html.matchAll(re)].map((m) => m[1]);
const ids = (html) => todos(/\sid="([^"]+)"/g, html);

test("cada tutorial tem um arquivo e uma seção", () => {
    assert.deepEqual(secoes.map((s) => s.arquivo).sort(), fs.readdirSync(path.join(RAIZ, "tutoriais")).map((f) => `tutoriais/${f}`).sort());
    // Sem esta linha o tutorial não abre quando o app é usado como arquivo.
    secoes.forEach((s) => assert.match(ler(s.arquivo), /parent\.postMessage\(/, s.arquivo));
});

test("ids não se repetem", () => {
    const lista = [index, ...secoes.map((s) => ler(s.arquivo))].flatMap(ids);
    assert.deepEqual(lista.filter((id, i) => lista.indexOf(id) !== i), []);
});

test("links internos levam à página certa", () => {
    const dono = new Map();
    // No index.html, cada id pertence à última <section class="page"> aberta antes dele.
    index.split(/(?=<section class="[^"]*\bpage\b)/).forEach((parte) => {
        const pagina = /^<section[^>]*\sid="(?:page-)?([\w-]+)"/.exec(parte)?.[1];
        ids(parte).forEach((id) => dono.set(id, pagina));
    });
    secoes.forEach((s) => ids(ler(s.arquivo)).forEach((id) => dono.set(id, s.id)));
    const paginas = new Set(["home", ...todos(/\sid="page-([\w-]+)"/g, index)]);
    [["index.html", index], ...secoes.map((s) => [s.arquivo, ler(s.arquivo)])].forEach(([arquivo, html]) => {
        for (const [tag] of html.matchAll(/<a\s[^>]*>/g)) {
            const pagina = /\shref="#([^"]+)"/.exec(tag)?.[1], alvo = /\sdata-ir="([^"]+)"/.exec(tag)?.[1];
            if (pagina) assert.ok(paginas.has(pagina), `${arquivo}: ${tag}`);
            if (alvo) assert.equal(dono.get(alvo), pagina, `${arquivo}: ${tag}`);
        }
    });
});

test("o modo offline guarda tudo o que o app usa", () => {
    const lista = new Set(todos(/^ {4}"([^"]+)",$/gm, ler("sw.js").replace(/\r/g, "")));
    const usados = [...todos(/(?:src|href)="((?:hub|assets)\/[^"?]+)/g, index), ...secoes.map((s) => s.arquivo)];
    assert.deepEqual(usados.filter((f) => !lista.has(f)), []);
    assert.deepEqual([...lista].filter((f) => !fs.existsSync(path.join(RAIZ, f))), []);
});

test("a versão é a mesma em todos os arquivos", () => {
    const versao = /const APP_VERSION = "([\d.]+)"/.exec(ler("hub/hub.js"))[1];
    assert.equal(/const VERSION = "([\d.]+)"/.exec(ler("sw.js"))[1], versao);
    assert.equal(/\*\*Versão ([\d.]+)\*\*/.exec(ler("README.md"))[1], versao);
    assert.equal(JSON.parse(ler("package.json")).version, `${versao.split(".").map(Number).join(".")}.0`);
    assert.deepEqual([...new Set(todos(/\?v=([\d.]+)"/g, index))], [versao]);
});
