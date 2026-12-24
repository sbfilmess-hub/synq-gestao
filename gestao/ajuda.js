// Ajuda dentro do sistema: respostas curtas e o caminho para falar com o suporte.
import { h, sess, gere, temGaleria } from "./nucleo.js?v=36";
import { janela, copiar, bt } from "./ui.js?v=36";
export const SUPORTE = "suporte@synqgestao.com.br";
export const escrever = (assunto) => `mailto:${SUPORTE}?subject=${encodeURIComponent(assunto + (sess.empresa ? " · " + sess.empresa.nome : ""))}`;
const DUVIDAS = () => [
  gere() && ["Por onde começo?", "No Início, siga a lista “Deixe tudo pronto para usar”. Ela leva aos dados da empresa, produtos, Pix, assinatura e modelo de contrato."],
  gere() && ["Como coloco a cara da minha empresa?", "Em Configurações, em Sua marca. Escolha logotipo, cor, letra e fundo, e veja na hora como ficam o contrato, a área do cliente e a galeria. O que você salvar vale também para os links já enviados."],
  gere() && ["De onde vêm a cidade e o endereço do contrato?", "De Configurações, em Dados da empresa. Os dados da empresa entram sozinhos nas cláusulas, no foro e no fechamento dos contratos novos."],
  gere() && ["Como mudo uma cláusula?", "Em Contratos digitais, abra Modelos e toque em editar. Toque na cláusula, escreva e salve. Dá para mudar a ordem, tirar, incluir outras e voltar ao original."],
  gere() && ["Mudei de ramo. O que faço?", "Em Configurações, em Ramo e menu. O menu e os modelos de contrato passam a mostrar o que você faz agora. Nada do que já existe é apagado."],
  gere() && ["Como envio um contrato para assinar?", "Crie o contrato em Contratos fechados, abra e gere o documento. Confira o texto, assine e envie o link. O cliente assina pelo celular, sem criar conta."],
  gere() && ["O que é a área do cliente?", "É um link só, onde o cliente acompanha contrato, parcelas, etapas e entrega. Você cria e envia pelo contrato."],
  gere() && temGaleria() && ["Onde ficam as fotos e os filmes?", "No Google Drive da sua empresa. Conecte em Configurações, em Google Drive. O sistema só enxerga os arquivos que ele mesmo criou."],
  gere() && ["Apaguei algo sem querer. E agora?", "Abra a Lixeira, no menu, e toque em restaurar. Só some de vez o que você apagar de dentro dela."],
  sess.papel === "dono" && ["Como coloco minha equipe?", "Em Configurações, em Equipe, toque em Convidar pessoa. Quem entra como Produção vê só agenda e tarefas, sem valores nem contratos."],
  ["Esqueci minha senha", "Na tela de entrada, escreva seu e-mail e toque em “Esqueci a senha”. Confira também a caixa de spam."],
  ["Perdi o celular da verificação em duas etapas", "Se você ligou um segundo aparelho, entre por ele. Se não, escreva para o suporte usando o e-mail da sua conta."],
  ["Aparece que estou sem internet", "Dá para consultar, mas nada é salvo até a conexão voltar. Quando voltar, repita o que não foi gravado."],
  ["Como faço backup dos cartões?", "Abra Backup dos cartões no Chrome ou no Edge do computador. Escolha o cartão, um ou mais discos e o trabalho. O SYNQ copia, lê cada arquivo de volta e avisa quando tudo está igual. Só apague o cartão depois do aviso “Backup conferido”."],
  ["Como uso os quadros visuais?", "Em Quadros visuais, escolha um modelo: referências, mapa mental, funil de vídeos ou cenas. Arraste para mover, puxe a bolinha da borda para ligar dois itens e toque duas vezes para editar. Em Compartilhar, você liga um link só para leitura. O link mostra o quadro inteiro, com as imagens: confira antes de enviar. A cópia completa, baixada em Configurações, leva os quadros e as imagens. A cópia automática leva só os quadros."],
  ["Como crio o link da reunião?", "Em Reuniões, crie a reunião, marque Sim em Criar link do Google Meet. O link aparece depois da próxima sincronização com o Google Agenda. Você também pode colar o link de outro aplicativo."],
  ["O sistema reconhece quando o cliente paga?", "Sim, se a empresa ligar uma conta em Configurações, Recebimento automático. Dá para usar InfinitePay, Mercado Pago ou Asaas. O cliente recebe um link, escolhe Pix ou cartão, e a parcela é baixada sozinha. Pagamentos feitos direto na sua chave Pix entram pela importação do extrato."],
  ["Dá para cobrar os clientes pelo WhatsApp?", "Sim. Em Minhas parcelas, toque em Cobrar pelo WhatsApp. O sistema mostra quem precisa de aviso hoje, com a mensagem e a forma de pagamento prontas. Você toca em enviar, e ela sai do seu próprio número, sem custo. Os dias e os textos podem ser mudados."],
  ["Como importo o extrato do banco?", "Baixe o extrato em OFX ou CSV no site do banco. Em Minhas parcelas, abra Planilha e escolha Importar extrato do banco. O SYNQ sugere as contas que combinam e só salva depois que você confere."],
  ["Como conto o tempo de cada trabalho?", "Na Produção, toque em Contar tempo ao começar e toque de novo ao parar. A média de cada etapa fica em Organizar, Tempo por etapa."],
  gere() && ["Como guardo uma cópia dos meus dados?", "Em Configurações, em Segurança e dados. Baixe quando quiser ou deixe a cópia diária ir para o seu Google Drive."],
].filter(Boolean);
export const abrirAjuda = () => janela("Ajuda", h("div", { class: "alto duvidas" }, DUVIDAS().map(([p, r]) => h("details", { name: "duvida" }, h("summary", {}, p), h("p", {}, r)))), h("p", { class: "txt" }, "Não achou? Converse com o suporte por aqui mesmo. Conte o que tentou fazer e o que apareceu na tela."), h("div", { class: "pe" }, bt("Copiar e-mail", () => copiar(SUPORTE, "E-mail do suporte copiado."), "vai"), sess.admin ? null : h("a", { class: "bt p", href: "#/suporte" }, "Conversar com o suporte")));
