// Backup dos cartões: a tela. Quem copia e confere é o copiador.js.
import { horizonte } from "./ferramentas.js?v=37";
import { h, db, hoje, dia, dias, sess, ehFinal, mostra, salvarReg } from "./nucleo.js?v=37";
import { ic, bt, bi, selo, campo, cp, toast, copiar as copiarTexto, perguntar, janela, secao } from "./ui.js?v=37";
import { copiar, nomePasta, Parou } from "./copiador.js?v=37";
const pode = () => "showDirectoryPicker" in window && isSecureContext;
const tam = (b) => { const U = ["B", "KB", "MB", "GB", "TB"]; let i = 0; while (b >= 1000 && i < 4) { b /= 1000; i++; } return `${b.toLocaleString("pt-BR", { maximumFractionDigits: b < 10 && i > 1 ? 1 : 0 })} ${U[i]}`; };
const falta = (s) => (s < 60 ? "menos de 1 minuto" : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)}h${String(Math.round(s % 3600 / 60)).padStart(2, "0")}`);
const S = { origem: null, D: [], tarefa: "", cartao: "", roda: null, fim: null }; let caixa = null, sinal = null, trava = null;
const minhas = () => db.producao.filter((t) => !String(t.id).startsWith("alt") && (!ehFinal(t.etapa) || t.id === S.tarefa)).sort((a, b) => Math.abs(dias(hoje(), a.trabalho || "2000-01-01")) - Math.abs(dias(hoje(), b.trabalho || "2000-01-01")));
const daT = () => db.producao.find((t) => t.id === S.tarefa), proximo = (t) => "Cartão " + ((t?.backups || []).length + 1);
const pastas = () => { const t = daT(); return [nomePasta(t ? [t.trabalho, t.titulo].filter(Boolean).join(" ") : "Backup " + hoje()), nomePasta(S.cartao) || "Cartão 1"]; };
export const backupsDe = (t, sai) => !String(t.id).startsWith("alt") && (t.backups?.length > 0 || mostra("backup")) && secao("Backup dos cartões", (t.backups || []).map((b) => h("div", { class: "linha" }, h("span", {}, b.cartao, h("small", {}, `${b.arquivos} arquivos, ${tam(b.bytes)}, ${dia(b.em)}${b.quem ? " por " + b.quem : ""}. Discos: ${b.discos.join(", ")}.`)), h("span", { class: "dir" }, selo(`${b.discos.length} ${b.discos.length === 1 ? "cópia" : "cópias"}`, b.discos.length > 1 ? "v" : "a")))), mostra("backup") && bt(t.backups?.length ? "Copiar outro cartão" : "Fazer backup", () => { sai(); abrirBackup(t.id); }, "", "backup"));
// Só avisa quem já usa o backup: trabalho dos últimos 7 dias sem nenhum cartão copiado.
export const avisosB = () => (db.producao.some((t) => t.backups?.length) ? db.producao.filter((t) => !String(t.id).startsWith("alt") && !ehFinal(t.etapa) && t.trabalho && t.trabalho <= hoje() && dias(t.trabalho, hoje()) <= 7 && !t.backups?.length).map((t) => ["backup", `Sem backup: ${t.titulo}`, `trabalho em ${dia(t.trabalho)}`, () => abrirBackup(t.id), "Fazer backup"]) : []);
export function abrirBackup(id) { if (!S.roda) { S.tarefa = id; S.cartao = proximo(daT()); S.fim = null; } location.hash = "#/backup"; pinta(); }

const escolhe = async (id) => { try { return await showDirectoryPicker({ id, mode: id === "synq-cartao" ? "read" : "readwrite", startIn: "desktop" }); } catch (x) { if (x.name !== "AbortError") { console.error(x.name); toast("O navegador não deixou usar essa pasta. Escolha outra."); } return null; } };
const dentro = async (a, b) => (await a.isSameEntry(b)) || !!(await a.resolve(b)) || !!(await b.resolve(a));
async function porOrigem() { const x = await escolhe("synq-cartao"); if (!x) return; for (const d of S.D) if (await dentro(x, d.dir)) return toast("O cartão e o destino não podem ser a mesma pasta."); S.origem = x; S.fim = null; pinta(); }
async function porDestino() { const x = await escolhe("synq-disco" + S.D.length); if (!x) return; if (S.origem && await dentro(S.origem, x)) return toast("O destino não pode ficar dentro do cartão."); for (const d of S.D) if (await dentro(d.dir, x)) return toast("Este destino já foi escolhido. Use outro disco."); S.D.push({ nome: x.name || "Disco", dir: x }); S.fim = null; pinta(); }

async function comecar() {
  if (S.roda) return; if (S.D.length < 2 && !await perguntar("Copiar para um disco só?", "Se esse disco falhar, você depende do cartão. O mais seguro são duas cópias em discos diferentes.", "Copiar assim mesmo")) return;
  const t0 = Date.now(), t = S.tarefa, caminho = pastas(), D = [...S.D], meu = (sinal = {}); S.fim = null; S.roda = { fase: "lendo", vistos: 0 }; pinta();
  try { trava = await navigator.wakeLock?.request("screen"); } catch {}
  let v = 0; const ao = (x) => { S.roda = { ...x, seg: (Date.now() - t0) / 1000 }; if (Date.now() - v > 200) { v = Date.now(); anda(); } };
  try {
    const r = await copiar({ origem: S.origem, destinos: D, caminho, ao, sinal: meu }), bons = r.D.filter((d) => !d.erro && !d.ruins.length && d.certos === r.arquivos).map((d) => d.nome); S.fim = { ...r, bons, seg: (Date.now() - t0) / 1000, caminho };
    const x = db.producao.find((y) => y.id === t);
    if (x && r.copias) try { await salvarReg("producao", { ...x, backups: [...(x.backups || []), { em: hoje(), cartao: caminho[1], arquivos: r.arquivos, bytes: r.bytes, discos: bons, quem: sess.nome || "" }] }, x); } catch (e) { console.error(e); S.fim.semRegistro = true; }
    if (r.copias) S.origem = null;
  } catch (x) { S.fim = { parou: x instanceof Parou, erro: x instanceof Parou ? "Cópia parada. O que já foi copiado continua nos discos. Comece de novo com as mesmas pastas para continuar de onde parou." : x.message === "vazio" ? "Não achei arquivos nessa pasta." : "O cartão parou de responder. Confira o leitor e comece de novo com as mesmas pastas: o que já foi copiado não se perde." }; if (!(x instanceof Parou)) console.error("backup", x.name, x.message); }
  finally { S.roda = null; trava?.release().catch(() => {}); trava = null; pinta(); }
}
addEventListener("beforeunload", (e) => { if (S.roda) e.preventDefault(); });

let barra, txt, det, pct; // atualizados sem redesenhar a tela
function anda() {
  const r = S.roda; if (!r || !barra) return; if (r.fase === "lendo") { txt.textContent = "Lendo o cartão"; det.textContent = r.vistos ? `${r.vistos} arquivos encontrados` : "Contando os arquivos"; return; }
  const p = Math.min(1, r.feito / r.total), vel = r.feito / Math.max(1, r.seg); barra.style.transform = `scaleX(${p})`; barra.parentElement.setAttribute("aria-valuenow", Math.round(p * 100)); pct.textContent = Math.floor(p * 100) + "%"; txt.textContent = `Copiando e conferindo ${r.n} de ${r.arquivos}`; det.textContent = [r.nome, r.seg > 4 && p < 1 && `falta ${falta((r.total - r.feito) / vel)}`].filter(Boolean).join(", ");
}
const passo = (n, t, s, ok, ...k) => h("section", { class: "bloco bk-p" + (ok ? " ok" : "") }, h("i", { "aria-hidden": "true" }, ok ? ic("ok") : n), h("div", {}, h("h2", {}, t), h("p", {}, s), k));
function corpo() {
  if (!pode()) return [h("section", { class: "bloco bk-nao" }, h("h2", {}, "Abra no Chrome ou no Edge, no computador"), h("p", { class: "fraco" }, "Celular, Safari e Firefox não deixam um site gravar em HDs. No Chrome e no Edge do Mac ou do Windows, funciona sem instalar nada."), bt("Copiar endereço", () => copiarTexto(location.href, "Endereço copiado. Abra no Chrome ou no Edge."), "p", "copiar"))];
  if (S.roda) { barra = h("i"); txt = h("h2", {}); det = h("p", { class: "bk-det" }); pct = h("strong", {}, "0%"); queueMicrotask(anda);
    return [h("section", { class: "eq-topo bk-roda" }, h("div", {}, pct, txt, h("div", { class: "bk-bar", role: "progressbar", "aria-label": "Andamento do backup", "aria-valuemin": 0, "aria-valuemax": 100 }, barra), det, bt("Parar", async () => { if (await perguntar("Parar o backup?", "O que já foi copiado continua nos discos. Você pode continuar depois.", "Parar", "x") && sinal) sinal.parar = true; }, ""))), h("p", { class: "alerta calmo" }, "Deixe esta aba aberta e não tire o cartão nem os discos. Você pode usar as outras telas do SYNQ enquanto copia.")]; }
  const f = S.fim, T = minhas(), t = daT(), sel = campo({ t: "sel", op: ["Sem trabalho", ...T.map((x) => x.titulo + (x.trabalho ? ", " + dia(x.trabalho) : ""))] }, "Sem trabalho"), nome = campo({}, S.cartao || (S.cartao = proximo(t))); nome.in.maxLength = 60;
  if (t) sel.in.selectedIndex = T.indexOf(t) + 1; sel.in.addEventListener("change", () => { S.tarefa = T[sel.in.selectedIndex - 1]?.id || ""; S.cartao = proximo(daT()); pinta(); }); nome.in.addEventListener("input", () => { S.cartao = nome.ler(); onde.textContent = pastas().join(" / "); });
  const onde = h("b", {}, pastas().join(" / "));
  return [
    f && h("section", { class: "bloco bk-fim " + (f.erro || !f.copias ? "mal" : f.D.length > f.copias || f.ruins.length ? "meio" : "bem"), role: "status" }, h("i", {}, ic(f.copias && !f.erro ? "ok" : "alerta")), h("div", {}, f.erro ? [h("h2", {}, f.parou ? "Backup parado" : "O backup não terminou"), h("p", {}, f.erro)] : [
      h("h2", {}, f.copias ? (f.copias === f.D.length ? "Backup conferido" : `Só ${f.copias} de ${f.D.length} discos ficaram completos`) : "Nenhum disco ficou completo"), h("p", {}, `${f.arquivos} arquivos, ${tam(f.bytes)}, em ${falta(f.seg)}. ${f.copias ? "Cada arquivo foi lido de volta e é igual ao do cartão." : "Não apague o cartão."}`),
      f.D.map((d) => h("p", { class: "bk-d" }, h("b", {}, d.nome), " ", d.erro || (d.ruins.length ? `${d.ruins.length} não conferiram: ${d.ruins.slice(0, 5).join(", ")}` : f.ruins.length ? "cópia incompleta" : `${f.caminho.join(" / ")}${d.ja ? `, ${d.ja} já estavam lá` : ""}${d.outros ? `, ${d.outros} com outro nome para não trocar arquivos diferentes` : ""}`))),
      f.ruins.length > 0 && h("p", {}, `Não consegui ler do cartão: ${f.ruins.slice(0, 5).join(", ")}${f.ruins.length > 5 ? ` e mais ${f.ruins.length - 5}` : ""}. Não apague o cartão.`), f.semRegistro && h("p", {}, "A cópia está certa, mas não consegui anotar no trabalho.")]), bi("x", "Fechar aviso", () => { S.fim = null; S.cartao = proximo(daT()); pinta(); }, "f")),
    passo(1, S.origem ? S.origem.name || "Cartão escolhido" : "Escolha o cartão", "Selecione o cartão inteiro ou a pasta dele. O cartão só é lido, nada é alterado.", S.origem, bt(S.origem ? "Trocar" : "Escolher cartão", porOrigem, S.origem ? "" : "p", "pasta")),
    passo(2, S.D.length ? `${S.D.length} ${S.D.length === 1 ? "disco escolhido" : "discos escolhidos"}` : "Escolha onde guardar", "Use dois discos diferentes. A cópia vai para os dois ao mesmo tempo.", S.D.length > 0, S.D.map((d, i) => h("div", { class: "linha" }, h("span", {}, d.nome), h("span", { class: "dir" }, bi("x", "Tirar " + d.nome, () => { S.D.splice(i, 1); pinta(); }, "f")))), S.D.length < 4 && bt(S.D.length ? "Adicionar outro disco" : "Escolher disco", porDestino, S.origem && S.D.length < 2 ? "p" : "", "mais")),
    passo(3, "Diga de qual trabalho é", "O SYNQ cria a pasta com a data e o nome, e anota o backup na tarefa.", false, h("div", { class: "campos" }, cp("Trabalho", sel), cp("Nome do cartão", nome)), h("p", { class: "fraco" }, "Pasta: ", onde)),
    h("div", { class: "bk-ir" }, h("button", { type: "button", class: "bt p grandao", disabled: !S.origem || !S.D.length, onclick: comecar }, ic("backup"), "Copiar e conferir"), h("p", { class: "fraco" }, "Os arquivos não passam pela internet nem ficam no SYNQ. Só apague o cartão depois de ver “Backup conferido”.")),
  ].filter(Boolean);
}
const pinta = () => caixa?.replaceChildren(...corpo());
let vista0 = ""; const MARCAS = [["copiar", "Vários discos de uma vez"], ["ok", "Cada arquivo conferido"], ["escudo", "Nada sai do computador"]];
export function telaBackup() {
  // A tela inteira é redesenhada quando chega dado novo: a caixa é sempre a mesma, para não perder o andamento nem o que foi digitado.
  const k = minhas().map((t) => t.id + t.titulo).join(); if (!caixa) { caixa = h("div", { class: "bk" }); pinta(); } else if (k !== vista0 && !S.roda && !caixa.contains(document.activeElement)) pinta(); vista0 = k;
  return [horizonte("backup", "Backup dos cartões", "Copie o cartão para vários discos e confira cada arquivo.", MARCAS), caixa];
}
