// O papel do contrato: transforma o texto do documento numa folha limpa, com capa, resumo e cláusulas numeradas. O texto continua simples, e é ele que o cliente assina.
// Só entra texto na página (nunca HTML), então o que vier de um formulário não vira código.
import { h } from "./nucleo.js?v=43";
import { vesteFolha, contatos, logotipo } from "../visual.js?v=69";
// Os nomes continuam valendo para os modelos que as empresas já escreveram. O papel hoje não desenha ícones: a leitura é por número e título.
export const ICONES = ["pessoa", "empresa", "camera", "data", "hora", "local", "festa", "play", "drone", "flor", "tela", "moeda", "dinheiro", "calendario", "alerta", "nuvem", "filme", "arquivo", "globo", "escudo", "carta", "balanca", "assinatura", "talher", "equipe", "microfone", "musica", "laser", "celular", "nao", "sim", "foto", "carro", "troca", "porcento", "lista"];
const forte = (t) => String(t).split(/(\*\*[^*]+\*\*)/).map((x) => (/^\*\*[^*]+\*\*$/.test(x) ? h("b", {}, x.slice(2, -2)) : x));
const linha = (t) => { const n = t.match(/^(\d+\.\d+)\s+(.*)$/), c = n ? n[2] : t, r = c.match(/^([A-ZÁÉÍÓÚÂÊÔÃÕÇ][^:.;*]{1,38}:)(\s.*)?$/); return [n && h("b", { class: "num" }, n[1] + " "), r ? [h("b", {}, r[1]), forte(r[2] || "")] : forte(c)]; };
export const ilustrado = (t) => /^\s*(?:\[\w+\] ?)*# \S/.test(t || "");

// Logotipo com as cores dele. Só o branco sem fundo escurece, porque sumiria na folha.
const marca = (o) => logotipo(o.logo, o.empresa, "") || h("strong", {}, o.empresa || "");
export function papel(texto, o = {}) {
  if (!ilustrado(texto)) return String(texto || "").trim() ? cru(texto, o) : h("div", { class: "papel" }, "Documento sem texto.");
  const fotos = (o.fotos || []).filter((x) => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x?.src || "")), foto1 = (n, cl) => fotos[n] && h("img", { class: cl, src: fotos[n].src, alt: "", style: `object-position:50% ${Math.min(100, Math.max(0, Number(fotos[n].y ?? 45) || 0))}%` }), faixa1 = (n) => foto1(n, "faixa0");
  const cx = h("article", { class: "papel ctr" }), V = vesteFolha(cx, o.visual), L = String(texto).replace(/\r/g, "").trim().split("\n"); let sec = cx, gr = null, ul = null, i = 0, partes = 0;
  const solta = () => { gr = ul = null; }, PAR = /^([^:?*.;]{2,26}[:?])\s+(.+)$/, limpo = (x) => x.replace(/\*\*/g, "");
  // "Nome: Ana" vira linha de ficha. Frase comprida com dois-pontos continua frase.
  const par = (x) => { const m = x.match(PAR); return m && !(/[.;]$/.test(m[2]) && x.length > 60) ? m : null; }, fila = (x) => { const m = par(x); return h("p", { class: "fic" }, h("span", {}, m[1].replace(/:$/, "")), " ", h("b", {}, limpo(m[2]))); };
  for (; i < L.length; i++) {
    const t = L[i].trim(); let m;
    if (!t) { if (!/^\s*:/.test(L[i + 1] || "")) solta(); else ul = null; continue; }
    if ((m = t.match(/^# (.*)/))) { solta(); const [a, ...b] = m[1].split(" | "), nome = b.join(" | ").trim(); cx.append(h("header", { class: "capa1" }, fotos[0] && foto1(0, "fundo1"), h("div", {}, h("div", { class: "marca9" }, marca(o)), h("h1", {}, nome ? [h("b", {}, nome), " ", h("span", {}, a)] : h("b", {}, a))))); continue; }
    if ((m = t.match(/^## (.*)/))) { solta(); sec = h("section", { class: "parte" }); partes++; const f = (partes === 5 && faixa1(1)) || (partes === 8 && faixa1(2)); if (f) cx.append(f); sec.append(h("h2", {}, m[1])); cx.append(sec); continue; }
    if ((m = t.match(/^### (.*)/))) { solta(); if (m[1] === "Foro" && fotos[3]) sec.append(faixa1(3)); const c = m[1].match(/^(Cláusula \d+)\s*[·:-]?\s*(.*)$/); sec.append(h("h3", {}, c ? [h("small", {}, c[1]), " ", c[2]] : m[1])); continue; }
    if ((m = t.match(/^> (.*)/))) { solta(); sec.append(h("p", { class: "facil" }, h("b", {}, "Em poucas palavras"), " ", forte(m[1]))); continue; }
    if ((m = t.match(/^~ (.*)/))) { solta(); const P = m[1].split(">").map((x) => x.trim()); sec.append(h("div", { class: "fluxo" }, P.map((x, j) => (j % 2 ? h("i", {}, x) : h("span", {}, h("u"), x.replace(/^:\w+:\s*/, "")))))); continue; }
    if ((m = t.match(/^:(\w+)([!+])?:\s*(.*)/))) {
      ul = null; const cl = m[2] === "!" ? "alvo1" : "gr1", v = m[3]; if (!gr?.classList.contains(cl)) sec.append(gr = h("div", { class: cl }));
      if (cl === "alvo1") { const p = v.match(/^([^:?*]{2,20}[:?])\s+(.+)$/); gr.append(h("div", { class: "it" }, p && h("span", {}, p[1].replace(/:$/, "")), p && " ", h("b", {}, limpo(p ? p[2] : v)))); continue; }
      const n = v.match(/^(\d+\.\d+)\s+(.*)$/), S = []; while (/^\s{2,}\S/.test(L[i + 1] || "")) S.push(L[++i].trim());
      if (!n && par(v) && S.every((x) => !x.startsWith("- ") && par(x))) { gr.append(h("div", { class: "it ficha9" }, [v, ...S].map(fila))); continue; }
      gr.append(h("div", { class: "it" + (n ? "" : " solto") + (!n && !S.length && v.length < 48 ? " curto9" : "") }, n && h("b", { class: "num" }, n[1]), n && " ", h("div", {}, h("p", {}, linha(n ? n[2] : v)), S.map((x) => h("p", { class: x.startsWith("- ") ? "sub2" : null }, linha(x.replace(/^- /, "")))))));
      continue;
    }
    if ((m = t.match(/^- (.*)/))) { gr = null; if (!ul) sec.append(ul = h("ul", { class: "quadro1" })); ul.append(h("li", { class: /^\*\*[^*]+\*\*$/.test(m[1]) ? "tit9" : null }, linha(m[1]))); continue; }
    solta(); sec.append(h("p", {}, linha(t)));
  }
  if (V.frase || V.site || V.insta) cx.append(h("footer", { class: "rodp" }, V.frase && h("p", {}, V.frase), h("p", {}, contatos(V).map((x) => h("span", {}, x[0])))));
  return cx;
}

// Contrato que a empresa colou ou escreveu sem marcação: nenhuma palavra muda, só ganha títulos, itens e fichas.
const CLA = /^(cl[áa]usula\s+(?:\d+|[a-zà-ú]+(?:\s+(?:primeira|segunda|terceira|quarta|quinta|sexta|s[ée]tima|oitava|nona))?)\s?[ªºa]?)\.?(?:\s*[-–—:.)]+\s*(.*)|\s+((?:do|da|dos|das|de)\s.*)|\s*)$/i;
const frase1 = (s) => { s = s.trim(); return s && s === s.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s; };
function cru(texto, o) {
  const cx = h("article", { class: "papel ctr cru1" }), V = vesteFolha(cx, o.visual), L = String(texto).replace(/\r/g, "").split("\n").map((x) => x.trim()), temCl = L.some((x) => CLA.test(x)); let i = L.findIndex(Boolean), sec = null, gr = null, ul = null, dentro = false;
  const solta = () => { gr = ul = null; }, parte = () => sec || (cx.append(sec = h("section", { class: "parte" })), sec), maiusc = (x) => x.length > 3 && x.length < 74 && x === x.toUpperCase() && /[A-ZÀ-Ú]{3}/.test(x) && !/[:;]|\d{3}/.test(x), [tt, ...rs] = String(o.titulo || "").split(" · ");
  let tipo = tt || ""; if (/^(contrato|termo|proposta|acordo|instrumento|aditivo)\b/i.test(L[i] || "") && L[i].length < 90 && !/[:;]/.test(L[i])) { tipo = frase1(L[i]); i++; }
  if (tipo) cx.append(h("header", { class: "capa1" }, h("div", {}, h("div", { class: "marca9" }, marca(o)), h("h1", {}, rs.length ? [h("b", {}, rs.join(" · ")), " ", h("span", {}, tipo)] : h("b", {}, tipo)))));
  for (; i < L.length; i++) {
    const t = L[i]; let m; if (!t) { solta(); continue; }
    if ((m = t.match(CLA))) { solta(); dentro = true; const r = m[2] || m[3] || "", longo = r.length > 90; parte().append(h("h3", {}, h("small", {}, frase1(m[1])), !longo && r && [" ", frase1(r)])); if (longo) sec.append(h("p", {}, forte(r))); continue; }
    if (maiusc(t)) { solta(); if (temCl && dentro) { parte().append(h("h3", {}, frase1(t))); continue; } cx.append(sec = h("section", { class: "parte" }, h("h2", {}, frase1(t)))); continue; }
    if (!temCl && (m = t.match(/^(\d{1,2})\s*[.)ªº–-]+\s*([^\d.][^.;:]{2,70})$/))) { solta(); dentro = true; parte().append(h("h3", {}, h("small", {}, m[1]), " ", frase1(m[2]))); continue; }
    if ((m = t.match(/^(\d{1,2}(?:\.\d{1,2})+|§\s*\d+[ºo°]?|[a-z]\)|[IVX]{1,5}\s*[-–)])\s*[.:–-]*\s+(.+)$/))) { ul = null; if (!gr) parte().append(gr = h("div", { class: "gr1" })); gr.append(h("div", { class: "it" }, h("b", { class: "num" }, m[1]), " ", h("div", {}, h("p", {}, linha(m[2]))))); continue; }
    if ((m = t.match(/^[-•*✓]\s*(.+)$/))) { gr = null; if (!ul) parte().append(ul = h("ul", { class: "quadro1" })); ul.append(h("li", {}, linha(m[1]))); continue; }
    if ((m = t.match(/^([^:?*.;]{2,30}):\s+(.+)$/)) && !dentro && m[2].length < 170) { ul = null; if (!gr?.classList.contains("gfic")) parte().append(gr = h("div", { class: "gr1 gfic" })); gr.append(h("div", { class: "it ficha9" }, h("p", { class: "fic" }, h("span", {}, frase1(m[1])), " ", h("b", {}, m[2])))); continue; }
    solta(); parte().append(h("p", {}, linha(t)));
  }
  if (V.frase || V.site || V.insta) cx.append(h("footer", { class: "rodp" }, V.frase && h("p", {}, V.frase), h("p", {}, contatos(V).map((x) => h("span", {}, x[0]))))); return cx;
}

// Assinaturas presas ao fecho do contrato, para nunca caírem sozinhas numa folha.
export function assinado(doc, assinaturas) {
  if (!doc.classList.contains("ctr")) return [doc, assinaturas]; const S = [...doc.querySelectorAll(".parte")].pop(), ult = S?.lastElementChild; if (!ult) { doc.append(h("section", { class: "parte" }, assinaturas)); return [doc]; }
  let ini = ult; for (let e = ult, n = 0; e && n < 5; e = e.previousElementSibling, n++) if (e.localName === "h3") { ini = e; break; } else if (e.matches(".faixa0,h2")) break;
  if (ini.matches(".gr1,.quadro1") || ini.offsetHeight > 500) { S.append(h("div", { class: "fecho" }, assinaturas)); return [doc]; }
  const L = []; for (let e = ini; e; e = e.nextElementSibling) L.push(e); const cx = h("div", { class: "fecho" }); ini.before(cx); cx.append(...L, assinaturas); return [doc];
}

/* ---------- modelos que já vêm no sistema ---------- */
export const CONTRATO = `[casamento] # Contrato de {servico} | {cliente}
[15anos] # Contrato de {servico}, 15 anos | {aniversariante}
[outros] # Contrato de {servico} | {cliente}

:data!: Data: {data}
:hora!: Horário: {horario}
:local!: Local: {local}
:moeda!: Valor: {total}

> Leia primeiro os quadros como este: eles explicam cada parte em linguagem simples. O quadro ajuda na leitura; o que vale entre as partes é o texto das cláusulas.

## Quem assina

### Contratante

:pessoa: Nome: {cliente}
  CPF/CNPJ: {documento}
  Endereço: {endereco}
  Telefone: {telefone}
  ?E-mail: {email}
?:pessoa: Nome: {cliente2}
  ?CPF: {documento2}
  ?Telefone: {telefone2}
[15anos] :festa+: Aniversariante: {aniversariante}
  [15anos] ?Data de nascimento: {nascimento}

### Contratada

:empresa: Nome: {empresa}
  CPF/CNPJ: {empresa_documento}
  Sede: {empresa_endereco}
  ?Telefone: {empresa_telefone}
  ?E-mail: {empresa_email}
?:camera: Representante legal: {representante}
  ?CPF: {representante_documento}

[casamento] Neste contrato, "contratante" é quem contrata o serviço, seja uma pessoa ou o casal, e "contratada" é a empresa que presta o serviço.
[15anos] Neste contrato, "contratante" é o pai, a mãe ou o responsável que contrata o serviço, "aniversariante" é quem comemora os 15 anos, e "contratada" é a empresa que presta o serviço. O contratante declara ser o responsável legal pela aniversariante.
[outros] Neste contrato, "contratante" é quem contrata o serviço, seja uma pessoa ou uma empresa, e "contratada" é a empresa que presta o serviço.

## O que está contratado

### Cláusula 1 · Serviço, data e local

> A lista abaixo é tudo o que está incluído. O que não estiver nela pode ser contratado à parte, sempre combinado por escrito antes.

{inclui}

:data: Data: {data}
:hora: Horário: {horario}
:local: Local: {local}

:nao: 1.1 Sem compra obrigatória: não é obrigatória a compra de nenhum material extra, como álbuns, fotos impressas ou vídeos adicionais.
:drone: 1.2 Drone: quando fizer parte do pacote, o voo depende do clima e das regras do local. Quem decide se é seguro voar é o piloto.
  - Se for possível, as imagens são feitas.
  - Se não for possível, o valor não é reembolsado, porque a equipe e o equipamento estiveram à disposição.
:flor: 1.3 Decoração: a decoração dos ambientes para as imagens não faz parte deste contrato.
:tela: 1.4 Edição: a contratada decide o tratamento necessário, dentro do estilo profissional já apresentado ao contratante.
  - Pode incluir: correção de cor e ajuste de cortes, dentro do roteiro do evento.
  - Não inclui: mudanças na fisionomia das pessoas ou no ambiente, nem efeitos visuais.
:hora: 1.5 Tempo extra: horas além das contratadas dependem da disponibilidade da equipe e de valor combinado por escrito antes de começarem.
:hora: 1.6 Atrasos no evento: a cobertura começa a contar no horário combinado. Atrasos que não forem causados pela contratada não aumentam as horas contratadas.
:equipe: 1.7 Equipe: a contratada escolhe os profissionais e pode trocar alguém da equipe, mantendo o mesmo nível de qualidade.
:local: 1.8 Regras do local: igrejas e espaços podem limitar flash, luz, drone, circulação e horário. O contratante consulta essas regras, consegue as autorizações e avisa a contratada. O que o local proibir não conta como falha do serviço.
[foto] :foto: 1.9 Fotos: são entregues as fotos selecionadas e tratadas pela contratada. A quantidade só é garantida quando estiver escrita na lista acima.
[video] :musica: 1.10 Músicas do filme: a contratada escolhe a trilha, ouvindo as sugestões do contratante. Redes sociais podem bloquear ou silenciar vídeos com músicas protegidas, e isso não depende da contratada.

## Valor e pagamento

### Cláusula 2 · Quanto, como e quando

> O pagamento da entrada, ou da primeira parcela, garante a data. Se uma parcela atrasar, há multa de 2% e juros, e a entrega fica em espera até o pagamento.

:moeda: Valor total: {total}
:dinheiro: Forma de pagamento: {forma}

{parcelas_lista}

:data: 2.1 Reserva da data: a data só fica reservada depois do pagamento da entrada ou, se não houver entrada, da primeira parcela.
:carro: 2.2 Custos à parte: não estão incluídos no valor, quando forem necessários:
  - Transporte para fora de {cidade}, cidade da contratada;
  - Hotel e hospedagem;
  - Alimentação em viagens;
  - Ingressos ou taxas de locais para captar imagens.
:alerta+: 2.3 Parcela atrasada: incidem sobre ela:
  - Multa de 2% do valor da parcela;
  - Juros de 1% ao mês, contados pelos dias de atraso;
  - Correção pelo IPCA ou pelo índice que o substituir.
:nao+: 2.4 Pausa por atraso: a contratada pode suspender serviços e entregas até que as parcelas vencidas sejam pagas. Continuar trabalhando durante o atraso não significa concordar com ele.

## Prazos, aprovação e entrega

### Cláusula 3 · Do evento até a entrega

[sofoto] > Você vê as fotos com calma na galeria online e pode pedir ajustes uma vez, com tudo o que quiser mudar no mesmo pedido.
[sovideo] > Você recebe uma amostra do filme para assistir com calma e pode pedir ajustes uma vez, com tudo o que quiser mudar no mesmo pedido.
[fotoevideo] > Você vê as fotos e o filme com calma na galeria online e pode pedir ajustes uma vez em cada um, com tudo o que quiser mudar no mesmo pedido.

**Se você aprovar de primeira:**

~ :festa: Evento > 120 dias úteis > :tela: Material na galeria online > até 15 dias > :sim: Aprovação > 5 dias > :arquivo: Entrega

**Se você pedir alterações:**

~ :lista: Pedido de alteração > 15 dias > :tela: Nova amostra > até 15 dias > :sim: Aprovação > 5 dias > :arquivo: Entrega

[sofoto] :foto: 3.1 Alterações: o contratante pode pedir quantas alterações quiser nas fotos, **em um único pedido**. Novos pedidos dependem de acordo entre as partes.
[sovideo] :filme: 3.1 Alterações: o contratante pode pedir quantas alterações quiser no filme, **em um único pedido**. Novos pedidos dependem de acordo entre as partes.
[fotoevideo] :filme: 3.1 Alterações: o contratante pode pedir quantas alterações quiser, **em um único pedido para as fotos e um para o filme**. Novos pedidos dependem de acordo entre as partes.
:alerta: 3.2 Demora na resposta: se o contratante demorar para escolher ou aprovar, a contratada pode ajustar os prazos seguintes conforme sua produção, sem passar de 90 dias para a próxima etapa.
:arquivo: 3.3 O que não é entregue:
  - Imagens descartadas na seleção, que é feita pela contratada conforme o roteiro;
  [foto] - Fotos sem tratamento e arquivos originais da câmera (RAW);
  [video] - Material bruto de vídeo, sem edição;
  [video] - Gravações na íntegra, a não ser que estejam na lista da Cláusula 1.
:nuvem: 3.4 Forma de entrega: é feita por link digital e, quando constar na Cláusula 1, também em pen drive.
:calendario+: 3.5 Recesso: **de 20 de dezembro a 20 de janeiro os prazos ficam parados** e voltam a contar depois desse período.
[foto] :tela: 3.6 Ajustes nas fotos: o pedido pode incluir cor, luz e corte. Retoque de pele ou de corpo e remoção de pessoas ou objetos são combinados à parte.
[foto] :lista: 3.7 Álbum, quando fizer parte do pacote: o contratante escolhe as fotos em até 15 dias, recebe a prévia da montagem e aprova antes da impressão. O prazo da gráfica é informado na aprovação. Depois de aprovado, mudanças têm custo à parte.

### Cláusula 4 · Guarda dos arquivos

> Baixe e guarde seus arquivos em mais de um lugar. A contratada mantém uma cópia por um ano depois do evento.

:nuvem+: Tempo de guarda: as imagens produzidas no evento ficam armazenadas pela contratada por um ano, contado da data do evento.
:alerta: 4.1 Depois do prazo: passado esse ano, a contratada não é mais obrigada a manter os arquivos nem a fornecer novas cópias.
:hora: 4.2 Sem resposta: se o contratante passar mais de 30 dias do prazo sem escolher ou aprovar o material, ele é considerado aprovado, ou a contratada faz a escolha, sem custo além do previsto neste contrato.

## Autorização de uso de imagem

### Cláusula 5 · Onde as imagens podem aparecer

[casamento] > A contratada pode mostrar o trabalho no portfólio e nas redes sociais. Se você não quiser, é só avisar por escrito antes de assinar ou a qualquer momento depois.
[15anos] > Como responsável, você autoriza a contratada a mostrar imagens da aniversariante no portfólio e nas redes sociais. Se você ou ela não quiserem, é só avisar por escrito antes de assinar ou a qualquer momento depois.
[outros] > A contratada pode mostrar o trabalho no portfólio e nas redes sociais. Se você não quiser, é só avisar por escrito antes de assinar ou a qualquer momento depois.

[casamento] O contratante autoriza o uso da sua imagem e voz registradas no evento, nestas condições:
[15anos] O contratante autoriza o uso da sua imagem e voz e, como responsável legal e com a concordância dela, da imagem e voz da aniversariante, registradas no evento e nos ensaios, nestas condições:
[outros] O contratante autoriza o uso da sua imagem e voz registradas no evento, nestas condições:

:dinheiro: De forma gratuita.
:globo: No Brasil e no exterior.
:data: A partir da assinatura deste contrato.
:nao: Sem venda das imagens a terceiros.
:tela+: Para portfólio e divulgação do trabalho da contratada: site, blog, redes sociais, materiais impressos, revistas, concursos e diretórios profissionais, inclusive internacionais.
:alerta: 5.1 Outros usos: qualquer outro uso depende de nova autorização do contratante.
:troca: 5.2 Mudou de ideia: a autorização pode ser cancelada por escrito. A contratada retira o conteúdo dos canais que controla e não faz novas publicações; materiais já impressos ou publicados por terceiros não podem ser recolhidos.
[casamento] :pessoa+: 5.3 Crianças e adolescentes: só aparecem em destaque na divulgação com autorização dos pais ou responsáveis.
[15anos] :escudo+: 5.3 Segurança da aniversariante: na divulgação, a contratada não publica endereço, escola, telefone nem outros dados que permitam localizar a aniversariante, e não usa imagens que a exponham ou constranjam.
[15anos] :pessoa+: 5.4 Outras crianças e adolescentes: só aparecem em destaque na divulgação com autorização dos pais ou responsáveis deles.
[outros] :pessoa+: 5.3 Crianças e adolescentes: só aparecem em destaque na divulgação com autorização dos pais ou responsáveis.

## Direitos autorais

### Cláusula 6 · O que você pode fazer com o material

> O material é seu para guardar, ver e compartilhar. A autoria continua sendo de quem criou.

A contratada autoriza o contratante a usar o material para fins pessoais, com estas regras:

:foto: Dar o crédito à contratada, na imagem ou junto dela, sempre que publicar.
[sofoto] :tela: Não alterar as fotos, como cor, corte e filtros.
[sovideo] :tela: Não alterar o filme, como cor, cortes e trilha.
[fotoevideo] :tela: Não alterar as fotos e o filme, como cor, cortes, filtros e trilha.
:nao: Não vender nem usar para fins comerciais sem autorização.
:balanca: O descumprimento gera as responsabilidades da Lei de Direitos Autorais (Lei 9.610/98).

## Proteção de dados pessoais

### Cláusula 7 · Como seus dados são usados

> Usamos seus dados para cumprir este contrato. Você pode recusar receber divulgação sem nenhum prejuízo ao serviço.

:escudo+: Finalidade: os dados pessoais do contratante são usados para executar este contrato, conforme a Lei Geral de Proteção de Dados (Lei 13.709/18).
:carta: 7.1 Divulgação: o contratante aceita receber contatos e materiais de divulgação da contratada e pode recusar ou cancelar quando quiser.
:troca: 7.2 Consentimento: qualquer consentimento pode ser cancelado a qualquer momento, exceto quanto aos dados necessários para cumprir o contrato ou a lei.
:nao: 7.3 Sem repasse: a contratada não usa os dados para outros fins nem os repassa, a não ser a quem participa da execução deste contrato e na medida necessária.
:lista: 7.4 Seus direitos: o contratante pode pedir informações, correção ou exclusão dos seus dados a qualquer momento.
[15anos] :pessoa+: 7.5 Dados da aniversariante: o contratante autoriza, como responsável, o uso dos dados da aniversariante apenas para executar este contrato.

## Desistência e imprevistos

### Cláusula 8 · Desistência e descumprimento

> Quem desiste, ou descumpre o contrato a ponto de encerrá-lo, paga uma multa. Quanto mais perto do evento, maior ela é, porque a data deixou de ser oferecida a outras pessoas.

:porcento: **Mais de 90 dias antes do evento:** multa de 30% do valor deste contrato.
:porcento: **Com 90 dias ou menos para o evento:** multa de 50% do valor deste contrato.
:balanca: 8.1 Regra igual para todos: ela vale para as duas partes. Quem sofrer prejuízo maior que a multa, inclusive pela reserva da data, pode cobrar a diferença, desde que comprove.
:dinheiro: 8.2 Valores já pagos: o que já foi pago é usado para quitar a multa. O que passar dela é devolvido; o que faltar é cobrado.
:carta+: 8.3 Como avisar: a desistência deve ser avisada por escrito. É a data desse aviso que define qual multa se aplica.

### Cláusula 9 · Imprevistos com a equipe

> Se alguém da equipe não puder trabalhar por um motivo grave, outro profissional assume ou o dinheiro volta.

Se um acidente, doença grave ou falecimento de alguém da contratada impedir o trabalho, no todo ou em parte, a contratada deve:

:equipe: Substituir a equipe por outros profissionais de nível equivalente, avisando o contratante assim que possível;
:dinheiro: Ou devolver o valor do contrato: todo, se nada foi feito, ou na proporção do que deixou de ser feito.
:escudo+: 9.1 Sem multa: atendida uma dessas opções, não há multa, porque o motivo está fora do controle das partes.

## No dia do evento

### Cláusula 10 · Sem vínculo de emprego

:pessoa+: Este contrato é de prestação de serviço e não cria vínculo de emprego entre o contratante e a contratada ou sua equipe.

### Cláusula 11 · Mesa e alimentação da equipe

:talher+: Durante o evento, o contratante oferece a toda a equipe da contratada uma mesa, alimentação e bebida.

### Cláusula 12 · Informações do evento

> Com estes dados em mãos, a equipe chega na hora certa e não perde nenhum momento.

O contratante envia, com pelo menos 15 dias de antecedência, o endereço, o horário e o telefone de:

[casamento] :pessoa: Dia da noiva (maquiagem e cabelo)
[casamento] :pessoa: Dia do noivo (cabelo e barba)
[15anos] :pessoa: Dia da aniversariante (maquiagem e cabelo)
[casamento] :local: Local da recepção
[15anos] :local: Local da festa e, se houver, da missa ou culto
[outros] :local: Local do evento
[casamento] :lista: Cerimonialista
[15anos] :lista: Cerimonialista
[outros] :lista: Responsável pela organização
:microfone: Mestre de cerimônias
[15anos] :equipe: Coreógrafo da valsa
:musica: Banda
:musica: DJ
:flor: Decoração

[15anos] :lista+: O contratante envia também a programação da festa, com o horário de cada momento, como entrada, valsa, troca de sapatos, homenagens, dança com amigos e parabéns, e os nomes de quem participa.
[outros] :lista+: O contratante envia também a programação do evento, com o horário dos momentos principais.

:alerta+: 12.1 Contatos: cabe ao contratante avisar essas pessoas e ter a concordância delas para passar os contatos, que serão usados só para realizar este trabalho.
[casamento] :celular+: 12.2 Pessoa de contato: o contratante indica uma pessoa de contato para o dia, como o cerimonialista ou alguém da família, que possa resolver dúvidas da equipe sem incomodar o casal.
[15anos] :celular+: 12.2 Pessoa de contato: o contratante indica uma pessoa de contato para o dia, como o cerimonialista ou alguém da família, que possa resolver dúvidas da equipe sem incomodar a aniversariante e os pais.
[outros] :celular+: 12.2 Pessoa de contato: o contratante indica uma pessoa de contato para o dia, que possa resolver dúvidas da equipe durante o evento.

### Cláusula 13 · Outros profissionais e equipamentos

> A contratada é a única equipe profissional deste serviço no evento. Convidados podem usar o celular à vontade, sem atrapalhar o trabalho.

:camera: 13.1 Exclusividade: o serviço contratado é exclusivo da contratada. Outros profissionais fazendo o mesmo serviço podem comprometer o resultado e dependem de acordo prévio.
[sofoto] :filme: 13.2 Outra equipe: este contrato é só de fotografia. Se houver equipe de filmagem de outra empresa, o contratante avisa antes, para as duas combinarem como trabalhar sem uma atrapalhar a outra.
[sovideo] :foto: 13.2 Outra equipe: este contrato é só de filmagem. Se houver equipe de fotografia de outra empresa, o contratante avisa antes, para as duas combinarem como trabalhar sem uma atrapalhar a outra.
:celular: 13.3 Convidados: podem fotografar e filmar com seus aparelhos. O uso em excesso e a circulação nas áreas de trabalho da equipe podem prejudicar as imagens.
:laser+: 13.4 Laser: aparelhos de laser podem queimar o sensor das câmeras de forma permanente. Se houver laser no local, a contratada pode parar de gravar na hora e retomar quando o risco acabar. O contratante deve avisar o DJ, a banda e a iluminação.

### Cláusula 14 · Imagens específicas

> Não dá para prometer uma cena, mas a sua lista de prioridades ajuda muito a equipe.

:foto+: Um evento é ao vivo e não se repete, por isso não é possível garantir uma imagem específica.
[15anos] :lista+: 14.1 Lista de prioridades: se houver fotos ou cenas indispensáveis, como com avós, padrinhos, amigos ou a corte da valsa, envie a lista antes da festa para a equipe dar prioridade.
[outros] :lista+: 14.1 Lista de prioridades: se houver fotos ou cenas indispensáveis, como com autoridades, homenageados ou um convidado, envie a lista antes do evento para a equipe dar prioridade.
[casamento] :lista+: 14.1 Lista de prioridades: se houver fotos ou cenas indispensáveis, como com avós, padrinhos ou um convidado, envie a lista antes do evento para a equipe dar prioridade.

## Mudanças e segurança

### Cláusula 15 · Mudança de data

> Precisou mudar a data? Avise o quanto antes para procurarmos juntos um novo dia.

:calendario: 15.1 Nova data: a data pode ser mudada por acordo escrito, conforme a agenda da contratada. Os valores pagos são aproveitados na nova data.
:alerta: 15.2 Força maior: se o evento não puder acontecer por força maior, como calamidade ou proibição das autoridades, ninguém paga multa e as partes combinam nova data. Sem acordo, devolve-se o valor pago, descontado o que já foi realizado.
[casamento] :camera+: 15.3 Ensaio ou pré-wedding, quando fizer parte do pacote: se chover ou o clima impedir, as partes marcam outra data, sem custo, conforme a agenda da contratada.
[15anos] :camera+: 15.3 Ensaio de 15 anos, quando fizer parte do pacote: se chover ou o clima impedir, as partes marcam outra data, sem custo, conforme a agenda da contratada.
[outros] :camera+: 15.3 Ensaio, quando fizer parte do pacote: se chover ou o clima impedir, as partes marcam outra data, sem custo, conforme a agenda da contratada.

### Cláusula 16 · Equipamentos, arquivos e segurança

> A contratada cuida dos arquivos com cópia de segurança. Se mesmo assim algo se perder, devolve a parte do valor que corresponde ao que não puder entregar.

:nuvem: 16.1 Cópia de segurança: a contratada copia o material depois do evento e guarda os arquivos pelo prazo da Cláusula 4.
:dinheiro: 16.2 Perda de material: se uma falha de equipamento, um roubo ou outro problema causar perda de material, a contratada avisa o contratante e devolve o valor proporcional ao que não puder ser entregue.
:camera: 16.3 Dano ao equipamento: quem danificar o equipamento da contratada durante o evento responde pelo conserto ou pela reposição. O contratante ajuda a identificar o responsável.
:escudo: 16.4 Segurança da equipe: se houver ameaça, agressão ou risco à equipe, a contratada pode parar o trabalho até que seja seguro continuar.

## Regras finais

### Cláusula 17 · Cobrança judicial

> Se o caso chegar à Justiça, quem descumpriu o contrato paga as despesas.

:balanca+: Se for preciso cobrar na Justiça, quem descumpriu o contrato paga as custas do processo e os honorários de advogado, no valor de 20%, salvo se o juiz fixar outro.

### Cláusula 18 · Validade e assinatura

> O contrato vale a partir da assinatura. Qualquer mudança é combinada por escrito.

:assinatura+: Este contrato obriga as partes a partir da assinatura, e a desistência segue a Cláusula 8. Mudanças e avisos valem por escrito, inclusive por e-mail ou WhatsApp, nos contatos informados neste contrato. A assinatura à mão ou eletrônica, inclusive pelo gov.br, comprova a vontade e a concordância de quem assina.

### Foro

:balanca+: Fica escolhido o foro de {cidade} para resolver questões deste contrato, com renúncia expressa a qualquer outro, por mais privilegiado que seja.

Por estarem de acordo com todos os termos, as partes assinam este contrato.

{cidade}, {hoje_extenso}`;

export const IMAGEM = `# Termo de uso de imagem | {cliente}

[casamento] > Aqui você decide se {empresa} pode mostrar as suas imagens. Você pode mudar de ideia quando quiser.
[15anos] > Aqui você decide, como responsável, se {empresa} pode mostrar as imagens da aniversariante. Vocês podem mudar de ideia quando quiserem.
[outros] > Aqui você decide se {empresa} pode mostrar as suas imagens. Você pode mudar de ideia quando quiser.

## Quem autoriza

:pessoa: Nome: {cliente}
  CPF/CNPJ: {documento}
[15anos] :festa: Aniversariante: {aniversariante}
:data: Evento: {trabalho}
  Data: {data}

## O que está autorizado

[casamento] Autorizo {empresa} a usar a minha imagem e voz registradas nesse evento, nestas condições:
[15anos] Como responsável legal e com a concordância dela, autorizo {empresa} a usar a imagem e voz da aniversariante, e também as minhas, registradas nesse evento e nos ensaios, nestas condições:
[outros] Autorizo {empresa} a usar a minha imagem e voz registradas nesse evento, nestas condições:

:dinheiro: De forma gratuita.
:globo: No Brasil e no exterior.
:tela+: Para portfólio e divulgação do trabalho: site, blog, redes sociais, materiais impressos, revistas, concursos e diretórios profissionais.
:nao: Sem venda das imagens a terceiros e sem uso que ofenda a honra ou a intimidade.
:alerta: Qualquer outro uso depende de nova autorização.
[15anos] :escudo+: Sem endereço, escola, telefone ou outros dados que permitam localizar a aniversariante.
:troca+: Posso cancelar esta autorização por escrito a qualquer momento. As publicações são retiradas dos canais de {empresa}; materiais já impressos ou publicados por terceiros não podem ser recolhidos.

{cidade}, {hoje_extenso}`;
