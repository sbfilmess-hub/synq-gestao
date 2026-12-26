// "Como funciona": cada tela tem um tutorial animado, com uma cena curta por função. É desenhado na hora, sem vídeo para baixar.
// Cena: [título, explicação, tipo, ...dados]. O que está entre “ ” e os nomes de botão existem na tela: video/testes/tutorial.mjs confere.
import { h, brl } from "./nucleo.js?v=41";
import { ic, bt, janela } from "./ui.js?v=41";
export const CENAS = {
  inicio: [
    ["Veja o que pede atenção", "Em “Precisa de você” aparece o que está parado: contrato sem assinatura, parcela vencida, entrega chegando. Toque para resolver.", "acao", "Contrato de Ana Lima|Esperando assinatura", "Lembrar", "Parado", "Lembrado"],
    ["Peça pelo chat", "Toque em “Pedir” e escreva como se falasse com alguém. O sistema prepara, você confere e toca em “Confirmar”.", "conversa", "Pedir", "e:Marca reunião com a Ana sexta às 15h", "c:Reunião com Ana, sexta, 15h. Posso salvar?", "e:Confirmar"],
    ["Ache qualquer coisa", "“Buscar” encontra cliente, contrato, tarefa e tela pelo nome, pelo telefone ou pelo número.", "busca", "Buscar", "ana", "Ana Lima|Cliente", "Reunião com Ana|Sexta, 15h", "Estúdio Sol|Contrato 12"],
    ["Escolha os seus atalhos", "Em “Editar”, marque o que você mais usa. Fica sempre no topo do Início.", "marca", "Salvar", "Novo orçamento", "Nova receita", "Nova tarefa"],
    ["Acompanhe a meta do mês", "“Vendas do mês” mostra quanto já vendeu e quanto falta para a sua meta.", "grafico", "Vendas do mês", 18400, 30, 45, 38, 62, 55, 86]],
  orcamentos: [
    ["Anote um pedido novo", "Toque em “Novo” e preencha nome, telefone, data e valor. O pedido entra na primeira coluna.", "form", "Salvar", "Orçamento salvo", "Nome do cliente|Ana Lima", "Telefone|(11) 90000-0000", "Valor|R$ 4.800,00"],
    ["Arraste conforme a conversa anda", "Cada coluna é uma fase da venda. Arraste o cartão para a próxima e você sabe quem espera resposta.", "quadro", "Ana Lima|R$ 4.800,00", "Novos", "Follow Up", "Fechados"],
    ["Peça os dados do cliente", "Em “Formulário do cliente”, envie um link. A pessoa preenche no celular e os dados entram sozinhos no contrato.", "conversa", "Formulário do cliente", "e:Olá Ana! Preencha os seus dados aqui", "c:Pronto, enviei!"],
    ["Vendeu? Vire contrato", "“Fechar contrato” leva cliente, data e valor para o contrato, sem digitar de novo.", "acao", "Ana Lima|R$ 4.800,00", "Fechar contrato", "Em conversa", "Fechado"],
    ["Não fechou? Guarde o motivo", "“Marcar como perdido” pergunta por que não deu certo. A Análise de vendas mostra os motivos mais comuns.", "acao", "Estúdio Sol|R$ 2.100,00", "Marcar como perdido", "Em conversa", "Perdido"]],
  contratos: [
    ["Crie um contrato", "Em “Novo contrato”, escolha o cliente, o produto e como ele vai pagar. O sistema calcula as parcelas.", "form", "Criar contrato", "Contrato e parcelas criados", "Cliente|Ana Lima", "Produto|Completo", "Pagamento|Entrada + parcelas"],
    ["Gere o documento", "“Gerar documento do contrato” monta o texto com os dados que você já cadastrou. Confira antes de enviar.", "arquivo", "Contrato de Ana Lima", "Dados do cliente", "Valores e parcelas", "Cláusulas do seu trabalho"],
    ["Receba assinado pelo celular", "Envie o link. A pessoa lê, assina com o dedo e a cópia assinada volta para você.", "assina"],
    ["Entregue tudo em um link só", "Na “Área do cliente”, a pessoa acompanha contrato, parcelas, etapas e entrega. Não precisa de senha.", "conversa", "Criar link", "e:Olá Ana! Acompanhe tudo por aqui", "c:Que prático! Já abri."],
    ["Veja quem ainda deve", "A coluna “Deve” mostra o que falta receber em cada contrato. Toque na linha para ver as parcelas.", "busca", "Cliente, título ou número", "ana", "Ana Lima|Deve R$ 2.400,00", "Estúdio Sol|Quitado", "Loja Azul|Deve R$ 900,00"]],
  agenda: [
    ["Marque um compromisso", "Toque no dia ou em “Novo agendamento”. Dá para marcar hora, local e quem vai.", "agenda", 16, "Ana Lima, 15h"],
    ["Veja só o que interessa", "Ligue e desligue os tipos: “Trabalhos”, “Reuniões”, “Entregas” e outros.", "marca", "", "Trabalhos", "Reuniões", "Entregas"],
    ["Junte com o Google Agenda", "Em “Conectar”, entre com a conta da empresa. O que você marcar aqui aparece lá, e o contrário também.", "acao", "Google Agenda|Conta da empresa", "Conectar", "Desligado", "Conectado"],
    ["Ache uma data rápido", "Busque por nome, cliente ou local, sem precisar passar mês por mês.", "busca", "Nome, cliente ou local", "sol", "Estúdio Sol|12 de março", "Ana Lima|16 de março", "Loja Azul|20 de março"]],
  reunioes: [
    ["Marque a reunião", "Em “Nova reunião”, escolha a pessoa, o dia e a hora. Ela entra também na Agenda.", "form", "Salvar", "Reunião marcada", "Título|Alinhamento", "Cliente|Ana Lima", "Data e hora|Sexta, 15h"],
    ["Crie o link da chamada", "Com o Google Agenda conectado, marque “Criar link do Google Meet”. Também dá para colar o link de outro aplicativo.", "marca", "Salvar", "Criar link do Google Meet"],
    ["Envie o convite", "“Copiar convite” traz o dia, a hora e o link prontos para colar no WhatsApp.", "conversa", "Copiar convite", "e:Nossa reunião é sexta, às 15h. Link: meet…", "c:Combinado!"],
    ["Confirme quem respondeu", "Quem ainda não respondeu fica em “Aguardando”. Toque em “Confirmar” quando a pessoa disser que vai.", "acao", "Ana Lima|Sexta, 15h", "Confirmar", "Aguardando", "Confirmada"]],
  clientes: [
    ["Cadastre um cliente", "Em “Novo cliente”, só o nome é obrigatório. O CEP preenche o endereço sozinho.", "form", "Salvar", "Cliente salvo", "Nome|Ana Lima", "Telefone|(11) 90000-0000", "CEP|01001-000"],
    ["Deixe o cliente se cadastrar", "“Link de cadastro” gera um link para a pessoa preencher os dados e escolher o pacote. Tudo chega pronto para você.", "conversa", "Link de cadastro", "e:Olá Ana! Faça o seu cadastro e escolha o seu pacote", "c:Escolhi o Completo!"],
    ["Traga a sua lista", "“Importar” lê a sua planilha e mostra quantos clientes achou antes de salvar. Quem já existe não entra repetido.", "arquivo", "clientes.xlsx", "48 clientes encontrados", "3 já estavam cadastrados", "45 novos importados"],
    ["Veja a história de cada um", "Toque no nome para ver contratos, parcelas, documentos e conversas em um lugar só.", "busca", "Buscar", "ana", "Ana Lima|2 contratos", "Estúdio Sol|1 contrato", "Loja Azul|3 contratos"]],
  esteiras: [
    ["Pense no próximo trabalho", "Uma esteira é a ordem do que você oferece: por exemplo, ensaio, evento e álbum. Crie em “Nova esteira”.", "form", "Salvar", "Esteira criada", "Nome|Depois do evento", "Primeira oferta|Álbum", "Próxima oferta|Ensaio de 1 ano"],
    ["Veja a quem oferecer", "Em “Oportunidades”, o sistema mostra cada cliente e a “Próxima oferta” que combina com ele.", "lista", "Oportunidades", "Ana Lima|Próxima oferta: álbum|Hoje", "Estúdio Sol|Próxima oferta: ensaio|Em 10 dias"],
    ["Transforme em orçamento", "Toque em “Criar orçamento” e o cliente já entra no quadro de Orçamentos.", "acao", "Ana Lima|Álbum, R$ 1.600,00", "Criar orçamento", "Oferta", "Criado"]],
  vendas: [
    ["Veja quanto vendeu", "Escolha o período no topo. “Ver composição” abre cada venda que formou o número.", "grafico", "Vendas no período", 24600, 35, 48, 40, 70, 58, 92],
    ["Defina a sua meta", "Em “Mudar metas”, diga quanto quer vender por mês. O Início mostra o quanto falta.", "form", "Salvar metas", "Meta salva", "Vendas no mês|R$ 20.000,00", "Contratos no mês|5"],
    ["Descubra de onde vêm", "“Desempenho por origem” compara indicação, Instagram e outros. Assim você sabe onde vale investir.", "grafico", "Indicação vende mais", 14200, 88, 54, 32],
    ["Entenda o que não fechou", "“Por que não fechou” soma os motivos que você marcou nos orçamentos perdidos.", "grafico", "Motivos anotados", 0, 72, 45, 24]],
  financas: [
    ["Entrou, saiu e sobrou", "Os três números do topo mudam com o período escolhido. Toque em “Ver composição” para ver de onde vieram.", "grafico", "Sobrou no mês", 8300, 40, 52, 35, 66, 74, 90],
    ["Anote um gasto", "“Nova despesa” pede descrição, valor e vencimento. Se ainda não pagou, ela fica como pendente.", "form", "Salvar", "Despesa salva", "Descrição|Aluguel de lente", "Valor|R$ 350,00", "Vencimento|10/03"],
    ["Separe empresa e pessoal", "Marque a conta de cada lançamento. Em “Empresa e pessoal”, escolha qual quer ver.", "marca", "", "Empresa", "Pessoal"],
    ["Olhe para a frente", "Ligue “Mostrar previsto” para somar o que ainda vai entrar e sair nos próximos meses.", "marca", "", "Mostrar previsto"]],
  parcelas: [
    ["Dê baixa quando receber", "Toque em “Registrar pagamento” na parcela, escolha a data e a forma. O recibo fica pronto.", "acao", "Ana Lima, parcela 2|R$ 1.200,00", "Registrar pagamento", "Pendente", "Paga"],
    ["Cobre com um toque", "“Cobrar pelo WhatsApp” mostra quem precisa de aviso hoje, com a mensagem pronta. Ela sai do seu número, quando você tocar em enviar.", "conversa", "Cobrar pelo WhatsApp", "e:Olá Ana! A parcela 2 vence amanhã", "c:Obrigada, já paguei!"],
    ["Adie uma parcela", "Em “Adiar vencimento”, escolha a data nova. Dá para mover também as próximas e avisar o cliente.", "agenda", 24, "Nova data"],
    ["Confira o extrato do banco", "Baixe o extrato no site do banco e use “Importar extrato do banco”. O sistema acha as parcelas pagas e você confere antes de salvar.", "arquivo", "extrato.ofx", "Pix de Ana: parcela 2", "Pix do Estúdio Sol: entrada", "Tarifa do banco: despesa"],
    ["Ache o que está atrasado", "Filtre por “Vencidas”, “Pendentes” ou “Pagas” e veja o total de cada uma.", "busca", "Nome, contrato ou valor", "loja", "Loja Azul|Vencida há 3 dias", "Ana Lima|Paga", "Estúdio Sol|Pendente"]],
  analise: [
    ["Veja o ano inteiro", "“Evolução” mostra mês a mês o que entrou e o que saiu, sem as contas pessoais.", "grafico", "Resultado do ano", 39070, 35, 55, 42, 68, 61, 80, 95],
    ["Saiba para onde vai o dinheiro", "“Despesas por categoria” ordena do maior gasto para o menor.", "grafico", "Equipamento gasta mais", 9400, 90, 62, 40, 22],
    ["Calcule o imposto", "Na “Calculadora de impostos”, informe a alíquota e veja uma estimativa do período. Confirme com o seu contador.", "form", "Salvar", "Estimativa pronta", "Alíquota|6%", "Receitas do período|R$ 20.000,00"],
    ["Mande para o contador", "“Baixar PDF” gera o relatório do período, pronto para enviar.", "arquivo", "Relatório financeiro", "Receitas", "Despesas", "Resultado"]],
  producao: [
    ["Veja em que pé está cada trabalho", "Arraste o cartão de uma etapa para a outra. O cliente acompanha a mudança na área dele.", "quadro", "Filme de Ana Lima|Entrega em 12 dias", "Seleção", "Edição", "Entregue"],
    ["Crie uma tarefa", "Em “Nova tarefa”, diga o que fazer, para quem e até quando.", "form", "Salvar", "Tarefa criada", "Título|Editar teaser", "Responsável|Bruno", "Data de entrega|20/03"],
    ["Conte o tempo", "“Contar tempo” liga o cronômetro. Toque de novo para parar. Depois você vê quanto cada etapa demora.", "acao", "Editar teaser|Bruno", "Contar tempo", "Parado", "Contando"],
    ["Receba as alterações no ponto certo", "O cliente assiste ao vídeo e comenta no momento exato. O pedido vira tarefa, com o tempo marcado.", "video", "Trocar a música aqui"],
    ["Organize a fila", "Em “Fila”, veja tudo em ordem de entrega. Use “Prioridade” e “Responsável” para filtrar.", "lista", "Fila", "Filme de Ana Lima|Bruno|Hoje", "Fotos da Loja Azul|Carla|Em 3 dias"]],
  conteudo: [
    ["Planeje a peça", "Em “Nova peça”, escolha cliente, data e formato, e escreva a legenda.", "form", "Salvar", "Peça criada", "Cliente|Loja Azul", "Formato|Carrossel", "Data|12/03"],
    ["Veja o mês inteiro", "Cada peça fica no dia em que vai ao ar. Assim você enxerga os dias vazios.", "agenda", 12, "Carrossel da Loja Azul"],
    ["Repita sem refazer", "“Repetir” copia a mesma peça para as próximas semanas.", "marca", "Repetir", "Semana 1", "Semana 2", "Semana 3"],
    ["Peça a aprovação por link", "“Enviar para aprovar” gera um link. O cliente aprova ou pede ajuste em cada peça, sem senha.", "conversa", "Enviar para aprovar", "e:Olá! As peças da semana estão aqui", "c:Aprovei todas!"]],
  prazos: [
    ["Saiba o que entregar primeiro", "A lista já vem em ordem de data. Use “Atrasadas” e “Próximos 7 dias” para focar no urgente.", "lista", "Pendentes", "Filme de Ana Lima|Entrega|Em 2 dias", "Fotos da Loja Azul|Entrega|Em 5 dias"],
    ["Marque como entregue", "Terminou? Toque em “Entregue” e o trabalho sai da lista de pendentes.", "acao", "Filme de Ana Lima|Entrega em 2 dias", "Entregue", "Pendente", "Concluída"],
    ["Acrescente uma entrega", "Em “Nova entrega”, coloque o que é, para quem e a data combinada.", "form", "Salvar", "Entrega criada", "Título|Álbum impresso", "Cliente|Ana Lima", "Data de entrega|28/03"]],
  horas: [
    ["Veja as horas da equipe", "As horas vêm do cronômetro da Produção. Escolha a semana ou o mês no topo.", "grafico", "Horas na semana", 0, 45, 60, 52, 80, 38],
    ["Compare por trabalho", "“Por trabalho” mostra quais serviços tomam mais tempo. Ajuda a definir o preço certo.", "grafico", "Filme toma mais tempo", 0, 92, 58, 30],
    ["Leve para a planilha", "“Exportar” baixa as horas do período para você conferir ou pagar a equipe.", "arquivo", "horas.csv", "Horas por pessoa", "Horas por trabalho"]],
  avaliacoes: [
    ["Peça na hora certa", "Quando o trabalho é entregue, ele aparece em “Hora de pedir”. Toque em “Pedir avaliação” e envie o link.", "conversa", "Pedir avaliação", "e:Olá Ana! Como foi a sua experiência?", "c:Nota 5! Amei o resultado."],
    ["Leia e aproveite", "As respostas ficam em “Avaliações recebidas”. “Copiar” leva o texto para as suas redes, se a pessoa deixou publicar.", "lista", "Copiar", "Ana Lima|Amei o resultado|Nota 5", "Loja Azul|Muito profissionais|Nota 5"],
    ["Lembre quem esqueceu", "Quem não respondeu fica em “Esperando resposta”. Toque em “Enviar de novo”.", "acao", "Estúdio Sol|Enviado há 5 dias", "Enviar de novo", "Esperando", "Enviado"],
    ["Ganhe indicações", "No fim da avaliação, o cliente pode indicar um amigo. A indicação aparece aqui para você chamar.", "lista", "Indicações", "Carla, amiga de Ana|Quer fotos de família|Nova"]],
  ferramentas: [
    ["Encontre a ferramenta", "Escreva o que precisa em “Buscar ferramenta” e abra com um toque.", "busca", "Buscar ferramenta", "trans", "Transcrição|Vídeo em texto", "Quadros visuais|Ideias e cenas", "Backup dos cartões|Cópia conferida"],
    ["Filtre por assunto", "Use “Criação”, “Arquivos” e “Clientes” para ver só o que combina com a tarefa.", "marca", "", "Criação", "Arquivos", "Clientes"]],
  transcricoes: [
    ["Transforme vídeo em texto", "Toque em “Escolher arquivo”. Tudo é feito no seu computador: o vídeo não é enviado para lugar nenhum.", "arquivo", "entrevista.mp4", "Falas com o tempo certo", "Quem está falando", "Texto pronto para editar"],
    ["Ensine os nomes", "Antes de começar, escreva os nomes em “Nomes que aparecem”. Eles saem com a grafia certa.", "form", "Transcrever", "Transcrição pronta", "Nomes que aparecem|Ana, Bruno, Dona Cida", "Idioma falado|Português"],
    ["Ache a fala", "Procure uma palavra e toque nela: o vídeo vai direto para aquele momento.", "video", "“Foi o dia mais feliz”"],
    ["Monte a história", "Em “Roteiros”, toque em “Criar histórias”. Compare os caminhos, escolha um e ajuste as falas.", "quadro", "Fala de Ana|12 segundos", "Falas", "Abertura", "Final"],
    ["Faça cortes para as redes", "Em “Cortes”, “Gerar dos momentos” separa os melhores trechos. Ajuste legenda e formato e baixe.", "arquivo", "corte vertical", "Legenda na tela", "Formato 9:16", "Vídeo pronto"]],
  quadros: [
    ["Comece por um modelo", "Escolha referências, mapa mental, funil de vídeos ou cenas. Ou faça do zero em “Novo quadro”.", "marca", "Criar quadro", "Direção visual", "Mapa mental", "Cena por cena"],
    ["Ligue as ideias", "Arraste para mover. Puxe a bolinha da borda de um item até o outro para ligar os dois.", "mapa", "Ideia", "Cena", "Música"],
    ["Mostre para o cliente", "Em “Compartilhar”, ligue o link. A pessoa vê o quadro inteiro, mas não muda nada.", "conversa", "Compartilhar", "e:Olá Ana! Veja a direção que pensei", "c:Adorei as cores!"]],
  galerias: [
    ["Use o seu Google Drive", "Em “Conectar Google Drive”, entre com a conta da empresa. As fotos e os filmes ficam guardados no seu Drive.", "acao", "Google Drive|Conta da empresa", "Conectar Google Drive", "Desligado", "Conectado"],
    ["Crie a galeria", "Em “Nova galeria”, escolha o cliente e a capa. A data e o local vêm do contrato.", "form", "Criar galeria", "Galeria criada", "Cliente|Ana Lima", "Data|12/03", "Local|Santos"],
    ["Coloque fotos e filmes", "Toque em “Adicionar arquivos” e escolha do computador ou do celular. Deixe a tela aberta até terminar.", "arquivo", "120 fotos e 1 filme", "Fotos enviadas", "Filme enviado", "Galeria no ar"],
    ["Envie para o cliente", "“Copiar link do cliente” traz o endereço da galeria, com a sua marca. A pessoa assiste e baixa.", "conversa", "Copiar link do cliente", "e:Olá Ana! A sua galeria está pronta", "c:Ficou lindo!"]],
  backup: [
    ["Escolha o cartão", "No computador, com Chrome ou Edge, toque em “Escolher cartão” e aponte para o cartão da câmera.", "arquivo", "Cartão 1", "214 arquivos encontrados", "64 GB"],
    ["Escolha onde guardar", "Em “Escolher disco”, aponte um ou mais discos. O mais seguro é copiar para dois.", "marca", "", "Disco 1", "Disco 2"],
    ["Copie e confira", "“Copiar e conferir” lê cada arquivo de volta para ter certeza de que está igual.", "arquivo", "Copiando", "214 de 214 copiados", "Todos conferidos", "Backup conferido"],
    ["Só apague depois do aviso", "Espere aparecer “Backup conferido” antes de limpar o cartão.", "acao", "Cartão 1|214 arquivos", "Copiar e conferir", "Não apague", "Conferido"]],
  produtos: [
    ["Cadastre o que você vende", "Em “Novo produto”, escreva o nome, o preço e o que está incluído.", "form", "Salvar", "Produto salvo", "Nome|Completo", "Preço|R$ 4.800,00", "Horas|8"],
    ["Use em todo lugar", "O produto entra com um toque no orçamento e no contrato, já com o preço e a descrição.", "acao", "Completo|R$ 4.800,00", "Usar", "Produto", "No contrato"],
    ["Deixe o cliente escolher", "Os seus produtos aparecem no “Link de cadastro”, em Clientes. A pessoa escolhe o pacote sozinha.", "marca", "", "Essencial", "Completo"],
    ["Traga a sua tabela", "“Importar” lê a sua planilha de preços e cadastra tudo de uma vez.", "arquivo", "precos.xlsx", "12 produtos encontrados", "12 importados"]],
  equipamentos: [
    ["Registre o que é seu", "Em “Adicionar”, coloque nome, número de série e valor. Ajuda no seguro e na hora de vender.", "form", "Adicionar", "Equipamento salvo", "Nome|Câmera A", "Número de série|0001", "Valor|R$ 12.000,00"],
    ["Saiba onde está cada um", "Marque se está disponível, em uso, emprestado ou em conserto.", "acao", "Lente 50 mm|Com Bruno", "Em uso", "Disponível", "Em uso"],
    ["Filtre por tipo", "Toque em “Câmera”, “Lente”, “Áudio” ou “Luz” para montar a bolsa sem esquecer nada.", "marca", "", "Câmera", "Lente", "Áudio"]],
  digitais: [
    ["Gere o documento", "“Gerar documento” junta o modelo com os dados do contrato. Você lê, ajusta e salva.", "arquivo", "Contrato de Ana Lima", "Dados preenchidos", "Cláusulas conferidas", "Pronto para enviar"],
    ["Envie e receba assinado", "O cliente assina com o dedo, pelo link. O sistema guarda a data e a hora da assinatura.", "assina"],
    ["Lembre quem não assinou", "Em “Precisa de você”, toque em “Lembrar”. A mensagem do WhatsApp já vem escrita.", "conversa", "Lembrar", "e:Olá! Falta só a sua assinatura", "c:Assinei agora!"],
    ["Deixe o modelo do seu jeito", "Em “Modelos”, toque em uma cláusula para mudar, trocar a ordem ou tirar. Dá para voltar ao original.", "marca", "Salvar", "Pagamento", "Prazo de entrega", "Uso de imagem"],
    ["Coloque a sua marca", "Em “Sua marca”, escolha logotipo, cor e capa. Vale para o contrato, a proposta e a área do cliente.", "form", "Salvar", "Marca salva", "Cor|Roxo", "Capa|Clássico"]],
  notas: [
    ["Anote rápido", "Escreva e toque em “Guardar nota”. Serve para ideia, recado e lista.", "form", "Guardar nota", "Nota guardada", "Nota|Levar bateria extra no sábado"],
    ["Fale em vez de escrever", "Toque no microfone, em “Falar em vez de escrever”, e o texto aparece sozinho.", "conversa", "Falar em vez de escrever", "e:Ligar para o Estúdio Sol na terça"],
    ["Separe por cor e fixe", "Dê uma cor para cada assunto e use “Fixar no topo” no que não pode esquecer.", "acao", "Levar bateria extra|Sábado", "Fixar no topo", "Nota", "No topo"]],
  lixeira: [
    ["Traga de volta", "O que você apaga vem para cá. Toque em “Restaurar” e tudo volta para o lugar, com as parcelas e os documentos.", "acao", "Contrato de Ana Lima|Apagado hoje", "Restaurar", "Na lixeira", "De volta"],
    ["Apague de vez, com cuidado", "“Apagar de vez” não tem volta. O sistema pergunta antes.", "acao", "Orçamento antigo|Apagado em janeiro", "Apagar de vez", "Na lixeira", "Apagado"]],
  ajustes: [
    ["Comece pelos dados da empresa", "Em “Dados da empresa”, preencha nome, documento, endereço e Pix. Eles entram nos contratos e nas cobranças.", "form", "Salvar", "Salvo", "Nome da empresa|Estúdio Exemplo", "CPF ou CNPJ|00.000.000/0000-00", "Chave Pix|pix@exemplo.com"],
    ["Coloque a sua cara", "Em “Sua marca”, escolha logotipo, cor e letra e veja na hora como ficam o contrato, a galeria e a área do cliente.", "marca", "Salvar", "Logotipo", "Cor da empresa", "Capa do contrato"],
    ["Mostre só o que você usa", "Em “Ramo e menu”, diga o que você faz e esconda as telas de que não precisa. Nada é apagado.", "marca", "Salvar", "Orçamentos", "Galerias", "Equipamentos"],
    ["Chame a equipe", "Em “Equipe”, toque em “Convidar pessoa”. Quem entra como Produção vê só agenda e tarefas, sem valores.", "conversa", "Convidar pessoa", "e:Bruno, este é o seu convite", "c:Entrei!"],
    ["Escreva do seu jeito", "Em “Mensagens”, mude os textos que vão pelo WhatsApp: cobrança, contrato, galeria e avaliação.", "form", "Salvar", "Mensagem salva", "Cobrança|Olá! Passando para lembrar da parcela"],
    ["Guarde uma cópia", "Em “Cópia e dados”, use “Baixar cópia completa” quando quiser. Também dá para deixar uma cópia diária no seu Drive.", "arquivo", "Cópia completa", "Clientes e contratos", "Parcelas e agenda", "Cópia pronta"]],
  suporte: [
    ["Conte o que aconteceu", "Escolha o assunto, escreva o que tentou fazer e toque em “Enviar mensagem”.", "form", "Enviar mensagem", "Mensagem enviada", "Assunto|Não sei como fazer", "Mensagem|Como mudo o vencimento?"],
    ["Mostre a tela", "“Anexar imagem” ajuda muito. Tire uma foto da tela com o problema e esconda dados de clientes.", "arquivo", "tela.png", "Imagem anexada"],
    ["Acompanhe a resposta", "A resposta chega aqui mesmo, na conversa. Um número no menu avisa quando tem novidade.", "conversa", "Enviar mensagem", "e:Como mudo o vencimento?", "c:Abra a parcela e toque em Adiar"]],
  assinantes: [
    ["Ache a empresa", "Em “Empresas”, toque na situação: “Vencida”, “Vence logo”, “Em teste”. O número mostra quantas são.", "busca", "Buscar empresa, responsável, cidade…", "sol", "Estúdio Sol|Em dia", "Loja Azul|Vence logo", "Foto Lima|Em teste"],
    ["Cobre a assinatura", "“Cobrar” monta a mensagem com o valor e o Pix. Você confere e envia.", "conversa", "Cobrar", "e:Olá! A sua assinatura vence amanhã", "c:Pago, obrigado!"],
    ["Registre o pagamento", "“Receber” anota o pagamento e estende o acesso pelo tempo do plano.", "acao", "Estúdio Sol|R$ 60,00 por mês", "Receber", "Vence logo", "Em dia"],
    ["Converse com quem procurou", "Em “Interessados”, anote quem pediu informação. “Criar teste” gera o convite para a pessoa usar.", "acao", "Foto Lima|Veio do Instagram", "Criar teste", "Novo", "Em teste"],
    ["Avise todas de uma vez", "“Avisar empresas” prepara o mesmo recado para as empresas da situação que você escolher.", "marca", "Avisar empresas", "Em dia", "Em teste"],
    ["Veja o dinheiro do negócio", "“Dinheiro” soma o que entrou das assinaturas e o que você gastou para manter o sistema.", "grafico", "Entradas no ano", 2340, 30, 44, 52, 60, 78, 90]],
};
const parado = () => matchMedia("(prefers-reduced-motion:reduce)").matches, S = (s, k = 0) => String(s).split("|")[k] || "";
const linha = (x, selo = S(x, 2)) => h("div", { class: "tu-l" }, h("i", { class: "av" }, S(x).slice(0, 1)), h("span", {}, h("b", {}, S(x)), h("small", {}, S(x, 1))), selo && h("em", { class: "selo" }, selo)), bot = (t) => h("span", { class: "bt p tu-b" }, t);
// Cada tipo monta o desenho e devolve os passos. "a" traz: vai(alvo), toca(alvo), digita(alvo, texto) e t(tempo).
const TIPOS = {
  lista: (b, ...L) => { const c = bot(b), R = L.map((x) => linha(x)); return [[c, R], async (a) => { await a.toca(c); for (const r of R) { r.classList.add("on"); await a.t(650); } await a.vai(R[0]); }]; },
  acao: (x, b, de, para) => { const l = linha(x, de), c = bot(b), s = l.querySelector(".selo"); l.classList.add("on"); return [[l, c], async (a) => { await a.t(500); await a.toca(c); s.textContent = para; s.classList.add("vd"); l.classList.add("ok"); }]; },
  form: (b, fim, ...C) => { const E = C.map(() => h("b", {})), F = C.map((x, i) => h("div", { class: "tu-f" }, h("small", {}, S(x)), E[i])), c = bot(b), ok = h("div", { class: "tu-ok" }, ic("ok"), fim); return [[F, c, ok], async (a) => { for (const [i, x] of C.entries()) { await a.vai(F[i]); F[i].classList.add("foco"); await a.digita(E[i], S(x, 1)); F[i].classList.remove("foco"); } await a.toca(c); ok.classList.add("on"); }]; },
  quadro: (x, ...N) => { const K = N.map((n) => h("div", {}, h("small", {}, n), h("i", { class: "tu-v" }))), card = h("div", { class: "tu-k" }, h("b", {}, S(x)), h("small", {}, S(x, 1))); K[0].append(card); return [[h("div", { class: "tu-q" }, K)], async (a) => { for (const k of K.slice(1)) { await a.vai(card); const de = card.getBoundingClientRect(); card.classList.add("pega"); a.mao(k); k.insertBefore(card, k.lastChild); const p = card.getBoundingClientRect(); if (!parado()) await a.anima(card, [{ transform: `translate(${de.x - p.x}px,${de.y - p.y}px) rotate(3deg)` }, { transform: "none" }], 900); card.classList.remove("pega"); await a.t(600); } }]; },
  grafico: (t, total, ...V) => { const B = V.map(() => h("i", {})), n = h("strong", {}, total ? brl(0) : ""); return [[h("div", { class: "tu-n" }, h("small", {}, t), total > 0 && n), h("div", { class: "tu-g" }, B)], async (a) => { B.forEach((b, i) => { b.style.transitionDelay = i * 90 + "ms"; b.style.height = V[i] + "%"; }); for (let i = 1; i <= 24; i++) { if (total) n.textContent = brl(Math.round((total * i) / 24)); await a.t(45); } await a.vai(B[V.indexOf(Math.max(...V))]); B[V.indexOf(Math.max(...V))].classList.add("on"); }]; },
  conversa: (b, ...M) => { const c = bot(b), L = M.map((m) => h("p", { class: "tu-m " + m[0] }, m.slice(2))); return [[c, h("div", { class: "tu-c" }, L)], async (a) => { await a.toca(c); for (const l of L) { l.classList.add("on"); await a.t(1100); } }]; },
  assina: () => { const s = h("div", { class: "tu-s" }), selo = h("em", { class: "selo vd tu-ok" }, "Assinado"); s.innerHTML = '<svg viewBox="0 0 220 60" aria-hidden="true"><path pathLength="1" d="M8 42c18-34 30-34 26-8s14 6 24-10 8 28 24 6 18-10 26 0 22-20 34-6 24 6 62-6"/></svg>'; return [[h("div", { class: "tu-d" }, h("b", {}, "Contrato"), [92, 100, 84, 96, 60].map((w) => h("i", { style: `width:${w}%` })), s, selo)], async (a) => { await a.vai(s); s.classList.add("on"); await a.t(1700); selo.classList.add("on"); }]; },
  agenda: (dia, t) => { const D = Array.from({ length: 28 }, (_, i) => h("i", {}, i + 1)), e = h("em", { class: "tu-e" }, t); return [[h("div", { class: "tu-a" }, D)], async (a) => { await a.toca(D[dia - 1]); D[dia - 1].classList.add("on"); D[dia - 1].append(e); await a.t(100); e.classList.add("on"); }]; },
  arquivo: (n, ...L) => { const b = h("i", {}), q = h("div", { class: "tu-arq" }, ic("contratos"), h("span", {}, h("b", {}, n), h("u", {}, b))), R = L.map((x) => h("div", { class: "tu-ok" }, ic("ok"), x)); return [[q, R], async (a) => { q.classList.add("on"); await a.t(500); b.style.transform = "none"; await a.t(1500); for (const r of R) { r.classList.add("on"); await a.t(480); } }]; },
  marca: (b, ...L) => { const R = L.map((x) => h("div", { class: "tu-i" }, x, h("i", {}))), c = b && bot(b); return [[R, c], async (a) => { for (const r of R) { await a.toca(r.lastChild); r.classList.add("on"); } if (c) await a.toca(c); }]; },
  busca: (dica, q, ...L) => { const e = h("b", { "data-d": dica }), R = L.map((x) => linha(x)); R.forEach((r) => r.classList.add("on")); return [[h("div", { class: "tu-p" }, ic("busca"), e), R], async (a) => { await a.vai(e); await a.digita(e, q); L.forEach((x, i) => { if (!x.toLowerCase().includes(q)) R[i].classList.add("sai"); }); await a.t(500); await a.vai(R[0]); R[0].classList.add("ok"); }]; },
  video: (t) => { const b = h("i", {}), p = h("u", {}), c = h("em", { class: "tu-e" }, t); return [[h("div", { class: "tu-t" }, ic("tocar"), c, h("div", {}, b, p))], async (a) => { b.style.transform = "scaleX(.58)"; await a.t(1500); await a.toca(p); p.classList.add("on"); c.classList.add("on"); }]; },
  mapa: (...N) => { const E = N.map((n, i) => h("b", { class: "n" + i }, n)), s = h("div", {}); s.innerHTML = '<svg viewBox="0 0 400 210" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M200 40C200 120 88 90 88 170"/><path pathLength="1" d="M200 40C200 120 312 90 312 170"/></svg>'; const P = s.querySelectorAll("path"); return [[h("div", { class: "tu-w" }, s, E)], async (a) => { for (const i of [0, 1]) { await a.vai(E[0]); P[i].classList.add("on"); await a.vai(E[i + 1]); E[i + 1].classList.add("on"); await a.t(500); } }]; },
};
export function tutorial(k, nome) {
  const L = CENAS[k]; let vez = 0, i = 0, pausa = false, fim = false; const seta = h("i", { class: "tu-x", "aria-hidden": "true" }), dentro = h("div", { class: "tu-z" }), palco = h("div", { class: "tu-0", "aria-hidden": "true" }, dentro, seta), tit = h("h3", {}), txt = h("p", {}), cont = h("small", {});
  const itens = L.map(([t], n) => h("button", { type: "button", onclick: () => toca(n) }, h("i", {}, n + 1), t)), pb = bt("Pausar", () => { if (fim) return toca(0); pausa = !pausa; pinta(); }, "", "pausar"), pinta = () => { pb.replaceChildren(ic(fim || pausa ? "tocar" : "pausar"), fim ? "Ver de novo" : pausa ? "Continuar" : "Pausar"); palco.classList.toggle("pausa", pausa); };
  const d = janela(`Como funciona: ${nome}`, h("div", { class: "tu" }, palco, h("div", { class: "tu-h", "aria-live": "polite" }, cont, tit, txt), h("div", { class: "tu-y" }, bt("Anterior", () => toca(Math.max(0, i - 1)), "", "esq"), pb, bt("Próxima", () => toca((i + 1) % L.length), "p", "dir")), h("div", { class: "tu-r" }, itens)));
  async function toca(n) {
    const eu = ++vez, vivo = () => { if (eu !== vez || !d.isConnected) throw "outra cena"; }; i = n; pausa = fim = false; pinta(); const [t, x, tipo, ...dados] = L[n], [els, roda] = TIPOS[tipo](...dados);
    tit.textContent = t; txt.textContent = x; cont.textContent = `${n + 1} de ${L.length}`; itens.forEach((b, j) => (j === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"))); dentro.replaceChildren(...els.flat().filter(Boolean)); seta.style.transform = "";
    // O relógio só anda com a cena visível e sem pausa. Com movimento reduzido, a cena aparece pronta e não avança sozinha.
    const a = { t: async (ms) => { for (let ant = performance.now(), g = 0; g < ms && !parado(); ) { await new Promise((r) => setTimeout(r, 30)); vivo(); const ag = performance.now(); if (!pausa && !document.hidden) g += Math.min(100, ag - ant); ant = ag; } vivo(); }, mao: (e) => { const r = e.getBoundingClientRect(), p = palco.getBoundingClientRect(); seta.style.transform = `translate(${r.x - p.x + Math.min(r.width * 0.6, r.width - 12)}px,${r.y - p.y + r.height * 0.6}px)`; }, vai: async (e) => { a.mao(e); await a.t(650); }, toca: async (e) => { await a.vai(e); e.classList.add("clic"); seta.classList.add("clic"); await a.t(260); e.classList.remove("clic"); seta.classList.remove("clic"); await a.t(140); }, digita: async (e, s) => { if (parado()) return void (e.textContent = s); for (let c = 1; c <= s.length; c++) { e.textContent = s.slice(0, c); await a.t(Math.min(45, 800 / s.length)); } await a.t(150); }, anima: async (e, q, ms) => { e.animate(q, { duration: ms, easing: "cubic-bezier(.77,0,.175,1)" }); await a.t(ms); } };
    try { await a.t(350); await roda(a); await a.t(2600); if (parado()) return; if (n + 1 < L.length) toca(n + 1); else { fim = true; pinta(); } } catch (e) { if (e !== "outra cena") throw e; }
  }
  toca(0); return d;
}
