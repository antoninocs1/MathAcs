// Página mínima para testar as ferramentas no Node, sem navegador e sem dependências.
// Lê o HTML e oferece só a parte do DOM que o hub usa: valores, classes, seletores simples e eventos.
"use strict";

const VAZIAS = new Set("br img input hr meta link col wbr source path circle line rect polyline polygon ellipse".split(" "));
const ENTIDADES = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " ", "&amp;": "&" };
const decodificar = (t) => t.replace(/&(?:lt|gt|quot|#39|nbsp|amp);/g, (e) => ENTIDADES[e]);
const codificar = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

class Evento {
    constructor(type, extra = {}) { Object.assign(this, { type, target: null, currentTarget: null }, extra); }
    preventDefault() {}
}

/** "input[data-i="0"], #a .b" → lista de cadeias de testes, guardada para a próxima vez. */
const prontos = new Map();
const compilar = (seletor) => prontos.get(seletor) ?? prontos.set(seletor, ler(seletor)).get(seletor);
const ler = (seletor) => seletor.split(",").map((s) => s.trim().split(/\s+/).map((parte) => {
    const testes = [];
    const resto = parte.replace(/#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="?([^"\]]*)"?)?\]/g, (_, id, classe, atributo, valor) => {
        if (id) testes.push((el) => el.id === id);
        else if (classe) testes.push((el) => el.classList.contains(classe));
        else testes.push((el) => atributo in el.atributos && (valor === undefined || el.atributos[atributo] === valor));
        return "";
    });
    if (!/^[\w-]*$/.test(resto)) throw new Error(`seletor não aceito no teste: ${seletor}`);
    if (resto) testes.push((el) => el.tag === resto);
    return (el) => testes.every((t) => t(el));
}));

class Elemento {
    constructor(tag, atributos = {}) {
        Object.assign(this, { tag, atributos, filhos: [], pai: null, ouvintes: {}, style: { setProperty() {} }, digitado: undefined, marcado: undefined });
        const el = this;
        this.classList = {
            lista: () => (el.atributos.class || "").split(/\s+/).filter(Boolean),
            contains(c) { return this.lista().includes(c); },
            add(...cs) { el.atributos.class = [...new Set([...this.lista(), ...cs])].join(" "); },
            remove(...cs) { el.atributos.class = this.lista().filter((c) => !cs.includes(c)).join(" "); },
            toggle(c, liga = !this.contains(c)) { this[liga ? "add" : "remove"](c); return liga; },
        };
        const nome = (k) => `data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
        this.dataset = new Proxy({}, {
            get: (_, k) => el.atributos[nome(k)],
            set: (_, k, v) => { el.atributos[nome(k)] = String(v); return true; },
        });
    }
    get id() { return this.atributos.id || ""; }
    set id(v) { this.atributos.id = v; }
    get className() { return this.atributos.class || ""; }
    set className(v) { this.atributos.class = v; }
    get tagName() { return this.tag.toUpperCase(); }
    get type() { return this.atributos.type || (this.tag === "input" ? "text" : this.tag); }
    get hidden() { return "hidden" in this.atributos; }
    set hidden(v) { if (v) this.atributos.hidden = ""; else delete this.atributos.hidden; }
    get nodeType() { return 1; }
    get childNodes() { return this.filhos.map((f) => (f instanceof Elemento ? f : { nodeType: 3, textContent: f })); }
    get children() { return this.filhos.filter((f) => f instanceof Elemento); }
    get firstElementChild() { return this.children[0] ?? null; }
    get parentElement() { return this.pai; }
    get options() { return this.querySelectorAll("option"); }
    get selectedOptions() { return this.options.filter((o) => o.value === this.value).slice(0, 1); }
    get checked() { return this.marcado ?? "checked" in this.atributos; }
    set checked(v) { this.marcado = Boolean(v); }
    get value() {
        if (this.tag === "option") return this.atributos.value ?? this.textContent;
        if (this.tag !== "select") return this.digitado ?? (this.tag === "textarea" ? this.textContent : this.atributos.value ?? "");
        const opcoes = this.options;
        return (opcoes.find((o) => o.value === this.digitado) ?? opcoes.find((o) => "selected" in o.atributos) ?? opcoes[0])?.value ?? "";
    }
    set value(v) { this.digitado = String(v); }
    get textContent() { return this.filhos.map((f) => (f instanceof Elemento ? f.textContent : f)).join(""); }
    set textContent(v) { this.filhos = [String(v)]; }
    get innerHTML() {
        return this.filhos.map((f) => {
            if (!(f instanceof Elemento)) return codificar(f);
            const atributos = Object.entries(f.atributos).map(([k, v]) => ` ${k}="${codificar(v)}"`).join("");
            return `<${f.tag}${atributos}>${VAZIAS.has(f.tag) ? "" : `${f.innerHTML}</${f.tag}>`}`;
        }).join("");
    }
    set innerHTML(html) {
        this.filhos = [];
        let atual = this;
        for (const [, texto, fecha, tag, atributos, vazia] of String(html).replace(/\r\n?/g, "\n").matchAll(/([^<]+)|<!--[\s\S]*?-->|<!\w[^>]*>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/g)) {
            if (texto) atual.filhos.push(decodificar(texto));
            else if (fecha) {
                let alvo = atual;
                while (alvo !== this && alvo.tag !== tag) alvo = alvo.pai;
                if (alvo !== this) atual = alvo.pai;
            } else if (tag) {
                const el = new Elemento(tag, Object.fromEntries([...atributos.matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)].map((m) => [m[1], decodificar(m[2] ?? "")])));
                atual.append(el);
                if (!vazia && !VAZIAS.has(tag)) atual = el;
            }
        }
    }
    append(...nos) { nos.forEach((no) => { if (no instanceof Elemento) no.pai = this; this.filhos.push(no); }); }
    after(...nos) {
        nos.forEach((no) => (no.pai = this.pai));
        this.pai.filhos.splice(this.pai.filhos.indexOf(this) + 1, 0, ...nos);
    }
    replaceChildren(...nos) { this.filhos = []; this.append(...nos); }
    setAttribute(k, v) { this.atributos[k] = String(v); }
    getAttribute(k) { return this.atributos[k] ?? null; }
    hasAttribute(k) { return k in this.atributos; }
    removeAttribute(k) { delete this.atributos[k]; }
    matches(seletor) {
        return compilar(seletor).some((cadeia) => {
            if (!cadeia.at(-1)(this)) return false;
            let k = cadeia.length - 2;
            for (let el = this.pai; el && k >= 0; el = el.pai) if (cadeia[k](el)) k--;
            return k < 0;
        });
    }
    closest(seletor) {
        for (let el = this; el; el = el.pai) if (el.matches(seletor)) return el;
        return null;
    }
    querySelectorAll(seletor) {
        const achados = [];
        const andar = (el) => el.children.forEach((f) => { if (f.matches(seletor)) achados.push(f); andar(f); });
        andar(this);
        return achados;
    }
    querySelector(seletor) { return this.querySelectorAll(seletor)[0] ?? null; }
    addEventListener(tipo, fn) { (this.ouvintes[tipo] ??= []).push(fn); }
    dispatchEvent(ev) {
        ev.target = this;
        for (let el = this; el; el = el.pai) {
            ev.currentTarget = el;
            (el.ouvintes[ev.type] || []).forEach((fn) => fn(ev));
        }
        return true;
    }
    click() { this.dispatchEvent(new Evento("click")); }
    focus() {}
    select() {}
    scrollIntoView() {}
    setSelectionRange() {}
}

class Documento extends Elemento {
    constructor(html) {
        super("#document");
        this.documentElement = new Elemento("html");
        this.innerHTML = html;
    }
    createElement(tag) { return new Elemento(tag); }
    getElementById(id) {
        const achar = (el) => {
            for (const f of el.children) {
                const r = f.id === id ? f : achar(f);
                if (r) return r;
            }
            return null;
        };
        return achar(this);
    }
}

module.exports = { Documento, Evento };
