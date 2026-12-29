// Confere se os arquivos do app combinam entre si: ids, links, lista offline e versão.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { RAIZ, ler, ...apoio } = require("./apoio");

const index = ler("index.html");
const secoes = apoio.secoes();
const todos = (re, html) => [...html.matchAll(re)].map((m) => m[1]);
const ids = (html) => todos(/\sid="([^"]+)"/g, html);

test("cada ferramenta e cada tutorial tem um arquivo e uma seção", () => {
    assert.deepEqual(secoes.map((s) => s.arquivo).sort(), ["ferramentas", "tutoriais"].flatMap((pasta) => fs.readdirSync(path.join(RAIZ, pasta)).map((f) => `${pasta}/${f}`)).sort());
    // Sem esta linha a página não abre quando o app é usado como arquivo.
    secoes.forEach((s) => assert.match(ler(s.arquivo), /parent\.postMessage\(/, s.arquivo));
});

test("não sobra Markdown no texto das páginas", () => {
    secoes.forEach((s) => assert.doesNotMatch(ler(s.arquivo).replace(/<(pre|textarea)[\s\S]*?<\/\1>/g, ""), /^\s*(\||#{1,6} |[-*] |```)|\*\*\p{L}/mu, s.arquivo));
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

test("as caixas têm borda igual nos quatro lados", () => {
    // Um lado só, grosso ou colorido, foge do padrão. Divisórias finas e neutras (tabelas, árvore, colchete da matriz) podem.
    const css = ["hub.css", "mathacs.css"].map((f) => ler(`hub/${f}`)).join("\n");
    const lados = todos(/(border-(?:top|left|right)(?:-color|-width)?:[^;]+);/g, css);
    assert.ok(lados.length > 0);
    assert.deepEqual(lados.filter((b) => /--accent|--brand|\b[3-9]px/.test(b)), []);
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
