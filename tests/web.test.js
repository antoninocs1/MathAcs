// Tutorial de Desenvolvimento Web: especificidade, cores e contraste, e as ferramentas na página.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { comPagina } = require("./apoio");

const abrir = () => comPagina("tutorial-web", "web");

test("Especificidade: (A, B, C) como nos navegadores", () => {
    const { M } = abrir();
    const esp = (s) => [...M.web.especificidade(s).valor];
    for (const [sel, valor] of [
        ["p", [0, 0, 1]], ["body p", [0, 0, 2]], [".paragrafo", [0, 1, 0]], ["#paragrafo-rosa", [1, 0, 0]],
        ["#menu li a:hover", [1, 1, 2]], [".menu .item .link", [0, 3, 0]], ["ul > li + li ~ li", [0, 0, 4]],
        ["input[type='email']", [0, 1, 1]], ['a[href^="http"]:not(.interno)', [0, 2, 1]], ["a::before", [0, 0, 2]],
        ["p:first-line", [0, 0, 2]], ["*", [0, 0, 0]], [":where(#a, .b) p", [0, 0, 1]], [":is(#a, .b) span", [1, 0, 1]],
        ["li:nth-child(2n + 1)", [0, 1, 1]], ["li:nth-child(odd of .x)", [0, 2, 1]], [".cartao__titulo--grande", [0, 1, 0]],
        [".a.b.c.d.e.f.g.h.i.j.k", [0, 11, 0]],
    ]) assert.deepEqual(esp(sel), valor, sel);
    assert.throws(() => M.web.especificidade("a[href"), /colchete/);
    assert.throws(() => M.web.especificidade(":is(.a"), /parêntese/);
    assert.deepEqual([...M.web.partes("a, .b, :is(c, d)")], ["a", ".b", ":is(c, d)"]);
});

test("Especificidade: a calculadora põe na ordem e marca o empate", () => {
    const { $, preencher } = abrir();
    preencher({ "web-seletores-campo": ".a.b.c.d.e.f.g.h.i.j.k\n#x\np\np" });
    const linhas = $("web-espec-linhas").querySelectorAll("tr").map((tr) => tr.querySelectorAll("td").map((td) => td.textContent));
    assert.deepEqual(linhas.map((l) => [l[0], l[1], l[2]]), [["1º", "#x", "(1, 0, 0)"], ["2º", ".a.b.c.d.e.f.g.h.i.j.k", "(0, 11, 0)"], ["3º", "p", "(0, 0, 1)"], ["=", "p", "(0, 0, 1)"]]);
    assert.match($("web-espec-aviso").textContent, /empate/);
    preencher({ "web-seletores-campo": "a[b" });
    assert.match($("web-espec-aviso").textContent, /Não entendi: a\[b: .*sem fechar/);
});

test("Cores: leitura e conversão entre os formatos", () => {
    const { M } = abrir();
    const { lerCor, paraHex, paraRgb, paraHsl } = M.web;
    for (const [entrada, hex] of [["#FF8000", "#ff8000"], ["#f80", "#ff8800"], ["yellow", "#ffff00"], ["rgb(255 128 0)", "#ff8000"],
        ["rgb(255, 128, 0)", "#ff8000"], ["rgba(0, 0, 255, 0.5)", "#0000ff80"], ["rgb(0 0 255 / 50%)", "#0000ff80"],
        ["hsl(30 100% 50%)", "#ff8000"], ["hsl(120, 100%, 25%)", "#008000"], ["hsl(0.5turn 100% 50%)", "#00ffff"], ["#0000ff80", "#0000ff80"]])
        assert.equal(paraHex(lerCor(entrada)), hex, entrada);
    assert.equal(paraRgb(lerCor("#ff8000")), "rgb(255 128 0)");
    assert.equal(paraHsl(lerCor("#ff8000")), "hsl(30 100% 50%)");
    assert.equal(paraRgb(lerCor("#0000ff80")), "rgb(0 0 255 / 50%)");
    assert.throws(() => lerCor("azulzinho"), /não reconhecido/);
    assert.throws(() => lerCor("rgb(1 2)"), /três valores/);
});

test("Cores: contraste das WCAG e harmonias", () => {
    const { M } = abrir();
    const { lerCor, contraste, harmonias, paraHex } = M.web;
    const c = (a, b) => Number(contraste(lerCor(a), lerCor(b)).toFixed(2));
    assert.equal(c("#000", "#fff"), 21);
    assert.equal(c("#fff", "#fff"), 1);
    assert.equal(c("#777", "#fff"), 4.48);
    assert.equal(c("#767676", "#fff"), 4.54);
    assert.equal(c("#fff", "#777"), 4.48);          // a ordem não muda a razão
    assert.ok(Math.abs(c("rgb(0 0 0 / 50%)", "#fff") - c("#808080", "#fff")) < 0.05);   // preto a 50% sobre branco é quase #808080
    const h = Object.fromEntries(harmonias(lerCor("hsl(210 80% 50%)")).map(([n, l]) => [n, Array.from(l, paraHex)]));
    assert.deepEqual(h.Complementar, [paraHex(lerCor("hsl(210 80% 50%)")), paraHex(lerCor("hsl(30 80% 50%)"))]);
    assert.equal(h["Tríade"].length, 3);
    assert.equal(h["Monocromática"].length, 5);
});

test("Conversor de cores na página: formatos, contraste e clique na harmonia", () => {
    const { $, preencher } = abrir();
    preencher({ "web-cor-texto": "navy", "web-cor-fundo": "white" });
    const formatos = $("web-cor-formatos").querySelectorAll("tr").map((tr) => tr.querySelectorAll("td").map((td) => td.textContent));
    assert.deepEqual(formatos, [["Hexadecimal", "#000080", "#ffffff"], ["RGB", "rgb(0 0 128)", "rgb(255 255 255)"], ["HSL", "hsl(240 100% 25%)", "hsl(0 0% 100%)"]]);
    assert.match($("web-cor-contraste").textContent, /Contraste 16,01 : 1\. Texto normal: AA passa .* AAA passa/);
    preencher({ "web-cor-texto": "#777" });
    assert.match($("web-cor-contraste").textContent, /4,48 : 1\. Texto normal: AA não passa/);
    preencher({ "web-cor-fundo": "nada" });
    assert.match($("web-cor-contraste").textContent, /Cor do fundo: formato não reconhecido/);
    assert.equal($("web-cor-fundo").getAttribute("aria-invalid"), "true");
    preencher({ "web-cor-fundo": "hsl(210 80% 50%)" });
    const botao = $("web-cor-harmonias").querySelectorAll("button")[1];
    const cor = botao.dataset.cor;
    botao.click();                                  // o clique sobe até a caixa das harmonias
    assert.equal($("web-cor-fundo").value, cor);
});

test("Laboratório de páginas: começa com o exemplo e mostra a prévia", () => {
    const { $, M } = abrir();
    assert.equal($("web-codigo").value, M.web.LAB_INICIAL);
    assert.equal($("web-previa").srcdoc, M.web.LAB_INICIAL);
    $("web-codigo").value = "<p>Oi</p>";
    $("web-atualizar").click();
    assert.equal($("web-previa").srcdoc, "<p>Oi</p>");
    $("web-limpar").click();
    assert.equal($("web-previa").srcdoc, "");
    $("web-exemplo").click();
    assert.equal($("web-previa").srcdoc, M.web.LAB_INICIAL);
});
