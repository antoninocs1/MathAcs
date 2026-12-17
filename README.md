# ➕ MathAcs — Matemática e Conversões

Calculadora científica, razão, proporção e regra de três, equação do 2º grau, sistemas lineares, interpolação, estatística, probabilidade,
matemática financeira, eletricidade básica, bases numéricas, lógica proposicional e conversões de unidades, feito com **JavaScript, HTML e CSS puros**, sem frameworks e sem instalação. Reúne a parte
matemática do programa **n7** (Delphi, versão 1.50, 21/03/2006, Salvador-BA) e a interpolação por
diferenças divididas e os exercícios de estatística (planilhas de 2013), com o mesmo visual de menu do [SSena](https://github.com/antoninocs1/SSena):
menu lateral, tema claro/escuro, PWA e modo offline.

**Versão 1.007**

## Ferramentas

| Ferramenta | O que faz |
| --- | --- |
| Calculadora científica | Expressões com parênteses, potências, raízes, log/ln, trigonometria (graus/radianos), n!, mdc/mmc, memória, Ans e histórico |
| Operações (a e b) | Todas as contas com dois números de uma vez (as do n7: +, −, ×, ÷, elevado a, % de, raiz, 1/x elevado a, div, mod) e MDC/MMC com Euclides, log, porcentagens e médias |
| Razão, proporção e regra de três | Razão simplificada (decimal, %, inversa); proporção a/b = c/d (acha o termo ou verifica); média e terceira proporcional; dois números pela razão e soma/diferença/produto; regra de três simples e composta (até 4 grandezas além da procurada) com a tabela das setas; divisão em partes direta/inversamente proporcionais (um ou dois critérios) e regra de sociedade — com passo a passo e frações exatas |
| Equação do 2º grau | Pelos coeficientes ou pelas raízes, Δ, raízes exatas/irracionais/complexas, soma e produto, vértice, formas canônica e fatorada, biquadrada e gráfico |
| Sistemas lineares | 2 a 8 incógnitas com frações exatas; método prático, Gauss, Gauss-Jordan e Cramer com passo a passo; SPD/SPI/SI, determinante e verificação |
| Interpolação (Newton) | 2 a 15 pontos, tabela de diferenças divididas, polinômio de Newton e expandido, vários x, conferência por Lagrange e gráfico |
| Estatística descritiva | Dados brutos ou tabela pronta: rol, distribuição de frequências (Sturges, por classes ou por valores), histograma e polígono, médias (aritmética, geométrica, harmônica), mediana, moda (Czuber), quartis, variâncias e desvios (amostral e populacional), DAM, CV, assimetria, curtose, regra empírica, IC 95%, Cp/Cpk e comparação de grupos pelo CV |
| Correlação e regressão | Pearson r, r², teste t, retas y(x) e x(y) por mínimos quadrados, previsão, tabela de somas e gráfico de dispersão |
| Probabilidade | Normal (P(X < a), > a, entre, inversa, intervalo central) com a área no gráfico, garantia e lucro esperado, binomial, Poisson e análise combinatória exata (BigInt) |
| Matemática financeira | Juros simples e compostos (qualquer incógnita), taxas equivalente/proporcional/nominal/real, descontos, prestações (PMT, PV, FV, n, taxa), Price e SAC, VPL, TIR e payback |
| Eletricidade básica | Lei de Ohm e potência (com duas grandezas calcula as outras), associação de resistores e capacitores com divisor de tensão, código de cores (nos dois sentidos), consumo em kWh e custo, múltiplos e submúltiplos |
| Bases numéricas | Decimal, hexadecimal, octal, binário e bases 2–36, com frações (dízimas), números enormes, quadro de bits em complemento de 2, passo a passo e operações bit a bit |
| Lógica proposicional | Tabela-verdade com colunas intermediárias, tautologia/contradição/contingência, negação por De Morgan, contrapositiva, forma normal disjuntiva, equivalência entre duas proposições e validade de argumentos (premissas ⊢ conclusão) |
| Conversões | Temperatura (°C, °F, K, °Ra, °Ré — as do n7), comprimento, área (alqueires), volume, massa, tempo, velocidade, pressão, energia, potência, ângulo e dados |

Mais: **Tutoriais** de Matemática, de Estatística e Probabilidade, de Matemática Financeira, de Razão, Proporção e Regra de Três, de Eletricidade Básica e de Lógica (teoria, fórmulas, exemplos e exercícios resolvidos), **Tutorial de Redação** para Enem e concursos (método em 8 passos, conectivos, proposta de intervenção, redação comentada e esquema-resumo interativo), **Sobre**, **Nos apoie** (PIX)
e **Outros apps** (SSena, PCF, DinoGames e EvangLar).

## Do n7 em Delphi para a web

- A sinalização e as telecomunicações do n7 ficaram de fora; foi aproveitada a parte matemática.
- **Correção:** o n7 calculava as raízes como `(-b ± sqrt(Delta))/2*a` (divide por 2 e *multiplica* por a);
  aqui é (−b ± √Δ)/(2a).
- O kelvin aparece como **K** (sem “°”).
- Os campos ficam salvos no navegador.

## Como rodar localmente

```bash
npm start          # ou: node server.js
# abra http://localhost:8080
```

Não há dependências para instalar — o `server.js` usa só o Node.js.

## Nova versão

```bash
npm run versao            # 1.000 -> 1.001 (ou: npm run versao -- 1.100)
```

Atualiza a versão do rodapé (`hub/hub.js`), o cache do PWA (`sw.js`) e os `?v=` dos arquivos.
Os ícones PNG do PWA são gerados por `npm run icones` (Python com Pillow), com o mesmo desenho de `assets/mathacs.svg`.

## Publicar (GitHub Pages)

Todos os caminhos são relativos: ative em *Settings → Pages → Deploy from a branch → main / (root)*
e o app fica em `https://antoninocs1.github.io/MathAcs/`.

## Estrutura

```
index.html             # app: menu, início, ferramentas, tutorial, sobre, nos apoie
hub/hub.css            # estilos do menu (modelo SSena/DinoGames)
hub/mathacs.css        # estilos das ferramentas (calculadora, matrizes, gráficos, bits…)
hub/hub.js             # menu, páginas, tema, PWA, versão e contador de acessos
hub/icons.js           # ícones SVG e o logo
hub/numeros.js         # frações exatas (BigInt), leitura/formatação pt-BR, gráfico SVG, campos salvos
hub/calculadora.js     # calculadora científica (analisador de expressões, sem eval)
hub/operacoes.js       # operações com a e b
hub/regra3.js          # razão, proporção, regra de três simples e composta e divisão proporcional
hub/equacao.js         # equação do 2º grau e biquadrada
hub/sistemas.js        # sistemas lineares
hub/interpolacao.js    # interpolação de Newton
hub/estatistica.js     # estatística descritiva e funções estatísticas comuns (normal, t, histograma)
hub/correlacao.js      # correlação e regressão linear
hub/probabilidade.js   # normal, garantia, binomial, Poisson e combinatória
hub/financeira.js      # matemática financeira
hub/eletricidade.js    # eletricidade básica
hub/redacao.js         # esquema-resumo interativo do tutorial de redação
hub/bases.js           # bases numéricas e bits
hub/logica.js          # lógica proposicional (tabela-verdade, equivalência, argumentos)
hub/conversoes.js      # conversões de unidades
assets/                # logo, ícones do PWA e logos dos outros apps
scripts/               # bump-version.js e gen-icons.py
sw.js                  # service worker (offline)
```

Autor: **Antonino Costa da Silva** · Salvador-BA
