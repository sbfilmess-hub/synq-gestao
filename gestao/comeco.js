// Primeiro uso: "O que você quer resolver hoje?". Cada caminho pede o mínimo e termina em um link pronto ou em uma tela preenchida.
// Também guarda os pedidos de cancelar e de sair com os dados: baixa a cópia e avisa o suporte. Nada é apagado aqui.
import { h, hoje, dia, iso, cfg, sess, db, faz, temGaleria, servicoDe, numeroNovo, contratoNovo, fatiar, gravar, salvarCfg, galeria, ligarGaleria, galeriaDe, conversas, vencida, fimPlano, semPlano, conta } from "./nucleo.js?v=43";
import { ic, bt, campo, cp, janela, fechar, tentar, toast, erroEm } from "./ui.js?v=43";
import { gerarDoc } from "./fichas.js?v=43";
import { lerVideo } from "./galeria.js?v=43";
import { pedirAjuste } from "./portal.js?v=43";
import { baixarCopia } from "./copia.js?v=43";
import { sup } from "./suporte.js?v=43";

// Só para o dono, e só enquanto a empresa não tem nenhum contrato nem parcela.
export const ehComeco = () => sess.papel === "dono" && cfg.comeco !== false && !db.contratos.length && !db.parcelas.length;
const doContrato = (c) => ({ fechado: hoje(), data: "", hora: "", fim: "", local: "", origem: "", obs: "", produto: "", servico: servicoDe(c.tipo), numero: numeroNovo(), desconto: 0, vendas: [], titulo: [c.tipo, c.cliente].filter(Boolean).join(" "), itens: c.total ? [{ nome: c.tipo || "Serviço contratado", valor: c.total }] : [], ...c });
// Um formulário curto. "monta" devolve o que falta fazer depois de gravar, ou nada se algum campo precisa de correção.
function curto(titulo, dica, C, botao, faz1) {
  let indo = false; const ok = h("button", { class: "bt p" }, botao), d = janela(titulo, h("form", { onsubmit: async (e) => { e.preventDefault(); if (indo) return; indo = true; ok.disabled = true; try { await faz1(() => fechar(d)); } finally { indo = false; ok.disabled = false; } } },
    h("p", { class: "txt" }, dica), h("div", { class: "campos" }, C), h("div", { class: "pe" }, bt("Cancelar", () => fechar(d), "vai"), ok)));
}
const base = () => ({ cliente: campo({ ob: 1 }), fone: campo({ t: "tel" }), tipo: campo({ t: "sel", op: cfg.tipos }, cfg.tipos[0]) });
// No banco de verdade, o que acabou de ser gravado pode levar um instante para voltar à lista.
const espera = async (f) => { for (let i = 0; i < 60; i++) { const x = f(); if (x) return x; await new Promise((r) => setTimeout(r, 100)); } return null; }, noBanco = (id) => db.contratos.find((x) => x.id === id);
const cria = async (c, fone, mais = {}) => { const L = contratoNovo(doContrato(c), { ficha: { telefone: fone }, ...mais }), r = L[0].reg; return await tentar(() => gravar(L)) && (await espera(() => noBanco(r.id)) || r); };
function contrato() {
  const B = base(), data = campo({ t: "date", ob: 1 }), valor = campo({ t: "money", ob: 1 });
  curto("Enviar um contrato", "Preencha o básico. O contrato sai pronto para você conferir e enviar por link.", [cp("Nome do cliente", B.cliente), cp("WhatsApp do cliente", B.fone), cp("Tipo de trabalho", B.tipo), cp("Data do trabalho", data), cp("Valor total", valor)], "Montar contrato", async (sai) => {
    const total = valor.ler(); if (!(total > 0)) return erroEm(valor, "Escreva o valor do trabalho."); const ct = await cria({ cliente: B.cliente.ler().trim(), tipo: B.tipo.ler(), data: data.ler(), total }, B.fone.ler(), { parcelas: fatiar(total, 1, hoje()) }); if (ct) { sai(); gerarDoc(ct, "contrato"); }
  });
}
function ajuste() {
  const B = base(), link = campo({ ob: 1, dica: "https://drive.google.com/file/d/…" }); let feito = null, g = null;   // se o link falhar no meio, tentar de novo não cria outro contrato
  curto("Receber pedido de alteração em um filme", "O cliente assiste, pausa e escreve o ajuste no segundo exato. No Google Drive, deixe o arquivo como “Qualquer pessoa com o link”.", [cp("Nome do cliente", B.cliente), cp("WhatsApp do cliente", B.fone), cp("Tipo de trabalho", B.tipo), cp("Link do filme no Google Drive", link)], "Criar o link", async (sai) => {
    const url = link.ler().trim(), cliente = B.cliente.ler().trim(); if (!lerVideo(url)) return erroEm(link, "Cole o link de um arquivo de vídeo do Google Drive, não de uma pasta.");
    feito ??= await cria({ cliente, tipo: B.tipo.ler(), total: 0 }, B.fone.ler()) || null; if (!feito) return;
    if (!g) { let n; if (!await tentar(async () => { n = await galeria.salvar({ coupleName: cliente, date: "", venue: "", email: "", galleryPassword: "", message: "", heroBackground: "", escolha: 0, semBaixar: false, fotos: "", heroCover: "", heroId: "v1", videos: [{ id: "v1", title: "Filme", url, cover: "", download: "", duration: "", order: 0 }] }); })) return; g = n; }
    if (!noBanco(feito.id)?.galeria && !await tentar(async () => { if (!await espera(() => noBanco(feito.id))) throw new Error("sem resposta"); await ligarGaleria(g.id, noBanco(feito.id)); })) return;
    const ct = await espera(() => { const x = noBanco(feito.id); return x?.galeria && galeriaDe(x) && x; }); if (!ct) return toast("O filme foi salvo, mas a internet está lenta. Toque de novo em Criar o link.", "erro"); sai(); pedirAjuste(ct);
  });
}
function parcelas() {
  const B = base(), valor = campo({ t: "money", ob: 1 }), vezes = campo({ t: "number", ob: 1 }, 3), primeira = campo({ t: "date", ob: 1 }, hoje());
  curto("Organizar parcelas", "O sistema divide o valor e avisa quando cada parcela vencer.", [cp("Nome do cliente", B.cliente), cp("WhatsApp do cliente", B.fone), cp("Tipo de trabalho", B.tipo), cp("Valor total", valor), cp("Em quantas vezes", vezes), cp("Primeiro vencimento", primeira)], "Criar parcelas", async (sai) => {
    const total = valor.ler(), n = Number(vezes.ler()); if (!(total > 0)) return erroEm(valor, "Escreva o valor total."); if (!Number.isInteger(n) || n < 1 || n > 120) return erroEm(vezes, "Use um número de 1 a 120.");
    if (await cria({ cliente: B.cliente.ler().trim(), tipo: B.tipo.ler(), total }, B.fone.ler(), { parcelas: fatiar(total, n, primeira.ler()) })) { sai(); location.hash = "#/parcelas"; toast(n === 1 ? "Parcela criada." : `${n} parcelas criadas.`); }
  });
}
export const caminhos = () => h("section", { class: "bloco com1", "aria-labelledby": "h-com" }, h("div", { class: "bt0" }, h("h2", { id: "h-com" }, "O que você quer resolver hoje?"), h("button", { class: "limpar", onclick: () => tentar(() => salvarCfg({ comeco: false })) }, "Agora não")),
  h("div", { class: "tres" }, [["contratos", "Enviar um contrato", "O cliente lê e assina pelo celular", contrato], temGaleria() && faz("filme") && ["producao", "Receber pedido de alteração em um filme", "O cliente marca o segundo exato", ajuste], ["parcelas", "Organizar parcelas", "Cada vencimento no seu lugar", parcelas]].filter(Boolean).map(([i, t, s, f]) => h("button", { type: "button", class: "bloco atalho", onclick: () => (vencida() ? toast(fimPlano(), "erro") : f()) }, h("i", {}, ic(i)), h("b", {}, t), h("small", {}, s)))));

/* ---------- cancelar e sair ---------- */
const PEDIDOS = { cancelar: ["Cancelar assinatura", "Pedido para cancelar a assinatura."], sair: ["Sair com os meus dados", "Pedido para sair do SYNQ levando os dados."] };
const aberto = () => sup.minha?.de === "empresa" && sup.minha.situacao !== "resolvida" && Object.values(PEDIDOS).find((p) => sup.minha.texto?.startsWith(p[1]));
function pedir(k) {
  const [titulo, frase] = PEDIDOS[k], motivo = campo({ t: "area", dica: "Opcional" }); motivo.in.maxLength = 1000; let baixou = false;
  curto(titulo, `Primeiro, a cópia completa dos seus dados é baixada neste aparelho. Depois, o pedido chega ao suporte, que responde na tela Suporte. ${!semPlano() ? "A cobrança automática para na hora. " : ""}Nada é apagado agora, e os links dos seus clientes continuam abrindo.`, [cp("Quer contar o motivo?", motivo)], "Baixar cópia e enviar pedido", async (sai) => {
    if (!baixou && !await tentar(async () => { await baixarCopia(); })) return; baixou = true; const m = motivo.ler().trim(); if (conta.cobranca && !await tentar(() => conta.cobranca("planoParar", {}))) return;
    if (await tentar(() => conversas.enviar(sess.empresa.id, { texto: frase + (m ? " Motivo: " + m : ""), tipo: "outro", imagem: "", onde: "Configurações, Seu plano" }, "empresa", !!sup.minha), "Cópia baixada e pedido enviado.")) sai();
  });
}
export const pedidosPlano = () => { if (sess.papel !== "dono" || sess.admin) return []; const p = aberto(); return p ? [h("a", { class: "bt sai1", href: "#/suporte" }, `${p[0]}: pedido enviado em ${dia(iso(new Date(sup.minha.quando || Date.now())))}`)] : Object.keys(PEDIDOS).filter((k) => k !== "cancelar" || !semPlano()).map((k) => bt(PEDIDOS[k][0], () => pedir(k), k === "cancelar" ? "x sai1" : "sai1")); };
