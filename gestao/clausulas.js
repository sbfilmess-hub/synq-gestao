// O contrato em peças: separa o texto em partes, cláusulas e itens, e junta de novo com os números certos.
// É o que permite mudar, tirar e reordenar cláusulas sem ninguém renumerar nada à mão.
const TAG = /^((?:\[\w+\] ?)+)/, tira = (l) => { const t = l.trim(), m = t.match(TAG), tags = m ? m[1].match(/\w+/g) : [], r = m ? t.slice(m[0].length).trim() : t; return { tags, r }; }, poe = (tags) => (tags?.length ? tags.map((x) => `[${x}]`).join("") + " " : "");
let conta = 0; const novoId = () => "c" + (++conta).toString(36) + Math.random().toString(36).slice(2, 6);
const TIT = /^\*\*([^*]{2,80}?):\*\*\s+(.+)$/, TIT2 = /^([^:.;*?]{1,60}[:?])\s+(.+)$/;

/* ---------- ler ---------- */
function lerItens(L) {
  const I = []; let esp = false;
  for (let i = 0; i < L.length; i++) {
    if (!L[i].trim()) { esp = I.length > 0; continue; }
    const { tags, r: r0 } = tira(L[i]), opc = r0.startsWith("?"), r = opc ? r0.slice(1).trim() : r0, b = { esp, tags, opc }; esp = false; let m;
    if ((m = r.match(/^# (.*)/))) { const [a, ...x] = m[1].split(" | "); I.push({ ...b, tipo: "capa", titulo: a.trim(), nome: x.join(" | ").trim() }); continue; }
    if ((m = r.match(/^> (.*)/))) { I.push({ ...b, tipo: "resumo", texto: m[1] }); continue; }
    if ((m = r.match(/^~ (.*)/))) { I.push({ ...b, tipo: "tempo", passos: m[1].split(">").map((x) => x.trim()) }); continue; }
    if ((m = r.match(/^\{(inclui|parcelas|parcelas_lista)\}$/))) { I.push({ ...b, tipo: "dado", dado: m[1] }); continue; }
    if ((m = r.match(/^:(\w+)([!+])?:\s*(.*)/))) {
      const subs = []; while (/^\s{2,}\S/.test(L[i + 1] || "")) subs.push(L[++i].trim());
      const n = m[3].match(/^(\d+\.\d+|#\.)\s+(.*)$/), v = n ? n[2] : m[3], t = v.match(TIT), p = !t && v.match(TIT2);
      I.push({ ...b, tipo: "item", ico: m[1], jeito: m[2] || "", num: !!n, forte: !!t, titulo: t ? t[1] : p ? p[1].replace(/:$/, "") : "", texto: t ? t[2] : p ? p[2] : v, subs }); continue;
    }
    if ((m = r.match(/^- (.*)/))) { const u = I.at(-1); if (u?.tipo === "lista" && !b.esp) u.linhas.push(L[i].trim()); else I.push({ esp: b.esp, tags: [], opc: false, tipo: "lista", linhas: [L[i].trim()] }); continue; }
    I.push({ ...b, tipo: "texto", texto: r });
  }
  return I;
}
export const temCapa = (t) => /^\s*(?:\[\w+\] ?)*# \S/.test(t || "");
export function lerContrato(texto) {
  const L = String(texto || "").replace(/\r/g, "").split("\n"), doc = { topo: [], partes: [] }; let parte = null, cl = null; const topo = [];
  for (const l of L) {
    const { tags, r } = tira(l); let m;
    if ((m = r.match(/^## (.*)/))) { parte = { id: novoId(), tags, titulo: m[1].trim(), cl: [] }; cl = null; doc.partes.push(parte); continue; }
    if ((m = r.match(/^### (.*)/)) && parte) { const c = m[1].match(/^(?:Cláusula (\d+)\s*[·:-]?\s*|@(\w+)\s+)(.*)$/); parte.cl.push((cl = { id: novoId(), tags, n0: c?.[1] || c?.[2] || "", num: !!c, titulo: (c ? c[3] : m[1]).trim(), L: [] })); continue; }
    if (!parte) { topo.push(l); continue; }
    if (!cl) { if (!l.trim()) continue; parte.cl.push((cl = { id: novoId(), tags: [], n0: "", num: false, titulo: "", L: [] })); }
    cl.L.push(l);
  }
  doc.topo = lerItens(topo);
  // Quem cita "Cláusula 8" passa a citar a cláusula em si. Assim a citação acompanha a mudança de número.
  const T = todas(doc), N = new Map(T.filter((c) => c.n0).map((c) => [c.n0, c.id])), liga = (l) => l.replace(/([Cc]láusula) (\d+)\b(?!\s*·)/g, (x, p, n) => (N.has(n) ? `${p} ⟦${N.get(n)}⟧` : x)).replace(/⟦(\w+)⟧/g, (x, k) => (N.has(k) ? `⟦${N.get(k)}⟧` : x));
  for (const c of T) { c.itens = lerItens(c.L.map(liga)); delete c.L; delete c.n0; }
  return doc;
}
export const todas = (doc) => doc.partes.flatMap((p) => p.cl);
export const numeros = (doc) => { const N = {}; let n = 0; for (const c of todas(doc)) if (c.num) N[c.id] = ++n; return N; };

/* ---------- escrever ---------- */
const comTitulo = (b) => (!b.titulo ? b.texto : b.forte ? (/\?$/.test(b.titulo) ? `${b.titulo} ${b.texto}` : `**${b.titulo}:** ${b.texto}`) : `${b.titulo}${/\?$/.test(b.titulo) ? "" : ":"} ${b.texto}`);
export function escreverItens(I, num) {
  const S = []; let k = 0;
  I.forEach((b, i) => {
    const p = poe(b.tags) + (b.opc ? "?" : ""); if (b.esp && i) S.push("");
    if (b.tipo === "capa") S.push(`${p}# ${b.titulo}${b.nome ? " | " + b.nome : ""}`); else if (b.tipo === "resumo") S.push(`${p}> ${b.texto}`);
    else if (b.tipo === "tempo") S.push(`${p}~ ${b.passos.join(" > ")}`); else if (b.tipo === "dado") S.push(`${p}{${b.dado}}`); else if (b.tipo === "lista") S.push(...b.linhas);
    else if (b.tipo === "item") S.push(`${p}:${b.ico || "lista"}${b.jeito}: ${b.num && num ? `${num}.${++k} ` : ""}${comTitulo(b)}`, ...(b.subs || []).map((x) => "  " + x)); else S.push(p + b.texto);
  });
  return S;
}
export function escreverContrato(doc) {
  const N = numeros(doc), nome = Object.fromEntries([...todas(doc), ...(doc.guardadas || [])].map((c) => [c.id, c.titulo])), S = [...escreverItens(doc.topo), ""];
  for (const p of doc.partes) {
    if (!p.cl.length) continue; S.push(`${poe(p.tags)}## ${p.titulo}`, "");
    for (const c of p.cl) { if (c.titulo || c.num) S.push(`${poe(c.tags)}### ${c.num ? `Cláusula ${N[c.id]} · ` : ""}${c.titulo}`, ""); S.push(...escreverItens(c.itens, N[c.id]), ""); }
  }
  return S.join("\n").replace(/([Cc]láusula) ⟦(\w+)⟧/g, (x, p, k) => (N[k] ? `${p} ${N[k]}` : `cláusula “${nome[k] || "removida"}”`)).replace(/\n{3,}/g, "\n\n").trim();
}
// Os contratos do sistema são escritos com apelidos (@multa) e sem números: aqui eles ganham os números.
export const numerar = (t) => escreverContrato(lerContrato(t));

/* ---------- trazer um contrato pronto ---------- */
// A pessoa cola o contrato que já usa, e o sistema acha as cláusulas pelos títulos.
export function organizar(texto, nome = "Contrato") {
  const L = String(texto || "").replace(/\r/g, "").replace(/\t/g, " ").split("\n").map((x) => x.trim()), limpa = (x) => { const s = x.replace(/^[\s.:·–—-]+|[\s:–—-]+$/g, ""); return s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s; }, CL = /^cl[áa]usula\s+(?:\d+|[a-zà-ú]+(?:\s+(?:primeira|segunda|terceira|quarta|quinta|sexta|s[ée]tima|oitava|nona))?)[ªºa]?\.?(?=\s*[-–—:.)]|\s*$|\s+(?:do|da|dos|das|de)\s)\s*[-–—:.)]*\s*(.*)$/i, P = [], corpo = []; let c = null;
  const temCl = L.some((x) => CL.test(x)), novo = (t) => { c = { t, L: [] }; P.push(c); };
  L.forEach((x, i) => {
    if (!x) return; let m = x.match(CL); if (m) { const t = m[1]; return t && t.length > 90 ? (novo(""), c.L.push(t)) : novo(limpa(t || "")); }
    if (!temCl && ((m = x.match(/^\d{1,2}\s*[.)ªº–-]+\s*([^\d.][^.;]{2,70})$/)) || (x.length < 60 && x.length > 3 && x === x.toUpperCase() && /[A-ZÀ-Ú]{3}/.test(x) && i && (m = [x, x])))) return novo(limpa(m[1]));
    (c ? c.L : corpo).push(x);
  });
  for (const x of P) if (!x.t) { const u = x.L[0] || ""; x.t = u.length < 60 && x.L.length > 1 ? limpa(x.L.shift()) : "Sem título"; }
  const item = (x) => { const m = x.match(/^(?:\d{1,2}(?:\.\d{1,2})+|§\s*\d+[ºo]?|par[áa]grafo\s+[a-zà-ú]+|[a-z]\)|[IVX]+\s*[-–)])\s*[.:–-]*\s*(.+)$/i); return m ? `:lista: #. ${m[1]}` : /^[-•*✓]\s*/.test(x) ? "- " + x.replace(/^[-•*✓]\s*/, "") : x; };
  return numerar([`# ${nome} | {cliente}`, "", ...(corpo.length ? ["## Quem assina", "", ...corpo.flatMap((x) => [item(x), ""])] : []), "## Cláusulas", "", ...P.flatMap((x, i) => [`### @k${i} ${x.t}`, "", ...x.L.map(item), ""])].join("\n"));
}
// Uma cláusula solta: das prontas, das guardadas ou em branco.
export const novaClausula = (titulo, resumo = "", corpo = "", num = true) => ({ id: novoId(), tags: [], num, titulo, itens: lerItens([...(resumo ? ["> " + resumo, ""] : []), ...corpo.split("\n")]) });
export const soTexto = (c) => escreverItens(c.itens, 0).join("\n");
