// Service worker do MathAcs: deixa o app disponível offline e permite instalar como app.
// "npm run versao" aumenta VERSION para que os usuários recebam a atualização.
const VERSION = "1.019";
const CACHE_VERSION = `mathacs-v${VERSION}`;

const APP_FILES = [
    "./",
    "index.html",
    "manifest.webmanifest",
    "hub/hub.css",
    "hub/mathacs.css",
    "hub/impressao.css",
    "hub/icons.js",
    "hub/numeros.js",
    "hub/carregador.js",
    "hub/hub.js",
    "hub/busca.js",
    "hub/recolher.js",
    "hub/calculadora.js",
    "hub/operacoes.js",
    "hub/regra3.js",
    "hub/equacao.js",
    "hub/sistemas.js",
    "hub/interpolacao.js",
    "hub/estatistica.js",
    "hub/correlacao.js",
    "hub/probabilidade.js",
    "hub/financeira.js",
    "hub/eletricidade.js",
    "hub/bases.js",
    "hub/pontoflutuante.js",
    "hub/logica.js",
    "hub/conversoes.js",
    "hub/redacao.js",
    "hub/agil.js",
    "hub/analise.js",
    "hub/sqlmini.js",
    "hub/banco.js",
    "hub/casos.js",
    "hub/algebra.js",
    "hub/modelagem.js",
    "hub/transacoes.js",
    "hub/arquitetura.js",
    "hub/portugol.js",
    "hub/listas.js",
    "hub/algoritmos.js",
    "hub/jslab.js",
    "hub/web.js",
    "hub/tutoriais.js",
    "hub/pdf.js",
    "hub/markdown.js",
    "ferramentas/algoritmos.html",
    "ferramentas/bases.html",
    "ferramentas/calculadora.html",
    "ferramentas/conversoes.html",
    "ferramentas/correlacao.html",
    "ferramentas/eletricidade.html",
    "ferramentas/equacao.html",
    "ferramentas/estatistica.html",
    "ferramentas/financeira.html",
    "ferramentas/interpolacao.html",
    "ferramentas/logica.html",
    "ferramentas/operacoes.html",
    "ferramentas/probabilidade.html",
    "ferramentas/regra3.html",
    "ferramentas/sistemas.html",
    "ferramentas/sql.html",
    "tutoriais/agil.html",
    "tutoriais/algebra.html",
    "tutoriais/analise.html",
    "tutoriais/algoritmos.html",
    "tutoriais/api.html",
    "tutoriais/arquitetura.html",
    "tutoriais/banco.html",
    "tutoriais/casos.html",
    "tutoriais/eletricidade.html",
    "tutoriais/estatistica.html",
    "tutoriais/financeira.html",
    "tutoriais/java.html",
    "tutoriais/javascript.html",
    "tutoriais/web.html",
    "tutoriais/python.html",
    "tutoriais/logica.html",
    "tutoriais/matematica.html",
    "tutoriais/modelagem.html",
    "tutoriais/poo.html",
    "tutoriais/redacao.html",
    "tutoriais/regra3.html",
    "tutoriais/transacoes.html",
    "assets/mathacs.svg",
    "assets/ssena.svg",
    "assets/dino.svg",
    "assets/logo-pcf.png",
    "assets/evanglar.svg",
    "assets/icons/icon-192.png",
    "assets/icons/icon-512.png",
    "assets/icons/icon-maskable-512.png",
    "assets/icons/apple-touch-icon.png",
];

// O app pede estes arquivos com ?v=: guardados com o mesmo endereço, não ficam em dobro no cache.
const withVersion = (file) => (/^(hub|ferramentas|tutoriais)\//.test(file) ? `${file}?v=${VERSION}` : file);

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then((cache) => cache.addAll(APP_FILES.map(withVersion)))
            .then(() => self.skipWaiting())
    );
});

// Apaga só as versões antigas do MathAcs: os outros apps do mesmo endereço dividem este armazenamento.
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key.startsWith("mathacs-") && key !== CACHE_VERSION).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

// Rede primeiro (sempre a versão mais nova quando online); sem conexão, usa o cache.
self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

    event.respondWith(
        caches.open(CACHE_VERSION).then(async (cache) => {
            try {
                const response = await fetch(request);
                if (response.ok) cache.put(request, response.clone());
                return response;
            } catch {
                const cached = (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
                if (cached) return cached;
                if (request.mode === "navigate") return cache.match("index.html");
                throw new Error("offline");
            }
        })
    );
});
