// Cópia de segurança: uma por dia, no Google Drive da própria empresa, com volta pelo próprio sistema.
// A volta nunca apaga nada: traz o que falta e, só se a pessoa marcar, o que mudou.
import { DEMO, h, hoje, somaDias, E, ENTS, cfg, db, todos, sess, gere, vencida, salvarCfg, figuras, falas, figsDe, gravar, novo as op } from "./nucleo.js?v=40";
import { bt, selo, toast, fechar, janela } from "./ui.js?v=40";
import { driveQuieto, ensureDriveToken, listarCopias, lerCopia, guardarCopia, fmtBytes } from "./drive.js?v=40";
import { drive, pedirDrive } from "./galeria.js?v=40";

let rodando = null, avisar = () => {}, demo = [];
export const aoCopiar = (f) => (avisar = f);
const FORA = ["driveEmail", "drivePasta", "gcal", "copiaEm", "id", "mudou", "por"];   // ligações com o Google e a data da cópia são sempre as de agora
const quando = (iso) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const diaDe = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const temDados = () => ENTS.some((k) => todos(k).length);
export const pacote = () => JSON.stringify({ sistema: "SYNQ Gestão", formato: 1, feita: new Date().toISOString(), empresa: { id: sess.empresa?.id || "", nome: cfg.empresa }, dados: Object.fromEntries(ENTS.map((k) => [k, todos(k)])), config: cfg, galerias: db.galerias.map(({ galleryPassword, ...g }) => g) }, null, 1);
const onde = DEMO ? { quieto: async () => drive().ligado, pedir: async () => { if (!drive().ligado) await pedirDrive(); }, listar: async () => demo, ler: async (id) => demo.find((x) => x.id === id).texto, guardar: async (n, texto) => { demo = [{ id: String(demo.length + 1), em: new Date().toISOString(), tam: new Blob([texto]).size, texto }, ...demo].slice(0, 30); } } : { quieto: driveQuieto, pedir: ensureDriveToken, listar: listarCopias, ler: lerCopia, guardar: guardarCopia };

const pode = () => gere() && !vencida() && temDados();
export const copiaAtrasada = () => pode() && cfg.copiaAuto !== false && (!cfg.copiaEm || diaDe(cfg.copiaEm) < somaDias(hoje(), -7));
async function fazer() {
  const id = sess.empresa?.id, texto = pacote(), agora = new Date(); await onde.guardar(`copia-${hoje()}-${String(agora.getHours()).padStart(2, "0")}h${String(agora.getMinutes()).padStart(2, "0")}.json`, texto);
  if (sess.empresa?.id === id) await salvarCfg({ copiaEm: agora.toISOString() });
}
const unica = (f) => (rodando ??= f().finally(() => { rodando = null; avisar(); }));
// Sozinha, sem abrir janela: ao entrar, ao conectar o Drive e de hora em hora, se a de hoje ainda não existe. Com várias abas abertas, só uma faz.
export async function copiaSozinha() {
  if (!pode() || cfg.copiaAuto === false || rodando || !navigator.onLine || diaDe(cfg.copiaEm) >= hoje()) return;
  const f = async () => { try { if (await onde.quieto() && pode() && diaDe(cfg.copiaEm) < hoje()) await unica(fazer); } catch (x) { console.error("cópia", x.message); } };
  await (navigator.locks ? navigator.locks.request("gestao-copia", { ifAvailable: true }, (l) => l && f()) : f());
}
setInterval(copiaSozinha, 36e5); document.addEventListener("visibilitychange", () => document.hidden || copiaSozinha());
export async function copiarAgora() {
  if (!temDados()) return toast("Ainda não há dados para copiar.");
  try { await onde.pedir(); toast("Fazendo a cópia…"); await rodando; if (Date.now() - Date.parse(cfg.copiaEm || 0) > 60000) await unica(fazer);   // conectar o Drive já dispara a do dia
    toast("Cópia guardada no seu Google Drive."); } catch (x) { console.error(x); toast(x?.message || "Não consegui fazer a cópia. Tente de novo."); }
}

/* ---------- trazer de volta ---------- */
const ordem = (v) => (Array.isArray(v) ? v.map(ordem) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().filter((k) => k !== "mudou" && k !== "por").map((k) => [k, ordem(v[k])])) : v), igual = (a, b) => JSON.stringify(ordem(a)) === JSON.stringify(ordem(b));
export function abrirPacote(texto) {
  let x; try { x = JSON.parse(texto); } catch { throw new Error("Este arquivo não é uma cópia do sistema."); }
  const D = x?.dados || x; if (!D || !ENTS.some((k) => Array.isArray(D[k]))) throw new Error("Este arquivo não é uma cópia do sistema.");
  if (x.empresa?.id && x.empresa.id !== sess.empresa?.id) throw new Error("Esta cópia é de outra empresa.");
  const config = x.config && typeof x.config === "object" && !Array.isArray(x.config) ? Object.fromEntries(Object.entries(x.config).filter(([k, v]) => !FORA.includes(k) && Object.hasOwn(cfg, k) && typeof v === typeof cfg[k] && Array.isArray(v) === Array.isArray(cfg[k]))) : null;
  return { feita: x.feita || "", falas: Object.fromEntries(Object.entries(x.falas && typeof x.falas === "object" ? x.falas : {}).filter(([k, v]) => /^[\w-]{1,80}$/.test(k) && typeof v === "string" && /^[\w+/=]+$/.test(v) && v.length < 1e6)), figs: Object.fromEntries(Object.entries(x.figuras && typeof x.figuras === "object" ? x.figuras : {}).filter(([k, v]) => /^[\w-]{1,80}$/.test(k) && typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v) && v.length < 5e5)), config, dados: Object.fromEntries(ENTS.map((k) => [k, (Array.isArray(D[k]) ? D[k] : []).filter((r) => r && typeof r === "object" && /^[\w-]{1,80}$/.test(r.id))])) };
}
export function comparar(p) {
  const falta = [], mudou = [], porEnt = {};
  for (const k of ENTS) { const A = new Map(todos(k).map((r) => [r.id, r])); for (const r of p.dados[k]) { if (r.excluido) continue; const a = A.get(r.id), n = porEnt[k] ??= [0, 0]; if (!a || a.excluido) { falta.push([k, r]); n[0]++; } else if (!igual(a, r) && !(k === "documentos" && a.status === "Assinado")) { mudou.push([k, r]); n[1]++; } } }   // documento assinado nunca é trocado
  return { falta, mudou, porEnt, config: !!p.config && Object.keys(p.config).some((k) => !igual(p.config[k], cfg[k])) };
}
function conferir(texto) {
  let p; try { p = abrirPacote(texto); } catch (x) { return toast(x.message); }
  const c = comparar(p), marca = (t, s) => { const i = h("input", { type: "checkbox" }); return [i, h("label", { class: "sim" }, i, h("span", {}, t, h("small", {}, s)))]; };
  const [m, lm] = marca(` Voltar também ${c.mudou.length === 1 ? "o item que mudou" : `os ${c.mudou.length} itens que mudaram`}`, "O que foi alterado depois da cópia será perdido."), [g, lg] = marca(" Voltar também as configurações", "Dados da empresa, metas, listas, funis e mensagens."), b = bt("Trazer de volta", async () => {
    const ops = [...c.falta, ...(m.checked ? c.mudou : [])].map(([k, r]) => op(k, { ...r, excluido: "" })), comCfg = g.checked && p.config; if (!ops.length && !comCfg) return toast("Marque o que deve voltar.");
    b.disabled = true; try { if (await onde.quieto()) await unica(fazer); else await baixarCopia(); await gravar(ops); for (const f of new Set(ops.filter((o) => o.ent === "quadros").flatMap((o) => figsDe(o.reg)))) if (p.figs[f] && !(await figuras.ler(f).catch(() => ""))) await figuras.repor(f, p.figs[f]); for (const o of ops) if (o.ent === "transcricoes" && p.falas[o.reg.corpo] && !(await falas.ler(o.reg.corpo).catch(() => ""))) await falas.repor(o.reg.corpo, p.falas[o.reg.corpo]); if (comCfg) await salvarCfg(p.config); fechar(d); toast(`Pronto: ${ops.length} ${ops.length === 1 ? "item voltou" : "itens voltaram"}.`); } catch (x) { console.error(x); toast(x?.code === "plano" ? "O plano está vencido: não dá para gravar." : x?.message || "Não consegui terminar. Nada foi apagado; tente de novo."); b.disabled = false; }
  }, "p"), nada = !c.falta.length && !c.mudou.length && !c.config;
  const d = janela("O que volta desta cópia", h("p", { class: "txt" }, `${p.feita ? "Cópia de " + quando(p.feita) + ". " : ""}${nada ? "Está tudo igual ao que você tem agora. Não há o que trazer." : "Nada do que você tem hoje será apagado. Antes de começar, o sistema guarda uma cópia de como está agora."}`),
    Object.entries(c.porEnt).filter(([, n]) => n[0] || n[1]).map(([k, n]) => h("div", { class: "linha" }, h("span", {}, E[k].nome), h("span", { class: "dir" }, n[0] > 0 && selo(`${n[0]} ${n[0] === 1 ? "falta" : "faltam"}`, "a"), n[1] > 0 && selo(`${n[1]} ${n[1] === 1 ? "mudou" : "mudaram"}`, "")))),
    c.mudou.length > 0 && lm, c.config && lg, h("div", { class: "pe" }, bt(nada ? "Fechar" : "Cancelar", () => fechar(d), "vai"), !nada && b));
}
// A cópia baixada à mão leva também as imagens dos quadros e os textos das transcrições. A automática leva só os dados, para ser rápida.
async function pacoteCheio() { const p = JSON.parse(pacote()), F = {}; for (const id of new Set([...todos("quadros"), ...todos("producao")].flatMap(figsDe))) { const d = await figuras.ler(id).catch(() => ""); if (d) F[id] = d; } const T = {}; for (const { corpo } of todos("transcricoes")) { const d = corpo && await falas.ler(corpo).catch(() => ""); if (d) T[corpo] = d; } return JSON.stringify({ ...p, figuras: F, falas: T }); }
export async function baixarCopia() { const comF = todos("transcricoes").length || [...todos("quadros"), ...todos("producao")].some((q) => figsDe(q).length); if (comF) toast("Juntando as imagens e as transcrições…"); const u = URL.createObjectURL(new Blob([comF ? await pacoteCheio() : pacote()], { type: "application/json" })); h("a", { href: u, download: `gestao-${hoje()}.json` }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
async function verCopias() {
  let L; try { await onde.pedir(); L = await onde.listar(); } catch (x) { console.error(x); return toast(x?.message || "Não consegui abrir as cópias."); }
  const d = janela("Cópias guardadas", h("p", { class: "txt" }, L.length ? "Escolha uma cópia. Antes de trazer qualquer coisa de volta, você vê o que falta e o que mudou." : "Ainda não há cópia no seu Google Drive."), L.map((x) => h("div", { class: "linha" }, h("span", {}, quando(x.em), h("small", {}, fmtBytes(x.tam))), bt("Conferir", async (e) => { const b = e.currentTarget; b.disabled = true; try { const t = await onde.ler(x.id); fechar(d); conferir(t); } catch (y) { console.error(y); toast(y?.message || "Não consegui ler esta cópia."); b.disabled = false; } }))));
}
const deArquivo = () => { const a = h("input", { type: "file", accept: "application/json,.json" }); a.onchange = async () => { const f = a.files[0]; if (!f) return; if (f.size > 6e7) return toast("Arquivo grande demais para ser uma cópia do sistema."); conferir(await f.text()); }; a.click(); };
export function painelCopia() {
  const em = cfg.copiaEm, hj = diaDe(em) >= hoje(), auto = cfg.copiaAuto !== false, at = copiaAtrasada();
  return [h("p", { class: "txt" }, "Uma vez por dia, o sistema guarda uma cópia de tudo em uma pasta privada do Google Drive da sua empresa. Ficam as 30 últimas."),
    h("div", { class: "linha" }, h("span", {}, em ? "Última cópia: " + quando(em) : "Nenhuma cópia ainda", h("small", {}, !auto ? "A cópia automática está desligada." : "Acontece sozinha quando o sistema está aberto e o Google Drive está conectado.")), selo(rodando ? "Copiando…" : hj ? "Em dia" : at ? "Atrasada" : auto ? "Aguardando" : "Desligada", hj ? "v" : at ? "r" : "a")),
    h("p", { class: "fraco" }, "A cópia leva clientes, contratos, financeiro, agenda, produção, documentos e configurações. As fotos e os filmes já ficam no seu Drive. A lista das galerias vai junto para consulta, sem as senhas."),
    h("div", { class: "pe" }, bt("Fazer cópia agora", copiarAgora, "p", "exportar"), bt("Trazer de volta", verCopias, "", "girar"), bt("Usar um arquivo", deArquivo, "vai"), bt(auto ? "Desligar a automática" : "Ligar a automática", async () => { try { await salvarCfg({ copiaAuto: !auto }); if (!auto) copiaSozinha(); } catch (x) { toast("Não foi possível salvar."); } }, "vai"))];
}
