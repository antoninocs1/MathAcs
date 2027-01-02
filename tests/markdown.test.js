// Todos os tutoriais viram Markdown, com os mesmos textos que estão na tela.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { comPagina, secoes } = require("./apoio");

const tutoriais = secoes().map((s) => s.id).filter((id) => id.startsWith("tutorial"));
const abrir = (id) => {
    const p = comPagina(id, "icons", "pdf", "markdown");
    const pagina = p.document.getElementById(`page-${id}`);
    return { p, pagina, md: p.M.paraMarkdown(pagina) };
};
/** Âncora do GitHub para um título. */
const ancora = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").replace(/\s/g, "-");
/** Tira os blocos de código, onde qualquer símbolo é permitido. */
const semCodigo = (md) => md.replace(/^( *)(`{3,})[^\n]*\n[\s\S]*?\n\1\2$/gm, "").replace(/(`+)[^`][\s\S]*?\1/g, "");

tutoriais.forEach((id) => test(`Markdown: ${id}`, () => {
    const { pagina, md } = abrir(id);
    assert.ok(md.startsWith(`# ${pagina.querySelector("h2").textContent}\n`));
    const texto = semCodigo(md);
    // Só sobram as tags que o GitHub aceita, e as cercas de código fecham.
    assert.deepEqual([...new Set([...texto.matchAll(/(?<!\\)<\/?([a-z]\w*)/g)].map((m) => m[1]))].filter((t) => !["sub", "sup", "kbd", "br", "u", "strong", "em", "code"].includes(t)), []);
    assert.doesNotMatch(texto, /undefined|NaN|\[object/);
    assert.equal((md.match(/^ *```/gm) || []).length % 2, 0);
    // Tabelas: todas as linhas com o mesmo número de colunas.
    texto.split("\n\n").filter((b) => b.trimStart().startsWith("| ")).forEach((b) => {
        const colunas = b.trim().split("\n").map((l) => l.match(/(?<!\\)\|/g).length);
        assert.equal(new Set(colunas).size, 1, b);
    });
    // Todo link do índice leva a um título que existe.
    const titulos = new Set(texto.split("\n").filter((l) => /^#{1,6} /.test(l)).map((l) =>
        ancora(l.replace(/^#+ /, "").replace(/<\/?\w+>/g, "").replace(/\\/g, ""))));
    const links = [...texto.matchAll(/\]\(#([^)]+)\)/g)].map((m) => m[1]);
    assert.ok(links.length > 5);
    links.forEach((l) => assert.ok(titulos.has(l) || titulos.has(l.replace(/-\d+$/, "")), l));
    // Os capítulos de leitura estão todos lá; laboratórios, só na tela.
    pagina.querySelectorAll(".tut").forEach((c) => {
        assert.equal(titulos.has(ancora(c.querySelector("h3").textContent.trim())), !c.classList.contains("so-tela"), c.id);
    });
}));

test("Markdown: código, tabela, negrito e barra", () => {
    const poo = abrir("tutorial-poo").md;
    assert.match(poo, /```kotlin\nclass Carro\(val modelo: String\) \{\n {4}var velocidade = 0/);
    assert.match(poo, /\| Pilar \| Ideia \| Exemplo \|\n\| --- \| --- \| --- \|/);
    assert.match(poo, /\*\*Figura:\*\* Classe Carro em UML/);
    assert.match(poo, /val animais: List<Animal> = listOf/);
    assert.match(poo, /\*\*Java\*\*\n\n```java\nclass Carro \{/);
    assert.match(abrir("tutorial-logica").md, /A·A\u0305 = 0/);
});

test("POO, Java, JavaScript, Python e Web: toda caixa diz a linguagem e abre e fecha; no POO, cada exemplo vem nas quatro linguagens e só o Java começa aberto", () => {
    ["tutorial-poo", "tutorial-java", "tutorial-javascript", "tutorial-python", "tutorial-web"].forEach((id) => {
        const caixas = [...abrir(id).pagina.querySelectorAll("pre")];
        assert.ok(caixas.length > 30);
        caixas.forEach((pre, i) => {
            assert.ok(pre.dataset.rotulo, `${id}: ${pre.textContent.slice(0, 40)}`);
            const caixa = pre.closest("details");
            if (pre.id !== "jsc-console") assert.equal(caixa.querySelector("summary").textContent, pre.dataset.rotulo);
            if (pre.dataset.ling === "kotlin") assert.deepEqual(caixas.slice(i - 1, i + 4).map((c) => c.dataset.rotulo), ["Java", "Kotlin", "JavaScript", "Python", "Saída"]);
            if (id === "tutorial-poo") assert.equal(caixa.hasAttribute("open"), /^(Java|Saída.*)$/.test(pre.dataset.rotulo), pre.dataset.rotulo);
        });
    });
});

test("Markdown: o botão baixa o arquivo com o nome do tutorial", () => {
    const { p, pagina } = abrir("tutorial-logica");
    let baixado = null;
    p.janela.Blob = class { constructor(partes) { this.texto = partes.join(""); } };
    p.janela.URL = { createObjectURL: (b) => { baixado = { texto: b.texto }; return "blob:x"; }, revokeObjectURL() {} };
    p.document.body = { append: (link) => { baixado.nome = link.download; link.remove = () => {}; } };
    p.janela.setTimeout = () => {}; // sem esperar para soltar o endereço
    p.clicar(".btn-md");
    assert.equal(baixado.nome, "tutorial-de-logica.md");
    assert.equal(baixado.texto, p.M.paraMarkdown(pagina));
});
