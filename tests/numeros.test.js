"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { comPagina } = require("./apoio");

const { M } = comPagina("operacoes");
const { Frac } = M;
const fr = (t) => Frac.parse(t).toFracString();

test("frações são exatas e simplificadas", () => {
    assert.equal(Frac.parse("0,1").add(Frac.parse("0,2")).toFracString(), "3/10");
    assert.equal(new Frac(6, -8).toFracString(), "−3/4");
    assert.equal(Frac.parse("1/3").mul(3).toFracString(), "1");
    assert.throws(() => new Frac(1, 0), /divisão por zero/);
});

test("leitura dos formatos aceitos", () => {
    assert.equal(fr("-1,5"), "−3/2");
    assert.equal(fr("2.125"), "17/8");
    assert.equal(fr("1.234.567,89"), "123.456.789/100");
    assert.equal(fr("-1 1/2"), "−3/2");
    assert.equal(fr("1,2e-3"), "3/2.500");
    assert.equal(Frac.parse(""), null);
    assert.equal(Frac.parse("abc"), undefined);
    assert.equal(Frac.parse("1/0"), undefined);
});

test("formatação brasileira", () => {
    assert.equal(M.fmt(0.1 + 0.2), "0,3");
    assert.equal(M.fmt(-1234.5), "−1.234,5");
    assert.equal(M.fmt(NaN), "indefinido");
    assert.equal(Frac.parse("2/3").toDecimal(4), "0,6667");
    assert.equal(M.esc(`<a b="c">`), "&lt;a b=&quot;c&quot;&gt;");
});
