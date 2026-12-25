// O que está liberado para todas as empresas e o que ainda está em teste. Só dados: quem decide é pode(), no nucleo.js.
// "liberada": todas as empresas veem. "teste": aparece só na empresa com "funções em teste" liberadas no painel de Assinantes.
// Isto é diferente de TELAS (ramos.js), que são as telas que cada empresa escolhe mostrar no próprio menu.
// O servidor tem a mesma lista em EM_TESTE (nuvem/_worker.js). Mudou aqui, mude lá: video/testes/recursos.mjs confere as duas.
export const RECURSOS = {
  // telas do menu
  inicio: ["Início", "liberada"], orcamentos: ["Orçamentos", "liberada"], contratos: ["Contratos fechados", "liberada"], agenda: ["Agenda", "liberada"], reunioes: ["Reuniões", "liberada"], clientes: ["Clientes", "liberada"], esteiras: ["Esteira de produtos", "liberada"], vendas: ["Análise de vendas", "liberada"],
  financas: ["Minhas finanças", "liberada"], parcelas: ["Minhas parcelas", "liberada"], analise: ["Análise financeira", "liberada"], producao: ["Produção", "liberada"], conteudo: ["Calendário de conteúdo", "liberada"], prazos: ["Entregas", "liberada"], horas: ["Horas da equipe", "liberada"], avaliacoes: ["Avaliações", "liberada"],
  ferramentas: ["Todas as ferramentas", "liberada"], transcricoes: ["Transcrição", "liberada"], quadros: ["Quadros visuais", "liberada"], galerias: ["Galerias", "liberada"], backup: ["Backup dos cartões", "liberada"],
  produtos: ["Produtos", "liberada"], equipamentos: ["Equipamentos", "liberada"], digitais: ["Contratos digitais", "liberada"], notas: ["Notas", "liberada"], lixeira: ["Lixeira", "liberada"], ajustes: ["Configurações", "liberada"], suporte: ["Suporte", "liberada"],
  // tipos de agência e o que eles usam
  agencias: ["Agência, redes sociais, anúncios e podcast", "liberada"], mensal: ["Contrato mensal", "liberada"], aprovar: ["Aprovação de peças por link", "liberada"],
  // partes que dependem de um serviço de fora e ainda não foram provadas com uma conta de verdade
  ia: ["IA do SYNQ no chat e na transcrição", "teste"], conexao: ["Conexão com Claude e ChatGPT", "teste"],
  infinitepay: ["Recebimento pela InfinitePay", "teste"], mercadopago: ["Recebimento pelo Mercado Pago", "teste"], asaas: ["Recebimento pelo Asaas", "teste"],
};
// Nome que não está na lista conta como teste: nada aparece para as empresas por esquecimento.
export const emTeste = (k) => RECURSOS[k]?.[1] !== "liberada";
