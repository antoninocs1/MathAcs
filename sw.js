// Service worker do MathAcs: deixa o app disponível offline e permite instalar como app.
// "npm run versao" aumenta CACHE_VERSION para que os usuários recebam a atualização.
const CACHE_VERSION = "mathacs-v1.010";

const APP_FILES = [
    "./",
    "index.html",
    "manifest.webmanifest",
    "hub/hub.css",
    "hub/mathacs.css",
    "hub/icons.js",
    "hub/numeros.js",
    "hub/hub.js",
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
    "hub/tutoriais.js",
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

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then((cache) => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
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
                const cached = await cache.match(request, { ignoreSearch: true });
                if (cached) return cached;
                if (request.mode === "navigate") return cache.match("index.html");
                throw new Error("offline");
            }
        })
    );
});
