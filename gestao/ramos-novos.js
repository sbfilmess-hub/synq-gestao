// Tipos de empresa além de foto e filmagem, no formato de ramos.js. Só dados: nada aqui grava nem abre tela.
// etapas: colunas da Produção (a última é a final). perguntas: questionário do cliente. mensal: o contrato abre em Mensal.
// grupo "outros": aparece em "Outros serviços" na escolha do que a empresa faz. av: aparece também para quem filma ou fotografa.
const BASE = { modelo: "mensal", mensal: true, data: "Data de início", nomeData: "Data de início", local: "", hora: false, ev: "início do trabalho", passou: "O trabalho já começou.", campos: [], tb: [], grupo: "outros" };
export const NOVOS = {
  agencia: { ...BASE, nome: "Agência de marketing", dica: "Redes, anúncios, site e campanhas", prazo: 30, sem: ["esteiras", "backup"],
    tipos: ["Marketing mensal", "Campanha", "Identidade visual", "Site ou página de venda", "Consultoria"], filmes: ["Vídeo final", "Versão vertical", "Anúncio", "Depoimento"],
    campos: [["projeto", "Marca ou campanha", "Padaria Exemplo"], ["canais", "Canais atendidos", "Instagram, Google e site"], ["entregas_mes", "Entregas por mês", "12 posts, 4 vídeos e 1 relatório"], ["rodadas", "Ajustes incluídos por peça", "2 rodadas"], ["aprovador", "Quem aprova", "Nome e telefone"]],
    etapas: ["Planejar", "Criar", "Revisão interna", "Com o cliente", "Pronto"],
    perguntas: ["O que a empresa vende e qual produto dá mais resultado?", "Quem é o cliente ideal?", "O que você espera em 90 dias? Diga um número, se tiver.", "Quais concorrentes você acompanha? Cole os links.", "O que a marca nunca pode falar ou mostrar?", "Onde estão o logotipo, as cores e as fotos? Cole o link da pasta.", "Quem aprova as peças? Nome e telefone.", "Quais datas do seu negócio não podem passar em branco?"] },
  social: { ...BASE, nome: "Social media", dica: "Conteúdo e perfil de outras marcas", prazo: 30, sem: ["esteiras", "backup"],
    tipos: ["Gestão de redes", "Pacote de posts", "Pacote de reels", "Planejamento de conteúdo"], filmes: ["Reels", "Versão final", "Stories"],
    campos: [["perfis", "Perfis atendidos", "Instagram e TikTok da marca"], ["entregas_mes", "Entregas por mês", "12 posts e 8 stories"], ["rodadas", "Ajustes incluídos por peça", "1 rodada"], ["resposta", "Prazo do cliente para responder", "2 dias úteis"], ["fora", "O que não está incluído", "Responder mensagens e anúncios"]],
    etapas: ["Ideia", "Criar", "Com o cliente", "Programado", "Publicado"],
    perguntas: ["Como a marca fala com o cliente? Formal, leve, divertida?", "Quais assuntos pode? E quais não pode?", "Quais perfis você admira? Cole os links.", "Quais dúvidas os seus clientes mais repetem?", "Quais produtos ou serviços entram neste mês?", "Quem pode aparecer nos vídeos? A pessoa já autorizou?", "Quem aprova e em qual horário responde melhor?"] },
  trafego: { ...BASE, nome: "Gestor de tráfego", dica: "Anúncios na Meta, Google e TikTok", prazo: 7, sem: ["esteiras", "backup", "galerias", "transcricoes"],
    tipos: ["Gestão de anúncios", "Campanha avulsa", "Análise de conta", "Consultoria de anúncios"], filmes: ["Anúncio", "Versão vertical"],
    campos: [["plataformas", "Onde anuncia", "Meta e Google"], ["verba", "Verba de anúncio do cliente", "R$ 3.000 por mês, paga direto às plataformas"], ["objetivo", "Objetivo", "Conversas no WhatsApp"], ["pecas_mes", "Peças incluídas por mês", "4 artes; vídeo à parte"], ["relatorio", "Relatório e reunião", "1 por mês, 30 minutos"]],
    etapas: ["Preparar", "Com o cliente", "No ar", "Ajustar", "Encerrada"],
    perguntas: ["Qual produto ou serviço vamos anunciar primeiro?", "Quanto custa e quanto sobra em cada venda?", "Quanto você pode investir por mês em anúncio?", "Quem responde o WhatsApp e em quanto tempo?", "Em qual cidade ou região você atende?", "Já anunciou antes? O que funcionou e o que não funcionou?", "O que conta como resultado para você: conversa, orçamento ou venda?"] },
  conteudo: { ...BASE, hora: true, av: true, nome: "Conteúdo e podcast", dica: "Gravação em lote, episódios e cortes", prazo: 7, data: "Data da gravação", nomeData: "Data da gravação", local: "Local da gravação", ev: "dia da gravação", passou: "A gravação já aconteceu.", sem: ["esteiras"],
    tipos: ["Podcast", "Gravação em lote", "Aula ou curso", "Cortes para redes"], filmes: ["Episódio completo", "Corte vertical", "Chamada", "Aula"],
    campos: [["programa", "Nome do programa ou projeto", "Conversa Exemplo"], ["episodios", "Episódios ou vídeos", "4 por mês"], ["cortes", "Cortes por episódio", "5 verticais com legenda"], ["horas_estudio", "Tempo de gravação incluído", "2 horas por episódio"], ["convidados", "Quem confirma os convidados", "O contratante"]],
    etapas: ["Pauta", "Gravado", "Edição", "Com o cliente", "Entregue"],
    perguntas: ["Qual é o nome do programa e o assunto?", "Quem apresenta e quem são os próximos convidados?", "Os convidados já autorizaram o uso da imagem e da voz?", "Quanto tempo deve ter cada episódio?", "Quantos cortes e em quais formatos?", "Tem vinheta, trilha ou identidade visual? Cole o link.", "Onde será publicado e quem publica?"] },
};
// Como reconhecer o tipo pelo nome do trabalho. Entram antes das regras de ramos.js.
export const JEITO_NOVO = [["trafego", /trafego|anuncio|\bads\b/], ["social", /gestao de redes|social media|pacote de (posts|reels)|planejamento de conteudo/], ["conteudo", /podcast|gravacao em lote|aula|curso|episodio/], ["agencia", /marketing|site|pagina de venda|consultoria/]];
const CORES = ["#7c3aed", "#2b7bd6", "#c77f0a", "#12937f", "#b04a78"];
export const COLUNAS_NOVAS = Object.fromEntries(Object.entries(NOVOS).map(([k, r]) => [k, r.etapas.map((nome, i, L) => ({ nome, cor: CORES[i], ...(i === L.length - 1 ? { final: true } : {}) }))]));
