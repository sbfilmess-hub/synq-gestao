// O papel do contrato: transforma o texto do documento no visual de contrato ilustrado. O texto continua simples, e é ele que o cliente assina.
// Só entra texto na página (nunca HTML), então o que vier de um formulário não vira código.
import { h } from "./nucleo.js?v=22";
const N = "http://www.w3.org/2000/svg", s = (t, a, ...k) => { const e = document.createElementNS(N, t); for (const x in a) e.setAttribute(x, a[x]); e.append(...k); return e; };
const D = {
  pessoa: "M12 11a4 4 0 100-8 4 4 0 000 8zM4.5 21v-1.500A5.5 5.5 0 0110 14h4a5.5 5.5 0 015.5 5.500V21M12 14v3M10.5 14l1.5 2 1.5-2",
  empresa: "M4 21V6l8-3v18M12 9h8v12M2.5 21h19M7 9h2M7 13h2M7 17h2M15 13h2M15 17h2", camera: "M4 7.500h3.500L9 5h6l1.5 2.500H20a1.5 1.5 0 011.5 1.500v9a1.5 1.5 0 01-1.5 1.500H4A1.5 1.5 0 012.5 18V9A1.5 1.5 0 014 7.500zM12 17a3.8 3.8 0 100-7.6 3.8 3.8 0 000 7.600z",
  data: "M4 5.500h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4", hora: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.5 2", local: "M12 21.500s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  festa: "M3 21l5.5-13 7.5 7.500zM12 5c1.5-1.5 1-2.5.500-3M16 9c2-2 3.5-1.5 5-1M15 5.500l2-2M19 13l2 .500M19 3.500h.010M6.5 13l4.5 4.5", play: "M7 4v16l13-8z",
  drone: "M9 10h6v4H9zM9 11L5 7M15 11l4-4M9 13l-3 4M15 13l3 4M2.5 7h5M16.5 7h5M11 14v2.500h2V14", flor: "M12 13a2 2 0 100-4 2 2 0 000 4zM12 9c-3-6 3-6 0 0zM14 11c6-3 6 3 0 0zM10 11c-6-3-6 3 0 0zM12 13v8M12 18c-2 0-3.5-1-4-2.500M12 20c2 0 3.5-1 4-2.5",
  tela: "M3 4h18v12H3zM9 20h6M12 16v4M10.5 7.500v5l4-2.500z", moeda: "M12 21a9 9 0 100-18 9 9 0 000 18zM14.8 9c-.5-1-1.5-1.5-2.8-1.5-1.6 0-2.8.8-2.8 2.2 0 3 5.8 1.5 5.8 4.5 0 1.4-1.3 2.3-3 2.3-1.5 0-2.6-.6-3-1.700M12 6v1.500M12 16.500V18",
  dinheiro: "M2.5 6.500h19v11h-19zM12 15a3 3 0 100-6 3 3 0 000 6zM5.5 12h.010M18.5 12h.010", calendario: "M4 5.500h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h.010M12 14h.010M16 14h.010M8 17h.010M12 17h.010",
  alerta: "M12 3.500L2.5 20h19zM12 10v4.500M12 17.300h.010", nuvem: "M7 18.500a4.5 4.5 0 01-.500-9 6 6 0 0111.5 1 4 4 0 01-.500 8z", filme: "M3 5h18v14H3zM7 5v14M17 5v14M3 9.500h4M3 14.500h4M17 9.500h4M17 14.500h4M10.5 9.500v5l4-2.500z", arquivo: "M6 2.500h8l5 5V21.500H6zM14 2.500V8h5M10.5 11.500v5l4-2.500z",
  globo: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18", escudo: "M12 2.500l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6zM8.5 12l2.5 2.5 4.5-5", carta: "M3 5.500h18v13H3zM3 6.500l9 7 9-7", balanca: "M12 3v18M7 21h10M4 6.500h16M4 6.500L1.5 13h5zM20 6.500L17.5 13h5zM1.5 13a2.5 2.5 0 005 0M17.5 13a2.5 2.5 0 005 0",
  assinatura: "M5 2.500h14v19H5zM8.5 7h7M8.5 10.500h7M8 17c1.5-3 2.5-3 2.5-1s1.5 1.5 2.5 0 1.5 1 3 .500", talher: "M7 3v6a2.5 2.5 0 01-5 0V3M4.5 3v18M17 21v-8M17 13c-2.5 0-3.5-2-3.5-5s1.5-5 3.5-5 3.5 2 3.5 5-1 5-3.5 5z", equipe: "M12 9.500a3 3 0 100-6 3 3 0 000 6zM7 20v-3a5 5 0 0110 0v3M5 11.500a2.2 2.2 0 100-4.400M19 11.500a2.2 2.2 0 110-4.400M2 18v-1.500a3 3 0 013-3M22 18v-1.500a3 3 0 00-3-3",
  microfone: "M9 4.500a3 3 0 016 0v6a3 3 0 01-6 0zM5.5 10.500a6.5 6.5 0 0013 0M12 17v4M8.5 21h7", musica: "M9 18V5.500l11-2.500v12.500M9 18a2.7 2.7 0 11-5.4 0 2.7 2.7 0 015.4 0zM20 15.500a2.7 2.7 0 11-5.4 0 2.7 2.7 0 015.4 0z", laser: "M3 21l9-9M5 21.500l-2.5-2.500M14 10l1-1M17 2.500V6M21.5 7H18M20.5 3.500L18 6M12.5 4.500L14 6M19.5 11.500L18 10",
  celular: "M7 2.500h10v19H7zM10.5 18.500h3", nao: "M12 21a9 9 0 100-18 9 9 0 000 18zM8.5 8.500l7 7M15.5 8.500l-7 7", sim: "M12 21a9 9 0 100-18 9 9 0 000 18zM8 12.500l2.7 2.700L16 9.5", foto: "M3 4.500h18v15H3zM8 11a2 2 0 100-4 2 2 0 000 4zM3.5 18l6-5 3 2.5 4-4.5 4.5 5", carro: "M4 16v-4l2-5.500h12l2 5.500v4M3 16h18M7 19.500a1.5 1.5 0 001.5-1.500v-2h-3v2A1.5 1.5 0 007 19.500zM17 19.500a1.5 1.5 0 001.5-1.500v-2h-3v2a1.5 1.5 0 001.5 1.500zM4.5 12h15",
  troca: "M4 9a8 8 0 0114-3l2 2M20 4v4h-4M20 15a8 8 0 01-14 3l-2-2M4 20v-4h4", porcento: "M12 21a9 9 0 100-18 9 9 0 000 18zM15.5 8.500l-7 7M9 9.500h.010M15 14.500h.010", lista: "M5 3h14v18H5zM8.5 8h.010M8.5 12h.010M8.5 16h.010M11.5 8h4.500M11.5 12h4.500M11.5 16h4.5",
};
export const ICONES = Object.keys(D);
const icone = (n) => s("svg", { viewBox: "0 0 24 24", class: "ci", "aria-hidden": "true" }, s("path", { d: D[n] || D.lista }));
// Arabesco dourado que separa as partes, como no contrato original.
const arabesco = (v) => s("svg", { viewBox: "0 0 600 34", class: "arab" + (v ? " vira" : ""), "aria-hidden": "true" }, s("path", { d: "M20 31C8 31 3 24 3 16S9 3 17 3s13 5 13 12-5 9-9 8M20 31H580M580 31c12 0 17-7 17-15S591 3 583 3s-13 5-13 12 5 9 9 8" }), s("circle", { cx: 17, cy: 17, r: 3.5 }), s("circle", { cx: 583, cy: 17, r: 3.5 }));
const ramo = (cl) => { const p = "M0 0C-13-15-15-36 0-54 15-36 13-15 0 0M0-6V-40", f = (x, y, k, r) => s("g", { transform: `translate(${x} ${y}) rotate(${r}) scale(${k})` }, ...[0, 60, 120, 180, 240, 300].map((a) => s("path", { d: p, transform: `rotate(${a})` })), ...[20, 80, 140, 200, 260, 320].map((a) => s("path", { d: "M0 0v-19", transform: `rotate(${a})` })), s("circle", { r: 4 })), l = (x, y, r, k = 1) => s("path", { d: "M0 0C16-8 22-26 16-46-2-38-10-18 0 0M0 0L13-36", transform: `translate(${x} ${y}) rotate(${r}) scale(${k})` });
  return s("svg", { viewBox: "0 0 320 300", class: "ramo " + (cl || ""), "aria-hidden": "true" }, s("path", { d: "M20 292C90 262 150 230 190 176S262 70 300 22M190 176c-40 8-80 2-112-22M236 112c26 10 44 26 60 52" }), f(150, 214, 1.15, 12), f(238, 152, .85, 40), f(84, 158, .7, 0), l(268, 66, 20), l(282, 46, -40, .9), l(298, 24, 0, .8), l(60, 274, 60, .9), l(52, 280, -60, .9), l(286, 156, 100, .8), l(214, 236, 110, 1)); };

const forte = (t) => String(t).split(/(\*\*[^*]+\*\*)/).map((x) => (/^\*\*[^*]+\*\*$/.test(x) ? h("b", {}, x.slice(2, -2)) : x));
const linha = (t) => { const n = t.match(/^(\d+\.\d+)\s+(.*)$/), c = n ? n[2] : t, r = c.match(/^([A-ZÁÉÍÓÚÂÊÔÃÕÇ][^:.;*]{1,38}:)(\s.*)?$/); return [n && h("b", { class: "num" }, n[1] + " "), r ? [h("b", {}, r[1]), forte(r[2] || "")] : forte(c)]; };
export const ilustrado = (t) => /^\s*(?:\[\w+\] ?)*# \S/.test(t || "");

// Logotipo sem fundo vira branco sobre a capa escura. Com fundo, aparece como é.
function marca(o) {
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(o.logo || "")) return h("strong", {}, o.empresa || "");
  const i = h("img", { src: o.logo, alt: o.empresa || "" }), ver = () => { try { const c = h("canvas", { width: 12, height: 12 }), x = c.getContext("2d"); x.drawImage(i, 0, 0, 12, 12); if ([0, 11 * 4, 11 * 12 * 4].some((p) => x.getImageData(0, 0, 12, 12).data[p + 3] < 20)) i.classList.add("vaz0"); } catch {} };
  i.addEventListener("load", ver); if (i.complete && i.naturalWidth) ver(); return i;
}
export function papel(texto, o = {}) {
  if (!ilustrado(texto)) return h("div", { class: "papel" }, texto || "Documento sem texto.");
  const fotos = (o.fotos || []).filter((x) => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x?.src || "")), foto1 = (n, cl) => fotos[n] && h("img", { class: cl, src: fotos[n].src, alt: "", style: `object-position:50% ${Math.min(100, Math.max(0, Number(fotos[n].y ?? 45) || 0))}%` }), faixa1 = (n) => foto1(n, "faixa0");
  const cx = h("article", { class: "papel ctr" }), L = String(texto).replace(/\r/g, "").trim().split("\n"); let sec = cx, gr = null, ul = null, i = 0, partes = 0;
  const solta = () => { gr = ul = null; };
  for (; i < L.length; i++) {
    const t = L[i].trim(); let m;
    if (!t) { if (!/^\s*:/.test(L[i + 1] || "")) solta(); else ul = null; continue; }
    if ((m = t.match(/^# (.*)/))) { solta(); const f = fotos[0]; cx.append(h("header", { class: "capa1" + (f ? " foto" : "") }, f ? foto1(0, "fundo1") : ramo("ouro"), h("div", {}, marca(o), h("h1", {}, m[1])))); continue; }
    if ((m = t.match(/^## (.*)/))) { solta(); sec = h("section", { class: "parte" }); if (partes++) cx.append((partes === 5 && faixa1(1)) || (partes === 8 && faixa1(2)) || arabesco(partes % 2)); sec.append(h("h2", {}, m[1])); if (partes % 4 === 2) sec.append(ramo()); cx.append(sec); continue; }
    if ((m = t.match(/^### (.*)/))) { solta(); if (m[1] === "Foro" && fotos[3]) sec.append(faixa1(3)); const c = m[1].match(/^(Cláusula \d+)\s*[·:-]?\s*(.*)$/); sec.append(h("h3", {}, c ? [h("small", {}, c[1]), c[2]] : m[1])); continue; }
    if ((m = t.match(/^> (.*)/))) { solta(); sec.append(h("p", { class: "facil" }, h("b", {}, "Em poucas palavras"), forte(m[1]))); continue; }
    if ((m = t.match(/^~ (.*)/))) { solta(); const P = m[1].split(">").map((x) => x.trim()); sec.append(h("div", { class: "fluxo" }, P.map((x, j) => { const n = x.match(/^:(\w+):\s*(.*)/); return j % 2 ? h("i", {}, x) : h("span", {}, icone(n ? n[1] : "play"), n ? n[2] : x); }))); continue; }
    if ((m = t.match(/^:(\w+)([!+])?:\s*(.*)/))) {
      ul = null; const cl = m[2] === "!" ? "alvo1" : "gr1"; if (!gr?.classList.contains(cl)) sec.append(gr = h("div", { class: cl }));
      const c = h("div", {}, h("p", {}, linha(m[3]))); while (/^\s{2,}\S/.test(L[i + 1] || "")) { const x = L[++i].trim(); c.append(h("p", { class: x.startsWith("- ") ? "sub2" : null }, linha(x.replace(/^- /, "")))); }
      gr.append(h("div", { class: "it" + (m[2] === "+" ? " todo" : "") }, icone(m[1]), c)); continue;
    }
    if ((m = t.match(/^- (.*)/))) { gr = null; if (!ul) sec.append(ul = h("ul", { class: "quadro1" })); ul.append(h("li", {}, linha(m[1]))); continue; }
    solta(); sec.append(h("p", {}, linha(t)));
  }
  return cx;
}

// Assinaturas presas ao fecho do contrato, para nunca caírem sozinhas numa folha.
export function assinado(doc, assinaturas) {
  const ult = doc.classList.contains("ctr") && [...doc.querySelectorAll(".parte > p")].pop(); if (!ult) return [doc, assinaturas];
  let ini = ult; for (let e = ult, n = 0; e && n < 5; e = e.previousElementSibling, n++) if (e.localName === "h3") { ini = e; break; } else if (e.matches(".faixa0")) break;
  const L = []; for (let e = ini; e; e = e.nextElementSibling) L.push(e); const cx = h("div", { class: "fecho" }); ini.before(cx); cx.append(...L, assinaturas); return [doc];
}

/* ---------- modelos que já vêm no sistema ---------- */
export const CONTRATO = `[casamento] # Contrato de {servico}
[15anos] # Contrato de {servico} · 15 anos
[outros] # Contrato de {servico}

> Este contrato foi escrito para ser entendido. Cada cláusula importante começa com um resumo como este. O resumo ajuda na leitura; o que vale entre as partes é o texto das cláusulas.

## Quem?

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

:data!: {data}
:hora!: {horario}
:local!: {local}

:nao: 1.1 Não é obrigatória a compra de nenhum material extra, como álbuns, fotos impressas ou vídeos adicionais.
:drone: 1.2 Drone: quando fizer parte do pacote, o voo depende do clima e das regras do local. Quem decide se é seguro voar é o piloto.
  - Se for possível, as imagens são feitas.
  - Se não for possível, o valor não é reembolsado, porque a equipe e o equipamento estiveram à disposição.
:flor: 1.3 A decoração dos ambientes para fotografar e filmar não faz parte deste contrato.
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

:moeda!: Quanto? **{total}**
:dinheiro!: Forma? {forma}

{parcelas_lista}

:data: 2.1 A data só fica reservada depois do pagamento da entrada ou, se não houver entrada, da primeira parcela.
:carro: 2.2 Não estão incluídos no valor, quando forem necessários:
  - Transporte para fora da cidade da contratada;
  - Hotel e hospedagem;
  - Alimentação em viagens;
  - Ingressos ou taxas de locais para fotografar e filmar.
:alerta+: 2.3 Se houver atraso no pagamento de uma parcela, incidem sobre ela:
  - Multa de 2% do valor da parcela;
  - Juros de 1% ao mês, contados pelos dias de atraso;
  - Correção pelo IPCA ou pelo índice que o substituir.
:nao+: 2.4 A contratada pode suspender serviços e entregas até que as parcelas vencidas sejam pagas. Continuar trabalhando durante o atraso não significa concordar com ele.

## Prazos, aprovação e entrega

### Cláusula 3 · Do evento até a entrega

[sofoto] > Você vê as fotos com calma na galeria online e pode pedir ajustes uma vez, com tudo o que quiser mudar no mesmo pedido.
[sovideo] > Você recebe uma amostra do filme para assistir com calma e pode pedir ajustes uma vez, com tudo o que quiser mudar no mesmo pedido.
[fotoevideo] > Você vê as fotos e o filme com calma na galeria online e pode pedir ajustes uma vez em cada um, com tudo o que quiser mudar no mesmo pedido.

**Se você aprovar de primeira:**

~ :festa: Evento > 120 dias úteis > :tela: Material na galeria online > até 15 dias > :sim: Aprovação > 5 dias > :arquivo: Entrega

**Se você pedir alterações:**

~ :lista: Pedido de alteração > 15 dias > :tela: Nova amostra > até 15 dias > :sim: Aprovação > 5 dias > :arquivo: Entrega

[sofoto] :foto: 3.1 O contratante pode pedir quantas alterações quiser nas fotos, **em um único pedido**. Novos pedidos dependem de acordo entre as partes.
[sovideo] :filme: 3.1 O contratante pode pedir quantas alterações quiser no filme, **em um único pedido**. Novos pedidos dependem de acordo entre as partes.
[fotoevideo] :filme: 3.1 O contratante pode pedir quantas alterações quiser, **em um único pedido para as fotos e um para o filme**. Novos pedidos dependem de acordo entre as partes.
:alerta: 3.2 Se o contratante demorar para escolher ou aprovar, a contratada pode ajustar os prazos seguintes conforme sua produção, sem passar de 90 dias para a próxima etapa.
:arquivo: 3.3 Não são entregues:
  - Imagens descartadas na seleção, que é feita pela contratada conforme o roteiro;
  [foto] - Fotos sem tratamento e arquivos originais da câmera (RAW);
  [video] - Material bruto de vídeo, sem edição;
  [video] - Gravações na íntegra, a não ser que estejam na lista da Cláusula 1.
:nuvem: 3.4 A entrega é feita por link digital e, quando constar na Cláusula 1, também em pen drive.
:calendario+: 3.5 **De 20 de dezembro a 20 de janeiro os prazos ficam parados** e voltam a contar depois desse período.
[foto] :tela: 3.6 Ajustes nas fotos: o pedido pode incluir cor, luz e corte. Retoque de pele ou de corpo e remoção de pessoas ou objetos são combinados à parte.
[foto] :lista: 3.7 Álbum, quando fizer parte do pacote: o contratante escolhe as fotos em até 15 dias, recebe a prévia da montagem e aprova antes da impressão. O prazo da gráfica é informado na aprovação. Depois de aprovado, mudanças têm custo à parte.

### Cláusula 4 · Guarda dos arquivos

> Baixe e guarde seus arquivos em mais de um lugar. A contratada mantém uma cópia por um ano depois do evento.

:nuvem+: As imagens produzidas no evento ficam armazenadas pela contratada por um ano, contado da data do evento.
:alerta: 4.1 Depois desse prazo, a contratada não é mais obrigada a manter os arquivos nem a fornecer novas cópias.
:hora: 4.2 Se o contratante passar mais de 30 dias do prazo sem escolher ou aprovar o material, ele é considerado aprovado, ou a contratada faz a escolha, sem custo além do previsto neste contrato.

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
:alerta: 5.1 Qualquer outro uso depende de nova autorização do contratante.
:troca: 5.2 A autorização pode ser cancelada por escrito. A contratada retira o conteúdo dos canais que controla e não faz novas publicações; materiais já impressos ou publicados por terceiros não podem ser recolhidos.
[casamento] :pessoa+: 5.3 Crianças e adolescentes só aparecem em destaque na divulgação com autorização dos pais ou responsáveis.
[15anos] :escudo+: 5.3 Na divulgação, a contratada não publica endereço, escola, telefone nem outros dados que permitam localizar a aniversariante, e não usa imagens que a exponham ou constranjam.
[15anos] :pessoa+: 5.4 Outras crianças e adolescentes só aparecem em destaque na divulgação com autorização dos pais ou responsáveis deles.
[outros] :pessoa+: 5.3 Crianças e adolescentes só aparecem em destaque na divulgação com autorização dos pais ou responsáveis.

## Direitos autorais

### Cláusula 6 · O que você pode fazer com o material

> O material é seu para guardar, assistir e compartilhar. A autoria continua sendo de quem criou.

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

:escudo+: Os dados pessoais do contratante são usados para executar este contrato, conforme a Lei Geral de Proteção de Dados (Lei 13.709/18).
:carta: 7.1 O contratante aceita receber contatos e materiais de divulgação da contratada e pode recusar ou cancelar quando quiser.
:troca: 7.2 Qualquer consentimento pode ser cancelado a qualquer momento, exceto quanto aos dados necessários para cumprir o contrato ou a lei.
:nao: 7.3 A contratada não usa os dados para outros fins nem os repassa, a não ser a quem participa da execução deste contrato e na medida necessária.
:lista: 7.4 O contratante pode pedir informações, correção ou exclusão dos seus dados a qualquer momento.
[15anos] :pessoa+: 7.5 O contratante autoriza, como responsável, o uso dos dados da aniversariante apenas para executar este contrato.

## Regras gerais

### Cláusula 8 · Desistência e descumprimento

> Quem desiste, ou descumpre o contrato a ponto de encerrá-lo, paga uma multa. Quanto mais perto do evento, maior ela é, porque a data deixou de ser oferecida a outras pessoas.

:porcento: **Mais de 90 dias antes do evento:** multa de 30% do valor deste contrato.
:porcento: **Com 90 dias ou menos para o evento:** multa de 50% do valor deste contrato.
:balanca: 8.1 A regra vale para as duas partes. Quem sofrer prejuízo maior que a multa, inclusive pela reserva da data, pode cobrar a diferença, desde que comprove.
:dinheiro: 8.2 O que já foi pago é usado para quitar a multa. O que passar dela é devolvido; o que faltar é cobrado.
:carta+: 8.3 A desistência deve ser avisada por escrito. É a data desse aviso que define qual multa se aplica.

### Cláusula 9 · Imprevistos com a equipe

Se um acidente, doença grave ou falecimento de alguém da contratada impedir o trabalho, no todo ou em parte, a contratada deve:

:equipe: Substituir a equipe por outros profissionais de nível equivalente, avisando o contratante assim que possível;
:dinheiro: Ou devolver o valor do contrato: todo, se nada foi feito, ou na proporção do que deixou de ser feito.
:escudo+: 9.1 Atendida uma dessas opções, não há multa, porque o motivo está fora do controle das partes.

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

:alerta+: 12.1 Cabe ao contratante avisar essas pessoas e ter a concordância delas para passar os contatos, que serão usados só para realizar este trabalho.
[casamento] :celular+: 12.2 O contratante indica uma pessoa de contato para o dia, como o cerimonialista ou alguém da família, que possa resolver dúvidas da equipe sem incomodar o casal.
[15anos] :celular+: 12.2 O contratante indica uma pessoa de contato para o dia, como o cerimonialista ou alguém da família, que possa resolver dúvidas da equipe sem incomodar a aniversariante e os pais.
[outros] :celular+: 12.2 O contratante indica uma pessoa de contato para o dia, que possa resolver dúvidas da equipe durante o evento.

### Cláusula 13 · Outros profissionais e equipamentos

> A contratada é a única equipe profissional deste serviço no evento. Convidados podem usar o celular à vontade, sem atrapalhar o trabalho.

:camera: 13.1 A contratada tem exclusividade no serviço contratado. Outros profissionais fazendo o mesmo serviço podem comprometer o resultado e dependem de acordo prévio.
[sofoto] :filme: 13.2 Este contrato é só de fotografia. Se houver equipe de filmagem de outra empresa, o contratante avisa antes, para as duas combinarem como trabalhar sem uma atrapalhar a outra.
[sovideo] :foto: 13.2 Este contrato é só de filmagem. Se houver equipe de fotografia de outra empresa, o contratante avisa antes, para as duas combinarem como trabalhar sem uma atrapalhar a outra.
:celular: 13.3 Convidados podem fotografar e filmar com seus aparelhos. O uso em excesso e a circulação nas áreas de trabalho da equipe podem prejudicar as imagens.
:laser+: 13.4 Aparelhos de laser podem queimar o sensor das câmeras de forma permanente. Se houver laser no local, a contratada pode parar de gravar na hora e retomar quando o risco acabar. O contratante deve avisar o DJ, a banda e a iluminação.

### Cláusula 14 · Imagens específicas

:foto+: Um evento é ao vivo e não se repete, por isso não é possível garantir uma imagem específica.
[15anos] :lista+: 14.1 Se houver fotos ou cenas indispensáveis, como com avós, padrinhos, amigos ou a corte da valsa, envie a lista antes da festa para a equipe dar prioridade.
[outros] :lista+: 14.1 Se houver fotos ou cenas indispensáveis, como com autoridades, homenageados ou um convidado, envie a lista antes do evento para a equipe dar prioridade.
[casamento] :lista+: 14.1 Se houver fotos ou cenas indispensáveis, como com avós, padrinhos ou um convidado, envie a lista antes do evento para a equipe dar prioridade.

### Cláusula 15 · Mudança de data

> Precisou mudar a data? Avise o quanto antes para procurarmos juntos um novo dia.

:calendario: 15.1 A data pode ser mudada por acordo escrito, conforme a agenda da contratada. Os valores pagos são aproveitados na nova data.
:alerta: 15.2 Se o evento não puder acontecer por força maior, como calamidade ou proibição das autoridades, ninguém paga multa e as partes combinam nova data. Sem acordo, devolve-se o valor pago, descontado o que já foi realizado.
[casamento] :camera+: 15.3 Ensaio ou pré-wedding, quando fizer parte do pacote: se chover ou o clima impedir, as partes marcam outra data, sem custo, conforme a agenda da contratada.
[15anos] :camera+: 15.3 Ensaio de 15 anos, quando fizer parte do pacote: se chover ou o clima impedir, as partes marcam outra data, sem custo, conforme a agenda da contratada.
[outros] :camera+: 15.3 Ensaio, quando fizer parte do pacote: se chover ou o clima impedir, as partes marcam outra data, sem custo, conforme a agenda da contratada.

### Cláusula 16 · Equipamentos, arquivos e segurança

> A contratada cuida dos arquivos com cópia de segurança. Se mesmo assim algo se perder, devolve a parte do valor que corresponde ao que não puder entregar.

:nuvem: 16.1 A contratada faz uma cópia de segurança do material depois do evento e guarda os arquivos pelo prazo da Cláusula 4.
:dinheiro: 16.2 Se uma falha de equipamento, um roubo ou outro problema causar perda de material, a contratada avisa o contratante e devolve o valor proporcional ao que não puder ser entregue.
:camera: 16.3 Quem danificar o equipamento da contratada durante o evento responde pelo conserto ou pela reposição. O contratante ajuda a identificar o responsável.
:escudo: 16.4 Se houver ameaça, agressão ou risco à equipe, a contratada pode parar o trabalho até que seja seguro continuar.

### Cláusula 17 · Cobrança judicial

:balanca+: Se for preciso cobrar na Justiça, quem descumpriu o contrato paga as custas do processo e os honorários de advogado, no valor de 20%, salvo se o juiz fixar outro.

### Cláusula 18 · Validade e assinatura

:assinatura+: Este contrato obriga as partes a partir da assinatura, e a desistência segue a Cláusula 8. Mudanças e avisos valem por escrito, inclusive por e-mail ou WhatsApp, nos contatos informados neste contrato. A assinatura à mão ou eletrônica, inclusive pelo gov.br, comprova a vontade e a concordância de quem assina.

### Foro

:balanca+: Fica escolhido o foro de {cidade} para resolver questões deste contrato, com renúncia expressa a qualquer outro, por mais privilegiado que seja.

Por estarem de acordo com todos os termos, as partes assinam este contrato.

:local!: {cidade}, {hoje_extenso}`;

export const IMAGEM = `# Termo de uso de imagem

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

:local!: {cidade}, {hoje_extenso}`;
