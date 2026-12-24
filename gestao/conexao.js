// Conexão com o Claude e o ChatGPT. A IA só consulta: quem cuida disso é o servidor (nuvem/_worker.js).
import { DEMO, h, sess, gere, conta } from "./nucleo.js?v=33";
import { bt, janela, fechar, perguntar, tentar, copiar, toast, ic, selo } from "./ui.js?v=33";
const ENDERECO = "https://synqgestao.com.br/ia";
const PASSOS = {
  Claude: ["Abra o Claude, no site ou no programa, e entre em Conectores, nas configurações.", "Escolha adicionar um conector personalizado, dê o nome SYNQ Gestão e cole o endereço acima.", "Clique em Conectar. O SYNQ abre e pergunta se você autoriza.", "Pronto. Pergunte, por exemplo: o que tenho para receber neste mês?"],
  ChatGPT: ["Abra o ChatGPT no computador e procure Aplicativos e conectores, nas configurações.", "Ligue o modo de desenvolvedor, se ele aparecer, e crie um conector com o nome SYNQ Gestão e o endereço acima.", "Escolha entrar com OAuth e clique em Conectar. O SYNQ abre e pergunta se você autoriza.", "Dependendo do seu plano, o ChatGPT não libera conectores próprios. Quem decide isso é a OpenAI."],
};
const VE = ["Agenda e trabalhos marcados", "Orçamentos e contratos, com valores", "Parcelas e contas", "Trabalhos em produção", "Nome, telefone e e-mail dos clientes"], NAO = ["Criar, mudar ou apagar qualquer coisa", "Enviar mensagens ou cobranças", "Ver CPF, endereço ou sua chave Pix", "Abrir fotos, filmes ou o seu Google Drive"];
const listas = () => h("div", { class: "duo1 ia-l" }, [["A IA pode ver", VE, "certo"], ["A IA não pode", NAO, "proibido"]].map(([t, L, i]) => h("div", {}, h("h3", {}, t), h("ul", {}, L.map((x) => h("li", {}, ic(i), x))))));
let cx = null, app = "Claude", de = "";
export function painelIA() {
  const quem = sess.uid + (sess.empresa?.id || ""); if (cx && de === quem) return cx; de = quem;
  const ab = h("div", { class: "troca" }), ps = h("ol", { class: "ia-p" }), ls = h("div", {}, h("p", { class: "carrega" }, h("i"), "Vendo as conexões…"));
  const pinta = () => { ab.replaceChildren(...Object.keys(PASSOS).map((k) => h("button", { type: "button", class: k === app ? "on" : "", "aria-pressed": String(k === app), onclick: () => { app = k; pinta(); } }, k))); ps.replaceChildren(...PASSOS[app].map((t) => h("li", {}, t))); };
  const ler = async () => { let L; try { L = (await conta.ia("conexoes")).lista; } catch (x) { console.error("conexões", x.message); return ls.replaceChildren(h("p", { class: "fraco" }, "Não consegui ver as conexões agora. "), bt("Tentar de novo", ler)); }
    ls.replaceChildren(...(L.length ? L.map((c) => h("div", { class: "linha" }, h("span", {}, h("b", {}, c.app), h("small", {}, `${c.nome || "Alguém da equipe"}, desde ${new Date(c.criado).toLocaleDateString("pt-BR")}. Último uso em ${new Date(c.usado).toLocaleDateString("pt-BR")}.`)), h("span", { class: "dir" }, c.minha && selo("Sua", "v"), bt("Desconectar", async () => { if (await perguntar(`Desconectar o ${c.app}?`, "Ele para de ver os dados na hora. Você pode conectar de novo depois.", "Desconectar", "x")) if (await tentar(() => conta.ia("desconectar", { id: c.id }), "Desconectado.")) ler(); }, "x")))) : [h("p", { class: "fraco" }, "Nenhuma conexão ainda.")])); };
  pinta(); ler();
  return cx = h("div", { class: "ia0" }, h("section", { class: "bloco" }, h("div", { class: "bt0" }, h("h2", {}, "Claude e ChatGPT")), h("p", { class: "txt" }, "Pergunte sobre a sua empresa direto na IA que você já usa. É grátis no SYNQ e só funciona depois que você autoriza."),
    h("div", { class: "ia-e" }, h("code", {}, ENDERECO), bt("Copiar", () => copiar(ENDERECO, "Endereço copiado."), "p", "copiar")), ab, ps),
    h("section", { class: "bloco" }, listas(), h("p", { class: "fraco" }, "O que a IA consulta passa a ser tratado também pela Anthropic (Claude) ou pela OpenAI (ChatGPT), pelas regras da sua conta lá.")),
    h("section", { class: "bloco" }, h("div", { class: "bt0" }, h("h2", {}, "Conexões ativas"), h("button", { class: "limpar", onclick: ler }, "Atualizar")), ls));
}
// A IA mandou a pessoa para cá com um pedido no endereço. Nada é liberado sem o clique em Autorizar.
const CAMPOS = ["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "state", "scope", "resource"];
export function autorizar() {
  const q = new URLSearchParams(location.search); if (!q.has("ia")) return; const p = Object.fromEntries(CAMPOS.filter((k) => q.has(k)).map((k) => [k, q.get(k)])); history.replaceState(null, "", location.pathname + (DEMO ? "?demo" : "") + location.hash);
  let nome = "", local = false; try { const x = new URL(p.redirect_uri); nome = /(^|\.)claude\.(ai|com)$/.test(x.hostname) ? "Claude" : x.hostname === "chatgpt.com" ? "ChatGPT" : ""; if (/^(localhost|127\.0\.0\.1)$/.test(x.hostname)) { local = true; nome = "programa deste computador"; } } catch {}
  if (!nome) return toast("Este pedido de conexão não é válido. Comece de novo pela IA.", "erro"); if (!gere()) return void janela("Conexão com IA", h("p", { class: "txt" }, "Só o dono e os gestores podem conectar uma IA aos dados da empresa."));
  const d = janela(local ? "Autorizar um programa?" : `Autorizar o ${nome}?`, h("p", { class: "txt" }, h("b", {}, local ? "Um programa neste computador" : `O ${nome}`), " quer consultar os dados de ", h("b", {}, sess.empresa.nome), ". Autorize apenas se foi você quem pediu agora."), listas(), h("p", { class: "fraco" }, "Você desconecta quando quiser em Configurações, Claude e ChatGPT."),
    h("div", { class: "pe" }, bt("Agora não", () => fechar(d), "vai"), bt("Autorizar", async () => { if (DEMO) return toast("Na demonstração, nada é conectado."); await tentar(async () => { const r = await conta.ia("conceder", { pedido: p }, true); cx = null; location.assign(r.ir); }); }, "p")));
}
