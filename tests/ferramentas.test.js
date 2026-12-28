// Cada ferramenta é aberta e usada como na tela, com resultados conhecidos (conferíveis à mão).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { comPagina, secoes } = require("./apoio");

const MODULOS = {
    calculadora: ["calculadora"],
    operacoes: ["operacoes"],
    regra3: ["regra3"],
    equacao: ["equacao"],
    sistemas: ["sistemas"],
    interpolacao: ["interpolacao"],
    estatistica: ["estatistica"],
    correlacao: ["estatistica", "correlacao"],
    probabilidade: ["estatistica", "probabilidade"],
    financeira: ["estatistica", "financeira"],
    eletricidade: ["eletricidade"],
    bases: ["bases", "pontoflutuante"],
    logica: ["logica"],
    algoritmos: ["sqlmini", "banco", "portugol", "listas", "algoritmos"],
    sql: ["sqlmini", "banco", "casos"],
    conversoes: ["conversoes"],
};

/** caso(ferramenta, nome, { aba, campos, clique }, saída, [trechos esperados]) */
const caso = (ferramenta, nome, { aba, campos = {}, clique }, saida, esperado) => test(`${ferramenta}: ${nome}`, () => {
    const p = comPagina(ferramenta, ...MODULOS[ferramenta]);
    if (aba) p.clicar(`[data-modo=${aba}]`);
    p.preencher(campos);
    if (clique) p.clicar(clique);
    const texto = p.texto(saida);
    esperado.forEach((e) => assert.ok(texto.includes(e), `esperava "${e}" em: ${texto.slice(0, 800)}`));
});

test("todas as ferramentas do menu têm teste", () => {
    const partes = secoes().map((s) => s.id).filter((id) => !id.startsWith("tutorial"));
    partes.forEach((id) => assert.ok(MODULOS[id], id));
});

test("calculadora: expressões", () => {
    const { M } = comPagina("calculadora", "calculadora");
    const contas = { "2+3×4": 14, "(2+3)×4": 20, "sen(30)": 0.5, "5!": 120, "(−8)^(1/3)": -2, "mdc(48;36)": 12, "√(9": 3, "−2²": -4, "50%": 0.5 };
    Object.entries(contas).forEach(([conta, valor]) => assert.ok(Math.abs(M.avaliar(conta) - valor) < 1e-12, `${conta} = ${M.avaliar(conta)}`));
    ["1÷0", "2+", "foo(1)", "(1))"].forEach((conta) => assert.throws(() => M.avaliar(conta), conta));
});
caso("calculadora", "mostra o resultado enquanto se digita", { campos: { "sci-expr": "0,1+0,2" } }, "sci-result", ["= 0,3"]);

caso("operacoes", "12 e 8", {}, "op-out", ["a ÷ b 1,5", "a mod b 4", "mdc(a, b) 4", "|a·b|/mdc 24"]);
caso("operacoes", "divisão por zero avisa", { campos: { "op-b": "0" } }, "op-out", ["divisão por zero"]);

caso("regra3", "simples direta", {}, "r3s-out", ["x = 30"]);
caso("regra3", "simples inversa", { campos: { "r3s-rel": "inversa", "r3s-a2": "6" } }, "r3s-out", ["x = 9"]);
caso("regra3", "composta", { aba: "composta" }, "r3c-out", ["x = 15"]); // 8 · (5/4) · (60/40)
caso("regra3", "proporção", { aba: "proporcao" }, "r3p-out", ["x = 15"]);
caso("regra3", "divisão proporcional", { aba: "divisao" }, "r3d-out", ["Ana: 600", "Bruno: 750", "Carla: 1.350"]);

const eq = (a, b, c) => ({ campos: { "eq-a": a, "eq-b": b, "eq-c": c } });
// O n7 multiplicava por a em vez de dividir: com a ≠ 1 o erro apareceria.
caso("equacao", "divide por 2a", eq("2", "-6", "4"), "eq-out", ["x′ 1 ", "x″ 2 ", "Soma S = −b/a 3", "Produto P = c/a 2"]);
caso("equacao", "raiz dupla", eq("1", "-4", "4"), "eq-out", ["duas raízes reais iguais", "x′ 2 ", "x″ 2 "]);
caso("equacao", "raízes complexas", eq("1", "2", "5"), "eq-out", ["−1 − 2i", "−1 + 2i"]);
caso("equacao", "a = 0 vira 1º grau", eq("0", "2", "-8"), "eq-out", ["1º grau", "x = −c/b 4"]);
caso("equacao", "sem solução", eq("0", "0", "3"), "eq-out", ["não tem solução"]);
caso("equacao", "biquadrada", { ...eq("1", "-5", "4"), clique: "[data-modo=biq]" }, "eq-out", ["x₁ −2", "x₂ −1", "x₃ 1", "x₄ 2"]);

// 2x + y = 3 e x − 2y = 4 → x = 2, y = −1
["pratico", "gauss", "jordan", "cramer"].forEach((metodo) =>
    caso("sistemas", metodo, { campos: { "sl-metodo": metodo, "sl-exemplo": "2" } }, "sl-out", ["SPD", "det A = −5", "x₁ 2", "x₂ −1"]));
caso("sistemas", "possível e indeterminado", { campos: { "sl-exemplo": "spi" } }, "sl-out", ["SPI", "det A = 0"]);
caso("sistemas", "impossível", { campos: { "sl-exemplo": "si" } }, "sl-out", ["SI", "det A = 0"]);

caso("interpolacao", "acha x² + x + 1", { campos: { "ip-exemplo": "quadrado" } }, "ip-out", ["P(x) = x² + x + 1", "1,5 4,75"]);

caso("estatistica", "dados brutos", { campos: { "es-dados": "2 4 4 4 5 5 7 9" } }, "es-out",
    ["Média aritmética x̄ 5 ", "Mediana Md 4,5", "Moda Mo 4 ", "desvio padrão 2,1381"]);
caso("correlacao", "reta exata y = 2x + 1", { campos: { "co-x": "1 2 3 4", "co-y": "3 5 7 9", "co-prev": "10" } }, "co-out",
    ["r = 1 ", "Inclinação a 2 ", "Intercepto b 1 ", "= 10 21 "]);

caso("probabilidade", "normal", {}, "nm-out", ["0,066807", "z = (5 − 8) ÷ 2 = −1,5"]);
caso("probabilidade", "binomial", { aba: "binomial" }, "bi-out", ["0,24609375", "C(10, 5) 252"]);
caso("probabilidade", "contagem", { aba: "contagem" }, "ct-out", ["3.628.800", "10! ÷ 7! 720", "10! ÷ (3!·7!) 120"]);

caso("financeira", "juros simples", {}, "js-out", ["M = R$ 1.240,00"]);
caso("financeira", "juros compostos", { aba: "compostos" }, "jc-out", ["M = R$ 1.268,24"]);
caso("financeira", "taxa dos juros compostos", { aba: "compostos", campos: { "jc-calc": "i", "jc-m": "1210", "jc-n": "2" } }, "jc-out", ["i = 10%"]);
caso("financeira", "prazo em anos com taxa mensal", { aba: "compostos", campos: { "jc-i": "1", "jc-n": "1", "jc-nu": "ano" } }, "jc-out", ["M = R$ 1.126,83"]);
caso("financeira", "campo vazio avisa", { campos: { "js-c": "" } }, "js-out", ["Preencha: capital"]);
caso("financeira", "taxa equivalente", { aba: "taxas" }, "tx-out1", ["12,6825%", "12%"]);
caso("financeira", "Price e SAC", { aba: "amortizacao" }, "am-out", ["Prestação fixa R$ 8.884,88", "R$ 9.333,33"]);
caso("financeira", "TIR", { aba: "fluxo", campos: { "fc-tma": "5", "fc-cf": "-100; 110" } }, "fc-out", ["TIR = 10%", "R$ 4,76"]);

caso("eletricidade", "lei de Ohm", {}, "oh-out", ["R = V ÷ I = 12 V ÷ 20 mA = 600 Ω", "Potência P 240 mW"]);
caso("eletricidade", "resistores em paralelo", { aba: "assoc", campos: { "as-lig": "paralelo", "as-lista": "10; 10; 5" } }, "as-out", ["R eq = 2,5 Ω", "4,8 A"]);
caso("eletricidade", "código de cores", { aba: "cores" }, "cr-out", ["1 kΩ ± 5%"]);
caso("eletricidade", "consumo", { aba: "consumo", campos: { "cs-lista": "Chuveiro; 5500; 0,5; 30; 1", "cs-tarifa": "1" } }, "cs-out", ["82,5 kWh", "R$ 82,50"]);

test("bases: um campo atualiza os outros", () => {
    const p = comPagina("bases", ...MODULOS.bases);
    p.preencher({ "b-hex": "FF" });
    assert.deepEqual(["b-dec", "b-oct", "b-bin"].map((id) => p.$(id).value), ["255", "377", "1111 1111"]);
    p.preencher({ "b-dec": "0,1" });
    assert.match(p.texto("b-erro"), /binário: 0,0\(0011\)/);
    p.preencher({ "b-bin": "12" });
    assert.match(p.texto("b-erro"), /não é um número válido na base 2/);
});
caso("bases", "operações bit a bit", {}, "bo-out", ["A AND B 48", "A OR B 252", "A XOR B 204"]);
caso("bases", "ponto flutuante", {}, "pf-out", ["x̄ = 0,123 × 10 4", "4,56"]);
caso("bases", "overflow", { campos: { "pf-x": "123456,7" } }, "pf-out", ["Overflow"]);

caso("logica", "tautologia", { campos: { "lg-exp": "p ∨ ¬p" } }, "lg-t-out", ["é uma tautologia"]);
caso("logica", "contradição", { campos: { "lg-exp": "p ∧ ¬p" } }, "lg-t-out", ["contradição"]);
caso("logica", "De Morgan", { aba: "equiv" }, "lg-e-out", ["São equivalentes"]);
caso("logica", "silogismo hipotético", { aba: "arg" }, "lg-a-out", ["Argumento válido"]);
caso("logica", "quantificadores", { aba: "quant" }, "lg-q-out", ["é verdadeira (V)"]);

caso("conversoes", "temperatura", {}, "cv-out", ["212 °F", "373,15 K"]);
caso("conversoes", "velocidade", { campos: { "cv-cat": "velocidade" } }, "cv-out", ["360 km/h"]);

caso("algoritmos", "executa o exemplo", { clique: "#pgl-rodar" }, "pgl-out", ["MDC: 12", "O programa terminou"]);
caso("sql", "consulta e troca de banco", { campos: { "fsql-banco": "pedidos" }, clique: "#fsql-rodar" }, "fsql-out", ["linhas"]);
caso("sql", "lista as tabelas", {}, "fsql-estrutura", ["empregado", "matgerente"]);
