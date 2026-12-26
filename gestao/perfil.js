// Meu perfil, equipe e uso. As partes das Configurações que cuidam de pessoas e de limites.
import { pode, h, sess, cfg, db, hoje, conta as K, PAPEIS, linkDe } from "./nucleo.js?v=42";
import { ic, bt, toast, tentar, janela, fechar, perguntar, campo, cp, selo, menu, cart, lerFotoLeve, erroEm, parado } from "./ui.js?v=42";
import { iniciais, enviarLink } from "./fichas.js?v=42";
import { abrirSeguranca, erro2, codigo } from "./seguranca.js?v=42";
import { escrever } from "./ajuda.js?v=42";

const eu = () => sess.membros.find((m) => m.id === sess.uid) || {};
const FOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
// A foto da pessoa, ou as iniciais dela.
export const avatar = (m, cl = "") => h("i", { class: "av " + cl }, FOTO.test(m?.foto || "") ? h("img", { src: m.foto, alt: "" }) : iniciais(m?.nome || m?.email || "") || ic("pessoa"));
export const comOlho = (i) => { const b = h("button", { type: "button", class: "olho0", "aria-label": "Mostrar a senha", "aria-pressed": "false", onclick: () => { const v = i.type === "password"; i.type = v ? "text" : "password"; b.setAttribute("aria-pressed", String(v)); } }, ic("olho")); return h("span", { class: "senha0" }, i, b); };

// Cartão com o próprio Salvar: só acende quando algo muda e confirma no lugar do clique.
export function cartForm(i, t, s, corpo, salvar, { sujo = () => {}, pe, rot = "Salvar", pronto = () => true } = {}) {
  const b = h("button", { class: "bt p vai", disabled: true }, rot), acende = () => { sujo(true); b.disabled = !pronto(); b.textContent = rot; };
  return h("form", { class: "bloco crt", novalidate: null, oninput: acende, onchange: acende, onsubmit: async (e) => { e.preventDefault(); if (b.disabled) return; if (await salvar(e.currentTarget)) { sujo(false); b.disabled = true; b.replaceChildren(ic("ok"), "Salvo"); setTimeout(() => { if (b.disabled) b.textContent = rot; }, 1800); } } },
    ...cart(i, t, s, corpo, [pe, b]).childNodes);
}

/* ---------- meu perfil ---------- */
let cx = null, de = "";
export function painelPerfil() {
  if (cx && de === sess.uid && cx.dataset.sujo) return cx; de = sess.uid; const m = eu(), S = new Set(), marca = (k) => (v) => { v ? S.add(k) : S.delete(k); S.size ? (cx.dataset.sujo = 1) : delete cx.dataset.sujo; };
  let foto = m.foto || ""; const C = { nome: campo({ t: "text", ob: 1 }, m.nome || sess.nome), cargo: campo({ t: "text" }, m.cargo || ""), telefone: campo({ t: "tel", k: "telefone" }, m.telefone || "") }; C.nome.in.maxLength = 120; C.cargo.in.maxLength = 60; C.telefone.in.maxLength = 40; C.cargo.in.placeholder = "Editor, fotógrafo, atendimento…"; C.nome.in.autocomplete = "name"; C.telefone.in.autocomplete = "tel";
  const mostra = h("div", { class: "pf-f" }), arq = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true, onchange: async (e) => { e.stopPropagation(); const a = arq.files[0]; arq.value = ""; if (!a) return; try { foto = await quadrada(a); pinta(); mostra.dispatchEvent(new Event("input", { bubbles: true })); } catch { toast("Não consegui ler essa imagem."); } } });
  const pinta = () => mostra.replaceChildren(avatar({ nome: C.nome.ler(), email: sess.email, foto }, "gde"), h("div", {}, h("p", { class: "dir ini" }, bt(foto ? "Trocar foto" : "Enviar foto", () => arq.click()), foto && bt("Remover", () => { foto = ""; pinta(); mostra.dispatchEvent(new Event("input", { bubbles: true })); }, "x")), h("small", { class: "fraco" }, "Aparece para a sua equipe.")), arq); pinta();
  const senha = painelSenha(marca("s"));
  return cx = h("div", { class: "aj4" },
    cartForm("pessoa", "Dados pessoais", "Como a equipe vê você no sistema", [mostra, h("div", { class: "campos" }, cp("Nome", C.nome), cp("Cargo", C.cargo), h("div", { class: "cp" }, h("span", {}, "E-mail"), h("p", { class: "preso" }, sess.email, ic("cadeado")), h("small", { class: "fraco" }, "É o seu acesso. Para trocar, fale com o suporte.")), cp("Telefone", C.telefone))],
      async () => { const x = { nome: C.nome.ler().trim(), cargo: C.cargo.ler().trim(), telefone: C.telefone.ler().trim(), foto }; if (!x.nome) return erroEm(C.nome, "Escreva o seu nome."); return tentar(() => K.perfil(x), "Perfil salvo."); }, { sujo: marca("p") }),
    senha,
    cart("digitais", "Verificação em duas etapas", "Além da senha, um código do seu celular", h("div", { class: "kv" }, h("div", {}, h("span", {}, "Situação"), K.duas.lista().length ? selo("Ligada", "v") : selo("Desligada", "a"))), bt(K.duas.lista().length ? "Gerenciar" : "Ligar agora", abrirSeguranca, "vai")),
    cart("alerta", "Excluir minha conta", "Você perde o acesso ao sistema", h("p", { class: "txt" }, sess.papel === "dono" ? "Antes, baixe a cópia dos seus dados. O suporte confirma com você e só depois apaga, porque a empresa toda depende desta conta." : "O que você cadastrou continua com a empresa. O suporte confirma com você antes de apagar."), h("a", { class: "bt x vai", href: escrever("Excluir minha conta") }, "Pedir exclusão"), "risco1"));
}
const quadrada = async (a) => { const s = await lerFotoLeve(a, 400000), i = new Image(); i.src = s; await i.decode(); const l = Math.min(i.width, i.height), c = h("canvas", { width: 192, height: 192 }); c.getContext("2d").drawImage(i, (i.width - l) / 2, (i.height - l) / 2, l, l, 0, 0, 192, 192); for (let q = .85; q > .3; q -= .12) { const r = c.toDataURL("image/jpeg", q); if (r.length < 28000) return r; } throw new Error("grande"); };
export const abrirPerfil = () => { cx = null; const d = janela("Meu perfil", h("div", { class: "aj4 alto" }, painelPerfil())); d.addEventListener("close", () => (cx = null)); };

const EXIGE = [["8 caracteres ou mais", (s) => s.length >= 8], ["Uma letra", (s) => /[a-z]/i.test(s)], ["Um número", (s) => /\d/.test(s)], ["Diferente da atual", (s, a) => !!s && s !== a]];
const forca = (s) => Math.min(4, !s ? 0 : (s.length >= 8) + (s.length >= 12) + (/[a-z]/.test(s) && /[A-Z]/.test(s)) + /[^A-Za-z0-9]/.test(s) + (/\d/.test(s) && /[a-z]/i.test(s)) - (/^(.)\1+$|1234|senha|abcd/i.test(s) ? 3 : 0));
function painelSenha(sujo) {
  if (!K.temSenha()) return cart("proibido", "Senha", "Você entra com o Google", h("p", { class: "txt" }, "A senha desta conta é a do seu Google. Para trocar, use a página de segurança da sua conta Google."));
  const e = (n, ac) => h("input", { type: "password", autocomplete: ac, "aria-label": n, maxlength: 200 }), a = e("Senha atual", "current-password"), n = e("Nova senha", "new-password"), c = e("Repita a nova senha", "new-password"), erro = h("p", { class: "erro", role: "alert" });
  const barra = h("div", { class: "fcs", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("i")), rot = h("small", { class: "fraco", "aria-live": "polite" }), L = h("ul", { class: "exige" }, EXIGE.map(([t]) => h("li", {}, ic("certo"), t))), igual = h("small", { class: "am" });
  const ok = () => !!a.value && EXIGE.every(([, f]) => f(n.value, a.value)) && n.value === c.value;
  const pinta = () => { const f = n.value ? Math.max(1, forca(n.value)) : 0; barra.dataset.f = f; rot.textContent = ["", "Senha fraca", "Senha razoável", "Senha boa", "Senha forte"][f]; EXIGE.forEach(([, t], i) => L.children[i].classList.toggle("on", !!n.value && t(n.value, a.value))); igual.textContent = c.value && c.value !== n.value ? "As duas senhas estão diferentes." : ""; erro.textContent = ""; };
  const cxs = (t, i, ...k) => h("div", { class: "cp" }, h("span", {}, t), comOlho(i), k), f = cartForm("escudo", "Senha", "Troque de tempos em tempos e não use em outro lugar", [h("div", { class: "campos" }, h("div", { class: "tudo" }, cxs("Senha atual", a)), cxs("Nova senha", n, barra, rot), cxs("Repita a nova senha", c, igual)), L, erro],
    async () => { try { await K.trocarSenha(a.value, n.value, codigo); a.value = n.value = c.value = ""; pinta(); toast("Senha trocada. Se você usa o Claude ou o ChatGPT, conecte de novo."); return true; } catch (x) { console.error("senha", x?.code); erro.textContent = erro2(x); return false; } }, { sujo: (v) => sujo(v && !!(a.value || n.value || c.value)), rot: "Trocar senha", pronto: ok });
  f.addEventListener("input", pinta); return f;
}

/* ---------- equipe ---------- */
const PODE = { gestor: ["Gestor", "Vê e edita tudo, inclusive o financeiro. Não mexe na equipe nem no plano."], producao: ["Produção", "Vê a agenda e as tarefas, sem nenhum valor."], dono: ["Dono", "Faz tudo, inclusive cuidar da equipe e do plano."] };
const escolhe = (ops, atual, muda) => h("div", { class: "opc", role: "radiogroup" }, ops.map(([v, t, s, i]) => h("label", {}, h("input", { type: "radio", name: "opc" + ops.length, value: v, checked: v === atual, onchange: () => muda(v) }), h("span", {}, i && h("i", {}, ic(i)), h("b", {}, t), h("small", {}, s)))));
export { escolhe as opcoes };
// O limite do plano vale para quem assina. No teste grátis, ou se o servidor não responder, o convite segue.
async function semVaga() {
  const v = K.cobranca && await K.cobranca("planoVer", {}).catch(() => null), p = v?.atual && v.planos?.find((x) => x.k === v.atual.plano); if (!p || sess.membros.length < p.pessoas) return false;
  toast(`O plano ${p.nome} vale para ${p.pessoas === 1 ? "1 pessoa" : `até ${p.pessoas} pessoas`}. Para convidar mais gente, mude o plano em Configurações, Seu plano.`, "erro"); return true;
}
export function convidar() {
  let papel = "producao", p = 0; const nome = campo({ t: "text" }, ""), tel = campo({ t: "tel", k: "telefone" }, ""); nome.in.maxLength = 80;
  const passos = h("ol", { class: "pss" }, ["Dados", "Permissões"].map((t, i) => h("li", {}, h("i", {}, String(i + 1)), t))), P = [h("div", { class: "campos" }, cp("Nome da pessoa", nome, 1), cp("WhatsApp, para enviar o convite (opcional)", tel, 1)), escolhe(["producao", "gestor"].map((k) => [k, ...PODE[k]]), papel, (v) => (papel = v))];
  const volta = bt("Voltar", () => vai(0)), sai = bt("Cancelar", () => fechar(d)), ir = h("button", { class: "bt p vai" }), corpo = h("div", { class: "pss-c" }, P);
  const vai = (n) => { const lado = n > p ? 24 : -24; p = n; P.forEach((x, i) => (x.hidden = i !== p)); [...passos.children].forEach((x, i) => { x.className = i < p ? "feito" : i === p ? "on" : ""; x.setAttribute("aria-current", i === p ? "step" : "false"); }); volta.hidden = !p; sai.hidden = !!p; ir.textContent = p ? "Criar convite" : "Avançar"; if (!parado() && d) P[p].animate([{ opacity: 0, transform: `translateX(${lado}px)` }, { opacity: 1, transform: "none" }], { duration: 240, easing: "cubic-bezier(.16,1,.3,1)" }); };
  let d = null; vai(0);
  d = janela("Convidar para a equipe", passos, h("form", { onsubmit: async (e) => { e.preventDefault(); if (!p) { if (!nome.ler().trim()) return erroEm(nome, "Escreva o nome da pessoa."); return vai(1); } if (await semVaga()) return; let c; if (await tentar(async () => { c = await K.convidar(papel); })) { fechar(d); const l = linkDe("?convite=" + c); enviarLink(tel.ler(), l, `Olá, ${nome.ler().trim()}! Você foi convidado para a equipe da ${cfg.empresa || sess.empresa.nome} no SYNQ Gestão. Crie o seu acesso por este link: ${l}\n\nEle funciona uma vez e vence em 7 dias.`, "Convite criado", `Envie este link para ${nome.ler().trim()}. Ele funciona uma vez e vence em 7 dias.`, "Ver o convite"); } } }, corpo, h("div", { class: "pe" }, sai, volta, ir)));
}
export function painelEquipe() {
  const funcao = (m) => { let v = m.papel; const d = janela(`Função de ${m.nome}`, h("form", { onsubmit: async (e) => { e.preventDefault(); if (v === m.papel) return fechar(d); if (await tentar(() => K.papel(m.id, v), "Função alterada.")) fechar(d); } }, escolhe(["producao", "gestor", "dono"].map((k) => [k, ...PODE[k]]), v, (x) => (v = x)), h("div", { class: "pe" }, bt("Cancelar", () => fechar(d), "vai"), h("button", { class: "bt p" }, "Salvar")))); };
  const tira = async (m) => { if (await perguntar(`Remover ${m.nome}?`, "A pessoa perde o acesso na hora. O que ela cadastrou continua aqui.", "Remover", "x")) tentar(() => K.remover(m.id), "Acesso removido."); };
  return cart("clientes", "Pessoas com acesso", sess.membros.length === 1 ? "Por enquanto, só você" : `${sess.membros.length} pessoas`, h("div", { class: "eqp", role: "table", "aria-label": "Equipe" }, h("div", { role: "row", class: "eqp-t" }, ["Pessoa", "E-mail", "Função", ""].map((t) => h("span", { role: "columnheader" }, t))), sess.membros.map((m) => h("div", { role: "row" }, h("span", { role: "cell", class: "pes" }, avatar(m, "a2"), h("span", {}, h("b", {}, m.nome || m.email), h("small", {}, m.cargo || (m.id === sess.uid ? "Você" : "")))), h("span", { role: "cell" }, m.email), h("span", { role: "cell" }, selo(PAPEIS[m.papel], m.papel === "dono" ? "v" : "c")), h("span", { role: "cell" }, m.id !== sess.uid && menu("", "pontos", ["Mudar função", "lapis", () => funcao(m)], ["Remover da equipe", "lixeira", () => tira(m)]))))), null, "sem-pe");
}

/* ---------- uso ---------- */
let usoCx = null, usoDe = "";
export function painelUso() {
  const mes = hoje().slice(0, 7), n = [["clientes", "Pessoas na equipe", sess.membros.length], ["contratos", "Contratos feitos neste mês", db.contratos.filter((c) => (c.fechado || c.criado || "").startsWith(mes)).length], ["orcamentos", "Orçamentos neste mês", db.orcamentos.filter((c) => (c.criado || "").startsWith(mes)).length], ["pessoa", "Clientes cadastrados", db.clientes.length]];
  const quem = sess.uid + sess.empresa?.id; if (!usoCx || usoDe !== quem || !usoCx.isConnected) { usoDe = quem; usoCx = h("div", { class: "uso", "aria-busy": "true" }, [0, 1, 2].map(() => h("div", { class: "osso" }))); ler(); }
  return [(pode("ia") || pode("conexao")) && cart("raio", "Inteligência artificial hoje", "Os limites voltam ao zero todos os dias", usoCx, null, "sem-pe"),
    cart("camadas", "Cadastros", "O que a sua empresa já cadastrou", h("div", { class: "kv" }, n.map(([i, t, v]) => h("div", {}, h("span", {}, ic(i), t), h("b", {}, v.toLocaleString("pt-BR"))))), null, "sem-pe")];
}
async function ler() {
  const c = usoCx; let u; try { u = await K.ia("uso"); } catch (x) { console.error("uso", x.message); c.removeAttribute("aria-busy"); return c.replaceChildren(h("p", { class: "fraco" }, "Não consegui ver o uso agora."), bt("Tentar de novo", () => { c.replaceChildren(...[0, 1, 2].map(() => h("div", { class: "osso" }))); ler(); })); }
  const L = [["Pedidos no chat com a IA", "chat", cfg.iaChat ? "" : "A IA do chat está desligada. Sem ela, o chat funciona do mesmo jeito, com frases mais simples."], ["Registros consultados pelo Claude e pelo ChatGPT", "lidos", ""], ["Cadastros e alterações pelo Claude e pelo ChatGPT", "gravou", ""]].filter(([, k]) => pode(k === "chat" ? "ia" : "conexao"));
  c.removeAttribute("aria-busy"); c.replaceChildren(...L.map(([t, k, aviso]) => { const [v, max] = u[k], p = Math.min(100, v / max * 100); return h("div", { class: p >= 100 ? "cheio" : p >= 80 ? "quase" : "" }, h("p", {}, h("span", {}, t), h("b", {}, v.toLocaleString("pt-BR"), h("small", {}, ` de ${max.toLocaleString("pt-BR")}`))), h("div", { class: "bar1", role: "progressbar", "aria-valuenow": Math.round(p), "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": t }, h("i", { style: `transform:scaleX(${p / 100})` })), aviso && h("small", { class: "fraco" }, aviso)); }));
}
