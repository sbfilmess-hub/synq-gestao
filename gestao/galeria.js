// Galeria de fotos e filmes dentro do sistema: ficha, editor, envio ao Drive, prévia e link do cliente.
import { DEMO, $, h, hoje, dia, norm, cfg, colunas, ehFinal, db, vendidos, salvarReg, trocarTexto, novoId, galeria, contratoDaGaleria, ligarGaleria, tarefasDe, temGaleria, zap, daCasa, salvarCfg, faz, coisas, titulosFilme, jeitoDe, ramoDe } from "./nucleo.js?v=36";
import { ic, selo, toast, tentar, bt, bi, fechar, janela, perguntar, campo, cp, secao, copiar } from "./ui.js?v=36";
import { ficha, cab, dado, dados, fonte, verContrato } from "./fichas.js?v=36";
import { googleDriveConfig } from "../firebase-config.js";
import { MAX_FOTOS, lerFotos, textoFotos, porNome, urlFoto, gradeFotos, abrirFoto } from "../fotos.js?v=68";
import { estadoDrive, connectGoogleDrive, desligarDrive, loadGisScript, quandoPedir, fmtBytes } from "./drive.js?v=36";
import { criarLeve, pesado } from "./leve.js?v=36";

const pasta = () => import("./drive.js?v=36");

/* ---------- links ---------- */
const seguro = (u) => { u = String(u || "").trim(); return /^https:\/\//i.test(u) || (DEMO && (u.startsWith("blob:") || u.startsWith(location.origin + "/"))) ? u : ""; };
export function lerVideo(u) {
  u = String(u || "").trim(); const m = u.match(/(?:drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)|drive\.usercontent\.google\.com\/download\?(?:.*&)?id=)([A-Za-z0-9_-]{20,})/);
  if (m) return { onde: "Drive", id: m[1] };
  return /^https:\/\/.+\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(u) || (DEMO && (u.startsWith("blob:") || u.startsWith(location.origin + "/"))) ? { onde: "Arquivo", id: u } : null;
}
const doDrive = (u) => lerVideo(u)?.onde === "Drive" ? lerVideo(u).id : (String(u || "").match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})/) || String(u || "").match(/drive\.google\.com\/(?:thumbnail|uc)\?(?:.*&)?id=([A-Za-z0-9_-]{20,})/) || [])[1] || "";
export const lerFundo = (u) => (String(u || "").trim().match(/^(?:https?:\/\/)?(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i) || [])[1] || "";
const foto = (u, w = 900) => { const id = doDrive(u), s = seguro(u); return id && !/\.(mp4|mov|webm)/i.test(s) ? `https://lh3.googleusercontent.com/d/${id}=w${w}` : s; };
const capaV = (v, w) => (v ? foto(v.cover, w) || (lerVideo(v.url)?.onde === "Drive" ? foto(v.url, w) : "") : "");
const emOrdem = (g) => [...(g.videos || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
export const filmesDe = (g) => emOrdem(g).filter((v) => lerVideo(v.url));
const destaque = (g) => filmesDe(g).find((v) => v.id === g.heroId) || filmesDe(g)[0];
export const fotosDe = (g) => lerFotos(g.fotos, DEMO);
export const pronta = (g) => filmesDe(g).length > 0 || !!g.fotos;
export const capaG = (g, w = 900) => foto(g.heroCover, w) || capaV(destaque(g), w) || (g.fotos ? urlFoto(fotosDe({ fotos: g.fotos.slice(0, 400) })[0] || { id: "" }, w) : "");
// "3 filmes · 240 fotos"
export const resumoG = (g) => { const v = filmesDe(g).length, f = g.fotos ? g.fotos.split("\n").length : 0; return [f && (f === 1 ? "1 foto" : `${f} fotos`), v && quantos(v)].filter(Boolean).join(" · ") || "vazia"; };
const fundo = (u) => (u ? `background-image:url("${u.replace(/["\\\n\r]/g, "")}")` : "");
export const toca = (v) => { const p = lerVideo(v.url); return !p ? "" : p.onde === "Arquivo" ? p.id : `https://www.googleapis.com/drive/v3/files/${p.id}?alt=media&key=${googleDriveConfig.apiKey}`; };
const baixa = (v) => { const p = lerVideo(v.download || v.url); return p?.onde === "Drive" ? `https://drive.usercontent.google.com/download?id=${p.id}&export=download&confirm=t` : seguro(v.download || v.url); };
export const linkG = (g) => (g.shareToken ? new URL("../", location.href.split(/[?#]/)[0]).href + (daCasa() ? "" : "filmes.html" + (DEMO ? "?demo=1" : "")) + "#" + g.shareToken : "");
// As galerias antigas não têm o campo "enviada": com filme, já contam como no ar.
export const situacaoG = (g) => (!pronta(g) ? "Montando" : g.enviada === "" || !g.shareToken ? "Falta enviar" : "No ar");
export const seloG = (g) => { const s = situacaoG(g); return selo(s, { Montando: "a", "Falta enviar": "b", "No ar": "v" }[s]); };
const quantos = (n) => `${n} ${n === 1 ? "filme" : "filmes"}`;

/* ---------- tocar e conferir ---------- */
const LIMITE = "O Google recusou entregar este filme agora. Pode ser o limite diário do arquivo ou um bloqueio desta internet: teste pelo 4G do celular. Costuma voltar sozinho em algumas horas.";
async function motivo(v) {
  const p = lerVideo(v.url); if (!p) return "O link não foi reconhecido."; if (p.onde !== "Drive") return "O arquivo não abriu. Confira o link.";
  try { const r = await fetch(toca(v), { headers: { Range: "bytes=0-" } }), pq = r.ok ? "" : await r.text().catch(() => ""); r.ok && r.body?.cancel?.(); if (/quota/i.test(pq)) return LIMITE; if (r.ok) return "O navegador não conseguiu ler este arquivo. Use MP4 em H.264."; if (r.status === 404) return "O arquivo está privado ou foi apagado. No Drive, libere para “Qualquer pessoa com o link”."; if (r.status === 403) return "O Drive recusou agora. Confira se o arquivo está liberado para “Qualquer pessoa com o link”."; return `O Drive respondeu com o erro ${r.status}.`; } catch { return (await pasta()).fichaDoArquivo(p.id).then(() => LIMITE, (x) => (/404/.test(x.message) ? "O arquivo está privado ou foi apagado. No Drive, libere para “Qualquer pessoa com o link”." : "Sem resposta do Drive. Confira a internet.")); }
}
const conferir = (v) => new Promise((ok) => {
  const e = h("video", { preload: "metadata", muted: true }), fim = (x) => { clearTimeout(t); e.removeAttribute("src"); e.load(); ok(x); }, t = setTimeout(() => fim({ erro: "Demorou demais para responder." }), 15000);
  e.onloadedmetadata = async () => fim({ dura: (await pasta()).formatDurationText(e.duration) }); e.onerror = async () => { e.onerror = null; const erro = await motivo(v); fim({ erro }); }; e.src = toca(v);
});
// Com um instante, abre parado naquele quadro.
export function tocar(v, em = -1) {
  const av = h("p", { class: "alerta", hidden: true }), e = h("video", { src: toca(v), controls: true, autoplay: em < 0, preload: "auto", onloadedmetadata: () => { if (em >= 0) e.currentTime = Math.min(em, e.duration || em); }, playsinline: true, onerror: async () => { av.hidden = false; av.textContent = await motivo(v); } }), d = janela(v.title || "Filme", h("div", { class: "cine" }, e), av);
  d.classList.add("larga"); d.addEventListener("close", () => { e.pause(); e.removeAttribute("src"); e.load(); });
}

/* ---------- filme pesado: trava no celular e esgota o limite diário do Drive ---------- */
const temLeve = (v) => { const a = lerVideo(v.url), b = lerVideo(v.download); return !!(a && b && a.id !== b.id); };
const pesos = new Map();
const ehPesado = (v) => { const p = lerVideo(v.url); if (p?.onde !== "Drive" || temLeve(v)) return Promise.resolve(false); if (!pesos.has(p.id)) pesos.set(p.id, pasta().then((m) => m.fichaDoArquivo(p.id)).then((f) => pesado(f.bytes, f.seg, f.altura)).catch(() => { pesos.delete(p.id); return false; })); return pesos.get(p.id); };

/* ---------- Google Drive da empresa ---------- */
let demoLigado = false;
export const drive = () => (DEMO ? { ligado: demoLigado, email: cfg.driveEmail, quota: demoLigado ? { limit: 15 * 1024 ** 3, usage: 4.2 * 1024 ** 3 } : null } : estadoDrive());
export const semDrive = () => temGaleria() && !daCasa() && !drive().email;
async function conectar(trocar) {
  if (DEMO) { demoLigado = true; await salvarCfg({ driveEmail: "empresa@example.com" }); } else await connectGoogleDrive({ trocar });
  toast("Google Drive conectado."); redesenhar();
}
let redesenhar = () => {}; export const aoLigarDrive = (f) => (redesenhar = f);
const falhaDrive = (x) => { console.error(x); toast(x?.code === "plano" ? "O plano está vencido ou bloqueado: não dá para gravar." : x?.message || "Não consegui conectar. Tente de novo."); };
// Janela com o botão do Google. Várias telas podem pedir ao mesmo tempo: todas esperam a mesma resposta.
let pedido = null;
export function pedirDrive(trocar = false) {
  if (!DEMO) loadGisScript().catch(() => {});
  return (pedido ??= new Promise((ok, no) => {
    const e = cfg.driveEmail; let feito = false; const b = bt(e && !trocar ? "Continuar com o Google" : "Escolher conta do Google", async () => { b.disabled = true; try { await conectar(trocar); feito = true; fechar(d); } catch (x) { falhaDrive(x); } b.disabled = false; }, "p vai", "pasta");
    const d = janela(trocar ? "Trocar a conta do Drive" : e ? "Reconectar o Google Drive" : "Conecte seu Google Drive", h("p", { class: "txt" }, trocar ? `Os próximos envios vão para a conta nova. Os que já estão em ${e} continuam lá e funcionando.` : e ? `Por segurança, o Google pede uma confirmação de tempos em tempos. Escolha a conta ${e}.` : "As fotos e os filmes ficam guardados no Drive da sua empresa, em uma pasta só deles. O espaço usado é o da sua conta."),
      !e && h("ul", { class: "pontos" }, h("li", {}, "O sistema só enxerga os arquivos que ele mesmo enviar. O resto do seu Drive continua privado."), h("li", {}, "Cada arquivo enviado fica liberado para quem tiver o link, para o cliente conseguir abrir."), h("li", {}, "Na janela do Google, deixe marcada a permissão do Google Drive.")), h("div", { class: "pe" }, bt("Agora não", () => fechar(d)), b));
    d.addEventListener("close", () => { pedido = null; feito ? ok() : no(new Error("Conecte o Google Drive para enviar. Se preferir, cole o link de um arquivo que já está no Drive.")); });
  }));
}
quandoPedir(() => pedirDrive());
const espaco = (q) => (Number(q?.limit) ? +q.usage >= +q.limit ? `Sem espaço livre: ${fmtBytes(q.usage)} usados de ${fmtBytes(q.limit)}` : `${fmtBytes(q.limit - q.usage)} livres de ${fmtBytes(q.limit)}` : q ? "Espaço sem limite definido" : "");
export function painelDrive() {
  const s = drive(), q = s.quota, p = Number(q?.limit) ? q.usage / q.limit * 100 : 0, cheio = p >= 100;
  if (daCasa()) return [h("p", { class: "txt" }, "Sua conta conecta sozinha. Os arquivos das suas galerias vão para o Drive da SB Filmes."), h("p", { class: "fraco" }, "As empresas assinantes usam o Drive delas e não têm acesso a este.")];
  if (!s.email) return [h("p", { class: "txt" }, "Conecte a conta do Google onde as fotos e os filmes da sua empresa vão ficar guardados."), h("div", { class: "pe" }, bt("Conectar Google Drive", () => pedirDrive().catch(() => {}), "p", "pasta"))];
  return [h("div", { class: "linha" }, h("span", {}, s.email, h("small", {}, s.ligado ? espaco(q) || "Conectado" : "Vai pedir uma confirmação no próximo envio")), selo(cheio ? "Cheio" : s.ligado ? "Conectado" : "Precisa confirmar", cheio ? "r" : s.ligado ? "v" : "a")), p ? h("div", { class: "barra1" }, h("i", { style: `width:${Math.min(100, p)}%` + (cheio ? ";background:var(--bad)" : "") })) : null, cheio && h("p", { class: "fraco" }, "Para enviar arquivos, apague o que não usa e esvazie a lixeira do Drive, ou troque para uma conta com espaço."),
    h("div", { class: "pe" }, !s.ligado && bt("Confirmar agora", () => pedirDrive().catch(() => {}), "p"), s.pasta?.id && h("a", { class: "bt", href: s.pasta.webViewLink || `https://drive.google.com/drive/folders/${s.pasta.id}`, target: "_blank", rel: "noopener" }, "Abrir pasta no Drive"), bt("Trocar conta", () => pedirDrive(true).catch(() => {}), "vai"), bt("Desconectar", async () => { if (await perguntar("Desconectar o Google Drive?", "O que já está nas galerias continua funcionando. Para enviar novos, conecte de novo.", "Desconectar", "x")) tentar(async () => { demoLigado = false; if (DEMO) await salvarCfg({ driveEmail: "" }); else await desligarDrive(); redesenhar(); }, "Google Drive desconectado."); }, "x"))];
}

/* ---------- prévia: a mesma página que o cliente abre ---------- */
export function previa(g) {
  const L = filmesDe(g), F = fotosDe(g), p = destaque(g), c = capaG(g, 1920), d = h("dialog", { class: "previa", "aria-label": "Prévia da galeria" },
    h("div", { class: "pv0" }, h("b", {}, cfg.empresa), h("span", {}, "Prévia"), bi("x", "Fechar prévia", () => fechar(d))), c && h("div", { class: "pv1", style: fundo(c) }),
    h("div", { class: "pv4" }, h("h2", {}, g.coupleName || "Nome do cliente"), h("p", {}, [dia(g.date), g.venue].filter(Boolean).join(" · ")), p && h("button", { class: "bt p", onclick: () => tocar(p) }, ic("tocar"), "Assistir")),
    L.length > 0 && h("div", { class: "pv3" }, h("h3", {}, L.length === 1 ? "Filme" : "Filmes"), h("div", {}, L.map((v) => h("button", { onclick: () => tocar(v) }, h("i", { style: fundo(capaV(v)) }, ic("tocar")), h("b", {}, v.title), h("small", {}, v.duration || ""))))),
    F.length > 0 && h("div", { class: "pv3" }, h("h3", {}, "Fotos"), gradeFotos(F, { fav: new Set(), ver: (f) => abrirFoto(F, F.indexOf(f)) }).el), !L.length && !F.length && h("p", { class: "pv4 fraco" }, `Aqui aparecem ${coisas()} assim que forem adicionados.`), g.message && h("div", { class: "pv4" }, h("h3", {}, "Para vocês"), h("p", { class: "pre" }, g.message)));
  d.addEventListener("cancel", (e) => { e.preventDefault(); fechar(d); }); d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal();
}

/* ---------- enviar ao cliente ---------- */
const pendentes = (ct) => tarefasDe(ct).filter((t) => !ehFinal(t.etapa));
export async function enviarGaleria(g) {
  if (!pronta(g)) return toast(`Adicione ${coisas("ou")} antes de enviar.`);
  if (!g.shareToken) { let t; if (!await tentar(async () => { t = await galeria.novoLink(g); })) return; g = { ...g, shareToken: t }; }
  const ct = contratoDaGaleria(g), cl = fonte(ct?.cliente || g.coupleName), l = linkG(g), final = cfg.colunas.find((x) => x.final)?.nome, P = final ? pendentes(ct) : [], marca = P.map((t) => [t, h("input", { type: "checkbox", checked: true })]);
  const txt = h("textarea", { rows: 9, "aria-label": "Mensagem" }), mail = g.email || cl.email || ""; let d;
  txt.value = trocarTexto((cfg.msgGaleria || "").replace("{senha}", g.galleryPassword ? `\nSenha: ${g.galleryPassword.replace(/[{}]/g, "")}` : ""), { cliente: g.coupleName, link: l, empresa: cfg.empresa });
  const feito = async () => { const ok = await tentar(async () => { await galeria.enviada(g); for (const [t0, c] of marca) { const t = db.producao.find((x) => x.id === t0.id); if (c.checked && t && t.etapa !== final) await salvarReg("producao", { ...t, etapa: final }, t); } }, "Galeria marcada como enviada."); if (ok) fechar(d); };
  const abre = (u) => { open(u, "_blank", "noopener,noreferrer"); feito(); }, tel = zap(cl.telefone);
  d = janela("Enviar para o cliente", h("div", { class: "linkc" }, h("input", { readonly: true, value: l, "aria-label": "Link da galeria", onfocus: (e) => e.target.select() }), bt("Copiar link", () => copiar(l, "Link copiado."), "", "copiar")), h("label", { class: "cp" }, h("span", {}, "Mensagem"), txt),
    marca.length ? h("div", { class: "marcas1" }, marca.map(([t, c]) => h("label", { class: "marca1" }, c, ` Marcar “${t.titulo}” como ${final} na Produção`))) : null,
    h("p", { class: "fraco" }, tel ? `O WhatsApp abre na conversa de ${cl.nome}.` : "Este cliente está sem telefone no cadastro: o WhatsApp vai pedir para escolher a conversa."),
    h("div", { class: "pe" }, bt("Marcar como enviada", feito, "", "ok"), bt("E-mail", () => abre(`mailto:${encodeURIComponent(mail)}?subject=${encodeURIComponent("Sua galeria está pronta")}&body=${encodeURIComponent(txt.value)}`), "vai", "enviar"), bt("Enviar pelo WhatsApp", () => abre((tel || "https://wa.me/") + "?text=" + encodeURIComponent(txt.value)), "p", "zap")));
}

/* ---------- fotos na ficha ---------- */
function fichaFotos(g, fav, d) {
  const F = fotosDe(g), E = F.filter((f) => fav.includes(f.k)); if (!F.length && !faz("foto")) return null;
  const nomes = () => E.map((f) => f.nome.replace(/\.\w+$/, "")), lista = () => janela(`Fotos escolhidas (${E.length})`, gradeFotos(E, { fav: new Set(), ver: (f) => abrirFoto(E, E.indexOf(f)) }).el).classList.add("larga");
  return secao(null, h("div", { class: "bt0" }, h("h3", {}, `Fotos (${F.length})`), bt(F.length ? "Adicionar fotos" : "Enviar fotos", () => formGaleria(g), "", "mais")),
    F.length > 0 && h("div", { class: "ftg" }, F.slice(0, 12).map((f, i) => h("button", { class: "ftb", style: fundo(urlFoto(f, 300)), "aria-label": "Abrir " + f.nome, onclick: () => abrirFoto(F, i) }, i === 11 && F.length > 12 && h("span", {}, `+${F.length - 12}`)))),
    F.length > 0 && h("div", { class: "escol" }, h("div", {}, h("b", {}, E.length ? `${E.length}${g.escolha ? ` de ${g.escolha}` : ""} ${E.length === 1 ? "escolhida" : "escolhidas"} pelo cliente` : "O cliente ainda não escolheu fotos"), h("small", {}, E.length ? "Copie os nomes e cole na busca do Lightroom para separar os arquivos." : g.escolha ? `Ele pode escolher ${g.escolha}, tocando no coração.` : "Ele escolhe tocando no coração de cada foto.")), E.length > 0 && h("span", { class: "dir" }, bt("Ver", lista, "", "olho"), bt("Copiar nomes", () => copiar(nomes().join(", "), "Nomes copiados."), "", "copiar"))));
}

/* ---------- ficha ---------- */
export function verGaleria(id) {
  let fav = [], pesa = new Set(), d0; const g0 = db.galerias.find((x) => x.id === id); if (!g0) return toast("Esta galeria não existe mais.");
  d0 = ficha("larga gal0", (d) => {
    const g = db.galerias.find((x) => x.id === id); if (!g) return null; const L = filmesDe(g), falta = (g.videos || []).length - L.length, ct = contratoDaGaleria(g), l = linkG(g), p = destaque(g), T = tarefasDe(ct);
    return [cab(d, g.coupleName || "Sem nome", [dia(g.date), g.venue].filter(Boolean).join(" · "), bt("Prévia", () => previa(g), "", "olho"), bt("Editar", () => formGaleria(g), "", "lapis")),
      h("div", { class: "gcapa", style: fundo(capaG(g, 1600)) }, !capaG(g) && h("b", {}, g.coupleName), h("div", {}, seloG(g), p && h("button", { class: "pv2", onclick: () => tocar(p) }, ic("tocar"), p.title || "Assistir"))),
      secao("Link do cliente", l ? [h("div", { class: "linkc" }, h("input", { readonly: true, value: l, "aria-label": "Link da galeria", onfocus: (e) => e.target.select() }), bt("Copiar", () => copiar(l, "Link copiado."), "", "copiar")), h("p", { class: "fraco" }, [g.enviada && `Enviada em ${dia(g.enviada)}.`, g.galleryPassword ? "Protegida por senha." : "Abre direto, sem senha."].filter(Boolean).join(" ")),
        h("div", { class: "dir ini" }, bt("Enviar para o cliente", () => enviarGaleria(g), "p", "zap"), h("a", { class: "bt", href: l, target: "_blank", rel: "noopener" }, "Abrir página do cliente"), bt("Trocar link", async () => { if (await perguntar("Trocar o link?", "O link atual para de funcionar na hora. Você precisa mandar o novo para o cliente. As fotos e os filmes escolhidos continuam.", "Trocar link")) tentar(() => galeria.novoLink(g), "Link novo criado."); }, "", "girar"))]
        : [h("p", { class: "fraco" }, "Esta galeria ainda não tem link direto."), bt("Criar link", () => tentar(() => galeria.novoLink(g), "Link criado."), "p", "link")]),
      fichaFotos(g, fav, d),
      (L.length > 0 || falta > 0 || faz("filme")) && secao(null, h("div", { class: "bt0" }, h("h3", {}, `Filmes (${L.length})`), bt("Adicionar filme", () => formGaleria(g, null, true), "", "mais")), falta > 0 && h("p", { class: "alerta" }, `${quantos(falta)} sem vídeo. O cliente não vê até você enviar o arquivo ou colar o link.`),
        L.some((v) => pesa.has(v.id)) && h("div", { class: "alerta junto" }, h("span", {}, h("b", {}, "Este filme é pesado demais para assistir na internet. "), "Ele trava no celular e, depois de poucas exibições, o Google Drive bloqueia por até 24 horas. A versão leve resolve e o cliente continua baixando o original."), bt("Criar versão leve", () => formGaleria(g, null, false, [...pesa]), "p")),
        L.map((v) => h("div", { class: "fl" }, h("button", { class: "fl0", "aria-label": "Assistir " + v.title, onclick: () => tocar(v), style: fundo(capaV(v, 400)) }, ic("tocar")), h("div", {}, h("b", {}, v.title || "Sem título"), h("small", {}, [v.duration, temLeve(v) ? "versão leve para assistir, original para baixar" : lerVideo(v.url).onde === "Drive" && "no Drive"].filter(Boolean).join(" · "))), v.id === p?.id && selo("Destaque", "b"), fav.includes(v.id) && selo("♥ Favorito do cliente", "r"), baixa(v) && h("a", { class: "bi", href: baixa(v), target: "_blank", rel: "noopener", title: "Baixar", "aria-label": "Baixar " + v.title }, ic("exportar")))), !L.length && !falta && h("p", { class: "fraco" }, "Nenhum filme ainda.")),
      h("div", { class: "dois" }, secao("Contrato", ct ? h("button", { class: "linha", onclick: () => { fechar(d); verContrato(ct.id); } }, h("span", {}, ct.titulo || ct.cliente, h("small", {}, ct.numero)), ic("dir")) : h("p", { class: "fraco" }, "Sem contrato ligado."), T.map((t) => h("div", { class: "linha" }, h("span", {}, t.titulo, h("small", {}, "Produção")), selo(t.etapa, ehFinal(t.etapa) ? "v" : "b"))), !ct && bt("Ligar a um contrato", () => ligar(g), "", "link")),
        secao("Dados do cliente", dados(dado("E-mail", g.email), dado("Senha", g.galleryPassword), dado("Fundo", lerFundo(g.heroBackground) ? "Vídeo do YouTube" : "Foto de capa")), g.message && h("p", { class: "pre" }, g.message))),
      h("div", { class: "pe" }, bt("Excluir galeria", () => apagar(g), "x"), !daCasa() ? null : h("a", { class: "bt vai", href: "../#/cliente/" + g.id, target: "_blank", rel: "noopener" }, "Abrir no painel antigo"))];
  });
  galeria.favoritos(g0).then((L) => { if (L.length && d0.isConnected) { fav = L; d0.dispatchEvent(new Event("pinta")); } });
  Promise.all(filmesDe(g0).map(async (v) => await ehPesado(v) && v.id)).then((L) => { pesa = new Set(L.filter(Boolean)); if (pesa.size && d0.isConnected) d0.dispatchEvent(new Event("pinta")); });
  return d0;
}
function ligar(g) {
  const L = vendidos().filter((x) => !db.galerias.some((y) => y.id === x.galeria)).sort((a, b) => (norm(b.cliente) === norm(g.coupleName)) - (norm(a.cliente) === norm(g.coupleName)) || (b.data || "").localeCompare(a.data || ""));
  const d = janela("Ligar a qual contrato?", h("div", { class: "alto" }, L.length ? L.map((c) => h("button", { class: "linha", onclick: () => { fechar(d); tentar(() => ligarGaleria(g.id, c), "Galeria ligada ao contrato."); } }, h("span", {}, c.cliente, h("small", {}, [c.numero, dia(c.data)].filter(Boolean).join(" · "))))) : h("p", { class: "fraco" }, "Todos os contratos já têm galeria.")));
}
async function apagar(g) {
  if (await perguntar(`Excluir a galeria de ${g.coupleName}?`, "O link do cliente para de funcionar na hora e isso não pode ser desfeito: galerias não vão para a lixeira. Os arquivos no Google Drive continuam lá.", "Excluir de vez", "x")) tentar(async () => { await galeria.apagar(g); await ligarGaleria(g.id, null); }, "Galeria excluída. Os arquivos continuam no Drive.");
}
// Linha usada nas fichas de contrato, produção e cliente.
export const blocoG = (ct, g) => (g ? h("div", { class: "fl" }, h("button", { class: "fl0", "aria-label": "Abrir galeria", onclick: () => verGaleria(g.id), style: fundo(capaG(g, 400)) }), h("div", {}, h("b", {}, g.coupleName), h("small", {}, resumoG(g))), seloG(g), h("span", { class: "dir" }, bt("Abrir", () => verGaleria(g.id)), pronta(g) && bt("Enviar", () => enviarGaleria(g), "p", "zap"))) : ct && h("div", { class: "fl" }, h("p", { class: "fraco" }, "Nenhuma galeria para este trabalho."), bt("Criar galeria", () => formGaleria({}, ct), "p vai", "mais")));

/* ---------- editor ---------- */
const dobra = (t, dica, ...k) => h("section", { class: "dobra" }, h("details", {}, h("summary", {}, h("b", {}, t), h("small", {}, dica), ic("baixo")), k));
export function formGaleria(g = {}, ct = null, novoFilme = false, aliviar = []) {
  const nasceu = !g.id; let atual = g.id ? g : null, capa = g.heroCover || "", heroi = g.heroId || "", F = fotosDe(g), subindo = null, fila = Promise.resolve(), enviando = 0, d; const cl = fonte(ct?.cliente), ctIni = atual ? contratoDaGaleria(atual) : ct, V = [], titulos = titulosFilme(ctIni?.tipo);
  const livres = vendidos().filter((x) => x.id === ctIni?.id || !db.galerias.some((y) => y.id === x.galeria)).sort((a, b) => a.cliente.localeCompare(b.cliente));
  const C = { coupleName: campo({ ob: 1 }, g.coupleName || ct?.cliente || ""), date: campo({ t: "date" }, g.date || ct?.data || ""), venue: campo({}, g.venue || ct?.local || ""), email: campo({ t: "email" }, g.email || cl.email || ""), galleryPassword: campo({ dica: "Em branco, abre direto" }, g.galleryPassword || ""), message: campo({ t: "area" }, g.message || ""), heroBackground: campo({ dica: "https://youtu.be/…" }, g.heroBackground || ""), escolha: campo({ t: "number", dica: "Em branco, sem limite" }, g.escolha || "") }, semB = h("input", { type: "checkbox", checked: !g.semBaixar });
  const cont = h("select", {}, h("option", { value: "" }, "Nenhum"), livres.map((x) => h("option", { value: x.id }, `${x.cliente} · ${x.numero}`))); cont.value = ctIni?.id || "";
  cont.addEventListener("change", () => { const x = livres.find((y) => y.id === cont.value); if (!x) return; const c = fonte(x.cliente); for (const [k, v] of [["coupleName", x.cliente], ["date", x.data], ["venue", x.local], ["email", c.email]]) if (v && !C[k].ler()) C[k].por(v); });
  const cx = h("div", { class: "fls" }), sujo = () => d?.dispatchEvent(new Event("input"));
  const limpo = (l) => ({ ...l.v, title: l.t.value.trim(), url: l.u.value.trim(), cover: l.c.value.trim(), download: l.b.value.trim(), duration: l.v.duration || "" });
  const ler = () => ({ ...(atual || {}), ...Object.fromEntries(Object.entries(C).map(([k, c]) => [k, c.ler()])), email: C.email.ler().toLowerCase(), escolha: Math.max(0, Math.min(MAX_FOTOS, Math.floor(Number(C.escolha.ler()) || 0))), semBaixar: !semB.checked, fotos: textoFotos(F), heroCover: capa, heroId: V.some((l) => l.v.id === heroi) ? heroi : V[0]?.v.id || "", videos: V.map((l, i) => ({ ...limpo(l), order: i })) });
  // Grava uma coisa de cada vez, sem esperar os envios que ainda estão subindo.
  let gq = Promise.resolve(), criando = null; const naFila = (f) => (gq = gq.then(f, f));
  const contratoSel = () => livres.find((y) => y.id === cont.value) || null;
  // O primeiro envio já cria a galeria: se a janela fechar, o que subiu não se perde.
  const garantir = () => (atual ? Promise.resolve() : (criando ??= (async () => { atual = await galeria.salvar({ ...ler(), videos: [], heroId: "", fotos: "" }); if (contratoSel()) await ligarGaleria(atual.id, contratoSel()); const b = $("[data-ok]", d); if (b) b.textContent = "Salvar"; const tt = $("header h2", d); if (tt) tt.textContent = "Editar galeria"; })().finally(() => (criando = null))));
  const casal = () => { const n = C.coupleName.ler(); if (!n) { toast("Preencha o nome do cliente antes de enviar arquivos."); C.coupleName.in.focus(); } return n; };
  const arrumar = () => { if (!V.some((l) => l.v.id === heroi)) heroi = V[0]?.v.id || ""; cx.replaceChildren(...(V.length ? V.map((l) => l.el) : [h("p", { class: "solta" }, "Arraste os filmes para cá ou clique em Enviar filmes. O sistema prepara sozinho a versão que abre rápido no celular.")])); V.forEach((l, i) => l.pinta(i)); };
  // Envio terminado em galeria que já existe: grava só este filme, sem mexer no resto do que está sendo digitado.
  const guardar = (l, msg) => naFila(async () => { if (!atual) return; const so = V.filter((x) => x === l || atual.videos.some((v) => v.id === x.v.id)).map((x) => (x === l ? limpo(l) : atual.videos.find((v) => v.id === x.v.id))), resto = atual.videos.filter((v) => !V.some((x) => x.v.id === v.id)); await tentar(async () => { atual = await galeria.salvar({ ...atual, heroId: atual.heroId || heroi, videos: [...so, ...resto] }, atual); }, msg); });
  // ---- fotos
  const cf = h("div", { class: "fts" }), pf = h("div", { class: "envio", hidden: true }), nf = h("h3", {}), opF = h("div", { class: "campos" }, cp("Quantas fotos o cliente escolhe", C.escolha), h("label", { class: "marca1" }, semB, " O cliente pode baixar as fotos")); let todas = false;
  const pintaF = () => {
    nf.textContent = F.length ? `Fotos (${F.length})` : "Fotos"; opF.hidden = !F.length; const max = todas ? F.length : 24;
    cf.replaceChildren(...(F.length ? [h("div", { class: "ftg" }, F.slice(0, max).map((f) => h("div", {}, h("button", { type: "button", class: "ftb", style: fundo(urlFoto(f, 300)), title: f.nome, "aria-label": "Abrir " + f.nome, onclick: () => abrirFoto(F, F.indexOf(f)) }), h("details", { class: "menu" }, h("summary", { "aria-label": "Opções de " + f.nome }, ic("pontos")), h("div", {}, h("button", { type: "button", onclick: () => { capa = f.id.length > 19 && !f.id.startsWith("blob:") ? `https://lh3.googleusercontent.com/d/${f.id}=w2560` : urlFoto(f); pC(); sujo(); toast("Virou a foto de capa. Salve para publicar."); } }, ic("foto"), "Usar como capa"), h("button", { type: "button", onclick: () => { F.splice(F.indexOf(f), 1); pintaF(); sujo(); toast("Foto tirada da galeria. O arquivo continua no Drive."); } }, ic("lixeira"), "Tirar da galeria")))))), F.length > 24 && h("button", { type: "button", class: "limpar", onclick: () => { todas = !todas; pintaF(); } }, todas ? "Mostrar menos" : `Mostrar todas (${F.length})`)] : [h("p", { class: "solta" }, "Arraste as fotos para cá ou clique em Enviar fotos. Pode mandar centenas de uma vez.")]).filter(Boolean));
  };
  const medir = (a) => new Promise((ok) => { const u = URL.createObjectURL(a), i = new Image(), fim = (x) => { URL.revokeObjectURL(u); ok(x); }; i.onload = () => fim([i.naturalWidth, i.naturalHeight]); i.onerror = () => fim(null); i.src = u; });
  const gravaF = () => naFila(async () => { if (atual) await tentar(async () => { atual = await galeria.salvar({ ...atual, fotos: textoFotos(F) }, atual); }); });
  async function enviarFotos(L) {
    const nome = casal(); if (!nome) return; if (subindo) return toast("Espere terminar o envio que já está em andamento.");
    const boas = L.filter((a) => /^image\/(jpeg|png|webp)$/.test(a.type)), ja = new Set(F.map((f) => f.nome + f.bytes)); let novas = boas.filter((a) => !ja.has(a.name.slice(0, 120) + a.size)); const outras = L.length - boas.length, rep = boas.length - novas.length;
    if (!novas.length) return toast(rep ? "Essas fotos já estão na galeria." : "Use fotos em JPG, PNG ou WebP. Arquivos RAW e HEIC precisam ser exportados antes.");
    if (F.length + novas.length > MAX_FOTOS) return toast(`Cada galeria aceita até ${MAX_FOTOS} fotos. Divida em duas galerias.`);
    subindo = new AbortController(); enviando++; const sinal = subindo.signal, total = novas.reduce((n, a) => n + a.size, 0), ini = Date.now(), falhas = []; let ok = 0, foi = 0, ult = Date.now(), parou = null; pf.hidden = false;
    const barra = h("i"), t1 = h("span", {}, "Preparando…"), t2 = h("b", {}, "0%"); pf.replaceChildren(t1, t2, bt("Cancelar", () => subindo.abort(), "x"), h("i", {}, barra));
    try {
      const m = await pasta(); await garantir(); if (DEMO && !demoLigado) await pedirDrive(); if (!DEMO && await m.livreNoDrive() < total) throw new Error(`O seu Drive não tem espaço para estas fotos: elas somam ${fmtBytes(total)}.`);
      const dest = DEMO ? null : (await m.ensureClientVideoFolder(nome, "Fotos")).videoFolder.id, fl = [...novas];
      await Promise.all(Array.from({ length: 4 }, async () => { for (let a; !parou && !sinal.aborted && (a = fl.shift());) {
        try { const d = await medir(a); if (!d) throw new Error("não é uma imagem válida"); let id; if (DEMO) { await new Promise((r) => setTimeout(r, 90)); id = URL.createObjectURL(a); } else id = await m.enviarFotoDrive({ arq: a, pasta: dest, nome: a.name, signal: sinal }); F.push({ k: "f" + novoId().slice(0, 8), id, w: d[0], h: d[1], bytes: a.size, nome: a.name.slice(0, 120) }); ok++; }
        catch (x) { if (x?.name === "AbortError") return; console.error(x); if (x?.parar) parou = x; falhas.push(a); }
        foi += a.size; const s = (Date.now() - ini) / 1000, p = Math.round(foi / total * 100); t1.replaceChildren(`Enviando fotos: ${ok} de ${novas.length}`, h("small", {}, [`${fmtBytes(foi)} de ${fmtBytes(total)}`, s > 4 && (await pasta()).fmtEta((total - foi) / (foi / s))].filter(Boolean).join(" · "))); t2.textContent = p + "%"; barra.style.width = p + "%";
        if (atual && Date.now() - ult > 20000) { ult = Date.now(); gravaF(); }   // se a janela fechar no meio, o que já subiu está salvo
      } }));
    } catch (x) { if (x?.name !== "AbortError") { console.error(x); parou = x; } }
    const ord = porNome(F); F.splice(0, F.length, ...ord); pintaF(); sujo(); await gravaF(); enviando--; const cancelou = sinal.aborted; subindo = null;
    if (falhas.length || parou) pf.replaceChildren(h("span", { class: "atr" }, parou?.message || `${falhas.length} ${falhas.length === 1 ? "foto não subiu" : "fotos não subiram"}.`), bt("Tentar de novo", () => enviarFotos(novas), "p"), bt("Fechar", () => (pf.hidden = true), "vai")); else pf.hidden = true;
    if (ok || cancelou) toast([cancelou ? "Envio cancelado." : "", ok && (ok === 1 ? "1 foto enviada." : `${ok} fotos enviadas.`), rep && `${rep} já ${rep === 1 ? "estava" : "estavam"} na galeria.`, outras && `${outras} fora do formato.`].filter(Boolean).join(" "));
  }
  const escolher = (tipo, varios, f) => { const a = h("input", { type: "file", accept: tipo, multiple: varios }); a.onchange = () => a.files.length && f([...a.files]); a.click(); };
  const semLeve = (x) => (x?.code === "formato" ? x.message : `O filme está na galeria, mas sem a versão leve. ${x?.code === "navegador" ? x.message : "Toque em Criar versão leve para tentar de novo."}`);
  const mostra = (l, parar, txt, det, pct) => l.pr.replaceChildren(h("span", {}, txt, h("small", {}, det || "")), h("b", {}, `${pct}%`), pct < 99 && bt("Cancelar", () => parar.abort(), "x") || "", h("i", {}, h("i", { style: `width:${pct}%` })));
  const comecar = (l) => { const parar = new AbortController(); enviando++; l.cancela = parar; l.pr.hidden = false; l.st.hidden = true; l.bl.hidden = true; l.pr.replaceChildren(h("span", {}, "Na fila"), bt("Cancelar", () => parar.abort(), "x")); return parar; };
  const subir = async (l, parar, arq, nome, extra, rotulo) => {
    const m = await pasta(), anda = (p) => mostra(l, parar, p.pct < 99 ? rotulo : p.stage, [p.total && `${m.fmtBytes(p.loaded)} de ${m.fmtBytes(p.total)}`, p.speedBps > 0 && m.fmtBytes(p.speedBps) + "/s", m.fmtEta(p.etaSec)].filter(Boolean).join(" · "), p.pct);
    return DEMO ? finge(arq, anda, parar.signal, extra) : m.uploadFileToDrive({ file: arq, coupleName: nome, videoCategory: l.t.value.trim(), nameSuffix: extra.leve ? " (versão leve)" : "", posterBlob: extra.posterBlob, signal: parar.signal, onProgress: anda });
  };
  // Põe a versão leve para assistir e deixa o original para baixar.
  const trocarPorLeve = async (l, parar, nome, arq) => {
    const orig = l.u.value.trim(), r = await subir(l, parar, arq, nome, { leve: true }, "Enviando a versão leve"); if (r.fechado) throw new Error("O Drive não deixou liberar o link da versão leve.");
    if (l.u.value.trim() !== orig) return; if (!doDrive(l.b.value) && !(DEMO && l.b.value)) l.b.value = orig; if (!l.c.value && doDrive(orig)) l.c.value = `https://lh3.googleusercontent.com/d/${doDrive(orig)}=w2560`; l.u.value = r.viewUrl; l.pesa = false;
  };
  function enviar(l, arq, leve) {
    const nome = casal(); if (!nome) return; const parar = comecar(l);
    fila = fila.then(async () => {
      let conv = null, pc = 0, subiu = false;
      try {
        parar.signal.throwIfAborted(); if (!l.t.value.trim()) l.t.value = "Filme"; await garantir(); if (DEMO && !demoLigado) await pedirDrive();
        if (leve) await trocarPorLeve(l, parar, nome, arq);
        else {
          const m = await pasta(), meta = await m.readLocalVideoMeta(arq);
          conv = criarLeve(arq, { sinal: parar.signal, anda: (p) => (pc = p) }).catch((x) => ({ erro: x }));   // converte enquanto o original sobe
          const r = await subir(l, parar, arq, nome, meta, "Enviando o original"); subiu = true;
          l.u.value = l.b.value = r.viewUrl; if (r.coverUrl) l.c.value = r.coverUrl; if (meta.duration) l.v.duration = meta.duration; l.fechado = r.fechado; arrumar(); sujo(); await guardar(l);
          const passo = setInterval(() => mostra(l, parar, "Preparando a versão que abre rápido", "Deixe esta janela aberta", Math.min(98, Math.round(pc * 100))), 400); let c; try { c = await conv; } finally { clearInterval(passo); }
          if (c?.erro) throw c.erro; if (c) try { await trocarPorLeve(l, parar, nome, c.arquivo); } finally { c.limpa(); conv = null; }
        }
        l.pr.hidden = true; l.estado(l.fechado ? "O filme subiu, mas o Drive não deixou liberar o link. Abra o arquivo no Drive e libere para “Qualquer pessoa com o link”." : "", l.fechado); arrumar(); sujo(); await guardar(l, `“${l.t.value}” pronto e salvo na galeria.`);
      } catch (x) {
        if (x?.name !== "AbortError") console.error(x);
        if (subiu) { l.pr.hidden = true; l.pesa = true; l.estado(x?.name === "AbortError" ? "O original está na galeria. Falta a versão leve, que abre rápido no celular." : semLeve(x), true); arrumar(); }
        else if (x?.name === "AbortError") { l.pr.hidden = true; l.estado(); toast("Envio cancelado."); }
        else l.pr.replaceChildren(h("span", { class: "atr" }, x?.message || "O envio falhou."), bt("Tentar de novo", () => enviar(l, arq, leve), "p"));
      } finally { conv?.then((c) => c?.limpa?.()); enviando--; l.cancela = null; }
    });
  }
  // Filme que já está no Drive: lê com a conta da empresa, converte e troca, sem reenviar nada.
  function aliviarFilme(l) {
    const nome = casal(); if (!nome) return; const parar = comecar(l), v = limpo(l);
    fila = fila.then(async () => {
      let c = null;
      try {
        parar.signal.throwIfAborted(); await garantir(); if (DEMO && !demoLigado) await pedirDrive(); const origem = DEMO ? demoArqs.get(v.url) : await (await pasta()).origemDoDrive(doDrive(v.download) || doDrive(v.url));
        mostra(l, parar, "Preparando a versão que abre rápido", "Deixe esta janela aberta", 0);
        c = await criarLeve(origem, { sinal: parar.signal, sempre: true, anda: (p) => mostra(l, parar, "Preparando a versão que abre rápido", "Deixe esta janela aberta", Math.min(98, Math.round(p * 100))) });
        await trocarPorLeve(l, parar, nome, c.arquivo); l.pr.hidden = true; l.estado(); arrumar(); sujo(); await guardar(l, `“${l.t.value}” agora abre rápido.`);
      } catch (x) { l.pr.hidden = true; l.pesa = true; if (x?.name === "AbortError") { l.estado(); toast("Conversão cancelada. O filme continua como estava."); } else { console.error(x); l.estado(x?.message || "Não consegui criar a versão leve. Tente de novo.", true); } arrumar(); }
      finally { c?.limpa(); enviando--; l.cancela = null; }
    });
  }
  function linha(v0) {
    const v = { ...v0, id: v0.id || novoId().slice(0, 8) }, un = v.id, l = { v }; const ip = (k, dica, x = {}) => { const e = h("input", { placeholder: dica, autocomplete: "off", ...x }); e.value = v[k] || ""; return e; };
    l.t = ip("title", "Título: Filme Completo, Teaser…", { list: "tiposf", "aria-label": "Título do filme" }); l.u = ip("url", "Cole o link do Google Drive", { "aria-label": "Link do vídeo" }); l.c = ip("cover", "Automática, tirada do filme"); l.b = ip("download", "O mesmo do filme"); l.pr = h("div", { class: "envio", hidden: true }); l.st = h("small", { class: "st" }); l.bl = bt("Criar versão leve", () => aliviarFilme(l), "p"); l.bl.hidden = true; let velho = l.u.value.trim();
    l.estado = (m, ruim) => { l.st.hidden = false; const p = lerVideo(l.u.value); l.bl.hidden = !(l.pesa && p) || !!l.cancela; l.st.className = "st " + (ruim || (l.pesa && p) ? "ruim" : p ? "bom" : ""); l.st.textContent = m || (p ? [l.pesa ? "Filme pesado: pode travar no celular e ser bloqueado pelo Drive" : "Pronto", l.v.duration, l.b.value && l.b.value !== l.u.value ? "abre na versão leve, baixa o original" : ""].filter(Boolean).join(" · ") : l.u.value.trim() ? "Este link não é do Drive nem de um arquivo de vídeo." : "Sem vídeo: envie o arquivo ou cole o link."); };
    l.u.addEventListener("change", async () => { const n = l.u.value.trim(); if (n === velho) return; if (l.b.value.trim() === velho) l.b.value = ""; if (doDrive(velho) && doDrive(l.c.value) === doDrive(velho)) l.c.value = ""; velho = n; l.v.duration = ""; l.pesa = false; l.estado(); arrumar(); if (!lerVideo(n)) return; l.estado("Conferindo o vídeo…"); const r = await conferir({ url: n }); if (l.u.value.trim() !== n) return; if (r.dura) l.v.duration = r.dura; l.pesa = !r.erro && await ehPesado(limpo(l)); if (l.u.value.trim() === n) l.estado(r.erro, !!r.erro); });
    const cap = h("button", { type: "button", class: "fl0", title: "Assistir", "aria-label": "Assistir", onclick: () => lerVideo(l.u.value) && tocar(limpo(l)) }, ic("tocar")), r = h("input", { type: "radio", name: "heroi", value: un, onchange: () => { heroi = un; V.forEach((x, i) => x.pinta(i)); } }), move = (n) => { const i = V.indexOf(l); V.splice(i, 1); V.splice(i + n, 0, l); arrumar(); sujo(); }, sobe = bi("cima", "Subir", () => move(-1)), desce = bi("baixo", "Descer", () => move(1));
    const env = bt("", () => escolher("video/*", false, ([a]) => enviar(l, a)), "", "enviar"), leve = bt("Subir versão leve", () => escolher("video/mp4", false, ([a]) => enviar(l, a, true)), "", "enviar"); l.c.addEventListener("change", arrumar);
    l.el = h("article", { class: "edf" }, cap, h("div", {}, h("div", { class: "edf0" }, l.t, sobe, desce, bi("lixeira", "Tirar da galeria", async () => { if (l.cancela) return toast("Cancele o envio antes."); if (lerVideo(l.u.value) && !await perguntar(`Tirar “${l.t.value || "este filme"}” da galeria?`, "O cliente deixa de ver quando você salvar. O arquivo continua no Google Drive.", "Tirar", "x")) return; V.splice(V.indexOf(l), 1); arrumar(); sujo(); }, "f")), l.lk = h("div", { class: "edf1" }, l.u, env), l.st, l.bl, l.pr,
      h("div", { class: "edf2" }, l.ds = h("label", { class: "marca1" }, r, " Abrir a galeria com este filme"), h("details", {}, h("summary", {}, "Mais opções"), l.op = h("div", {}), h("div", { class: "campos" }, h("label", { class: "cp" }, h("span", {}, "Link da imagem de capa"), l.c), h("label", { class: "cp" }, h("span", {}, "Link para baixar (original)"), l.b)), h("p", { class: "fraco" }, "Se preferir exportar a sua própria versão leve, envie aqui um MP4 em 1080p. O original continua para baixar."), leve))));
    l.pinta = (i) => { const p = lerVideo(l.u.value); cap.setAttribute("style", fundo(capaV({ cover: l.c.value, url: l.u.value }, 400))); cap.classList.toggle("sem", !p); r.checked = heroi === un; sobe.disabled = !i; desce.disabled = i === V.length - 1; l.ds.hidden = V.length < 2; if (p ? l.lk.parentNode !== l.op : l.lk.parentNode === l.op) p ? l.op.append(l.lk) : l.st.before(l.lk); env.replaceChildren(ic("enviar"), p ? "Trocar arquivo" : "Enviar arquivo"); leve.hidden = p?.onde !== "Drive"; };
    l.estado(); if (v.url) ehPesado(v).then((x) => { if (x && !l.cancela && l.u.value.trim() === v.url) { l.pesa = true; l.estado(); } }); return l;
  }
  const por = (t = "", arq) => { const l = linha({ title: t }); V.push(l); arrumar(); sujo(); if (arq) enviar(l, arq); else l.u.focus(); }, titDe = (a) => titulos.find((t) => norm(a.name).includes(norm(t))) || (V.length ? a.name.replace(/\.\w+$/, "").slice(0, 60) : titulos[0]), varios = (L) => { L = L.filter((a) => a.type.startsWith("video/") || /\.(mp4|mov|m4v|webm)$/i.test(a.name)); if (!L.length) return toast("Escolha arquivos de vídeo."); if (casal()) L.forEach((a) => por(titDe(a), a)); };
  // Tela de abertura
  const fc = h("button", { type: "button", class: "fl0", "aria-label": "Foto de capa", onclick: () => trocaCapa() }), bC = h("span", { class: "dir ini" }), pC = () => { fc.setAttribute("style", fundo(foto(capa, 400))); bC.replaceChildren(bt(capa ? "Trocar foto" : "Enviar foto", () => trocaCapa(), "", "foto"), ...(capa ? [bt("Usar a automática", () => { capa = ""; pC(); sujo(); }, "x")] : [])); };
  const trocaCapa = () => { const n = casal(); if (n) escolher("image/*", false, async ([a]) => { bC.replaceChildren(h("small", {}, "Enviando a foto…")); try { if (DEMO) capa = URL.createObjectURL(a); else { const m = await pasta(), { videoFolder } = await m.ensureClientVideoFolder(n, "Capa"), x = (a.name.match(/\.[A-Za-z0-9]{2,5}$/) || [".jpg"])[0].toLowerCase(), r = await m.uploadSmallImageToDrive({ blob: a, fileName: "capa" + x, folderId: videoFolder.id }); if (!r?.imageUrl) throw new Error("foto"); capa = r.imageUrl; } sujo(); toast("Foto enviada. Salve para publicar."); } catch (e) { console.error(e); toast("Não consegui enviar a foto. Tente de novo."); } pC(); }); };
  pC(); pintaF(); emOrdem(g).forEach((v) => V.push(linha(v)));

  const valida = (x) => { const antes = new Map((atual?.videos || []).map((v) => [v.id, v.url])); for (const v of x.videos) { const n = v.title || "um filme"; if (!v.title) return "Dê um título para cada filme."; if (v.url && !lerVideo(v.url) && antes.get(v.id) !== v.url) return `O link de “${n}” não foi reconhecido.`; if (v.cover && !seguro(v.cover)) return `A capa de “${n}” precisa começar com https://`; if (v.download && !seguro(v.download)) return `O link para baixar de “${n}” precisa começar com https://`; } if (x.heroBackground && x.heroBackground !== (atual?.heroBackground || "") && !lerFundo(x.heroBackground)) return "O vídeo de fundo precisa ser um link do YouTube."; };
  const salvar = async (e) => {
    e.preventDefault(); for (const l of V.filter((l) => !l.u.value.trim() && !l.t.value.trim() && !l.cancela)) V.splice(V.indexOf(l), 1); arrumar(); if (criando) await criando.catch(() => {}); const x = ler(), ruim = valida(x); if (ruim) return toast(ruim); const b = $("[data-ok]", d), nova = !atual; let ok = false; b.disabled = true;
    await naFila(async () => { ok = await tentar(async () => { atual = await galeria.salvar(x, atual); const c = contratoSel(); if ((contratoDaGaleria(atual)?.id || "") !== (c?.id || "")) await ligarGaleria(atual.id, c || null); }, nova ? "Galeria criada." : "Galeria salva."); }); b.disabled = false; if (!ok) return;
    if (enviando) { b.textContent = "Salvar"; return toast("Salvo. Deixe esta janela aberta: cada arquivo entra na galeria quando o envio terminar."); }
    fechar(d); if (nasceu) verGaleria(atual.id);
  };
  const soltar = (L) => { const i = L.filter((a) => a.type.startsWith("image/")), v = L.filter((a) => !a.type.startsWith("image/")); if (i.length) enviarFotos(i); if (v.length) varios(v); };
  const fotos = h("section", { class: "alvo" }, h("div", { class: "bt0" }, nf, bt("Enviar fotos", () => escolher("image/jpeg,image/png,image/webp", true, enviarFotos), "", "enviar")), pf, cf, opF);
  const filmes = h("section", { class: "alvo" }, h("div", { class: "bt0" }, h("h3", {}, "Filmes"), h("span", { class: "dir" }, bt("Colar link", () => por(), "", "link"), bt("Enviar filmes", () => escolher("video/*", true, varios), "", "enviar"))), h("datalist", { id: "tiposf" }, titulos.map((t) => h("option", { value: t }))), cx);
  for (const z of [fotos, filmes]) for (const [n, f] of [["dragover", (e) => { if (e.dataTransfer?.types.includes("Files")) { e.preventDefault(); z.classList.add("sobre"); } }], ["dragleave", (e) => z.contains(e.relatedTarget) || z.classList.remove("sobre")], ["drop", (e) => { e.preventDefault(); z.classList.remove("sobre"); soltar([...e.dataTransfer.files]); }]]) z.addEventListener(n, f);
  // Quem só fotografa não vê a parte de filmes, e vice-versa. Um botão mostra a outra quando precisar.
  const outra = (s, tem, k, t) => { if (tem || faz(k)) return s; s.hidden = true; const b = bt(t, () => { s.hidden = false; b.remove(); }, "", "mais"); return [h("p", { class: "mais0" }, b), s]; };
  const partes = [outra(fotos, F.length, "foto", "Adicionar fotos também"), outra(filmes, V.length || novoFilme, "filme", "Adicionar filmes também")]; if (!faz("foto")) partes.reverse();
  d = janela(atual ? "Editar galeria" : "Nova galeria", h("form", { onsubmit: salvar },
    h("section", {}, h("div", { class: "campos" }, cp("Contrato", { el: cont, in: cont }), cp(ramoDe(ctIni?.tipo) === "casamento" ? "Nome do cliente ou casal *" : "Nome da galeria: cliente ou projeto *", C.coupleName))), ...partes,
    dobra("Data, local e e-mail", "Preenchidos pelo contrato", h("div", { class: "campos" }, cp(jeitoDe(ctIni?.tipo).nomeData, C.date), cp("Local", C.venue), cp("E-mail (opcional)", C.email))),
    dobra("Capa e vídeo de fundo", "Automática, se não mexer", h("div", { class: "campos" }, cp("Vídeo de fundo, link do YouTube", C.heroBackground, 1)), h("p", { class: "fraco" }, "Use um vídeo “Não listado”, sem áudio. Sem ele, aparece a foto de capa."), h("div", { class: "fl" }, fc, h("div", {}, h("b", {}, "Foto de capa"), h("small", {}, "Sem foto, usamos a imagem do filme em destaque ou a primeira foto.")), bC)),
    dobra("Senha e mensagem", "Opcionais", h("div", { class: "campos" }, cp("Senha simples (opcional)", C.galleryPassword), cp("Mensagem para o cliente (opcional)", C.message, 1))),
    h("div", { class: "pe fixo" }, bt("Prévia", () => previa(ler()), "", "olho"), bt("Cancelar", () => d.sair(), "vai"), h("button", { class: "bt p", "data-ok": true }, atual ? "Salvar" : "Criar galeria"))));
  d.classList.add("larga"); d.segura = async () => { if (!enviando) return true; if (!await perguntar("Cancelar os envios?", "Há arquivo sendo enviado. Fechar agora interrompe o envio.", "Interromper e fechar", "x")) return false; V.forEach((l) => l.cancela?.abort()); subindo?.abort(); return true; };
  arrumar(); if (novoFilme) filmes.scrollIntoView({ block: "start" }); if (aliviar.length) { filmes.scrollIntoView({ block: "start" }); V.filter((l) => aliviar.includes(l.v.id)).forEach(aliviarFilme); }
}
const demoArqs = new Map();
// Na demonstração o arquivo não sai do computador: só mostra como o envio funciona.
async function finge(arq, anda, sinal, meta) { for (let i = 0; i <= 20; i++) { if (sinal.aborted) throw new DOMException("", "AbortError"); anda({ pct: i * 5, loaded: arq.size * i / 20, total: arq.size, speedBps: arq.size / 3, etaSec: (20 - i) * .15, stage: "Demonstração: simulando o envio" }); await new Promise((r) => setTimeout(r, 130)); } const viewUrl = URL.createObjectURL(arq); demoArqs.set(viewUrl, arq); return { viewUrl, coverUrl: meta?.posterPreviewUrl || "" }; }
