// Núcleo: formatos, cadastros, banco e automações. Nunca guarde dados de clientes neste repositório.
import { RAMOS, LISTA, TIPOS_DE, acharRamo } from "./ramos.js?v=42";
import { COLUNAS_NOVAS } from "./ramos-novos.js?v=42";
import { emTeste } from "./recursos.js?v=42";
import { fecharLink } from "../fechadura.js?v=68";
import { lerVisual, mudouVisual } from "../visual.js?v=69";
// Dentro da moldura de outro site, o sistema não abre: evita que alguém esconda botões por cima da tela.
// Única exceção: a prévia de "Sua marca", na página pública com dados de exemplo, quando a moldura é a do próprio sistema.
const nossa = () => { try { return parent === top && parent.location.origin === location.origin && /\/publico(\.html)?$/.test(location.pathname) && /[?&]demo=1&previa=(contrato|area)$/.test(location.search); } catch { return false; } };
if (top !== self && !nossa()) { document.documentElement.replaceChildren(); throw new Error("moldura"); }
export const DEMO = new URLSearchParams(location.search).has("demo");
import { sincronia, lojaLocal, novaChave, chaveProducao, limparCopia, temCopia } from "./local.js?v=42";
const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
export const $ = (s, e = document) => e.querySelector(s);
export const h = (tag, at = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(9).filter((x) => x != null && x !== false && x !== ""));
  return e;
};
/* ---------- formatos ---------- */
export const brl = (n) => (Number(n) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const curto = (n) => { n = Number(n) || 0; return Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " mi" : Math.abs(n) >= 1000 ? (n / 1000).toFixed(1).replace(".", ",") + "k" : String(Math.round(n)); };
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const hoje = () => iso(new Date());
export const dia = (s) => (/^\d{4}-\d\d-\d\d/.test(s || "") ? s.slice(0, 10).split("-").reverse().join("/") : "");
export const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
export const MESL = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
export const soma = (L, f = "valor") => Math.round(L.reduce((s, x) => s + (Number(typeof f === "function" ? f(x) : x[f]) || 0), 0) * 100) / 100;
export const lerValor = (v) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  let s = String(v ?? "").replace(/[^\d.,-]/g, "");
  if (/^-?\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s)) s = s.replace(/,/g, "");   // 1,234.56
  else if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};
export const lerData = (v) => {
  const s = String(v ?? "").trim();
  const certa = (a, x, d) => { const t = new Date(+a, +x - 1, +d); return t.getMonth() === +x - 1 && t.getDate() === +d ? iso(t) : ""; };   // 31/02 não existe: fica em branco
  let m = s.match(/^(\d{4})-(\d\d)-(\d\d)/); if (m) return certa(m[1], m[2], m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/); return m ? certa(m[3].length === 2 ? (+m[3] > 40 ? "19" : "20") + m[3] : m[3], m[2], m[1]) : "";
};
const pD = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
export const somaDias = (s, n) => { const d = pD(s); d.setDate(d.getDate() + n); return iso(d); };
export const somaMeses = (s, n) => { const [a, m, d] = s.split("-").map(Number); return iso(new Date(a, m - 1 + n, Math.min(d, new Date(a, m + n, 0).getDate()))); };
export const dias = (a, b) => Math.round((pD(b) - pD(a)) / 864e5);
export const zap = (t) => { const fora = String(t || "").trim().match(/^\+(?!55)[\d\s().-]+$/); if (fora) return "https://wa.me/" + fora[0].replace(/\D/g, ""); let d = String(t || "").replace(/\D/g, "").replace(/^0+/, ""); if (d.length === 10 || d.length === 11) d = "55" + d; return d.length >= 12 ? "https://wa.me/" + d : ""; };

/* ---------- cadastros ---------- */
export const FORMAS = ["Pix", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Transferência", "Boleto"];
export const GRUPOS = ["Não classificada", "Custo direto", "Despesa operacional"];
export const CORES = ["#7c3aed", "#c77f0a", "#2b7bd6", "#12937f", "#c8463c", "#b04a78", "#2f8f94", "#8b929d"];
// Data da versão dos Termos que a pessoa aceita ao criar o acesso. Mudou termos.html, mude aqui.
const TERMOS = "2026-12-25";
const PADRAO = { cobMeio: "conta", cobEnc: { multa: 0, juros: 0, carencia: 0, extra: 0, extraTipo: "R$", extraQuando: "sempre", extraNome: "" }, cobServ: "", cobDias: [-3, 0, 3, 7, 15],
  msgCobHoje: "Olá {cliente}! A {parcela}, de {valor}, vence hoje. Se já pagou, pode desconsiderar. {empresa}",
  msgCobAtraso: "Olá {cliente}! A {parcela}, de {valor}, venceu em {vencimento} e ainda aparece em aberto aqui. Se já pagou, me envie o comprovante, por favor. Se precisar conversar sobre o pagamento, é só me chamar. {empresa}",
  visual: {}, pdf: {}, cep: "", rua: "", numero: "", bairro: "", ramos: [], telas: {}, perfil: "ambos", logo: "", assinatura: "", pixChave: "", pixNome: "", pixCidade: "", copiaEm: "", copiaAuto: true, fotosContrato: [], endereco: "", cidade: "", representante: "", representanteDoc: "", driveEmail: "", drivePasta: "", passos: true, telefone: "", email: "", metaVendas: 10000, metaOrc: 15, metaContratos: 10, metaConv: 40, ticket: 5000, metaAno: 150000, imposto: 0, impostoFixo: 0, entrega: 120, empresa: "", documento: "",
  tipos: ["Casamento", "Ensaio", "Aniversário", "Eventos", "15 Anos", "Corporativo"], origens: ["Instagram", "Facebook", "Google", "Indicação", "WhatsApp", "Site", "Outro"], categorias: ["Equipamento", "Equipe", "Marketing", "Assinaturas", "Transporte", "Impostos"], equipe: [], motivos: ["Preço", "Data ocupada", "Fechou com outro", "Parou de responder", "Desistiu"],
  etapas: [{ nome: "Follow Up", cor: "#7c3aed" }, { nome: "Pré-Venda", cor: "#c77f0a" }], cadencias: [{ auto: 1, etapa: "Novo", dias: 0, nome: "Responder o pedido", texto: "Olá {cliente}! Aqui é da {empresa}. Recebi o seu pedido de {tipo} e já vou te passar os detalhes. Pode me confirmar a data e o local?" }, { auto: 1, etapa: "Novo", dias: 2, nome: "Saber se ficou alguma dúvida", texto: "Olá {cliente}! Ficou alguma dúvida sobre o orçamento de {tipo}? Estou à disposição. {empresa}" }, { auto: 1, etapa: "Follow Up", dias: 3, nome: "2º contato", texto: "Olá {cliente}! Conseguiu ver a proposta de {tipo}? Se quiser, ajustamos juntos. {empresa}" }, { auto: 1, etapa: "Pré-Venda", dias: 3, nome: "Confirmar o fechamento", texto: "Olá {cliente}! Podemos fechar o seu {tipo}? Assim que você confirmar, envio o contrato. {empresa}" }], tags: [], colunas: [{ nome: "Em espera", cor: "#7c3aed" }, { nome: "Edição", cor: "#c77f0a" }, { nome: "Entregue", cor: "#2b7bd6", final: true }],
  msgCobranca: "Olá {cliente}! Passando para lembrar da {parcela}, de {valor}, com vencimento em {vencimento}. Qualquer dúvida, estou à disposição. {empresa}",
  msgForm: "Olá {cliente}! Para darmos andamento ao seu atendimento, preencha seus dados neste link: {link}\n\n{empresa}", msgAssinatura: "Olá {cliente}! O documento {documento} está pronto. Leia e assine por este link: {link}\n\n{empresa}",
  msgPortal: "Olá {cliente}! Esta é a sua área do cliente, com contrato, parcelas, andamento e galeria em um link só: {link}\n\nEle é só seu: guarde e não compartilhe.\n\n{empresa}", msgAlteracao: "Olá {cliente}! Assista com calma e veja se quer mudar algo. Quando algo chamar a sua atenção, toque em Pedir ajuste. O pedido é enviado uma única vez, então veja até o fim antes de enviar. Se estiver tudo certo, é só aprovar: {link}\n\n{empresa}", msgNova: "Olá {cliente}! A nova versão está pronta. Assista e aprove por este link: {link}\n\n{empresa}",
  msgAvaliacao: "Olá {cliente}! Foi uma alegria fazer parte desse momento. Pode contar como foi a sua experiência? Leva 1 minuto: {link}\n\n{empresa}", linkGoogle: "", perguntas: {},
  msgGaleria: "Olá {cliente}! Sua galeria está pronta.\n\nToque no link para abrir:\n{link}{senha}\n\n{empresa}" };
export const cfg = structuredClone(PADRAO);
// As cores de fábrica antigas eram azul e violeta: quem não escolheu outra passa para o roxo da identidade.
const roxo = (g) => { const T = { "#2f54eb": "#7c3aed", "#9a4fd0": "#2b7bd6" }, m = (L) => (Array.isArray(L) ? L.map((x) => (T[x?.cor] ? { ...x, cor: T[x.cor] } : x)) : L); return { ...g, ...(g.etapas ? { etapas: m(g.etapas) } : {}), ...(g.colunas ? { colunas: m(g.colunas) } : {}), ...(/toque em Comentar\. No fim, envie tudo/.test(g.msgAlteracao || "") ? { msgAlteracao: PADRAO.msgAlteracao } : {}) }; };
// Quem usa: fotografia, filmagem ou os dois. Muda os textos, a produção e o que aparece primeiro na galeria.
export const PERFIS = { ambos: "Foto e filmagem", foto: "Fotografia", filme: "Filmagem", outros: "Outros serviços" };
// "Outros serviços" só aparece para quem escolheu um desses tipos.
export const servicos = () => Object.values(PERFIS).filter((n) => n !== PERFIS.outros || cfg.perfil === "outros");
export const faz = (k) => ["ambos", "outros"].includes(cfg.perfil || "ambos") || cfg.perfil === k;
export const coisas = (e = "e") => (!faz("filme") ? "as fotos" : !faz("foto") ? "os filmes" : `as fotos ${e} os filmes`);
const COLUNAS = { ...COLUNAS_NOVAS, outros: COLUNAS_NOVAS.agencia, edicao: [{ nome: "Esperando material", cor: "#7c3aed" }, { nome: "Edição", cor: "#c77f0a" }, { nome: "Com o cliente", cor: "#12937f" }, { nome: "Entregue", cor: "#2b7bd6", final: true }], diaria: [{ nome: "Agendada", cor: "#7c3aed" }, { nome: "Entregar material", cor: "#c77f0a" }, { nome: "Entregue", cor: "#2b7bd6", final: true }], filme: PADRAO.colunas, foto: [{ nome: "Em espera", cor: "#7c3aed" }, { nome: "Seleção", cor: "#12937f" }, { nome: "Tratamento", cor: "#c77f0a" }, { nome: "Entregue", cor: "#2b7bd6", final: true }], ambos: [{ nome: "Em espera", cor: "#7c3aed" }, { nome: "Seleção", cor: "#12937f" }, { nome: "Edição", cor: "#c77f0a" }, { nome: "Entregue", cor: "#2b7bd6", final: true }] };
// Só troca as etapas da Produção se ninguém mexeu nelas e se nenhuma tarefa ficaria sem coluna.
export const trocarPerfil = (perfil) => { const nomes = (L) => L.map((x) => x.nome).join("|"), nova = COLUNAS[perfil], deFabrica = Object.values(COLUNAS).some((L) => nomes(L) === nomes(cfg.colunas)), cabe = [...db.producao, ...db.pecas].every((t) => nova.some((c) => c.nome === t.etapa)); return salvarCfg({ perfil, perfilOk: true, ...(deFabrica && cabe ? { colunas: nova } : {}) }); };

/* ---------- ramo da empresa ---------- */
// Sem ramo marcado (contas antigas), tudo continua aparecendo como sempre.
const meus = () => (Array.isArray(cfg.ramos) ? cfg.ramos.filter((r) => RAMOS[r]) : []);
// Função em teste só existe para a empresa marcada como conta de teste. Só o administrador da plataforma grava essa marca.
export const pode = (k) => !emTeste(k) || sess.empresa?.teste === true;
export const mostra = (k) => pode(k) && (typeof cfg.telas?.[k] === "boolean" ? cfg.telas[k] : k === "conteudo" ? meus().some((r) => RAMOS[r].mensal) || db.pecas.length > 0 : !meus().length || !meus().every((r) => RAMOS[r].sem.includes(k)));
export const ramoDe = (tipo) => (meus().length ? acharRamo(norm(tipo || ""), meus(), norm) : { casamento: "casamento", "15anos": "quinze" }[eventoDe(tipo)] || "eventos");
// Quem só filma não vê o que é de foto, e quem só fotografa não vê o que é de vídeo.
const DEFOTO = /foto/, DEVIDEO = /video|filma|cortes|cor e|reels/, cabeNo = (nome, perfil) => { const n = norm(nome), f = DEFOTO.test(n), v = DEVIDEO.test(n); return perfil === "foto" ? f || !v : perfil === "filme" ? v || !f : true; };
export const jeitoDe = (tipo) => { const j = RAMOS[ramoDe(tipo)]; return faz("foto") ? j : { ...j, campos: j.campos.filter(([k]) => k !== "qtd_fotos") }; };
export const servicoDe = (tipo) => { if (cfg.perfil && cfg.perfil !== "ambos") return PERFIS[cfg.perfil]; const f = cabeNo(tipo, "foto"), v = cabeNo(tipo, "filme"); return PERFIS[f === v ? "ambos" : f ? "foto" : "filme"]; };
// Com um ramo só, vale o prazo das Configurações. Com vários, cada tipo de trabalho usa o do seu ramo.
export const prazoDe = (tipo) => (meus().length > 1 && jeitoDe(tipo).prazo) || Number(cfg.entrega) || 120;
export const usaHora = () => !meus().length || meus().some((r) => RAMOS[r].hora);
export const modelosDe = () => (meus().length ? [...new Set(meus().map((r) => RAMOS[r].modelo)), ...(meus().every((r) => ["edicao", "diaria"].includes(r)) ? [] : ["imagem"])] : ["evento", "imagem"]);
export const titulosFilme = (tipo) => (meus().length ? [...new Set([...(tipo ? jeitoDe(tipo).filmes : []), ...meus().flatMap((r) => RAMOS[r].filmes)])] : RAMOS.casamento.filmes);
const FESTA = ["casamento", "quinze", "eventos", "stories"], NEUTRA = "Olá {cliente}! Foi um prazer trabalhar com você. Pode contar como foi a sua experiência? Leva 1 minuto: {link}\n\n{empresa}", PEDE_DATA = "Pode me confirmar a data e o local?";
// O ponto de partida de cada ramo: tipos de trabalho, prazo, etapas e mensagens. Só troca o que ninguém mexeu.
export function partida(ramos, perfil, c = PADRAO) {
  const R = LISTA.filter((r) => ramos.includes(r)), nomes = (L) => (L || []).map((x) => x.nome).join("|"), novos = [...new Set([...R.flatMap((r) => RAMOS[r].tipos), ...R.flatMap((r) => RAMOS[r].tb)])].filter((t) => cabeNo(t, perfil)), fabrica = new Set([...TIPOS_DE, ...PADRAO.tipos]);
  const usados = new Set(["contratos", "orcamentos", "produtos", "agenda", "producao"].flatMap((k) => db[k].map((x) => (k === "produtos" ? x.modalidade : x.tipo))).concat(db.esteiras.map((x) => x.tipo))), nova = COLUNAS[R.length === 1 && COLUNAS[R[0]] ? R[0] : perfil] || COLUNAS.ambos;
  const cabe = Object.values(COLUNAS).some((L) => nomes(L) === nomes(c.colunas)) && [...db.producao, ...db.pecas].every((t) => nova.some((k) => k.nome === t.etapa)), prazos = [PADRAO.entrega, ...LISTA.map((r) => RAMOS[r].prazo).filter(Boolean)], semFesta = !R.some((r) => FESTA.includes(r));
  return { ramos: R, perfil, perfilOk: true, tipos: [...novos, ...(c.tipos || []).filter((t) => !novos.includes(t) && (!fabrica.has(t) || usados.has(t)))], ...(prazos.includes(Number(c.entrega)) ? { entrega: RAMOS[R[0]].prazo || PADRAO.entrega } : {}), ...(cabe ? { colunas: nova } : {}),
    ...([PADRAO.msgAvaliacao, NEUTRA].includes(c.msgAvaliacao) ? { msgAvaliacao: semFesta ? NEUTRA : PADRAO.msgAvaliacao } : {}),
    ...(R.every((r) => !RAMOS[r].hora) ? { cadencias: c.cadencias.map((x) => (x.texto?.includes(PEDE_DATA) ? { ...x, texto: x.texto.replace(PEDE_DATA, R.every((r) => r === "edicao") ? "Pode me contar o prazo e mandar uma amostra do material?" : "Pode me contar o que você precisa e para quando?") } : x)) } : {}) };
}
export const trocarRamos = (ramos, perfil = cfg.perfil, extra = []) => gravar([{ ent: "config", reg: { ...cfg, ...partida(ramos, perfil, cfg), id: "geral" } }, ...extra]);
export const colunas = () => cfg.colunas.map((x) => x.nome);
export const ehFinal = (n) => { const c = cfg.colunas.find((x) => x.nome === n); return !!c?.final; };
export const funil = () => [["Novo", "Novos Orçamentos", "#8b929d"], ...cfg.etapas.map((x) => [x.nome, x.nome, x.cor]), ["Fechado", "Contratos Fechados", "#12937f"], ["Perdido", "Não Fechados", "#c0392b"]];
const c = (k, nome, t = "text", x = {}) => ({ k, nome, t, ...x });
export const ops = (f) => (typeof f.op === "function" ? f.op() : f.op);
// Categorias e situações do inventário.
export const CATS_EQ = ["Câmera", "Lente", "Drone", "Áudio", "Luz", "Suporte e movimento", "Monitor e transmissão", "Energia e memória", "Computador e outros"];
export const E = {
  clientes: { nome: "Clientes", um: "cliente", novo: "Novo cliente", tit: "nome", f: [
    c("pessoa", "Tipo", "sel", { op: ["Pessoa Física", "Pessoa Jurídica"] }), c("nome", "Nome completo", "text", { ob: 1, tudo: 1 }), c("email", "E-mail", "email"), c("documento", "CPF/CNPJ"), c("telefone", "Telefone", "tel"), c("nascimento", "Data de nascimento", "date"), c("instagram", "Instagram"), c("origem", "De onde veio", "sel", { op: () => ["", ...cfg.origens], chip: 1 }), c("status", "Status", "sel", { op: ["Ativo", "Lead", "Inativo"] }), c("tags", "Tags"),
    c("cep", "CEP", "text", { sec: "Endereço do cliente" }), c("logradouro", "Rua ou avenida"), c("numero", "Número"), c("complemento", "Complemento"), c("bairro", "Bairro"), c("cidade", "Cidade"), c("uf", "UF"), c("criado", "Cliente desde", "date", { sec: "Outros", hoje: 1 }), c("obs", "Observações", "area")] },
  orcamentos: { nome: "Orçamentos", um: "orçamento", novo: "Novo orçamento", tit: "cliente", f: [
    c("cliente", "Nome do cliente", "cliente", { ob: 1, tudo: 1 }), c("email", "E-mail", "email"), c("telefone", "Telefone", "tel"), c("origem", "Origem do orçamento", "sel", { op: () => ["", ...cfg.origens], chip: 1 }), c("produto", "Produto", "produto"), c("tipo", "Tipo de trabalho", "sel", { op: () => cfg.tipos, chip: 1 }), c("etapa", "Etapa", "sel", { op: () => funil().map((x) => x[0]) }),
    c("data", "Data prevista do trabalho", "date", { sec: "Detalhes do orçamento" }), c("local", "Local", "local", { se: usaHora }), c("valor", "Valor", "money"), c("retorno", "Falar de novo em", "date", { atalho: "frente" }), c("temperatura", "Chance de fechar", "sel", { op: ["", "Quente", "Morno", "Frio"], chip: 1 }), c("responsavel", "Responsável", "equipe"), c("numero", "Número do orçamento"), c("criado", "Recebido em (mude se for um orçamento antigo)", "date", { hoje: 1, tudo: 1 }), c("detalhes", "Detalhes", "area"), c("motivo", "Motivo da perda", "sel", { op: () => ["", ...cfg.motivos] }), c("obs", "Observações", "area")] },
  contratos: { nome: "Contratos fechados", um: "contrato", novo: "Novo contrato", tit: "cliente", f: [
    c("cliente", "Cliente", "cliente", { ob: 1, tudo: 1, sec: "Dados do cliente" }), c("tipo", "Tipo de trabalho", "sel", { op: () => cfg.tipos, sec: "Dados do trabalho", chip: 1 }), c("servico", "O contrato é de", "sel", { op: () => servicos(), chip: 1 }), c("produto", "Produto", "produto"), c("titulo", "Título do trabalho"), c("numero", "Número", "text", { ob: 1 }), c("data", "Data do trabalho", "date"), c("hora", "Horário de início", "time"), c("fim", "Horário de término", "time"), c("local", "Local", "local", { tudo: 1 }), c("origem", "Origem", "sel", { op: () => ["", ...cfg.origens], chip: 1 }), c("entrega", "Data de entrega", "date"), c("galeria", "Galeria", "galeria"),
    c("fechado", "Data de fechamento", "date", { sec: "Valores", hoje: 1 }), c("total", "Valor total", "money"), c("status", "Status", "sel", { op: ["Ativo", "Finalizado", "Cancelado"] }), c("obs", "Observações", "area")] },
  agenda: { nome: "Agenda", um: "agendamento", novo: "Novo agendamento", tit: "titulo", f: [
    c("titulo", "Título", "text", { ob: 1, tudo: 1 }), c("cliente", "Cliente", "cliente"), c("tipo", "Tipo", "sel", { op: () => [...new Set(["Reunião", ...cfg.tipos, "Ensaio", "Entrega", "Pessoal"])], chip: 1 }), c("data", "Data", "date", { ob: 1, atalho: "frente", tudo: 1 }), c("hora", "Início", "time"), c("fim", "Fim", "time"), c("local", "Local", "local", { tudo: 1 }), c("link", "Link da chamada (começa com https)", "text", { tudo: 1 }), c("meet", "Criar link do Google Meet ao sincronizar", "bot", { op: ["Não", "Sim"], pad: "Não" }), c("presenca", "Presença", "bot", { op: ["Aguardando", "Confirmada"], pad: "Aguardando" }), c("repete", "Recorrência", "sel", { op: ["Não se repete", "Mensal", "Anual"] }), c("obs", "Observações", "area")] },
  producao: { nome: "Produção", um: "tarefa", novo: "Nova tarefa", tit: "titulo", f: [
    c("titulo", "Título", "text", { ob: 1, tudo: 1 }), c("cliente", "Cliente", "cliente"), c("etapa", "Status", "sel", { op: () => colunas(), chip: 1 }), c("prioridade", "Prioridade", "bot", { op: ["Baixa", "Média", "Alta", "Urgente"], pad: "Média", tudo: 1 }), c("tipo", "Tipo de trabalho", "sel", { op: () => cfg.tipos }), c("trabalho", "Data do trabalho", "date"), c("vencimento", "Data de entrega", "date", { atalho: "frente", tudo: 1 }), c("responsavel", "Responsável", "equipe"), c("tags", "Tags", "tags"), c("entregue", "Entregue em", "date"), c("obs", "Descrição", "area")] },
  parcelas: { nome: "Minhas parcelas", um: "lançamento", novo: "Novo lançamento", tit: "descricao", f: [
    c("natureza", "Tipo", "bot", { op: ["Receita", "Despesa"], pad: "Receita", tudo: 1 }), c("descricao", "Descrição", "text", { ob: 1, tudo: 1 }), c("cliente", "Cliente", "cliente"), c("contrato", "Contrato nº"), c("categoria", "Categoria", "cat"), c("grupo", "Categoria contábil", "sel", { op: GRUPOS }), c("conta", "Conta", "sel", { op: ["Empresa", "Pessoal"] }), c("vencimento", "Vencimento", "date", { ob: 1, hoje: 1, atalho: "frente" }), c("valor", "Valor", "money", { pos: 1 }), c("pago", "Pago em", "date", { atalho: "hoje" }), c("forma", "Forma de pagamento", "sel", { op: ["", ...FORMAS] }), c("obs", "Observações", "area")] },
  produtos: { nome: "Produtos", um: "produto", novo: "Novo produto", tit: "nome", f: [
    c("nome", "Nome", "text", { ob: 1, tudo: 1 }), c("tipo", "Modalidade", "bot", { op: ["Pacote", "Recorrente", "Único"], pad: "Pacote", tudo: 1 }), c("modalidade", "Tipo de trabalho", "sel", { op: () => cfg.tipos, chip: 1 }), c("preco", "Valor", "money"), c("custo", "Custo", "money"), c("horas", "Horas de cobertura", "text", { se: usaHora }), c("prazo", "Prazo de entrega (dias)", "number"), c("obs", "O que inclui", "area")] },
  equipamentos: { nome: "Equipamentos", um: "equipamento", novo: "Adicionar equipamento", tit: "nome", f: [
    c("nome", "Nome", "text", { ob: 1, tudo: 1 }), c("categoria", "Categoria", "sel", { op: CATS_EQ, tudo: 1, chip: 1 }), c("qtd", "Quantidade", "number", { pad: 1 }), c("valor", "Valor de cada um", "money"), c("situacao", "Situação", "sel", { op: ["Disponível", "Em uso", "Emprestado", "Em conserto"], chip: 1, tudo: 1 }), c("com", "Com quem está"), c("volta", "Volta em", "date", { atalho: "frente" }), c("serie", "Número de série"), c("comprado", "Comprado em", "date"), c("seguro", "Seguro válido até", "date"), c("obs", "Observações", "area")] },
  notas: { nome: "Notas", um: "nota", novo: "Nova nota", tit: "texto", f: [
    c("texto", "Nota", "area", { ob: 1 }), c("cliente", "Cliente", "cliente"), c("fixa", "Fixar no topo", "bot", { op: ["Não", "Sim"], pad: "Não" }), c("cor", "Cor", "sel", { op: ["", "roxo", "azul", "verde", "ambar"] })] },
  transcricoes: { nome: "Transcrições", um: "transcrição", novo: "Nova transcrição", tit: "nome", f: [c("nome", "Nome", "text", { ob: 1, tudo: 1 })] },
  quadros: { nome: "Quadros visuais", um: "quadro", novo: "Novo quadro", tit: "nome", f: [c("nome", "Nome", "text", { ob: 1, tudo: 1 })] },
  esteiras: { nome: "Esteira de produtos", um: "esteira", novo: "Nova esteira", tit: "nome", f: [
    c("nome", "Nome", "text", { ob: 1, tudo: 1 }), c("tipo", "Quando o cliente fecha", "sel", { op: () => cfg.tipos }), c("etapas", "Produtos para oferecer depois, um por linha", "area", { ob: 1 })] },
  documentos: { nome: "Contratos digitais", um: "documento", novo: "Novo documento", tit: "titulo", f: [c("titulo", "Título", "text", { ob: 1, tudo: 1 }), c("cliente", "Cliente", "cliente"), c("contrato", "Contrato nº"), c("status", "Situação", "sel", { op: ["Rascunho", "Enviado", "Assinado"] }), c("enviado", "Enviado em", "date"), c("assinado", "Assinado em", "date"), c("texto", "Texto", "area", { alto: 1 })] },
  modelos: { nome: "Modelos", um: "modelo", novo: "Novo modelo", tit: "nome", f: [c("nome", "Nome do modelo", "text", { ob: 1, tudo: 1 }), c("texto", "Texto", "area", { ob: 1, alto: 1 })] },
};
export const ENTS = Object.keys(E);

/* ---------- quem está usando ---------- */
export const sess = { uid: "", nome: "", email: "", papel: "dono", empresa: null, admin: false, membros: [] };
export const PAPEIS = { dono: "Dono", gestor: "Gestor", producao: "Produção" };
export const equipe = () => [...new Set([...sess.membros.map((x) => x.nome), ...cfg.equipe])].filter(Boolean);
export const gere = () => sess.papel !== "producao";
export const vencida = () => !!sess.empresa && (sess.empresa.status !== "ativa" || sess.empresa.validade < hoje());
// Quem se cadastrou sozinho e nunca pagou está no teste grátis: o texto não fala em plano nem em renovação. Empresa aberta pelo painel tem prazo combinado.
export const semPlano = () => sess.empresa?.origem === "site" && !sess.empresa.pago, fimPlano = () => (sess.empresa?.status !== "ativa" ? "O acesso desta empresa está bloqueado." : semPlano() ? "Seu teste grátis acabou." : "O plano está vencido.") + " Você pode consultar e baixar tudo.", vaiAte = () => `${semPlano() ? "Seu teste grátis" : "Seu plano"} vai até ${dia(sess.empresa.validade)}.`;
export const codigo = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"[x % 54]).join("");
export const linkDe = (x) => new URL(x, location.href.split(/[?#]/)[0]).href + (DEMO ? "&demo=1" : "");
/* ---------- banco ---------- */
const bruto = Object.fromEntries([...ENTS, "galerias"].map((k) => [k, []]));
export const db = { ...Object.fromEntries(Object.keys(bruto).map((k) => [k, []])), pecas: [] };   // sem o que está na lixeira. As peças do calendário (producao com `conteudo`) ficam em db.pecas, fora das contas da Produção.
export const lixeira = () => ENTS.flatMap((k) => bruto[k].filter((x) => x.excluido).map((r) => ({ ent: k, r }))).sort((a, b) => b.r.excluido.localeCompare(a.r.excluido));
export const todos = (k) => bruto[k];
let avisar = () => {}, espera = 0, salvando = 0;
export const estado = () => (DEMO ? "demo" : !navigator.onLine ? "fora" : salvando ? "salvando" : "ok");
if (!DEMO) for (const e of ["online", "offline"]) addEventListener(e, () => avisar());
export const aoMudar = (f) => (avisar = f);
function trocar(k, L) { bruto[k] = L; if (DEMO && k === "galerias") try { localStorage.setItem("gestao-demo-galerias", JSON.stringify(Object.fromEntries(L.map((g) => [g.shareToken, { ...publica(g.id, g), ...naGaleria() }])))); } catch {} db[k] = L.filter((x) => !x.excluido && !(k === "producao" && x.conteudo)); if (k === "producao") db.pecas = L.filter((x) => !x.excluido && x.conteudo); if (k === "contratos" || k === "parcelas") somarMensais(); clearTimeout(espera); espera = setTimeout(avisar, 30); }
// O total do contrato mensal é sempre a soma das parcelas que existem hoje.
function somarMensais() {
  if (!db.contratos.some((c) => c.mensal)) return; const S = {}; for (const p of db.parcelas) if (p.natureza !== "Despesa" && p.contrato) S[p.contrato] = (S[p.contrato] || 0) + Math.round(p.valor * 100);
  db.contratos = db.contratos.map((c) => (!c.mensal || c.total === (S[c.numero] || 0) / 100 ? c : { ...c, total: (S[c.numero] || 0) / 100 }));
}
let enviar = async (ops) => {
  const muda = {};
  for (const o of ops) { if (o.ent === "config") { Object.assign(cfg, o.reg); continue; } const L = muda[o.ent] ??= [...bruto[o.ent]], i = L.findIndex((x) => x.id === o.reg.id); if (o.apagar) L.splice(i, 1); else if (i < 0) L.push(o.reg); else L[i] = o.reg; }
  for (const k in muda) trocar(k, muda[k]); avisar();
};
export const novoId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 20);
const op = (ent, reg) => ({ ent, reg: JSON.parse(JSON.stringify({ ...reg, id: reg.id || novoId(), mudou: new Date().toISOString(), por: sess.nome || "" })) });   // o banco não aceita campo indefinido
// Tudo o que entra em uma chamada é gravado junto: ou vai tudo, ou nada (até 400 itens por vez).
export async function gravar(ops) {
  if (!DEMO && !navigator.onLine) throw new Error("sem internet");
  if (!DEMO && vencida()) throw Object.assign(new Error("plano vencido"), { code: "plano" });
  const eram = diario && ops.map((o) => ({ ent: o.ent, id: o.reg.id, mudou: o.reg.mudou, antes: bruto[o.ent]?.find((x) => x.id === o.reg.id) || null }));
  salvando++; avisar(); try { for (let i = 0; i < ops.length; i += 400) { await enviar(ops.slice(i, i + 400)); if (eram) diario.push(...eram.slice(i, i + 400)); } } finally { salvando--; avisar(); }
}
// Cria só o que ainda não existe, conferindo no banco: o que outro aparelho já criou, pagou ou apagou fica como está. Devolve quantos criou.
let criarNovos = async (ops) => { const L = ops.filter((o) => !bruto[o.ent].some((x) => x.id === o.reg.id)); if (L.length) await enviar(L); return L.length; };
export async function criarSeFaltar(ops) {
  if (!DEMO && !navigator.onLine) throw new Error("sem internet"); if (!DEMO && vencida()) throw Object.assign(new Error("plano vencido"), { code: "plano" });
  let n = 0; salvando++; avisar(); try { for (let i = 0; i < ops.length; i += 100) n += await criarNovos(ops.slice(i, i + 100)); } finally { salvando--; avisar(); } return n;
}
// O chat anota o que gravou para poder desfazer. O que outra pessoa mudou depois fica como está.
let diario = null;
export async function anotar(f) { const L = diario = []; try { return { L, valor: await f() }; } catch (erro) { if (!L.length) throw erro; return { L, erro }; } finally { diario = null; } }
export async function desfazer(L) { const visto = new Map(); for (const x of L) if (bruto[x.ent]) { const k = x.ent + x.id, a = visto.get(k); visto.set(k, a ? { ...a, mudou: x.mudou } : x); } const lote = novoId(), fim = []; let pulou = 0; for (const x of visto.values()) { const at = bruto[x.ent].find((y) => y.id === x.id); if (!at || at.mudou !== x.mudou) { pulou++; continue; } fim.push(op(x.ent, x.antes || { ...at, excluido: new Date().toISOString(), lote })); } if (fim.length) await gravar(fim); return { pulou }; }
// O banco devolve os campos em outra ordem: compara sem depender dela.
const ordenado = (v) => (Array.isArray(v) ? v.map(ordenado) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, ordenado(v[k])])) : v), iguais = (a, b) => JSON.stringify(ordenado(a)) === JSON.stringify(ordenado(b));
// O que a equipe de produção precisa ver. O resto das configurações (Pix, assinatura, metas, mensagens) fica só com dono e gestor.
// chaveP abre a cópia local de quem é da Produção. Sai da chave da empresa por um caminho sem volta: com ela não se chega à chave dos dados de dinheiro.
let chaveP = "";
const paraProducao = (g) => ({ id: "producao", ...(chaveP ? { chave: chaveP } : {}), ...JSON.parse(JSON.stringify(Object.fromEntries(["empresa", "logo", "perfil", "ramos", "colunas", "tags", "tipos", "equipe", "formatos"].map((k) => [k, g[k] ?? PADRAO[k] ?? ""])))) });
export const salvarCfg = (x) => gravar([{ ent: "config", reg: { ...cfg, ...x, id: "geral" } }]);

// Links que o cliente abre sem senha (assinatura e formulário). Na demonstração ficam só neste navegador.
const CH = "gestao-demo-publicos", lerP = () => { try { return JSON.parse(localStorage.getItem(CH)) || {}; } catch { return {}; } };
export let publicos = {
  criar: async (t, d) => { const p = lerP(); p[t] = { ...d, status: "aberto" }; localStorage.setItem(CH, JSON.stringify(p)); },
  ler: async (t) => lerP()[t] || null,
  responder: async (t, resposta) => { if (!navigator.onLine) throw new Error("sem internet"); const p = lerP(); if (p[t]?.status !== "aberto") throw new Error("fechado"); Object.assign(p[t], { status: "respondido", resposta, respondido: new Date().toISOString() }); localStorage.setItem(CH, JSON.stringify(p)); },
  ouvir: (t, f) => { const v = () => f(lerP()[t] || null); addEventListener("storage", v); v(); return () => removeEventListener("storage", v); },
  apagar: async (t) => { const p = lerP(); delete p[t]; localStorage.setItem(CH, JSON.stringify(p)); }, renovar: async (t, expira) => { const p = lerP(); if (p[t]) { p[t].expira = expira; localStorage.setItem(CH, JSON.stringify(p)); } },
};
// Imagens dos quadros visuais: uma por documento, lidas quando o quadro abre. Na demonstração ficam só na memória.
const figsD = new Map();
export let figuras = { guardar: async (d) => { const id = novoId(); figsD.set(id, d); return id; }, ler: async (id) => (/^img\//.test(id) ? id : figsD.get(id) || ""), repor: async (id, d) => { figsD.set(id, d); }, apagar: async (id) => { figsD.delete(id); } };
// O texto de cada transcrição fica à parte da lista e só é lido quando a pessoa abre.
const falasD = new Map(); export let falas = { ler: async (id) => falasD.get(id) || "", repor: async (id, d) => { falasD.set(id, d); }, apagar: async (id) => { falasD.delete(id); } };
// As imagens que um quadro usa.
export const figsDe = (q) => [...new Set([...(q?.itens || []).flatMap((i) => [i.fig, ...(i.figs || []).map((f) => f.fig)]), ...(q?.conteudo?.figs || [])].filter((f) => f && !/^img\//.test(f)))];
export const quadroPublico = (t, d) => publicos.criar(t, { ...marcaPub(), tipo: "quadro", ...d, expira: emDias(720) });
// Área do cliente: uma cópia só com o que ele pode ver, atualizada pela empresa. Ver portal.js.
export let portais = { gravar: async (t, d) => { const p = lerP(); p["area-" + t] = { ...d, atualizado: new Date().toISOString() }; localStorage.setItem(CH, JSON.stringify(p)); }, ler: async (t) => lerP()["area-" + t] || null, apagar: async (t) => publicos.apagar("area-" + t) };
// Conversas com o suporte: uma por empresa (dono e gestores) e uma por pessoa da produção. Na demonstração, as duas pontas dividem este navegador.
const CS = "gestao-demo-conversas", lerS = () => { try { return JSON.parse(localStorage.getItem(CS)) || {}; } catch { return {}; } }, ouvirS = (f) => { const v = (e) => (!e?.key || e.key === CS) && f(lerS()); addEventListener("storage", v); addEventListener("conversa", v); v(); return () => { removeEventListener("storage", v); removeEventListener("conversa", v); }; };
const gravarS = (x) => { localStorage.setItem(CS, JSON.stringify(x)); dispatchEvent(new Event("conversa")); }, minhaS = () => sess.empresa.id + (gere() ? "" : "_" + sess.uid);
const resumoS = (m, lado) => ({ de: lado, texto: (m.texto || "Imagem").replace(/\s+/g, " ").slice(0, 140), situacao: "aberta", ...(m.tipo ? { tipo: m.tipo } : {}) });
export let conversas = {
  semear: (x) => { if (!localStorage.getItem(CS)) gravarS(x); },
  minha: (f) => ouvirS((x) => f(x[minhaS()] ? { ...x[minhaS()], msgs: undefined, id: minhaS() } : null)),
  todas: (f) => ouvirS((x) => f(Object.entries(x).map(([id, c]) => ({ ...c, msgs: undefined, id })).sort((a, b) => b.quando.localeCompare(a.quando)))),
  mensagens: (id, n, f) => { let u = ""; return ouvirS((x) => { const L = (x[id]?.msgs || []).slice(-n), j = JSON.stringify(L); if (j !== u) { u = j; f(L); } }); },
  enviar: async (id, m, lado, conv, nome) => { const x = lerS(), t = new Date().toISOString(), c = (x[id] ??= { nome: nome || sess.empresa.nome, pessoa: "", naoSup: 0, naoEmp: 0, msgs: [] }); c.msgs.push({ ...m, id: novoId(), de: lado, nome: sess.nome, quando: t }); Object.assign(c, resumoS(m, lado), { quando: t }, lado === "empresa" ? { pessoa: sess.nome, naoSup: c.naoSup + 1, naoEmp: 0, lidoEmp: t } : { naoEmp: c.naoEmp + 1, naoSup: 0, lidoSup: t }); gravarS(x); },
  ler: async (id, lado) => { const x = lerS(); if (x[id]) { Object.assign(x[id], lado === "empresa" ? { naoEmp: 0, lidoEmp: new Date().toISOString() } : { naoSup: 0, lidoSup: new Date().toISOString() }); gravarS(x); } },
  situar: async (id, situacao) => { const x = lerS(); x[id].situacao = situacao; gravarS(x); }, pendurar: async (id, naoSup) => { const x = lerS(); x[id].naoSup = naoSup; gravarS(x); },
};
// Pede ao servidor de avisos que notifique quem interessa. Vai só o código do acontecimento; o servidor confere no banco e escreve o aviso. Se falhar, nada muda para quem está usando.
export async function avisarEvento(corpo, comConta) { if (DEMO) return null; try { const r = await fetch("/avisos/evento", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", ...(comConta ? { Authorization: "Bearer " + await meuToken() } : {}) }, body: JSON.stringify(corpo) }); return r.ok ? await r.json() : null; } catch (x) { console.error("aviso", x.message); return null; } }
let base;
const firebase = () => (base ??= (async () => {
  const [A, U, F, conf] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js"), import("../firebase-config.js")]);
  const app = A.initializeApp(conf.firebaseConfig, "gestao"), fs = F.getFirestore(app), P = (t) => F.doc(fs, "publicos", t), data = (d) => (d?.toDate ? d.toDate().toISOString() : d);
  const limpa = (s) => { if (!s.exists()) return null; const x = s.data(); return { ...x, expira: data(x.expira), respondido: data(x.respondido) }; };
  publicos = {
    criar: async (t, d) => { if (!navigator.onLine) throw new Error("sem internet"); await F.setDoc(P(t), { ...d, status: "aberto", expira: F.Timestamp.fromDate(new Date(d.expira)) }); }, ler: async (t) => limpa(await F.getDoc(P(t))),
    responder: async (t, resposta) => { if (!navigator.onLine) throw new Error("sem internet"); await F.updateDoc(P(t), { status: "respondido", resposta, respondido: F.serverTimestamp() }); avisarEvento({ tipo: "cliente", t }); },
    ouvir: (t, f) => F.onSnapshot(P(t), (s) => s.metadata.hasPendingWrites || f(limpa(s)), (x) => console.error("link", x.code)), apagar: (t) => F.deleteDoc(P(t)), renovar: (t, expira) => F.updateDoc(P(t), { expira: F.Timestamp.fromDate(new Date(expira)) }),
  };
  const A1 = (t) => F.doc(fs, "portais", t);
  portais = { gravar: (t, d) => F.setDoc(A1(t), { ...d, expira: F.Timestamp.fromDate(new Date(d.expira)), atualizado: F.serverTimestamp() }), ler: async (t) => { const s = await F.getDoc(A1(t)); if (!s.exists()) return null; const x = s.data(); return { ...x, expira: data(x.expira), atualizado: data(x.atualizado) }; }, apagar: (t) => F.deleteDoc(A1(t)) };
  // getAuth, no iPhone e no Safari, carrega uma janela escondida do Google antes de liberar o login. Ela só serve para "entrar com Google", que não usamos.
  return { auth: U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence, U.browserSessionPersistence] }), U, F, fs };
})());
export const abrirPublico = async (t) => { if (!DEMO) await firebase(); return publicos.ler(t); };
export const abrirPortal = async (t) => { if (!DEMO) await firebase(); return portais.ler(t); };

/* ---------- galeria de filmes ---------- */
// Mesmo formato do site da galeria: /galleries é o cadastro e /shares é a cópia que o link do cliente abre. Os dois são gravados juntos.
// A SB Filmes usa as galerias que já estão no site. As outras empresas têm as próprias, separadas, com a própria marca e o próprio Drive.
const SB = "sbfilmes";
export const daCasa = () => !DEMO && sess.admin && sess.empresa?.id === SB;
export const temGaleria = () => contaGaleria() && mostra("galerias");
const contaGaleria = () => gere() && (DEMO || daCasa() || (!!sess.empresa && sess.empresa.id !== SB));
export const meuToken = async () => (await firebase()).auth.currentUser.getIdToken();
const CG = ["coupleName", "date", "venue", "email", "message", "galleryPassword", "heroBackground", "heroCover", "heroId", "videos"], tk = () => (codigo() + codigo()).slice(0, 32);
const extraG = (g) => ({ fotos: g.fotos || "", escolha: Number(g.escolha) || 0, semBaixar: !!g.semBaixar });   // fotos: uma linha por foto, ver ../fotos.js
const dadosG = (g) => JSON.parse(JSON.stringify({ ...Object.fromEntries(CG.map((k) => [k, g[k] ?? (k === "videos" ? [] : "")])), ...extraG(g), videos: (g.videos || []).map((v, i) => ({ ...v, id: v.id || novoId().slice(0, 8), order: i })) }));
// "tinha": o link já guardava fotos. Se todas saíram, precisa gravar vazio para sumirem do link também.
// A identidade da empresa vai junto nas páginas do cliente. Quem não personalizou nada segue com o visual do sistema.
export const comVisual = () => (mudouVisual(cfg.visual) ? { visual: lerVisual(cfg.visual) } : {});
const naGaleria = () => { const { foto, ...v } = lerVisual(cfg.visual); return mudouVisual(cfg.visual) || cfg.logo ? { visual: { ...v, logo: cfg.logo || "" } } : {}; };
const publica = (id, g, tinha) => ({ ...(daCasa() ? { galleryId: id } : { galleryId: `emp_${sess.empresa?.id || "demo"}_${id}`, empresa: sess.empresa?.id || "demo", marca: cfg.empresa }), ...Object.fromEntries(["coupleName", "date", "venue", "message", "heroId", "heroBackground", "heroCover", "galleryPassword"].map((k) => [k, g[k] || ""])), heroStart: g.heroStart || 0, ...(tinha || g.fotos || g.escolha || g.semBaixar ? extraG(g) : {}), videos: (g.videos || []).map((v, i) => ({ ...Object.fromEntries(["id", "title", "url", "cover", "duration", "download"].map((k) => [k, String(v[k] || "").trim()])), order: v.order ?? i })) });
// Link com senha vai criptografado. Na demonstração, que fica só neste navegador, não precisa.
const linkPronto = async (id, g, tinha) => ({ ...await fecharLink(publica(id, g, tinha)), ...(daCasa() ? {} : naGaleria()) });
export const exemploG = (g) => ({ ...publica(g.id || "previa", { ...g, galleryPassword: "" }, true), ...naGaleria() });
const ordemG = (L) => [...(L || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), igualG = (a, b) => { const q = (g) => JSON.stringify([...CG.filter((k) => k !== "videos").map((k) => g[k] || ""), ...Object.values(extraG(g)), ...ordemG(g.videos).map((v) => ["id", "title", "url", "cover", "duration", "download"].map((k) => v[k] || ""))]); return q(a) === q(b); };
const erroC = () => Object.assign(new Error("conflito"), { code: "conflito" });
let cofre = {   // demonstração: só na memória
  criar: async (id, t, g) => trocar("galerias", [...bruto.galerias, { ...g, id, shareToken: t }]),
  mudar: async (id, g, antes) => { const x = bruto.galerias.find((y) => y.id === id); if (!x || (antes && !igualG(x, antes))) throw erroC(); trocar("galerias", bruto.galerias.map((y) => (y.id === id ? { ...y, ...g } : y))); },
  link: async (g, t) => trocar("galerias", bruto.galerias.map((y) => (y.id === g.id ? { ...y, shareToken: t } : y))),
  apagar: async (g) => trocar("galerias", bruto.galerias.filter((y) => y.id !== g.id)), marca: async () => trocar("galerias", [...bruto.galerias]),
  favoritos: async (g) => { try { return JSON.parse(localStorage.getItem(`sb-favs-emp_${sess.empresa.id}_${g.id}`)) || g.favoritos || []; } catch { return g.favoritos || []; } },
};
async function comG(f) { if (!DEMO && !navigator.onLine) throw new Error("sem internet"); if (!DEMO && vencida()) throw Object.assign(new Error("plano vencido"), { code: "plano" }); salvando++; avisar(); try { return await f(); } finally { salvando--; avisar(); } }
export const galeria = {
  // Devolve a galeria como ficou gravada. "antes" é a versão que a pessoa abriu: se outra tela mudou no meio, não grava por cima.
  salvar: (g, antes) => comG(async () => { const d = dadosG(g); if (antes) { await cofre.mudar(g.id, d, antes); return { ...antes, ...d }; } const id = tk().slice(0, 24), t = tk(); await cofre.criar(id, t, { ...d, enviada: "" }); return { ...d, enviada: "", id, shareToken: t }; }),
  enviada: (g, quando = hoje()) => comG(() => cofre.mudar(g.id, { enviada: quando })), novoLink: (g) => comG(async () => { const t = tk(); await cofre.link(g, t); return t; }), apagar: (g) => comG(() => cofre.apagar(g)), marca: () => cofre.marca(), favoritos: (g) => (g.shareToken ? cofre.favoritos(g).catch(() => []) : Promise.resolve([])),
};
export const contratoDaGaleria = (g) => vendidos().find((x) => x.galeria === g.id);
export const galeriaDe = (ct) => (ct?.galeria ? db.galerias.find((g) => g.id === ct.galeria) : null);
export async function ligarGaleria(id, ct) {   // uma galeria fica em um contrato só
  const L = db.contratos.filter((x) => x.galeria === id && x.id !== ct?.id).map((x) => op("contratos", { ...x, galeria: "" })); if (ct && ct.galeria !== id) L.push(op("contratos", { ...db.contratos.find((x) => x.id === ct.id), galeria: id })); if (L.length) await gravar(L);
}
const nomeG = (s) => norm(s).split(/[^a-z0-9]+/).filter((x) => x && x !== "e").sort().join(" ");
export const galeriaParecida = (nome) => db.galerias.find((g) => nomeG(g.coupleName) === nomeG(nome) && !contratoDaGaleria(g));
export const tarefasDe = (ct) => (ct?.numero ? db.producao.filter((x) => x.contrato === ct.numero) : []);
// Trabalho entregue na produção, mas sem galeria para o cliente assistir.
export const semGaleria = () => (temGaleria() ? vendidos().filter((ct) => !galeriaDe(ct) && tarefasDe(ct).some((t) => ehFinal(t.etapa))).sort((a, b) => (b.data || "").localeCompare(a.data || "")) : []);

const saidas = []; const esquecer = () => saidas.forEach((f) => { try { f(); } catch (x) { console.error(x); } }); export const aoSair = (f) => saidas.push(f);   // cada conexão com o Google limpa a sua
const semId = (r) => { const { id, ...x } = JSON.parse(JSON.stringify(r)); return x; };
export let conta = {};   // equipe, convites e assinantes
const DIAS_TESTE = 14;   // validade de quem se cadastra sozinho; o painel de assinantes muda caso a caso
export async function ligar({ login, recado, confirmar, pronto }) {
  if (DEMO) {
    const d = (await import("./demo.js?v=42")).default({ hoje: hoje(), somaMeses, somaDias, linhaPedido }); const q = new URLSearchParams(location.search), zero = q.has("vazio"); /* ?demo=1&vazio=1: a conta de quem acabou de comprar */ const rq = (q.get("ramo") || "").split(",").filter((r) => RAMOS[r]); for (const k in d) k === "config" ? Object.assign(cfg, zero ? { empresa: "Minha Empresa", ...(rq.length ? partida(rq, PERFIS[q.get("faz")] ? q.get("faz") : "ambos") : {}) } : d[k]) : trocar(k, zero ? [] : d[k]); if (rq.length && !zero) Object.assign(cfg, partida(rq, PERFIS[q.get("faz")] ? q.get("faz") : "ambos", cfg));
    Object.assign(sess, { uid: "u1", nome: "Pessoa Exemplo", email: "exemplo@example.com", papel: PAPEIS[q.get("papel")] ? q.get("papel") : "dono", admin: q.has("admin"), empresa: { id: "demo", nome: "Empresa Exemplo", status: "ativa", validade: somaDias(hoje(), 365), pago: true, teste: q.has("teste") && location.hostname === "localhost" }, membros: [{ id: "u1", nome: "Pessoa Exemplo", email: "exemplo@example.com", papel: "dono" }] });
    if (!zero) try { const [m, f, eu, p] = await Promise.all([import("./demo.js?v=42"), import("./fichas.js?v=42"), import("./nucleo.js?v=42"), import("./portal.js?v=42")]); await m.semear(eu, f.textoDoContrato, p.montar); const ir = m.atalho(q.get("ver")); if (ir) { location.replace(ir); return; } } catch (x) { console.error("demonstração", x); }
    if (!gere()) for (const k in bruto) if (k !== "producao" && k !== "agenda") bruto[k] = db[k] = [];   // como no sistema real: quem é da produção não recebe o resto
    let E0 = [{ id: "demo", nome: "Empresa Exemplo", status: "ativa", validade: somaDias(hoje(), 365), criado: somaDias(hoje(), -400) }], N0 = [], aberto = true;
    if (sess.admin && !zero) { const x = (await import("./demo.js?v=42")).negocioDemo({ hoje: hoje(), somaMeses, somaDias }); E0 = [...E0, ...x.E]; N0 = x.N; conversas.semear(x.S); }
    conta = { ia: async (r) => (r === "uso" ? { chat: [6, 40, true], lidos: [212, 4000], gravou: [3, 150] } : { lista: [] }), temSenha: () => true, trocarSenha: async () => {}, perfil: async (x) => { Object.assign(sess.membros.find((m) => m.id === sess.uid), x); sess.nome = x.nome; avisar(); }, convidar: async () => codigo(), papel: async (u, papel) => { sess.membros.find((x) => x.id === u).papel = papel; avisar(); }, remover: async (u) => { sess.membros = sess.membros.filter((x) => x.id !== u); avisar(); }, empresas: async () => E0, criarEmpresa: async (x) => { const e = { ...x, id: novoId(), convite: codigo(), criado: hoje() }; E0 = [...E0, e]; return e; }, negocio: async () => structuredClone(N0), negociar: async (ops, emp) => { for (const o of ops) { N0 = N0.filter((y) => y.id !== o.id); if (!o.apagar) N0.push({ ...semId(o.reg), id: o.id }); } if (emp) await conta.mudarEmpresa(emp.id, emp); }, mudarEmpresa: async (id, x) => { E0 = E0.map((e) => (e.id === id ? { ...e, ...x } : e)); }, reconvidar: async (e) => { const c = codigo(); await conta.mudarEmpresa(e.id, { convite: c }); return c; }, cadastroAberto: async () => aberto, abrirCadastro: async (x) => { aberto = x; } };
    let ap = [], ver = !q.has("semconfirmar"); const certo = (c) => { if (c !== "123456") throw { code: "auth/invalid-verification-code" }; };   // na demonstração, o código é 123456
    conta.duas = { lista: () => ap, verificado: () => ver, confirmarEmail: async () => {}, recarregar: async () => { ver = true; }, iniciar: async (s, pedir) => { if (ap.length) certo(await pedir()); return { chave: "DEMONSTRACAONAOUSAR234567", url: "otpauth://totp/demonstracao", confirmar: async (c, nome) => { certo(c); ap = [...ap, { uid: novoId(), nome, desde: hoje() }]; } }; }, desligar: async (u, s, pedir) => { certo(await pedir()); ap = ap.filter((x) => x.uid !== u); } };
    return pronto(null);
  }
  const { auth, U, F, fs } = await firebase(), D = (...p) => F.doc(fs, ...p), C = (...p) => F.collection(fs, ...p), T = (d) => F.Timestamp.fromDate(new Date(d + "T23:59:59")), conv = new URLSearchParams(location.search).get("convite");
  let soltar = [], sinc = null;
  const iso0 = (t) => (t?.toDate ? t.toDate().toISOString() : ""), EST = { serverTimestamps: "estimate" }, cv = (s) => { const x = s.data(EST); return { ...x, id: s.id, quando: iso0(x.quando), lidoSup: iso0(x.lidoSup), lidoEmp: iso0(x.lidoEmp) }; }, ja = F.serverTimestamp, um = () => F.increment(1);
  conversas = {
    minha: (f, no) => F.onSnapshot(D("conversas", minhaS()), (s) => f(s.exists() ? cv(s) : null), no),
    todas: (f, no) => F.onSnapshot(F.query(C("conversas"), F.orderBy("quando", "desc"), F.limit(200)), (s) => f(s.docs.map(cv)), no),
    mensagens: (id, n, f, no) => F.onSnapshot(F.query(C("conversas", id, "mensagens"), F.orderBy("quando", "desc"), F.limit(n)), { includeMetadataChanges: true }, (s) => f(s.docs.map((x) => { const m = x.data(EST); return { ...m, id: x.id, quando: iso0(m.quando), indo: x.metadata.hasPendingWrites }; }).reverse()), no),
    // A mensagem e o resumo da conversa são gravados juntos: a regra do banco só aceita os dois.
    enviar: async (id, m, lado, conv, nome, outra = true) => {
      const b = F.writeBatch(fs), mid = novoId(), emp = lado === "empresa"; b.set(D("conversas", id, "mensagens", mid), { ...m, de: lado, uid: sess.uid, nome: sess.nome, quando: ja() });
      const r = { ...resumoS(m, lado), quando: ja(), ultima: mid, ...(emp ? { nome: sess.empresa.nome, pessoa: sess.nome, naoEmp: 0, lidoEmp: ja() } : { naoSup: 0, lidoSup: ja() }) };
      conv ? b.update(D("conversas", id), { ...r, [emp ? "naoSup" : "naoEmp"]: um() }) : b.set(D("conversas", id), { nome: nome || "", pessoa: "", tipo: "", ...r, [emp ? "naoSup" : "naoEmp"]: 1 });
      // A regra aceita uma mensagem por segundo. Se a resposta do outro lado caiu no mesmo segundo, espera e tenta de novo.
      try { await b.commit(); } catch (x) { if (!outra || x?.code !== "permission-denied") throw x; await new Promise((ok) => setTimeout(ok, 1300)); const s = await F.getDoc(D("conversas", id)); return conversas.enviar(id, m, lado, s.exists(), nome, false); }
      avisarEvento({ tipo: "conversa", id }, true);
    },
    ler: (id, lado) => F.updateDoc(D("conversas", id), lado === "empresa" ? { naoEmp: 0, lidoEmp: ja() } : { naoSup: 0, lidoSup: ja() }), situar: (id, situacao) => F.updateDoc(D("conversas", id), { situacao }), pendurar: (id, naoSup) => F.updateDoc(D("conversas", id), { naoSup }),
  };
  // Conexão com o Claude e o ChatGPT. O acesso da pessoa só vai junto quando ela clica em Autorizar.
  const pedirIA = async (rota, corpo = {}, comAcesso) => { const r = await fetch("/ia/" + rota, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await meuToken() }, body: JSON.stringify({ ...corpo, ...(comAcesso ? { rt: auth.currentUser.refreshToken } : {}) }) }); if (!r.ok) throw new Error("ia " + r.status); return r.json(); };
  // Quem saiu da equipe ou mudou de função para de receber as notificações da empresa na hora.
  const semAvisos = async (uid) => fetch("/avisos/tirar", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await meuToken() }, body: JSON.stringify({ uid }) }).catch((x) => console.error("aviso", x.message));
  const convite = async (empresa, nomeEmpresa, papel) => { const c = codigo(); await F.setDoc(D("convites", c), { empresa, nomeEmpresa, papel, usado: null, expira: T(somaDias(hoje(), 7)) }); return c; };
  const dataDe = (x) => ({ ...x, validade: x.validade?.toDate ? iso(x.validade.toDate()) : x.validade || "" });
  conta = {
    convidar: (papel) => convite(sess.empresa.id, sess.empresa.nome, papel), papel: async (u, papel) => { await F.updateDoc(D("empresas", sess.empresa.id, "membros", u), { papel }); semAvisos(u); }, remover: async (u) => { await F.deleteDoc(D("empresas", sess.empresa.id, "membros", u)); semAvisos(u); },
    // O código do convite de dono nunca fica na ficha da empresa, que a equipe toda lê. O que sobrou de versões antigas é apagado aqui.
    empresas: async () => (await F.getDocs(C("empresas"))).docs.map((x) => { const { convite: velho, ...d } = x.data(); if (velho) F.updateDoc(x.ref, { convite: F.deleteField() }).catch(() => {}); return dataDe({ ...d, id: x.id }); }),
    criarEmpresa: async (x) => { const id = novoId(); await F.setDoc(D("empresas", id), { nome: x.nome, contato: x.contato || "", status: "ativa", validade: T(x.validade), criado: hoje() }); return { ...x, id, convite: await convite(id, x.nome, "dono") }; },
    mudarEmpresa: (id, x) => F.updateDoc(D("empresas", id), x.validade ? { ...x, validade: T(x.validade) } : x),
    // O que é do negócio (contatos, valores, pagamentos) fica fora do cadastro da empresa, que os membros dela leem.
    negocio: async () => (await F.getDocs(C("negocio"))).docs.map((x) => ({ ...x.data(), id: x.id })),
    negociar: async (ops, emp) => { const b = F.writeBatch(fs); for (const o of ops) o.apagar ? b.delete(D("negocio", o.id)) : b.set(D("negocio", o.id), semId(o.reg)); if (emp) { const { id, ...x } = emp; b.update(D("empresas", id), x.validade ? { ...x, validade: T(x.validade) } : x); } await b.commit(); },
    reconvidar: (e) => convite(e.id, e.nome, "dono"),
    redefinir: (m) => U.sendPasswordResetEmail(auth, m),
    // Chave geral do cadastro pelo site. Sem o documento, está aberto; a regra do banco obedece à mesma chave.
    cadastroAberto: async () => (await F.getDoc(D("plataforma", "cadastro"))).data()?.aberto !== false, abrirCadastro: (aberto) => F.setDoc(D("plataforma", "cadastro"), { aberto }),
  };
  // Verificação em duas etapas: o servidor só libera a entrada com o código certo. Com mais de um aparelho, vale o código de qualquer um.
  const doisPassos = async (x, pedir) => {
    if (x?.code !== "auth/multi-factor-auth-required") throw x; const r = U.getMultiFactorResolver(auth, x), T2 = r.hints.filter((k) => k.factorId === U.TotpMultiFactorGenerator.FACTOR_ID), c = await pedir(); let ult = x;
    for (const k of T2) try { return await r.resolveSignIn(U.TotpMultiFactorGenerator.assertionForSignIn(k.uid, c)); } catch (y) { ult = y; if (y.code !== "auth/invalid-verification-code") break; } throw ult;
  };
  const provar = async (senha, pedir) => { const u = auth.currentUser; await U.reauthenticateWithCredential(u, U.EmailAuthProvider.credential(u.email, senha)).catch((x) => doisPassos(x, pedir)); return u; };
  conta.ia = pedirIA;
  conta.cobranca = async (rota, x) => { const r = await fetch("/avisos/" + rota, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await meuToken() }, body: JSON.stringify(x) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || "falhou"); return j; };
  conta.temSenha = () => auth.currentUser.providerData.some((p) => p.providerId === "password");
  conta.trocarSenha = async (atual, nova, pedir) => U.updatePassword(await provar(atual, pedir), nova);
  // Cada pessoa muda só os próprios dados: nome, cargo, telefone e foto. Função e e-mail ficam de fora, também na regra do banco.
  conta.perfil = async ({ nome, cargo, telefone, foto }) => { await F.updateDoc(D("empresas", sess.empresa.id, "membros", sess.uid), { nome, cargo, telefone, foto }); sess.nome = nome; U.updateProfile(auth.currentUser, { displayName: nome }).catch(() => {}); avisar(); };
  conta.duas = {
    lista: () => U.multiFactor(auth.currentUser).enrolledFactors.map((k) => ({ uid: k.uid, nome: k.displayName, desde: k.enrollmentTime ? iso(new Date(k.enrollmentTime)) : "" })), verificado: () => auth.currentUser.emailVerified, confirmarEmail: () => U.sendEmailVerification(auth.currentUser), recarregar: async () => { await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); },
    iniciar: async (senha, pedir) => { const u = await provar(senha, pedir), s = await U.TotpMultiFactorGenerator.generateSecret(await U.multiFactor(u).getSession()); return { chave: s.secretKey, url: s.generateQrCodeUrl(u.email, "SYNQ Gestão"), confirmar: (c, nome) => U.multiFactor(u).enroll(U.TotpMultiFactorGenerator.assertionForEnrollment(s, c), nome) }; },
    desligar: async (id, senha, pedir) => { const u = await provar(senha, pedir); await U.multiFactor(u).unenroll(id); },
  };
  const aceitar = async (u, cod, nome) => {
    const c = (await F.getDoc(D("convites", cod))).data(); if (!c) throw Object.assign(new Error("convite"), { code: "convite" });
    const b = F.writeBatch(fs); b.set(D("empresas", c.empresa, "membros", u.uid), { nome: (nome || u.displayName || u.email).slice(0, 200), email: u.email, papel: c.papel, convite: cod, entrou: hoje() }); b.update(D("convites", cod), { usado: u.uid }); b.set(D("usuarios", u.uid), { empresa: c.empresa }); await b.commit();
    history.replaceState(null, "", location.pathname + "#/inicio");
  };
  // "Teste grátis" sempre abre o cadastro, mesmo com uma conta já aberta neste navegador. Ela só sai quando a pessoa entra em outra ou cria outra.
  let quer = !conv && new URLSearchParams(location.search).has("cadastro");
  const larga = () => { quer = false; if (new URLSearchParams(location.search).has("cadastro")) history.replaceState(null, "", location.pathname + location.hash); };
  const trocaConta = async () => { larga(); if (auth.currentUser && !auth.currentUser.isAnonymous) { esquecer(); await limparCopia(); } };   // nada da conta anterior (Drive, cópia dos dados) passa para a outra
  // Aceite dos Termos: a versão, quando e quem. Fica marcado neste aparelho até a pessoa entrar e só então vai para a empresa.
  const ACE = "gestao-aceite", marcaAceite = (u, nome) => { try { localStorage.setItem(ACE, JSON.stringify({ uid: u.uid, versao: TERMOS, quando: new Date().toISOString(), quem: nome })); } catch {} }, tiraAceite = () => { try { localStorage.removeItem(ACE); } catch {} };
  const lerAceite = (u) => { try { const x = JSON.parse(localStorage.getItem(ACE)); return x?.uid === u.uid ? x : null; } catch { return null; } }, aceiteDe = (u, nome) => lerAceite(u) || { uid: u.uid, versao: TERMOS, quando: new Date(u.metadata?.creationTime || Date.now()).toISOString(), quem: nome };
  // Quem entrou por convite: dono e gestor gravam ao abrir. A Produção não grava na configuração; o dia da entrada dela fica no cadastro da equipe.
  const gravaAceite = async (u) => { const a = lerAceite(u); if (!a) return; if (!gere()) return tiraAceite(); if (vencida() || cfg.aceites?.some((x) => x.uid === a.uid && x.versao === a.versao)) return; await salvarCfg({ aceites: [...(cfg.aceites || []), a].slice(-50) }); tiraAceite(); };
  let largouConv = false;   // já tem empresa e preferiu ficar nela
  let criando = false, aberta = null;   // aberta: a conta que está entrando ou já entrou
  /* Cadastro pelo site: cria a conta, confirma o e-mail e só então abre a empresa. O endereço da empresa é o da própria conta, então cada conta abre uma só. */
  const PED = "gestao-cadastro", pedido = (u) => { try { const x = JSON.parse(localStorage.getItem(PED)); return x?.uid === u.uid ? x : {}; } catch { return {}; } };
  const mandarEmail = (u) => U.sendEmailVerification(u, { url: location.origin + location.pathname }).catch((x) => { if (/continue-uri|domain/.test(x?.code)) return U.sendEmailVerification(u); throw x; });
  const novaConta = async (x) => {
    criando = true;
    try {
      const { user } = await U.createUserWithEmailAndPassword(auth, x.email, x.senha); marcaAceite(user, x.nome); try { localStorage.setItem(PED, JSON.stringify({ uid: user.uid, nome: x.nome, empresa: x.empresa, telefone: x.telefone, ramos: x.ramos, perfil: x.perfil, dados: x.dados })); } catch {}
      await U.updateProfile(user, { displayName: x.nome }).catch(() => {}); await mandarEmail(user).catch((y) => console.error("e-mail", y.code));
    } finally { criando = false; }
    await entrar(auth.currentUser);
  };
  const abrirEmpresa = async (u, x) => {
    await u.getIdToken(true); const b = F.writeBatch(fs), e = u.uid, nome = (x.nome || u.displayName || u.email).trim().slice(0, 200);
    b.set(D("empresas", e), { nome: x.empresa.trim().slice(0, 120), contato: nome, telefone: (x.telefone || "").trim().slice(0, 40), email: u.email, origem: "site", status: "ativa", validade: T(somaDias(hoje(), DIAS_TESTE)), criado: hoje() });
    b.set(D("empresas", e, "membros", u.uid), { nome, email: u.email, papel: "dono", entrou: hoje() }); b.set(D("usuarios", u.uid), { empresa: e }); await b.commit();
    // O ramo escolhido no cadastro já deixa o sistema do jeito da empresa. Se falhar, o guia do Início pergunta de novo.
    const R = LISTA.filter((r) => x.ramos?.includes(r)), dd = Object.fromEntries(["documento", "cep", "rua", "numero", "bairro", "endereco", "cidade"].map((k) => [k, String(x.dados?.[k] || "").trim().slice(0, 300)]).filter((y) => y[1])); if (R.length) await F.setDoc(D("empresas", e, "config", "geral"), { id: "geral", empresa: x.empresa.trim().slice(0, 120), telefone: (x.telefone || "").trim().slice(0, 40), aceites: [aceiteDe(u, nome)], ...dd, ...partida(R, PERFIS[x.perfil] ? x.perfil : "ambos") }).catch((y) => console.error("ramo", y.code));
    try { localStorage.removeItem(PED); } catch {} history.replaceState(null, "", location.pathname + "#/inicio"); await entrar(u);
  };
  const semEmpresa = async (u, sai) => {
    const x = pedido(u); let erro = null; if (u.emailVerified && x.empresa) try { return await abrirEmpresa(u, x); } catch (y) { console.error("cadastro", y.code); erro = y; }
    confirmar({ email: u.email, verificado: u.emailVerified, inicial: { nome: u.displayName || "", ...x }, erro, sair: sai, reenviar: () => mandarEmail(u), criar: (y) => abrirEmpresa(u, y), conferir: async () => { await u.reload(); if (!auth.currentUser?.emailVerified) return false; await u.getIdToken(true); await entrar(auth.currentUser); return true; } });
  };
  const entrar = async (u) => {
    aberta = u && !u.isAnonymous ? u.uid : null;
    soltar.forEach((f) => f()); soltar = []; for (const k in bruto) { bruto[k] = []; db[k] = []; } db.pecas = []; for (const k in cfg) delete cfg[k]; Object.assign(cfg, structuredClone(PADRAO), { id: "geral" });
    const pedeLogin = (c, logada) => login({ convite: conv && (c || "invalido"), logada, entrar: async (m, s, pedir) => {
        await trocaConta();
        const r = await U.signInWithEmailAndPassword(auth, m, s).catch((x) => doisPassos(x, pedir));
        // O Firebase não avisa quando a conta já era a conectada (cadastro interrompido, por exemplo). Sem isto, a tela ficaria parada.
        setTimeout(() => { if (aberta !== r.user.uid && auth.currentUser) entrar(auth.currentUser); }, 400); return r;
      }, esqueci: (m) => U.sendPasswordResetEmail(auth, m), novaConta: async (x) => { await trocaConta(); return novaConta(x); }, cadastrar: async (nome, m, s) => { criando = true; try { const r = await U.createUserWithEmailAndPassword(auth, m, s); marcaAceite(r.user, nome); await U.updateProfile(r.user, { displayName: nome }); await aceitar(r.user, conv, nome); } finally { criando = false; } await entrar(auth.currentUser); } });
    if (!u || u.isAnonymous) {
      limparCopia();
      return pedeLogin(conv ? await F.getDoc(D("convites", conv)).then((x) => x.data(), () => null) : null);
    }
    // Sai sozinho depois de 3 dias sem uso, e leva junto a permissão do Drive e a cópia dos dados que estava na memória.
    const USO = "gestao-uso-" + u.uid, sai = async () => { esquecer(); soltar.forEach((f) => f()); soltar = []; await limparCopia(); try { localStorage.removeItem(USO); } catch {} await U.signOut(auth); };
    try { const t = +localStorage.getItem(USO); if (t && Date.now() - t > 3 * 864e5) return await sai(); const marca = () => { if (!document.hidden) localStorage.setItem(USO, Date.now()); }; marca(); const vez = setInterval(marca, 6e4); soltar.push(() => clearInterval(vez)); } catch {}
    const falha = (x) => { console.error(x); recado(x?.code === "resource-exhausted" ? "O limite diário do sistema foi atingido. Seus dados estão guardados e o acesso volta sozinho em algumas horas." : x?.code === "permission-denied" ? !sess.admin ? "Sua conta está sem acesso a esta empresa. Fale com o responsável pela conta." : "O banco recusou o acesso. Se as regras de segurança novas ainda não foram publicadas no Firebase, publique e recarregue a página." : "Não foi possível carregar. Confira a internet e recarregue a página.", sai); };
    try {
      // O que não depende um do outro é pedido junto: no celular, cada espera em fila custa caro.
      const [adm, us0] = await Promise.all([F.getDoc(D("admins", u.uid)), F.getDoc(D("usuarios", u.uid))]); sess.admin = adm.exists(); let us = us0.data();
      // Convite aberto por quem já tem conta aqui. Quem foi removido volta a entrar por ele; quem está em outra empresa é avisado, em vez de o convite ser ignorado em silêncio.
      let tem = true; if (us && conv && !largouConv) {
        tem = (await F.getDoc(D("empresas", us.empresa, "membros", u.uid))).exists();
        if (tem) { const [c, minha] = await Promise.all([F.getDoc(D("convites", conv)).then((x) => x.data(), () => null), F.getDoc(D("empresas", us.empresa)).then((x) => x.data()?.nome, () => "")]); if (c && c.empresa !== us.empresa) return recado(`Você já usa o SYNQ com ${u.email}${minha ? ", em " + minha : ""}. Cada e-mail entra em uma empresa só. Para aceitar o convite de ${c.nomeEmpresa}, saia e crie o acesso com outro e-mail.`, sai, () => { largouConv = true; history.replaceState(null, "", location.pathname + "#/inicio"); entrar(u); }); history.replaceState(null, "", location.pathname + "#/inicio"); }
      }
      if ((!us || !tem) && conv && !largouConv) { await aceitar(u, conv); us = (await F.getDoc(D("usuarios", u.uid))).data(); }
      if (!us && sess.admin) { const b = F.writeBatch(fs); b.set(D("empresas", "sbfilmes"), { nome: "SB Filmes", status: "ativa", validade: T("2099-12-31"), criado: hoje() }); b.set(D("empresas", "sbfilmes", "membros", u.uid), { nome: u.displayName || "SB Filmes", email: u.email, papel: "dono", entrou: hoje() }); b.set(D("usuarios", u.uid), { empresa: "sbfilmes" }); await b.commit(); us = { empresa: "sbfilmes" }; }
      if (!us) return await semEmpresa(u, sai);
      if (quer) { aberta = null; return pedeLogin(null, { email: u.email, seguir: () => { larga(); return entrar(auth.currentUser); } }); }
      const e = us.empresa, col = (k) => C("empresas", e, k); let fim = false;
      const ouvir = (q, f) => new Promise((ok, no) => soltar.push(F.onSnapshot(q, (s) => { f(s); ok(); }, (x) => { no(x); if (!fim) falha(x); })));
      const lista = (f) => (s) => f(s.docs.map((x) => ({ ...x.data(), id: x.id })));
      const acesso = [ouvir(D("empresas", e, "membros", u.uid), (s) => { const m = s.data(); if (!m) { fim = true; soltar.forEach((f) => f()); soltar = []; limparCopia(); return recado("Seu acesso a esta empresa foi encerrado. Se foi engano, peça um convite novo ao dono. Para abrir a sua própria empresa, saia e use outro e-mail.", sai); } const mudou = sess.uid === u.uid && sess.papel !== m.papel; Object.assign(sess, { uid: u.uid, nome: m.nome, email: u.email, papel: m.papel }); if (mudou) location.reload(); }),
        ouvir(D("empresas", e), (s) => { sess.empresa = dataDe({ ...s.data(), id: e }); avisar(); })];
      const negou = (await Promise.allSettled(acesso)).find((x) => x.status === "rejected"); if (fim) return; if (negou) throw negou.reason;
      // Toda gravação leva a data de agora: é por ela que os outros aparelhos descobrem o que mudou.
      const emDia = (r) => (Math.abs(Date.now() - Date.parse(r.mudou)) < 36e5 ? r : { ...r, mudou: new Date().toISOString() });
      enviar = async (ops) => { const b = F.writeBatch(fs); for (const o of ops) { const r = F.doc(col(o.ent), o.reg.id); if (o.apagar) b.delete(r); else b.set(r, o.ent === "config" ? o.reg : emDia(o.reg)); if (o.ent === "config") b.set(F.doc(col("config"), "producao"), paraProducao(o.reg)); } await b.commit(); for (const o of ops) if (o.apagar) sinc?.tirar(o.ent, o.reg.id); setTimeout(() => sinc?.gravou(), 0); };
      criarNovos = async (ops) => { const n = await F.runTransaction(fs, async (tr) => { const V = await Promise.all(ops.map((o) => tr.get(F.doc(col(o.ent), o.reg.id)))), L = ops.filter((_, i) => !V[i].exists()); for (const o of L) tr.set(F.doc(col(o.ent), o.reg.id), emDia(o.reg)); return L.length; }); if (n) setTimeout(() => sinc?.gravou(), 0); return n; };
      const casa = daCasa(), G = (id) => (casa ? D("galleries", id) : D("empresas", e, "galerias", id)), S = (t) => D("shares", t), V = (t) => D("galleryFavorites", t), agora = F.serverTimestamp;
      cofre = {
        criar: async (id, t, g) => { const b = F.writeBatch(fs), pub = await linkPronto(id, g); b.set(G(id), { ...g, shareToken: t, createdAt: agora(), updatedAt: agora() }); b.set(S(t), { ...pub, createdAt: agora(), updatedAt: agora() }); await b.commit(); },
        mudar: (id, g, antes) => F.runTransaction(fs, async (tr) => {
          const x = (await tr.get(G(id))).data(); if (!x || (antes && !igualG(x, antes))) throw erroC();
          const t = antes && x.shareToken, existe = t && (await tr.get(S(t))).exists(), pub = t && await linkPronto(id, { ...x, ...g }, !!(x.fotos || x.escolha || x.semBaixar));   // marcar como enviada não mexe na página do cliente
          tr.update(G(id), antes ? { ...g, updatedAt: agora() } : g); if (t) tr.set(S(t), { ...pub, updatedAt: agora(), ...(existe ? {} : { createdAt: agora() }) }, { merge: true });
        }),
        link: async (g, t) => {
          const x = (await F.getDoc(G(g.id))).data(); if (!x) throw erroC(); const fav = x.shareToken ? await F.getDoc(V(x.shareToken)).then((y) => y.data()?.ids, () => null) : null;
          const pub = await linkPronto(g.id, x), b = F.writeBatch(fs); b.set(S(t), { ...pub, createdAt: agora(), updatedAt: agora() }); b.update(G(g.id), { shareToken: t }); if (x.shareToken) { b.delete(S(x.shareToken)); b.delete(V(x.shareToken)); } await b.commit();
          if (fav?.length) await F.setDoc(V(t), { ids: fav, updatedAt: agora() }).catch(() => {});
        },
        apagar: async (g) => { const x = (await F.getDoc(G(g.id))).data() || g, b = F.writeBatch(fs); b.delete(G(g.id)); if (x.shareToken) { b.delete(S(x.shareToken)); b.delete(V(x.shareToken)); } if (x.inviteCode) b.delete(D("invites", x.inviteCode)); await b.commit(); },
        marca: async () => { if (casa) return; const L = db.galerias.filter((g) => g.shareToken); const n = cfg.logo ? 20 : 400; for (let i = 0; i < L.length; i += n) { const b = F.writeBatch(fs); L.slice(i, i + n).forEach((g) => b.update(S(g.shareToken), { marca: cfg.empresa, visual: naGaleria().visual || F.deleteField() })); await b.commit(); } },
        favoritos: async (g) => (await F.getDoc(V(g.shareToken))).data()?.ids || [],
        // Links antigos guardavam a senha em texto aberto. Troca pela versão criptografada, sem mudar nada para o cliente.
        fechar: async () => { for (const g of db.galerias) if (g.galleryPassword && g.shareToken) { const s = await F.getDoc(S(g.shareToken)); if (s.data()?.galleryPassword) await F.setDoc(S(g.shareToken), { ...await linkPronto(g.id, g), updatedAt: agora() }, { merge: true }); } },
      };
      falas = { ler: async (id) => (await F.getDoc(F.doc(col("falas"), id))).data()?.dados || "", repor: async (id, d) => { if (!navigator.onLine) throw new Error("sem internet"); if (vencida()) throw Object.assign(new Error("plano"), { code: "plano" }); await F.setDoc(F.doc(col("falas"), id), { dados: d, criado: hoje() }); }, apagar: (id) => F.deleteDoc(F.doc(col("falas"), id)) };
      const guardaFig = new Map(); figuras = {
        guardar: async (d) => { if (!navigator.onLine) throw new Error("sem internet"); if (vencida()) throw Object.assign(new Error("plano"), { code: "plano" }); const id = novoId(); await F.setDoc(F.doc(col("figuras"), id), { dados: d, criado: hoje() }); guardaFig.set(id, d); return id; },
        ler: async (id) => { if (guardaFig.has(id)) return guardaFig.get(id); const d = (await F.getDoc(F.doc(col("figuras"), id))).data()?.dados || ""; if (guardaFig.size > 80) guardaFig.clear(); guardaFig.set(id, d); return d; },
        repor: (id, d) => { guardaFig.set(id, d); return F.setDoc(F.doc(col("figuras"), id), { dados: d, criado: hoje() }); }, apagar: (id) => { guardaFig.delete(id); return F.deleteDoc(F.doc(col("figuras"), id)); },
      };
      const vejo = gere() ? ENTS : ["producao", "agenda", "transcricoes"]; let chave = ""; sinc = null; chaveP = "";
      const config = gere()
        ? ouvir(col("config"), lista(async (L) => {
          const g = L.find((x) => x.id === "geral"), p = L.find((x) => x.id === "producao"); chave = L.find((x) => x.id === "copia")?.chave || ""; if (g) Object.assign(cfg, roxo(g)); cfg.empresa = g?.empresa || sess.empresa.nome; avisar(); /* nunca a marca de outra empresa */
          if (chave && !chaveP) { const c = await chaveProducao(chave); if (fim) return; chaveP = c; }
          const novo = paraProducao(cfg), igual = p && Object.keys(novo).every((k) => iguais(novo[k], p[k])); if (!igual && !vencida()) F.setDoc(F.doc(col("config"), "producao"), novo).catch((x) => console.error("produção", x.code));
        }))
        : ouvir(F.doc(col("config"), "producao"), (d) => { const { chave: c, ...p } = d.data() || {}; chave = c || ""; if (d.exists()) Object.assign(cfg, p, { id: "geral" }); cfg.empresa = p.empresa || sess.empresa.nome; avisar(); });
      try {
        const abreLoja = async () => { await config; if (!chave && gere() && !vencida()) { const R = F.doc(col("config"), "copia"); chave = await F.runTransaction(fs, async (tr) => { const x = (await tr.get(R)).data(); if (x?.chave) return x.chave; const nova = novaChave(); tr.set(R, { id: "copia", chave: nova }); return nova; }); } if (!chave) await limparCopia(); return chave ? lojaLocal(e + "|" + u.uid + (gere() ? "" : "|p"), chave) : null; };
        let loja = null;
        if (await temCopia()) { loja = await abreLoja(); if (fim || auth.currentUser?.uid !== u.uid) return; }
        else {   // logo depois do login não há cópia para abrir: lê os dados já, sem esperar a chave, que só serve para guardar
          const L = abreLoja(); L.catch((x) => console.error("cópia local", x?.code || x)); loja = { ler: async () => null, gravar: async (n, v) => { const l = await L; if (l && !fim && auth.currentUser?.uid === u.uid) await l.gravar(n, v); } };
        }
        if (loja) { const s = sinc = sincronia({ F, loja, ocupado: () => salvando > 0 }); soltar.push(s.parar); }
      } catch (x) { if (fim) return; console.error("cópia local", x?.code || x); sinc = null; }
      // Se o banco ainda não conhece equipamentos, notas ou quadros, a tela fica vazia e o resto do sistema abre normalmente.
      const NOVAS = ["equipamentos", "notas", "quadros", "transcricoes"];
      const seguir = (k) => { const quieta = NOVAS.includes(k), erro = (x) => (quieta ? console.error(k, x.code) : fim || falha(x)), poe = (L) => trocar(k, L);
        const f = sinc ? sinc.ouvir(k, col(k), poe, erro) : new Promise((ok, no) => soltar.push(F.onSnapshot(col(k), (s) => { lista(poe)(s); ok(); }, (x) => { erro(x); no(x); }))); return quieta ? f.catch((x) => console.error(k, x?.code || x)) : f; };
      await Promise.all([config, ...vejo.map(seguir), ouvir(col("membros"), lista((L) => { sess.membros = L; avisar(); })), ...(contaGaleria() ? [ouvir(casa ? C("galleries") : col("galerias"), lista((L) => trocar("galerias", L)))] : [])]);
      if (contaGaleria() && !vencida()) cofre.fechar().catch((x) => console.error("links", x.code));
      gravaAceite(u).catch((x) => console.error("aceite", x.code || x.message)); pronto(sai);
    } catch (x) { if (x?.code === "convite") return recado("Este convite já foi usado ou venceu. Peça um novo.", sai); falha(x); }
  };
  U.onAuthStateChanged(auth, (u) => criando || entrar(u));
}

/* ---------- assinatura online e formulário do cliente ---------- */
export const resumoDe = async (t) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))), (x) => x.toString(16).padStart(2, "0")).join("");
const marcaPub = () => ({ empresa: sess.empresa.id, nomeEmpresa: cfg.empresa, logo: cfg.logo || "", ...comVisual() }), emDias = (n) => new Date(Date.now() + n * 864e5).toISOString(), em30 = () => emDias(30);
// Um registro guarda até 1 MB: se as figuras passarem disso, saem as fotos do meio, nunca o texto.
const cabe = (o) => { while (JSON.stringify(o).length > 780000 && o.fotos?.length) o = { ...o, fotos: o.fotos.slice(0, -1) }; return o; };
export async function pedirAssinatura(x) {
  const token = codigo(), resumo = await resumoDe(x.texto);
  await publicos.criar(token, cabe({ ...marcaPub(), tipo: "assinatura", titulo: x.titulo, texto: x.texto, resumo, cliente: x.cliente || "", contratada: cfg.assinatura || "", fotos: (cfg.fotosContrato || []).slice(0, 4), pdf: cfg.pdf || {}, numero: x.contrato || "", documento: cfg.documento || "", expira: em30() }));
  if (x.token) publicos.apagar(x.token).catch(() => {});
  await salvarReg("documentos", { ...x, status: "Enviado", enviado: hoje(), token, resumo, assinadoCliente: null }, x); return token;
}
// Com pacotes, o cliente também escolhe um deles e entra em Clientes sozinho. A escolha volta no começo de "obs", porque a regra do banco só aceita os campos do formulário.
export async function pedirDados(o, pacotes) {
  if (o.token) return o.token; const token = codigo();
  await publicos.criar(token, { ...marcaPub(), tipo: "formulario", titulo: pacotes ? "Seu cadastro" : "Dados para o contrato", ...(pacotes ? { pacotes } : {}), cliente: o.cliente, inicial: { nome: o.cliente, telefone: o.telefone || "", email: o.email || "", data: o.data || "", local: o.local || "" }, expira: em30() });
  await salvarReg("orcamentos", { ...o, token, pediuDados: hoje() }, o); return token;
}
// Pedido de alteração: a empresa libera, o cliente comenta na galeria e envia uma vez. Um pedido novo guarda o anterior no histórico.
// Questionário: "Pedir de novo" guarda as respostas atuais em "antes" até as novas chegarem.
export async function pedirRoteiro(ct, perguntas) {
  const token = codigo(), v = ct.roteiro; await publicos.criar(token, { ...marcaPub(), tipo: "questionario", titulo: "Questionário", cliente: ct.cliente, trabalho: ct.titulo || ct.tipo || "", perguntas, expira: emDias(180) });
  await salvarReg("contratos", { ...ct, roteiro: { token, pedido: hoje(), ...(v?.respostas ? { antes: v } : v?.antes ? { antes: v.antes } : {}) } }, ct); if (v?.token) publicos.apagar(v.token).catch(() => {}); return token;
}
export async function apagarRoteiro(ct) { await salvarReg("contratos", { ...ct, roteiro: ct.roteiro.antes || null }, ct); publicos.apagar(ct.roteiro.token).catch(() => {}); }
async function chegouRoteiro(ct, t, p) {
  const R = Array.isArray(p.resposta?.respostas) ? p.resposta.respostas : [], r = { em: iso(new Date(p.respondido)), nome: txt1(p.resposta?.nome, 200), respostas: (p.perguntas || []).slice(0, 30).map((q, i) => ({ p: txt1(q, 300), r: txt1(R[i], 3000) })) }, T = tarefasDe(ct).filter((x) => !String(x.id).startsWith("alt"));
  await salvarReg("contratos", { ...ct, roteiro: r }, ct, T.map((x) => op("producao", { ...x, roteiro: r }))); publicos.apagar(t).catch(() => {});
}
const respondida = (r) => r?.status === "alterar" || r?.status === "aprovado";
// Link de aprovação das peças (enviopecas.js) e as figuras dele. Vale 60 dias e some assim que a resposta é lida.
export const pecasPublico = (t, d) => publicos.criar(t, { ...(d.dados ? { empresa: sess.empresa.id, tipo: "quadro" } : { ...marcaPub(), tipo: "alteracao", soAprovar: false /* sem este campo o banco recusa o pedido de ajuste */ }), ...d, expira: emDias(60) });
export async function pedirRevisao(ct, soAprovar = false) {
  const token = codigo(), a = ct.revisao, rodada = (a?.rodada || 0) + (a && !respondida(a) ? 0 : 1);
  await publicos.criar(token, { empresa: sess.empresa.id, nomeEmpresa: cfg.empresa, tipo: "alteracao", titulo: "Pedido de alterações", cliente: ct.cliente, soAprovar, rodada, expira: emDias(180) });
  await salvarReg("contratos", { ...ct, revisao: { token, status: "aberto", em: hoje(), rodada, soAprovar }, revisoes: [...(ct.revisoes || []), ...(respondida(a) ? [a] : [])] }, ct);
  if (a?.status === "aberto") publicos.apagar(a.token).catch(() => {}); return token;
}
export async function fecharRevisao(ct) { const r = { ...ct }, L = ct.revisoes || []; r.revisao = L.at(-1) || null; r.revisoes = L.slice(0, -1); await salvarReg("contratos", r, ct); publicos.apagar(ct.revisao.token).catch(() => {}); }
export async function pedirAvaliacao(ct) {
  const token = codigo(); await publicos.criar(token, { ...marcaPub(), tipo: "avaliacao", titulo: "Sua avaliação", cliente: ct.cliente, tipos: cfg.tipos, google: linkGoogle(cfg.linkGoogle), expira: emDias(180) });
  const velho = ct.avalia?.token; await salvarReg("contratos", { ...ct, avalia: { token, em: hoje() } }, ct); if (velho) publicos.apagar(velho).catch(() => {}); return token;
}
// Só aceita endereço do próprio Google: o link aparece na página do cliente.
export function linkGoogle(u) { try { const x = new URL(String(u || "").trim()); return x.protocol === "https:" && /(^|\.)(google\.com|google\.com\.br|goo\.gl|g\.page)$/.test(x.hostname) ? x.href : ""; } catch { return ""; } }
export const diaDe = (s) => dia(/T/.test(s || "") ? iso(new Date(s)) : s);   // hora do banco vem em UTC: mostra o dia daqui
export const tempo = (s) => { s = Math.floor(s); const h1 = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h1 ? h1 + ":" + String(m).padStart(2, "0") : m}:${String(s % 60).padStart(2, "0")}`; };
const txt1 = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
// O link é público: o instante e o quadro só entram se forem números possíveis e combinarem entre si.
const exato = (x) => { const s = x?.s, f = x?.f, q = x?.q; if (!(Number.isFinite(s) && s >= 0 && s < 86400 && Math.abs(s - x.t) < 1.01)) return {}; return { s: Math.round(s * 1000) / 1000, ...(Number.isFinite(f) && f >= 10 && f <= 120 && Number.isInteger(q) && Math.abs(q - s * f) < 1.5 ? { q, f: Math.round(f * 1000) / 1000 } : {}) }; };
// Timecode igual ao do programa de edição: horas, minutos, segundos e quadro. Em 29,97 e 59,94 usa o "drop frame" (com ponto e vírgula), padrão do Premiere.
export function timecode({ q, f }) {
  if (!(q >= 0 && f > 0)) return ""; const n = Math.round(f), pula = Math.abs(f - 29.97) < 0.01 ? 2 : Math.abs(f - 59.94) < 0.01 ? 4 : 0;
  if (pula) { const dez = n * 600 - pula * 9, um = n * 60 - pula, d = Math.floor(q / dez), r = q % dez; q += pula * 9 * d + (r >= n * 60 ? pula * Math.floor((r - pula) / um) : 0); }
  const d2 = (v) => String(v).padStart(2, "0"), s = Math.floor(q / n); return `${d2(Math.floor(s / 3600))}:${d2(Math.floor(s / 60) % 60)}:${d2(s % 60)}${pula ? ";" : ":"}${d2(q % n)}`;
}
const lerItens = (L) => (Array.isArray(L) ? L : []).slice(0, 200).map((x) => ({ v: txt1(x?.v, 80), n: txt1(x?.n, 200), t: Number.isFinite(x?.t) && x.t >= 0 ? Math.floor(x.t) : -1, x: txt1(x?.x, 1000), ...exato(x), ...(Number.isFinite(x?.a) && x.a > x.t && x.t >= 0 && x.a < 86400 ? { a: Math.floor(x.a) } : {}), ...(txt1(x?.k, 40) ? { k: txt1(x.k, 40) } : {}) })).filter((x) => x.x);
export const nomeItem = (x) => [x.n, x.t >= 0 && (timecode(x) || tempo(x.t))].filter(Boolean).join(" · ");
export const fimTrecho = (x) => (x.a > 0 ? (x.f ? timecode({ q: Math.round(x.a * x.f), f: x.f }) : tempo(x.a)) : "");
export const linhaPedido = (x) => `${nomeItem(x)}${x.a > 0 ? " até " + fimTrecho(x) : ""}: ${x.k ? x.k + ". " : ""}${x.x}`;
// Guarda o endereço do que o cliente viu: se o filme for trocado depois, o quadro continua sendo o certo.
const comArquivo = (L, g) => L.map((x) => { const v = g?.videos?.find((k) => k.id === x.v), f = x.t < 0 && String(g?.fotos || "").split("\n").find((l) => l.startsWith(x.v + ",")), u = v ? v.url : f ? f.split(",")[1] : ""; return u ? { ...x, u: txt1(u, 600) } : x; });
async function chegouRevisao(ct, t, p) {
  const r = p.resposta || {}, ok = r.decisao === "aprovado", itens = ok ? [] : comArquivo(lerItens(r.itens), galeriaDe(ct)), obs = ok ? "" : txt1(r.obs, 5000), feito = "Não", S = [...itens.map((x) => ({ nome: linhaPedido(x), feito })), ...(obs ? [{ nome: "Geral: " + obs, feito }] : [])];
  await salvarReg("contratos", { ...ct, revisao: { ...ct.revisao, status: ok ? "aprovado" : "alterar", itens, obs, nome: txt1(r.nome, 200), quando: p.respondido } }, ct, ok ? [] : [tarefa(ct, { id: "alt" + t, titulo: `Alterações · ${ct.titulo || ct.cliente}`, prioridade: "Alta", vencimento: somaDias(hoje(), 15), subtarefas: S, pedido: { nome: txt1(r.nome, 200), quando: p.respondido, obs, itens } })]);   // mesmo id: dois aparelhos abertos não duplicam
}
// Cada peça recebe a própria resposta. Só vale para peça que estava no link, e quem não respondeu uma peça não aprovou.
async function chegouPecas(t, p) {
  const r = p.resposta || {}, tudo = r.decisao === "aprovado", I = Array.isArray(r.itens) ? r.itens.slice(0, 30) : [], E1 = (p.pecas || []).slice(0, 30), et = colunas(), volta = et[et.findIndex((c) => /com o cliente/i.test(c)) - 1], L = [];
  let figs = 0; E1.forEach((x, n) => { const y = bruto.producao.find((k) => k.id === x.id && k.conteudo && k.aprova?.token === t && k.aprova.status === "aberto"); if (!y) return; figs = y.aprova.figs || 0;
    const i = I.find((k) => k?.n === n), ok = tudo || i?.ok === true, a = { ...y.aprova, status: ok ? "aprovado" : "alterar", versao: x.versao || 1, por: txt1(r.nome, 200), quando: p.respondido, texto: ok ? "" : txt1(i?.x, 1000) || "Sem resposta para esta peça." };
    L.push(op("producao", { ...y, ...(!ok && volta && /com o cliente/i.test(y.etapa) ? { etapa: volta } : {}), aprova: a, aprovaHist: [...(y.aprovaHist || []), { versao: a.versao, status: a.status, por: a.por, quando: a.quando, texto: a.texto }].slice(-20) })); });
  if (L.length) await gravar(L); for (let n = 0; n < figs; n++) publicos.apagar(`${t}-${n}`).catch(() => {}); publicos.apagar(t).catch(() => {}); return L.length;
}
async function chegouAvaliacao(ct, t, p) {
  const r = p.resposta || {}, ind = (Array.isArray(r.indicacoes) ? r.indicacoes : []).slice(0, 3).map((x) => ({ nome: txt1(x?.nome, 200), telefone: txt1(x?.telefone, 30), tipo: cfg.tipos.includes(x?.tipo) ? x.tipo : "" })).filter((x) => x.nome && x.telefone);
  await salvarReg("contratos", { ...ct, avaliacao: { nota: Math.min(5, Math.max(1, Math.round(Number(r.nota)) || 1)), texto: txt1(r.texto, 3000), publicar: r.publicar === true, nome: txt1(r.nome, 200), quando: p.respondido, indicacoes: ind.length } }, ct, ind.map((x, i) => op("orcamentos", { id: `ind${t}${i}`, cliente: x.nome, telefone: x.telefone, email: "", tipo: x.tipo, origem: cfg.origens.find((o) => norm(o).startsWith("indica")) || "Indicação", etapa: "Novo", numero: numeroNovo("ORC-", "orcamentos"), valor: 0, criado: hoje(), desde: hoje(), feitas: 0, obs: `Indicação de ${ct.cliente}.` })));
}
// Enquanto o sistema estiver aberto, cada resposta do cliente entra sozinha no lugar certo.
// Só entra o que o formulário pergunta, sempre como texto e com tamanho limitado: o link é público e a resposta pode ter sido forjada.
const FICHA = ["nome", "documento", "telefone", "email", "nascimento", "instagram", "cep", "logradouro", "numero", "complemento", "bairro", "cidade", "uf", "data", "local", "pagamento", "obs"];
const soCampos = (r, L) => Object.fromEntries(L.filter((k) => Object.hasOwn(r || {}, k)).map((k) => { const v = r[k]; return [k, k === "aceite" ? v === true : typeof v !== "string" ? "" : k === "assinatura" ? (/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) ? v.slice(0, 200000) : "") : ["data", "nascimento"].includes(k) ? (/^\d{4}-\d\d-\d\d$/.test(v) ? v : "") : v.slice(0, 2000)]; }));
const ouvindo = new Map(); let chegou = () => {};
export const aoChegar = (f) => (chegou = f);
export function acompanhar() {
  if (!gere()) return;
  const quer = new Map([...db.documentos.filter((x) => x.token && x.status === "Enviado").map((x) => [x.token, "documentos"]), ...db.orcamentos.filter((x) => x.token && !x.ficha).map((x) => [x.token, "orcamentos"]), ...vendidos().filter((x) => x.revisao?.status === "aberto").map((x) => [x.revisao.token, "revisao"]), ...vendidos().filter((x) => x.avalia?.token && !x.avaliacao).map((x) => [x.avalia.token, "avalia"]), ...vendidos().filter((x) => x.roteiro?.token).map((x) => [x.roteiro.token, "roteiro"]), ...bruto.producao.filter((x) => x.conteudo && x.aprova?.status === "aberto").map((x) => [x.aprova.token, "pecas"])]);
  for (const [t, solta] of ouvindo) if (!quer.has(t)) { solta(); ouvindo.delete(t); }
  for (const [t, ent] of quer) if (!ouvindo.has(t)) { let feito = false; ouvindo.set(t, () => {}); ouvindo.set(t, publicos.ouvir(t, async (p) => {
    if (feito || p?.status !== "respondido") return; if (ent === "pecas") { feito = true; try { const n = await chegouPecas(t, p); if (n) chegou(ent, p, p.resposta); } catch (x) { feito = false; console.error(x); } return; }
    const doCt = ["revisao", "avalia", "roteiro"].includes(ent), r = doCt ? db.contratos.find((x) => x[ent]?.token === t) : db[ent].find((x) => x.token === t); if (!r) return; feito = true;
    try {
      if (doCt) { await ({ revisao: chegouRevisao, avalia: chegouAvaliacao, roteiro: chegouRoteiro })[ent](r, t, p); return chegou(ent, db.contratos.find((x) => x.id === r.id) || r, p.resposta); }
      p = { ...p, resposta: soCampos(p.resposta, ent === "documentos" ? ["nome", "documento", "assinatura", "aceite", "aparelho"] : FICHA) };
      if (ent === "documentos") { if (p.resumo !== await resumoDe(p.texto)) throw new Error("texto alterado"); await salvarReg(ent, { ...r, texto: p.texto, status: "Assinado", assinado: iso(new Date(p.respondido)), assinadoCliente: { ...p.resposta, quando: p.respondido, resumo: p.resumo } }, r); }
      else { const f = p.resposta, m = /^pacote:(\S+)\n?/.exec(f.obs || ""), pc = m && (p.pacotes || []).find((x) => x.id === m[1]), junto = []; if (m) f.obs = f.obs.slice(m[0].length);
        // O link é público: cliente que já existe só tem os campos vazios completados. Com outro CPF, nada é tocado.
        if (p.pacotes && f.nome) { const cl = db.clientes.find((x) => norm(x.nome) === norm(f.nome)), tem = Object.fromEntries(E.clientes.f.filter((c) => c.k !== "obs" && f[c.k] && !cl?.[c.k]).map((c) => [c.k, f[c.k]])); if (!cl) junto.push(op("clientes", { pessoa: soDoc(f.documento).length === 14 ? "Pessoa Jurídica" : "Pessoa Física", status: "Ativo", criado: hoje(), origem: r.origem || "", ...tem })); else if (!outroDoc(cl.documento, f.documento) && Object.keys(tem).length) junto.push(op("clientes", { ...cl, ...tem })); }
        const et = cfg.etapas.find((x) => norm(x.nome) === "pre-venda")?.nome; await salvarReg(ent, { ...r, ficha: f, token: "", cliente: f.nome || r.cliente, telefone: f.telefone || r.telefone, email: f.email || r.email, data: f.data || r.data, local: f.local || r.local, etapa: et && !["Fechado", "Perdido"].includes(r.etapa) ? et : r.etapa, ...(pc ? { produto: pc.nome, valor: pc.valor || r.valor || 0, tipo: pc.tipo || r.tipo } : {}) }, r, junto); publicos.apagar(t).catch(() => {}); }
      chegou(ent, r);
    } catch (x) { feito = false; console.error(x); }
  })); }
}

/* ---------- Pix ---------- */
// CNPJ com letras existe desde 31/07/2026: cada letra vale o código dela menos 48, e o resto da conta é igual.
export const docCerto = (v) => { const d = String(v || "").toUpperCase().replace(/[^0-9A-Z]/g, ""); if (!/^(\d{11}|[0-9A-Z]{12}\d\d)$/.test(d) || /^(.)\1+$/.test(d)) return false; const n = d.length === 11, dv = (k) => { let t = 0, p = 2; for (let i = k - 1; i >= 0; i--) { t += (d.charCodeAt(i) - 48) * p; p = !n && p === 9 ? 2 : p + 1; } return t % 11 < 2 ? 0 : 11 - t % 11; }; return dv(d.length - 2) === +d.at(-2) && dv(d.length - 1) === +d.at(-1); };
const soDoc = (v) => String(v || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
// Mesmo nome e outro CPF: são duas pessoas.
export const outroDoc = (a, b) => !!(soDoc(a) && soDoc(b) && soDoc(a) !== soDoc(b));
export function chavePix(k) { k = String(k || "").trim(); if (k.includes("@")) return k.toLowerCase(); if (/^[0-9a-f]{8}-/i.test(k)) return k.toLowerCase(); if (/[a-z]/i.test(k) && docCerto(k)) return k.toUpperCase().replace(/[^0-9A-Z]/g, ""); const d = k.replace(/\D/g, ""); if (k.startsWith("+") || /[()]/.test(k) || (/^[1-9]\d9\d{8}$/.test(d) && !docCerto(d))) return "+" + (d.startsWith("55") && d.length > 11 ? d : "55" + d); return /^55[1-9]\d9\d{8}$/.test(d) ? "+" + d : d; }
export function pixCodigo(valor, id = "***", c0 = cfg) {
  if (!c0.pixChave) return ""; const t = (k, v) => k + String(v.length).padStart(2, "0") + v, puro = (s, n) => String(s || "").normalize("NFD").replace(/[^\x20-\x7e]/g, "").toUpperCase().slice(0, n).trim();
  const s = t("00", "01") + t("26", t("00", "br.gov.bcb.pix") + t("01", chavePix(c0.pixChave))) + t("52", "0000") + t("53", "986") + (valor > 0 ? t("54", Number(valor).toFixed(2)) : "") + t("58", "BR") + t("59", puro(c0.pixNome || c0.empresa, 25) || "RECEBEDOR") + t("60", puro(c0.pixCidade, 15) || "BRASIL") + t("62", t("05", String(id).replace(/[^A-Za-z0-9*]/g, "").slice(0, 25) || "***")) + "6304";
  let c = 0xffff; for (const x of s) { c ^= x.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return s + c.toString(16).toUpperCase().padStart(4, "0");
}
let libQR; export async function qr(texto) { await (libQR ??= new Promise((ok, no) => document.head.append(h("script", { src: "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js", integrity: "sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k", crossorigin: "anonymous", onload: ok, onerror: () => { libQR = null; no(new Error("qr")); } })))); const q = window.qrcode(0, "M"); q.addData(texto); q.make(); return q.createDataURL(6, 12); }

/* ---------- agenda para fora ---------- */
const semSinal = (d, x) => d.replace(/-/g, "") + (x ? "T" + x.replace(":", "") + "00" : ""), fimDe = (e) => { if (!e.h) return semSinal(somaDias(e.d, 1)); const f = e.f && e.f !== e.h ? [e.f > e.h ? e.d : somaDias(e.d, 1), e.f] : (() => { const [a, b] = e.h.split(":").map(Number), m = a * 60 + b + 60; return [m >= 1440 ? somaDias(e.d, 1) : e.d, `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`]; })(); return semSinal(f[0], f[1]); };
export const googleAgenda = (e) => "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: e.t, dates: `${semSinal(e.d, e.h)}/${fimDe(e)}`, location: e.l || "", ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo" });
export const arquivoAgenda = (L) => { const q = (s) => String(s || "").replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n"), agora = new Date().toISOString().replace(/[-:]|\.\d+/g, ""); return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Gestao//PT", ...L.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.id}-${e.d}@gestao`, `DTSTAMP:${agora}`, e.h ? `DTSTART:${semSinal(e.d, e.h)}` : `DTSTART;VALUE=DATE:${semSinal(e.d)}`, e.h ? `DTEND:${fimDe(e)}` : `DTEND;VALUE=DATE:${fimDe(e)}`, `SUMMARY:${q(e.t)}`, e.l && `LOCATION:${q(e.l)}`, "END:VEVENT"].filter(Boolean)), "END:VCALENDAR"].join("\r\n"); };

/* ---------- contas e automações ---------- */
export const receitas = () => db.parcelas.filter((p) => p.natureza !== "Despesa");
export const despesas = () => db.parcelas.filter((p) => p.natureza === "Despesa");
// Agrupa a lista uma vez só e guarda até ela mudar: com milhares de registros, procurar um a um deixava as telas lentas.
const porChave = (de) => { let L, m; return (nova, k) => { if (L !== nova) { L = nova; m = new Map(); for (const x of nova) { const c = de(x); if (c) m.has(c) ? m.get(c).push(x) : m.set(c, [x]); } } return [...(m.get(k) || [])]; }; };
const grupoP = porChave((p) => (p.natureza !== "Despesa" ? p.contrato : "")), grupoC = porChave((x) => (x.status !== "Cancelado" ? norm(x.cliente) : ""));
export const parcelasDe = (ct) => (ct.numero ? grupoP(db.parcelas, ct.numero) : []);
export const deve = (ct) => ct.status === "Cancelado" ? 0 : Math.max(0, Math.round(((ct.total || 0) - soma(parcelasDe(ct).filter((p) => p.pago))) * 100) / 100);
export const vendidos = () => db.contratos.filter((x) => x.status !== "Cancelado");
export const itensDe = (ct) => (ct.itens?.length ? ct.itens : ct.produto ? [{ nome: ct.produto, valor: ct.total }] : []);
export const totalDe = (ct) => Math.max(0, Math.round((soma(ct.itens || []) - (ct.desconto || 0) + soma(ct.vendas || [])) * 100) / 100);
export const contratosDe = (cl) => grupoC(db.contratos, norm(cl.nome));
export const situacao = (p) => (p.pago ? "Pagas" : p.vencimento < hoje() ? "Vencidas" : "Pendentes");
export const numeroNovo = (pre = "CONT-", ent = "contratos") => { let n; do n = pre + String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0"); while (bruto[ent].some((x) => x.numero === n)); return n; };
export function fatiar(total, qtd, primeiro, nome = "Parcela", ja = 0) { const t = Math.round(total * 100), n = Math.max(1, Math.min(120, Math.floor(qtd) || 1)), b = Math.floor(t / n); return t > 0 ? Array.from({ length: n }, (_, i) => ({ descricao: n === 1 && !ja && nome === "Parcela" ? "Pagamento único" : `${nome} ${ja + i + 1}`, vencimento: somaMeses(primeiro, i), valor: (i === n - 1 ? t - b * (n - 1) : b) / 100, pago: "", forma: "" })) : []; }
export const parcelasNovas = (ct, L) => L.map((p) => op("parcelas", { natureza: "Receita", cliente: ct.cliente, contrato: ct.numero, categoria: "Contratos", conta: "Empresa", grupo: GRUPOS[0], obs: "", ...p }));
const LIGADOS = ["parcelas", "producao", "agenda", "documentos"];
const tarefa = (ct, x) => op("producao", { titulo: ct.titulo || ct.cliente, cliente: ct.cliente, contrato: ct.numero, etapa: colunas()[0], prioridade: "Média", tipo: ct.tipo, trabalho: ct.data || "", vencimento: ct.entrega || "", tags: "", obs: "", subtarefas: [], ...x });
// Contrato novo cria junto: cliente (se não existir), produção, datas extras, parcelas e despesas. O orçamento de origem vira "Fechado".
export function contratoNovo(ct, { parcelas = [], despesas = [], datas = [], orc, ficha = {} } = {}) {
  const k = op("contratos", { status: "Ativo", cadastro: new Date().toISOString(), ...ct }), r = k.reg, L = [k];
  if (!r.entrega && r.data) r.entrega = somaDias(r.data, prazoDe(r.tipo));
  if (orc) L.push(op("orcamentos", { ...orc, etapa: "Fechado", contrato: r.numero }));
  const cl = bruto.clientes.find((x) => !x.excluido && norm(x.nome) === norm(r.cliente)), novos = Object.fromEntries(Object.entries(ficha).filter(([, v]) => v));
  if (!cl) L.push(op("clientes", { pessoa: "Pessoa Física", telefone: orc?.telefone || "", email: orc?.email || "", origem: r.origem || "", status: "Ativo", criado: r.fechado || hoje(), ...novos, nome: r.cliente }));
  else if (cl.status !== "Ativo" || Object.keys(novos).length) L.push(op("clientes", { ...cl, ...novos, nome: cl.nome, status: "Ativo" }));
  L.push(tarefa(r));
  for (const d of datas) if (d.data) L.push(op("agenda", { titulo: `${d.titulo || "Data extra"} · ${r.titulo || r.cliente}`, cliente: r.cliente, contrato: r.numero, tipo: r.tipo, data: d.data, hora: d.hora || "", fim: "", local: "", repete: "Não se repete", obs: "" }), tarefa(r, { titulo: `${d.titulo || "Data extra"} · ${r.titulo || r.cliente}`, trabalho: d.data, vencimento: somaDias(d.data, prazoDe(r.tipo)) }));
  for (const p of parcelas) L.push(op("parcelas", { natureza: "Receita", cliente: r.cliente, contrato: r.numero, categoria: "Contratos", conta: "Empresa", grupo: GRUPOS[0], obs: "", ...p }));
  for (const d of despesas) if (d.nome && d.valor) L.push(despesaDe(r, d));
  return L;
}
export const despesaDe = (ct, d) => op("parcelas", { natureza: "Despesa", descricao: d.nome, cliente: ct.cliente, contrato: ct.numero, categoria: "Contratos", grupo: "Custo direto", conta: "Empresa", vencimento: d.data || ct.data || hoje(), valor: d.valor, pago: "", forma: "", obs: "" });
export const despesasDe = (ct) => (ct.numero ? despesas().filter((p) => p.contrato === ct.numero) : []);
// Dois clientes com o mesmo nome e um deles vai mudar: devolve o que está no nome antigo, para a pessoa dizer de quem é.
export function noNomeDe(r, antes) {
  const de = norm(antes?.nome); if (!de || de === norm(r.nome) || !bruto.clientes.some((x) => x.id !== r.id && !x.excluido && norm(x.nome) === de)) return [];
  const meu = (x) => norm(x.cliente) === de, cts = bruto.contratos.filter(meu), nums = new Set(cts.map((x) => x.numero).filter(Boolean)), L = [];
  for (const ct of cts) L.push([`Contrato ${ct.numero || ""}${ct.data ? `, ${dia(ct.data)}` : ""}`, ct.titulo || ct.tipo || "", [["contratos", ct], ...LIGADOS.flatMap((k) => bruto[k].filter((x) => ct.numero && x.contrato === ct.numero && meu(x)).map((x) => [k, x]))]]);
  for (const o of bruto.orcamentos.filter(meu)) L.push([`Orçamento ${o.numero || ""}${o.data ? `, ${dia(o.data)}` : ""}`, o.tipo || "", [["orcamentos", o]]]);
  for (const k of LIGADOS) for (const x of bruto[k]) if (meu(x) && !nums.has(x.contrato)) L.push([x.titulo || x.descricao || E[k].nome, dia(x.data || x.vencimento || "") || E[k].nome, [[k, x]]]);
  return L.filter(([, , P]) => !P[0][1].excluido);
}
export const levarNome = (L, nome) => L.flatMap(([, , P]) => P.map(([k, x]) => op(k, { ...x, cliente: nome })));
export function salvarReg(ent, r, antes, junto = []) {
  const at = antes && bruto[ent].find((x) => x.id === r.id);
  if (at && at.mudou !== antes.mudou) return Promise.reject(Object.assign(new Error("conflito"), { code: "conflito" }));   // outra pessoa salvou antes
  const L = [op(ent, r)], de = antes?.[E[ent].tit];
  if (ent === "producao") L[0].reg.entregue = ehFinal(r.etapa) ? r.entregue || hoje() : "";
  if (ent === "orcamentos") { if (!r.numero) L[0].reg.numero = numeroNovo("ORC-", "orcamentos"); if (antes?.etapa !== r.etapa) { Object.assign(L[0].reg, { desde: hoje(), feitas: 0 }); if (antes?.retorno && r.retorno === antes.retorno && r.retorno <= hoje()) L[0].reg.retorno = ""; } }
  if (ent === "clientes" && antes && de !== r.nome && !bruto.clientes.some((x) => x.id !== r.id && !x.excluido && norm(x.nome) === norm(de))) for (const k of ["orcamentos", "contratos", ...LIGADOS]) for (const x of bruto[k]) if (norm(x.cliente) === norm(de)) L.push(op(k, { ...x, cliente: r.nome }));
  if (ent === "contratos" && antes) for (const k of LIGADOS) for (const x of bruto[k]) if (antes.numero && x.contrato === antes.numero) {
    const y = { ...x, contrato: r.numero, cliente: x.cliente === antes.cliente ? r.cliente : x.cliente };
    if (k === "producao" && x.trabalho === antes.data) { y.trabalho = r.data; if (x.vencimento === antes.entrega) y.vencimento = r.entrega; if (x.titulo === (antes.titulo || antes.cliente)) y.titulo = r.titulo || r.cliente; }
    if (JSON.stringify(y) !== JSON.stringify(x)) L.push(op(k, y));
  }
  return gravar([...L, ...junto]);
}
export const novo = op;
const arrastar = (r, m) => LIGADOS.flatMap((k) => (k === "producao" ? [...db.producao, ...db.pecas] : db[k]).filter((p) => r.numero && p.contrato === r.numero && !(k === "parcelas" && p.pago)).map((p) => op(k, { ...p, ...m })));
// Documento que sai de circulação fecha o link do cliente na hora e volta a rascunho, para ninguém assinar um papel que não vale mais.
const recolher = (L) => { const T = []; for (const x of L) if (x.ent === "documentos" && x.reg.token && x.reg.status === "Enviado") { T.push(x.reg.token); x.reg = { ...x.reg, token: "", status: "Rascunho", enviado: "" }; } return gravar(L).then((r) => { T.forEach((k) => publicos.apagar(k).catch(() => {})); return r; }); };
// Contrato que sai de circulação fecha também a avaliação, o questionário e o pedido de alterações que o cliente ainda não respondeu.
const semLinks = (ct) => { const y = { ...ct }, T = []; if (ct.avalia?.token && !ct.avaliacao) { T.push(ct.avalia.token); y.avalia = null; } if (ct.roteiro?.token) { T.push(ct.roteiro.token); y.roteiro = ct.roteiro.antes || null; } if (ct.revisao?.status === "aberto") { const L = ct.revisoes || []; T.push(ct.revisao.token); y.revisao = L.at(-1) || null; y.revisoes = L.slice(0, -1); } return [y, (r) => { T.forEach((k) => publicos.apagar(k).catch(() => {})); return r; }]; };
export function paraLixeira(ent, r) { const m = { excluido: new Date().toISOString(), lote: novoId() }, [y, fecha] = ent === "contratos" ? semLinks(r) : [r, (x) => x]; return recolher([op(ent, { ...y, ...m }), ...(ent === "contratos" ? arrastar(r, m) : [])]).then(fecha); }
export function cancelar(ct) { const m = { excluido: new Date().toISOString(), lote: novoId() }, [y, fecha] = semLinks(ct); return recolher([op("contratos", { ...y, status: "Cancelado", cancelado: hoje(), loteCancel: m.lote }), ...arrastar(ct, m)]).then(fecha); }
const voltar = (lote) => { const L = lixeira().filter((x) => x.r.lote === lote), fixas = new Set(L.filter((x) => x.r.segue === false).map((x) => x.r.serie)); return [...db.parcelas.filter((p) => p.segue === false && fixas.has(p.serie)).map((p) => op("parcelas", { ...p, segue: true })), ...L.map((x) => { const y = { ...x.r }; delete y.excluido; delete y.lote; if (y.segue === false) y.segue = true; return op(x.ent, y); })]; };
export const reativar = (ct) => { const y = { ...ct, status: "Ativo" }; delete y.cancelado; delete y.loteCancel; return gravar([op("contratos", y), ...(ct.loteCancel ? voltar(ct.loteCancel) : [])]); };
export const restaurar = (r) => gravar(voltar(r.lote));
export const apagarDeVez = async (ent, r) => {
  // Mensalidade apagada de vez: o contrato lembra o mês, para ela não ser criada de novo.
  const mens = ent === "parcelas" && String(r.id).match(/^m-(.+)-(\d{4})(\d\d)$/), dono = mens && bruto.contratos.find((x) => x.id === mens[1]);
  await gravar([{ ent, reg: r, apagar: 1 }, ...(dono?.mensal ? [op("contratos", { ...dono, mensal: { ...dono.mensal, sem: [...(dono.mensal.sem || []), `${mens[2]}-${mens[3]}`] } })] : [])]); if (ent === "transcricoes") return r.corpo && falas.apagar(r.corpo).catch((x) => console.error("fala", x.code)); if (ent !== "quadros" && !r.conteudo) return;
  const usa = new Set([...todos("quadros"), ...todos("producao")].filter((q) => q.id !== r.id).flatMap(figsDe)); for (const f of figsDe(r)) if (!usa.has(f)) await figuras.apagar(f).catch((x) => console.error("figura", x.code));   // imagem que nenhum outro quadro nem peça usa
};
export const varios = (ent, L) => { const m = new Date().toISOString(); return recolher(L.flatMap((r) => { const x = { excluido: m, lote: novoId() }; return [op(ent, { ...r, ...x }), ...(ent === "contratos" ? arrastar(r, x) : [])]; })); };
// Pagamento menor que a parcela: o restante vira outra parcela com o mesmo vencimento.
// O que passar do valor (multa, juros, adicional) entra como outro lançamento, para o total do contrato continuar certo.
export function pagarParcela(p, { data, valor, forma, mais = 0 }) {
  const resto = Math.round((p.valor - valor) * 100) / 100, L = [op("parcelas", { ...p, pago: data, forma, valor: resto > 0 ? valor : p.valor })];
  if (resto > 0) L.push(op("parcelas", { ...p, id: "", descricao: p.descricao + " (restante)", valor: resto, pago: "", cobUrl: "", cobPago: "", cobrancas: [], acresc: 0 }));
  if (mais > 0) L.push(op("parcelas", { natureza: p.natureza || "Receita", descricao: "Acréscimos: " + (p.descricao || "parcela"), cliente: p.cliente || "", contrato: "", categoria: "Multa e juros", conta: p.conta || "Empresa", grupo: p.grupo || "", obs: p.contrato ? `Contrato ${p.contrato}` : "", vencimento: data, pago: data, forma, valor: Math.round(mais * 100) / 100, acrescimoDe: p.id }));
  return gravar(L);
}
// Nova data de vencimento. O histórico fica na parcela, e os avisos recomeçam a contar da data nova (menos o de hoje, para não repetir mensagem).
export function adiarParcelas(p, { data, acresc = 0, motivo = "", junto = [] }) {
  const n = p.vencimento ? dias(p.vencimento, data) : 0, um = (x, para, ac) => op("parcelas", { ...x, vencimento: para, acresc: ac, adiamentos: [...(Array.isArray(x.adiamentos) ? x.adiamentos : []), { de: x.vencimento || "", para, em: hoje(), por: sess.nome || "", motivo: String(motivo).slice(0, 200), antes: x.acresc || 0 }].slice(-20), cobrancas: (Array.isArray(x.cobrancas) ? x.cobrancas : []).filter((a) => a.d === hoje()).map((a) => ({ ...a, e: -999 })), semCobranca: false });
  return gravar([um(p, data, Math.round(acresc * 100) / 100), ...junto.map((x) => um(x, somaDias(x.vencimento, n), x.acresc || 0))]);
}
// Lançamentos repetidos: parcelados (n vezes) ou fixos (12 meses), ligados por "serie".
export function lancar(r, vezes, fixa) { const n = fixa ? 12 : Math.max(1, Math.min(120, vezes || 1)), serie = n > 1 ? novoId() : ""; const segue = !!fixa && pode("mensal"); return gravar(Array.from({ length: n }, (_, i) => op("parcelas", { ...r, ...(segue ? { id: serie + somaMeses(r.vencimento, i).slice(0, 7).replace("-", ""), segue, diaFixo: +r.vencimento.slice(8) } : {}), vencimento: somaMeses(r.vencimento, i), pago: i ? "" : r.pago, descricao: n > 1 && !fixa ? `${r.descricao} (${i + 1}/${n})` : r.descricao, serie, fixa: !!fixa }))); }
// O lançamento fixo é criado de 12 em 12 meses. Perto do último, o sistema avisa. Quem apagou os próximos já encerrou, e não recebe aviso.
const mesN = (s) => +s.slice(0, 4) * 12 + +s.slice(5, 7);
export function fixasNoFim(P = db.parcelas, h0 = hoje()) {
  const G = {}; for (const p of P) if (p.serie && p.fixa && p.vencimento) (G[p.serie] ||= []).push(p);
  return Object.values(G).map((L) => L.sort((a, b) => a.vencimento.localeCompare(b.vencimento))).filter((L) => { const u = L.at(-1).vencimento; return !L.at(-1).fim && L.at(-1).segue === undefined && (mesN(u) - mesN(L[0].vencimento) + 1) % 12 === 0 && u >= somaDias(h0, -30) && u <= somaDias(h0, 30); }).map((L) => L.at(-1));
}
// Endereço igual em qualquer aparelho: renovar duas vezes ao mesmo tempo não cria em dobro.
export function renovarFixa(u) {
  const L = db.parcelas.filter((p) => p.serie === u.serie), fimMes = somaDias(u.vencimento, 1).slice(8) === "01", d = fimMes ? L.map((p) => p.vencimento.slice(8)).sort().at(-1) : u.vencimento.slice(8), base = u.vencimento.slice(0, 8) + d;
  const { natureza, descricao, cliente = "", contrato = "", categoria = "", grupo = "", conta = "Empresa", valor, forma = "", obs = "", serie } = u;
  return gravar(Array.from({ length: 12 }, (_, i) => { const vencimento = somaMeses(base, i + 1); return op("parcelas", { id: serie + vencimento.slice(0, 7).replace("-", ""), natureza, descricao, cliente, contrato, categoria, grupo, conta, valor, forma, obs, serie, fixa: true, vencimento, pago: "" }); }));
}
export const daSerie = (p) => (p.serie ? db.parcelas.filter((x) => x.serie === p.serie && !x.pago && x.vencimento >= p.vencimento) : []);
export const semTarefa = () => vendidos().filter((c) => c.numero && c.status !== "Finalizado" && !bruto.producao.some((t) => !t.conteudo && t.contrato === c.numero));
export const sincronizar = () => gravar(semTarefa().map((c) => tarefa(c)));
// O próximo contato de um orçamento: o retorno que a pessoa marcou ou, sem ele, a sequência da etapa.
// A sequência de fábrica só vale para pedidos dos últimos 30 dias, para não cobrar retorno de coisa antiga.
export function proximoContato(o) { if (["Fechado", "Perdido"].includes(o.etapa)) return null; if (o.retorno) return { nome: "Retorno combinado", texto: "Olá {cliente}! Tudo bem? Combinamos de falar hoje sobre o seu {tipo}. {empresa}", data: o.retorno, vencido: o.retorno <= hoje(), marcado: 1 }; const velho = (o.desde || o.criado || hoje()) < somaDias(hoje(), -30), L = cfg.cadencias.filter((x) => x.etapa === o.etapa && !(x.auto && velho)).sort((a, b) => a.dias - b.dias), c = L[o.feitas || 0]; if (!c) return null; const d = somaDias(o.desde || o.criado || hoje(), Number(c.dias) || 0); return { ...c, data: d, vencido: d <= hoje() }; }
// Monta um documento: linhas que começam com "?" só ficam quando há dado para elas; valores de uma linha não viram linhas novas.
// Etiquetas no começo da linha dizem quando ela entra. Do serviço: [foto], [video], [sofoto], [sovideo], [fotoevideo]. Do evento: [casamento], [15anos], [outros]. Com duas etiquetas, as duas precisam valer.
const ETIQUETA = /^(\s*)((?:\[(?:foto|video|sofoto|sovideo|fotoevideo|casamento|15anos|outros)\] ?)+)/;
export const temEtiqueta = (t) => String(t || "").split("\n").some((l) => ETIQUETA.test(l));
export const EVENTOS = { casamento: "Casamento", "15anos": "15 anos", outros: "Outros eventos" };
export const eventoDe = (tipo) => { const x = norm(tipo || ""); return /casament|noiv|wedding|bodas/.test(x) ? "casamento" : /\b15\b|quinze|debut/.test(x) ? "15anos" : "outros"; };
function porCaso(t, perfil, evento) {
  if (!temEtiqueta(t)) return String(t || ""); const f = perfil !== "filme", v = perfil !== "foto", vale = { foto: f, video: v, sofoto: f && !v, sovideo: v && !f, fotoevideo: f && v, [evento || "casamento"]: true }, n = {};
  return t.split("\n").filter((l) => { const m = l.match(ETIQUETA); return !m || m[2].match(/\w+/g).every((k) => vale[k]); }).map((l) => l.replace(ETIQUETA, "$1").replace(/^(\s*\??(?::\w+[!+]?:\s*)?)(\d+)\.\d+(?= )/, (m, a, c) => `${a}${c}.${(n[c] = (n[c] || 0) + 1)}`)).join("\n");   // refaz 1.1, 1.2… sem buracos
}
export const perfilDe = (ct) => Object.keys(PERFIS).find((k) => PERFIS[k] === servicoDito(ct)) || cfg.perfil;
// Contratos antigos guardaram o serviço com "Só" na frente.
export const servicoDito = (ct) => { const s = String(ct?.servico || "").replace(/^Só /, ""); return s && s[0].toUpperCase() + s.slice(1); };
export const montarTexto = (t, d) => trocarTexto(porCaso(t, d.perfil, d.evento).split("\n").filter((l) => !/^\s*\?/.test(l) || (l.match(/\{(\w+)\}/g) || []).every((k) => d[k.slice(1, -1)])).map((l) => l.replace(/^(\s*)\?/, "$1")).join("\n"), Object.fromEntries(Object.entries(d).map(([k, v]) => [k, ["parcelas", "parcelas_lista", "inclui"].includes(k) ? v : String(v ?? "").replace(/\s*\n\s*/g, " ")])));
export const trocarTexto = (t, d) => String(t || "").replace(/\{(\w+)\}/g, (m, k) => (k in d ? d[k] || "________" : m));

/* ---------- importar ---------- */
export function lerCSV(t) {
  t = t.replace(/^\ufeff/, ""); const l1 = t.split("\n")[0], sep = [";", "\t", ","].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
  const L = []; let r = [], v = "", q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i];
    if (q) { if (x === '"') { if (t[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += x; }
    else if (x === '"') q = true; else if (x === sep) { r.push(v); v = ""; } else if (x === "\n") { r.push(v); L.push(r); r = []; v = ""; } else if (x !== "\r") v += x; }
  if (v || r.length) { r.push(v); L.push(r); }
  const cab = L.shift() || []; return L.filter((x) => x.some((y) => y.trim())).map((x) => Object.fromEntries(cab.map((k, i) => [k.trim(), x[i] ?? ""])));
}
const AP = { nome: ["nome", "cliente", "name"], telefone: ["celular", "whatsapp", "fone", "contato"], email: ["email"], documento: ["cpf", "cnpj", "cpf / cnpj"], nascimento: ["nascimento", "aniversario"], logradouro: ["logradouro", "endereco", "rua"], numero: ["numero", "nº", "n°", "no", "contrato"], total: ["total", "valor"], valor: ["total", "valor total", "valor da parcela"], pago: ["data de pagamento", "data pagamento"], data: ["data do evento", "data"], obs: ["observacao", "notas"], titulo: ["trabalho", "titulo", "nome"], etapa: ["etapa", "coluna"], preco: ["preco"], vencimento: ["vencimento", "data de vencimento", "prazo", "entrega"], cliente: ["cliente", "nome"], descricao: ["titulo", "nome"], contrato: ["contrato", "numero do contrato"], fechado: ["fechamento", "fechado em"], criado: ["criado em", "data de criacao", "data de cadastro"], origem: ["canal"], tipo: ["tipo"] };
export const colunasDe = (ent) => new Set(E[ent].f.flatMap((f) => [f.k, f.nome, ...(AP[f.k] || [])]).map(norm));
export function mapear(ent, linhas) {
  return linhas.map((l) => { const m = Object.fromEntries(Object.entries(l).map(([k, v]) => [norm(k), v])), r = {};
    for (const f of E[ent].f) { const k = [f.k, f.nome, ...(AP[f.k] || [])].map(norm).find((a) => m[a] != null && m[a] !== ""), v = k ? m[k] : ""; r[f.k] = f.t === "money" ? lerValor(v) : f.t === "date" ? lerData(v) : String(v ?? "").trim() || f.pad || (["status", "etapa", "natureza", "conta", "repete"].includes(f.k) ? ops(f)[0] : ""); }
    return r; }).filter((r) => E[ent].f.every((f) => !f.ob || r[f.k]));
}
const chave = (ent, r) => ent === "contratos" ? norm(r.numero) : E[ent].f.filter((f) => f.t !== "area").map((f) => norm(r[f.k] ?? "")).join("|");
// Cliente repetido é o mesmo nome com o mesmo documento, telefone ou e-mail (ou a linha só com o nome), mesmo que os outros campos sejam diferentes.
const contatos = (r) => [["d", r.documento], ["t", r.telefone]].map(([k, v]) => [k, String(v || "").toUpperCase().replace(k === "d" ? /[^0-9A-Z]/g : /\D/g, "")]).concat([["e", norm(r.email || "")]]).filter(([, v]) => v).map(([k, v]) => `${norm(r.nome)}|${k}${v}`);
export function novosDe(ent, linhas) {
  const ok = mapear(ent, linhas), cli = ent === "clientes", tem = new Set(bruto[ent].map((r) => chave(ent, r))), ct = new Set(), nomes = new Set(), guarda = (r) => { nomes.add(norm(r.nome)); contatos(r).forEach((k) => ct.add(k)); };
  if (cli) db.clientes.forEach(guarda);
  return { ok, novos: ok.filter((r) => { const k = chave(ent, r); if (tem.has(k)) return false; if (cli) { const c = contatos(r); if (c.length ? c.some((x) => ct.has(x)) : nomes.has(norm(r.nome))) return false; guarda(r); } return tem.add(k); }).map((r) => op(ent, r)) };
}
