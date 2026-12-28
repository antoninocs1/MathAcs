// Servidor estático mínimo (sem dependências) para rodar o MathAcs localmente.
// Uso: node server.js [porta]   ->   http://localhost:8080
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PORT = Number(process.argv[2] || process.env.PORT) || 8080;
// Só este computador acessa. Para testar no celular, na mesma rede: HOST=0.0.0.0
const HOST = process.env.HOST || "127.0.0.1";

const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
};

const server = http.createServer((req, res) => {
    let urlPath;
    try {
        urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
        res.writeHead(400).end("Bad request");
        return;
    }
    let filePath = path.normalize(path.join(ROOT, urlPath));
    // Nada fora da pasta do app nem em pastas ocultas (.git, .github…).
    const relative = path.relative(ROOT, filePath);
    if (path.isAbsolute(relative) || relative.split(path.sep).some((part) => part.startsWith("."))) {
        res.writeHead(403).end("Forbidden");
        return;
    }
    fs.stat(filePath, (err, stat) => {
        if (!err && stat.isDirectory()) filePath = path.join(filePath, "index.html");
        fs.readFile(filePath, (readErr, data) => {
            if (readErr) {
                res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Não encontrado");
                return;
            }
            res.writeHead(200, {
                "Content-Type": TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
                "Cache-Control": "no-cache",
            });
            res.end(data);
        });
    });
});

if (require.main === module) {
    server.listen(PORT, HOST, () => console.log(`MathAcs rodando em http://localhost:${PORT}`));
}

module.exports = server;
