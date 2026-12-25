// O que o cliente vê: a área dele (tudo em um link) e a página de avaliação.
import { avisosArea } from "./avisosarea.js?v=39";
import { $, h, brl, hoje, dias, qr, dia, diaDe, zap, DEMO, linkDe, abrirPortal, abrirPublico, linkGoogle } from "./nucleo.js?v=39";
import { vestir, fundo, logotipo, contatos } from "../visual.js?v=68";
import { ic, toast, campo, cp, copiar, bt, janela } from "./ui.js?v=39";
const certo = (k) => /^[\w-]{8,64}$/.test(k || ""), COD = /^[A-Za-z0-9]{24,64}$/, vivo = async (k) => { try { return COD.test(k) ? await abrirPublico(k) : null; } catch { return null; } };

// Uma linha grande de toque: ícone, nome, situação e seta. Com "abre", o conteúdo aparece logo abaixo.
const opcao = (i, t, s, u, fora) => h("a", { class: "op", href: u, ...(fora ? { target: "_blank", rel: "noopener noreferrer" } : {}) }, ic(i), h("span", {}, h("b", {}, t), h("small", {}, s)), ic("dir"));
const abre = (i, t, s, ...k) => h("details", { class: "op1" }, h("summary", { class: "op" }, ic(i), h("span", {}, h("b", {}, t), h("small", {}, s)), ic("baixo")), h("div", {}, k));

// O link vem da empresa, e só abre se for mesmo de um dos três serviços de pagamento.
const linkP = (x) => { try { const u = new URL(x.l); return u.protocol === "https:" && (["asaas.com", "mercadopago.com.br", "mercadopago.com", "infinitepay.com.br", "infinitepay.io"].some((d) => u.hostname === d || u.hostname.endsWith("." + d)) || (DEMO && u.hostname === "exemplo.com")) ? x.l : ""; } catch { return ""; } };
function pagar(x, p, zapE) {
  if (linkP(x)) return void janela("Pagar", h("div", { class: "pix1" }, h("p", { class: "valor1" }, h("b", {}, brl(x.r)), h("small", {}, x.n)), h("a", { class: "bt p grandao", href: linkP(x), target: "_blank", rel: "noopener noreferrer" }, ic("cadeado"), "Escolher como pagar"), x.a && h("p", { class: "fraco" }, String(x.a).slice(0, 200)),
    h("p", { class: "fraco" }, `A página segura do serviço de pagamento abre em outra aba. Lá você escolhe entre ${String(x.f || "as formas disponíveis").slice(0, 120)}.`), h("p", { class: "fraco" }, `Quem recebe é ${p.recebe || p.nomeEmpresa}. Não precisa enviar comprovante. Depois de pagar, esta página pode levar um tempo para atualizar.`)));
  const q = h("div", { class: "qr1" }, "Gerando o QR code…"); qr(x.x).then((u) => q.replaceChildren(h("img", { src: u, alt: "QR code do Pix" }))).catch(() => q.remove());
  janela("Pagar com Pix", h("div", { class: "pix1" }, h("p", { class: "valor1" }, h("b", {}, brl(x.r)), h("small", {}, x.n)), bt("Copiar código Pix", () => copiar(x.x, "Código copiado. Agora cole no app do seu banco."), "p grandao", "copiar"), x.a && h("p", { class: "fraco" }, String(x.a).slice(0, 200)),
    h("ol", {}, h("li", {}, "Copie o código."), h("li", {}, "No app do banco, escolha Pix copia e cola."), h("li", {}, `Confira se quem recebe é ${p.recebe || p.nomeEmpresa} e pague.`)), q,
    zapE && h("a", { class: "bt grandao", href: zapE + "?text=" + encodeURIComponent(`Olá! Paguei ${x.n}, de ${brl(x.r)}. Segue o comprovante.`), target: "_blank", rel: "noopener noreferrer" }, ic("zap"), "Enviar comprovante")));
}

// Contagem até o dia. Para sozinha quando a área é redesenhada.
function contagem(p) {
  const fim = new Date(`${p.data}T${/^\d\d:\d\d$/.test(p.hora || "") ? p.hora : "00:00"}`), N = ["dias", "horas", "min", "seg"].map((t) => [h("b", {}), t]), el = h("div", { class: "conta1", role: "timer", "aria-label": `Contagem até ${dia(p.data)}` }, N.map(([b, t]) => h("div", {}, b, h("small", {}, t))));
  const anda = () => { const s = Math.max(0, Math.floor((fim - Date.now()) / 1000)); [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => { const t = i ? String(v).padStart(2, "0") : String(v); if (N[i][0].textContent !== t) N[i][0].textContent = t; }); };
  anda(); const r = setInterval(() => (el.isConnected ? anda() : clearInterval(r)), 1000); return el;
}
const quanto = (P) => { const s = (L) => L.reduce((a, x) => a + x.r, 0), t = s(P), g = s(P.filter((x) => x.p)); return t > 0 && h("div", { class: "quanto1" }, h("p", {}, h("b", {}, brl(g)), ` pagos de ${brl(t)}`), h("span", { "aria-hidden": "true" }, h("i", { style: `width:${Math.min(100, g / t * 100)}%` }))); };

export async function areaDoCliente(token, { aviso }) {
  const some = () => aviso(null, "Este link não está mais disponível", "Ele pode ter vencido ou sido trocado. Peça um novo para a empresa."); let p;
  try { p = COD.test(token) ? await abrirPortal(token) : null; } catch (x) { console.error(x); return navigator.onLine ? some() : aviso(null, "Sem internet", "Confira a conexão e abra de novo."); }
  if (!p || new Date(p.expira) < new Date()) return some();
  document.title = p.nomeEmpresa + " · Área do cliente";
  // A cópia só muda quando a empresa abre o sistema. O que o próprio cliente acabou de fazer é conferido aqui.
  await Promise.all([...p.docs.filter((x) => x.s === "assinar").map(async (x) => { const v = await vivo(x.k); if (v?.status === "respondido") Object.assign(x, { s: "assinado", d: v.respondido }); else if (!v || new Date(v.expira) < new Date()) x.k = ""; }), ...p.docs.filter((x) => x.s === "aprovar").map(async (x) => { const v = await vivo(x.k); if (v?.status !== "aberto") x.k = ""; }), p.rev?.s === "aberto" && vivo(p.rev.k).then((v) => { if (v?.status === "respondido") p.rev.s = v.resposta?.decisao === "aprovado" ? "aprovado" : "alterar"; else if (!v) p.rev = null; }), p.aval?.s === "aberta" && vivo(p.aval.k).then((v) => { if (!v) p.aval = null; else if (v.status === "respondido") p.aval.s = "feita"; }), p.quest?.s === "aberto" && vivo(p.quest.k).then((v) => { if (v?.status !== "aberto") p.quest = null; })]);
  desenhaArea(p, token);
}
// O desenho da área. A prévia de “Sua marca” usa este mesmo, com dados de exemplo.
export function desenhaArea(p, token) {
  const V = vestir(p.visual); fundo(V);
  const h0 = hoje(), passou = p.data && p.data < h0, r = p.rev, revAberta = p.gal && r?.s === "aberto" && COD.test(r.k), zapE = zap(p.contato);
  const paraVer = p.docs.filter((x) => x.s === "aprovar" && COD.test(x.k)); p = { ...p, docs: p.docs.filter((x) => x.s !== "aprovar") };
  const assinar = p.docs.find((x) => x.s === "assinar"), P = p.parcelas, ab = P.filter((x) => !x.p), prox = ab[0], atraso = prox?.v && prox.v < h0;
  const linkDoc = (x) => linkDe(`publico.html?t=${encodeURIComponent(x.k)}&de=${token}`), galeria = p.gal && certo(p.gal.t) && new URL("../", location.href.split(/[?#]/)[0]).href + (p.gal.casa ? "" : "filmes.html" + (DEMO ? "?demo=1" : "")) + "#" + p.gal.t;
  const edita = /edi[çc][ãa]o|^cor e|cortes/i.test(p.tipo || ""), foto = p.perfil === "foto", filme = p.perfil === "filme", tem = p.gal?.tem, oque = tem === "f" || (!tem && foto) ? "Suas fotos" : tem === "v" || (!tem && filme) ? "Seu filme" : "Suas fotos e seu filme", soFoto = oque === "Suas fotos", pronto = p.edicao.ok || !!galeria, falta = p.data ? dias(h0, p.data) : -1;

  // Andamento: cinco momentos, um deles é o atual.
  const F = [
    ["Contrato", assinar ? "Falta a sua assinatura" : p.docs.length ? "Assinado" : "Fechado", !assinar],
    [edita ? "Seu material" : p.tipo || "Trabalho", edita && p.data ? `${passou ? "Combinado para" : "Esperado até"} ${dia(p.data)}` : p.data ? dia(p.data) + (p.hora && !passou ? " às " + p.hora : "") : "Data a definir", passou || pronto],
    ["Edição", pronto ? "Concluída" : passou ? [p.edicao.etapa, p.entrega && p.entrega >= h0 && "previsão até " + dia(p.entrega)].filter(Boolean).join(", ") || "Em andamento" : "Começa depois desta data", pronto],
    ["Galeria", galeria ? "No ar" : "Você recebe por aqui", !!galeria],
    ...(r && galeria ? [["Aprovação", { aberto: "Esperando você", alterar: "Fazendo suas alterações" + (r.prazo ? ", até " + dia(r.prazo) : ""), aprovado: "Aprovado" }[r.s], r.s === "aprovado"]] : []),
  ], n = F.filter((x) => x[2]).length, atual = F.find((x) => !x[2]);

  // Uma coisa por vez: o primeiro item é o destaque, os outros ficam logo abaixo.
  const fazer = [
    assinar?.k && { t: "Assine o seu contrato", s: "Leia e assine com o dedo, aqui mesmo.", b: "Ler e assinar", u: linkDoc(assinar) },
    ...paraVer.map((x) => ({ t: "Tem peças para você aprovar", s: `Veja uma por vez, aprove ou peça ajuste.${x.d ? ` Se puder, até ${dia(x.d)}.` : ""}`, b: "Ver peças", u: linkDoc(x) })),
    p.quest?.s === "aberto" && COD.test(p.quest.k) && { t: "Conte os detalhes para a gente", s: "Algumas perguntas para tudo sair como você imagina.", b: "Responder", u: linkDe(`publico.html?t=${p.quest.k}&de=${token}`) },
    atraso && (prox.x || linkP(prox)) && { t: `${prox.n} venceu em ${dia(prox.v)}`, s: `${brl(prox.r)}. Se já pagou, desconsidere.`, b: linkP(prox) ? "Pagar" : "Pagar com Pix", f: () => pagar(prox, p, zapE) },
    revAberta && { t: r.so ? "A nova versão está pronta" : `${oque} para você conferir`, s: r.so ? (soFoto ? "Confira" : "Assista") + " e aprove para a entrega final." : "Se quiser mudar algo, comente. Se gostou, aprove.", b: r.so ? "Ver e aprovar" : "Ver agora", u: galeria + "/" + r.k },
    prox && (prox.x || linkP(prox)) && !atraso && dias(h0, prox.v) <= 7 && { t: `${prox.n} vence ${prox.v === h0 ? "hoje" : "em " + dia(prox.v)}`, s: brl(prox.r), b: linkP(prox) ? "Pagar" : "Pagar com Pix", f: () => pagar(prox, p, zapE) },
    p.aval?.s === "aberta" && COD.test(p.aval.k) && { t: "Conte como foi", s: "Sua opinião em 1 minuto.", b: "Avaliar", u: linkDe(`publico.html?t=${p.aval.k}&de=${token}`) },
  ].filter(Boolean), [um, ...resto] = fazer;
  const calma = galeria ? [r?.s === "alterar" ? "Estamos fazendo as suas alterações" : `${oque} ${oque === "Seu filme" ? "está no ar" : "estão no ar"}`, r?.s === "alterar" ? "Avisamos quando a nova versão estiver pronta." : `${soFoto ? "Veja" : "Assista"}, baixe e compartilhe quando quiser.`, r?.s === "alterar" ? null : galeria] : passou ? ["Estamos cuidando de tudo", p.entrega && p.entrega >= h0 ? `Previsão de entrega até ${dia(p.entrega)}.` : `${oque} ${filme ? "está" : "estão"} em edição.`] : falta >= 0 ? edita ? [falta ? "Envie o seu material" : "O material chega hoje", `${falta ? `Até ${dia(p.data)}. ` : ""}${p.entrega ? `A entrega está prevista para ${dia(p.entrega)}.` : ""}`] : [falta ? "Está tudo certo por aqui" : "É hoje!", falta ? `${p.tipo || "Trabalho"} em ${dia(p.data)}${p.hora ? " às " + p.hora : ""}. Avisamos se precisarmos de algo.` : "Está tudo pronto do nosso lado."] : ["Está tudo certo por aqui", "Não há nada para você fazer agora."];
  const acao = (x, c) => (x.u ? h("a", { class: "bt " + c, href: x.u }, x.b) : bt(x.b, x.f, c));

  // A galeria aparece como uma pasta de vidro, com a capa saindo por cima.
  const pastaG = (e, u) => { e.classList.add("pastag"); const f = h("i", { class: "pg-f", "aria-hidden": "true" }), ok = /^(https:|data:image\/)/.test(u || ""); if (ok) for (let k = 0; k < 3; k++) f.append(h("img", { src: u, alt: "", referrerpolicy: "no-referrer", onerror: (x) => x.target.remove() })); e.prepend(f); return e; };
  const capa1 = p.gal?.capa || V.foto, capa = /^(https:|data:image\/)/.test(capa1 || "") && h("img", { class: "acapa", src: capa1, alt: "", referrerpolicy: "no-referrer" }); const nomeQ = [h("h1", {}, p.cliente), h("p", { class: "quando" }, [p.tipo, edita ? p.entrega && "entrega até " + dia(p.entrega) : dia(p.data), p.local].filter(Boolean).join(" · "))]; if (capa) capa.addEventListener("error", () => capa.parentNode.replaceWith(...nomeQ));
  const linhaP = (x) => h("div", { class: "pg" }, h("span", {}, h("b", {}, brl(x.r)), h("small", { class: !x.p && x.v < h0 ? "tarde" : "" }, `${x.n} · ${x.p ? "paga" : x.v === h0 ? "vence hoje" : (x.v < h0 ? "venceu em " : "vence em ") + dia(x.v)}`)), x.p ? h("i", { class: "feito" }, ic("ok")) : (x.x || linkP(x)) && (x === prox || x.v < h0) && bt("Pagar", () => pagar(x, p, zapE)));
  const pagas = P.filter((x) => x.p), sDoc = (x) => (x.s === "assinado" ? "Assinado em " + diaDe(x.d) : x.k ? "Esperando a sua assinatura" : "Peça um novo link para assinar"), docs = p.docs.filter((x) => COD.test(x.k));

  $("#app").replaceChildren(h("div", { class: "meu" }, h("i", { class: "hz-ceu", "aria-hidden": "true" }),
    h("header", {}, logotipo(p.logo, p.nomeEmpresa) || h("b", {}, p.nomeEmpresa)),
    h("main", {}, capa ? h("div", { class: "mcapa" }, capa, h("div", {}, nomeQ)) : nomeQ, !edita && falta > 0 && !pronto && contagem(p), V.saud && h("p", { class: "saud1" }, V.saud),
      um ? h("section", { class: "agora1" }, h("h2", {}, um.t), h("p", {}, um.s), acao(um, "p grandao")) : h("section", { class: "agora1 calma" }, h("h2", {}, calma[0]), h("p", {}, calma[1]), calma[2] && h("a", { class: "bt p grandao", href: calma[2] }, "Abrir galeria")),
      resto.length > 0 && h("section", { class: "depois" }, h("h3", {}, "Depois"), resto.map((x) => h("div", { class: "pg" }, h("span", {}, h("b", {}, x.t), h("small", {}, x.s)), acao(x, "")))),
      h("details", { class: "passos1" }, h("summary", {}, h("span", {}, h("b", {}, atual ? atual[0] : "Tudo concluído"), h("small", {}, atual ? atual[1] : "Obrigado pela confiança.")), h("small", {}, `${n} de ${F.length}`), ic("baixo"), h("span", { class: "trilho", "aria-hidden": "true" }, F.map((x) => h("i", { class: x[2] ? "ok" : x === atual ? "vez" : "" })))),
        h("ol", { class: "andar" }, F.map((x) => h("li", { class: x[2] ? "ok" : x === atual ? "vez" : "" }, h("i", { "aria-hidden": "true" }, x[2] ? ic("ok") : ""), h("div", {}, h("b", {}, x[0]), h("small", {}, x[1])))))),
      h("nav", { "aria-label": "Sua área" },
        galeria && pastaG(opcao("galerias", "Galeria", p.gal.senha ? "Abre com a sua senha" : `${soFoto ? "Ver" : "Assistir"}, baixar e compartilhar`, galeria), capa1),
        P.length > 0 && abre("parcelas", "Pagamentos", ab.length ? `Falta ${brl(ab.reduce((a, x) => a + x.r, 0))}` : "Tudo pago", quanto(P), ab.map(linhaP), pagas.length > 0 && ab.length > 0 ? h("details", { class: "pagas" }, h("summary", {}, `Ver ${pagas.length} ${pagas.length === 1 ? "paga" : "pagas"}`), pagas.map(linhaP)) : pagas.map(linhaP)),
        p.docs.length === 1 && docs.length === 1 ? opcao("contratos", "Contrato", sDoc(docs[0]), linkDoc(docs[0])) : p.docs.length > 0 && abre("contratos", p.docs.length > 1 ? "Contratos" : "Contrato", p.docs.length > 1 ? `${p.docs.length} documentos` : sDoc(p.docs[0]), p.docs.map((x) => h("div", { class: "pg" }, h("span", {}, h("b", {}, x.t), h("small", {}, sDoc(x))), COD.test(x.k) && h("a", { class: "bt", href: linkDoc(x) }, x.s === "assinado" ? "Ver" : "Assinar")))),
        (DEMO || COD.test(token || "")) && avisosArea(token, p.nomeEmpresa),
        zapE && opcao("zap", "Falar com a gente", p.nomeEmpresa, zapE, true)),
      h("footer", {}, V.frase && h("p", { class: "frase1" }, V.frase), contatos(V).length > 0 && h("p", { class: "elos1" }, contatos(V).map(([t, u]) => h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, t))), "Este link é só seu. Não compartilhe."))));
}

export function avaliacao(p, token, { pagina, enviar }) {
  document.title = p.titulo; const g = linkGoogle(p.google);
  const obrigado = () => { const t = p.resposta?.texto; pagina(p, h("section", { class: "bloco fimp" }, h("div", { class: "certo1" }, ic("ok")), h("h1", {}, "Obrigado!"), h("p", {}, `${p.nomeEmpresa} já recebeu a sua avaliação.`), g && [h("p", { class: "fraco" }, "Se quiser, conte também no Google. Ajuda outras pessoas a escolher."), h("a", { class: "bt p", href: g, target: "_blank", rel: "noopener noreferrer", onclick: () => { if (t) copiar(t, "Texto copiado. É só colar no Google."); } }, "Avaliar no Google")])); };
  if (p.status !== "aberto") return obrigado();
  const nome = campo({ ob: 1 }, p.cliente), txt = campo({ t: "area" }), pub = h("input", { type: "checkbox" }), b = h("button", { class: "bt p grandao" }, "Enviar avaliação"), I = [], cx = h("div", {}); nome.in.maxLength = 200; txt.in.maxLength = 3000; txt.in.rows = 5;
  const N = ["Ruim", "Regular", "Bom", "Muito bom", "Excelente"], est = h("fieldset", { class: "estrelas" }, h("legend", {}, "Sua nota *"), [5, 4, 3, 2, 1].map((n) => [h("input", { type: "radio", name: "nota", id: "n" + n, value: n, required: true }), h("label", { for: "n" + n, title: N[n - 1] }, h("span", {}, `${n} de 5, ${N[n - 1]}`), "★")]));
  const sabe = h("input", { type: "checkbox" }), aceite = h("label", { class: "marca1", hidden: true }, sabe, "Essas pessoas sabem e concordam em receber o contato."), mais = bt("Indicar alguém", () => { const n = campo({}), t = campo({ t: "tel" }), q = campo({ t: "sel", op: ["", ...(Array.isArray(p.tipos) ? p.tipos : [])] }); n.in.maxLength = 200; I.push([n, t, q]); cx.append(h("div", { class: "campos amigo" }, cp("Nome", n), cp("WhatsApp com DDD", t), cp("O que a pessoa procura", q))); aceite.hidden = false; mais.lastChild.data = "Indicar mais uma pessoa"; if (I.length === 3) mais.hidden = true; n.in.focus(); }, "", "mais");
  pagina(p, h("form", { class: "bloco", onsubmit: async (e) => {
    e.preventDefault(); const A = I.map(([n, t, q]) => ({ nome: n.ler(), telefone: t.ler(), tipo: q.ler() || "" })).filter((x) => x.nome || x.telefone);
    if (A.some((x) => !x.nome || String(x.telefone).replace(/\D/g, "").length < 10)) return toast("Complete o nome e o telefone com DDD de quem você indicou.");
    if (A.length && !sabe.checked) return toast("Confirme que as pessoas indicadas concordam com o contato.");
    const r = { nome: nome.ler(), nota: Number(est.querySelector("input:checked").value), texto: txt.ler() || "", publicar: pub.checked, indicacoes: A };
    if (await enviar(b, () => import("./nucleo.js?v=39").then((m) => m.publicos.responder(token, r)))) { p = { ...p, status: "respondido", resposta: r }; obrigado(); scrollTo(0, 0); }
  } }, h("h1", {}, "Como foi a sua experiência?"), h("p", { class: "fraco" }, `${p.nomeEmpresa} quer saber a sua opinião. Leva 1 minuto.`), est, h("div", { class: "campos" }, cp("Conte como foi", txt, 1), cp("Seu nome *", nome, 1)), h("label", { class: "marca1" }, pub, `${p.nomeEmpresa} pode publicar meu texto e meu nome no site e nas redes sociais.`),
    h("section", {}, h("h3", {}, "Conhece alguém que vai precisar?"), h("p", { class: "fraco" }, `Se quiser, indique até 3 pessoas. Os contatos vão só para ${p.nomeEmpresa}.`), cx, mais, aceite), b));
}
