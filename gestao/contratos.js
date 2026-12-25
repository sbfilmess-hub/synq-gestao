// Contratos dos outros ramos: estúdio, imóveis, empresas, edição e freelance. O de casamento, 15 anos e eventos está em papel.js.
// As cláusulas iguais ficam escritas uma vez só. "@apelido" vira o número certo, e "⟦apelido⟧" cita a cláusula.
import { CONTRATO, IMAGEM } from "./papel.js?v=38";
import { numerar } from "./clausulas.js?v=38";

const quem = (neste) => `## Quem assina

### Contratante

:pessoa: Nome: {cliente}
  CPF/CNPJ: {documento}
  Endereço: {endereco}
  Telefone: {telefone}
  ?E-mail: {email}
?:pessoa: Nome: {cliente2}
  ?CPF: {documento2}
  ?Telefone: {telefone2}

### Contratada

:empresa: Nome: {empresa}
  CPF/CNPJ: {empresa_documento}
  Sede: {empresa_endereco}
  ?Telefone: {empresa_telefone}
  ?E-mail: {empresa_email}
?:camera: Representante legal: {representante}
  ?CPF: {representante_documento}

${neste}`;
const LEIA = "> Leia primeiro os quadros como este: eles explicam cada parte em linguagem simples. O quadro ajuda na leitura; o que vale entre as partes é o texto das cláusulas.";
const pagar = (extra = "", resumo = "O pagamento da entrada, ou da primeira parcela, garante a data. Se uma parcela atrasar, há multa de 2% e juros, e a entrega fica em espera até o pagamento.", reserva = ":data: #. Reserva da data: a data só fica reservada depois do pagamento da entrada ou, se não houver entrada, da primeira parcela.") => `## Valor e pagamento

### @valor Quanto, como e quando

> ${resumo}

:moeda: Valor total: {total}
:dinheiro: Forma de pagamento: {forma}

{parcelas_lista}

${reserva}
${extra}:alerta+: #. Parcela atrasada: incidem sobre ela:
  - Multa de 2% do valor da parcela;
  - Juros de 1% ao mês, contados pelos dias de atraso;
  - Correção pelo IPCA ou pelo índice que o substituir.
:nao+: #. Pausa por atraso: a contratada pode suspender serviços e entregas até que as parcelas vencidas sejam pagas. Continuar trabalhando durante o atraso não significa concordar com ele.`;
const CUSTOS = `:carro: #. Custos à parte: não estão incluídos no valor, quando forem necessários:
  - Transporte para fora de {cidade}, cidade da contratada;
  - Hotel, alimentação em viagens e estacionamento;
  - Ingressos ou taxas de locais para captar imagens.
`;
const guarda = (tempo = "por seis meses", conta = "da entrega") => `### @guarda Guarda dos arquivos

> Baixe e guarde seus arquivos em mais de um lugar. A contratada mantém uma cópia ${tempo}, contados ${conta}.

:nuvem+: Tempo de guarda: a contratada armazena os arquivos finais ${tempo}, contados ${conta}.
:alerta: #. Depois do prazo: a contratada não é mais obrigada a manter os arquivos nem a fornecer novas cópias.`;
const dados = `### @dados Como seus dados são usados

> Usamos seus dados para cumprir este contrato. Eles não são vendidos nem repassados para outros fins.

:escudo+: Finalidade: os dados pessoais do contratante são usados para executar este contrato, conforme a Lei Geral de Proteção de Dados (Lei 13.709/18).
:nao: #. Sem repasse: a contratada só compartilha os dados com quem participa da execução deste contrato, e na medida necessária.
:lista: #. Seus direitos: o contratante pode pedir informações, correção ou exclusão dos seus dados a qualquer momento, exceto dos que a lei manda guardar.`;
const EQUIPE = `### @imprevisto Imprevistos com a equipe

> Se alguém da equipe não puder trabalhar por um motivo grave, marcamos outra data, outro profissional assume ou o dinheiro volta.

Se um acidente, doença grave ou falecimento de alguém da contratada impedir o trabalho, no todo ou em parte, a contratada deve:

:calendario: Combinar outra data com o contratante, sem custo;
:equipe: Ou substituir a equipe por profissionais de nível equivalente;
:dinheiro: Ou devolver o valor do que deixou de ser feito.
:escudo+: #. Sem multa: atendida uma dessas opções, não há multa, porque o motivo está fora do controle das partes.`;
const seguro = (o = "durante o trabalho") => `### @arquivos Equipamentos e arquivos

> A contratada faz cópia de segurança. Se mesmo assim algo se perder, refaz o que for possível ou devolve a parte do valor que corresponde ao que não puder entregar.

:nuvem: #. Cópia de segurança: a contratada copia o material depois do trabalho e guarda os arquivos pelo prazo da Cláusula ⟦guarda⟧.
:dinheiro: #. Perda de material: se houver perda por falha de equipamento, roubo ou outro problema, a contratada avisa o contratante e refaz a captação sem custo. Se não for possível refazer, devolve o valor proporcional ao que não puder ser entregue.
:camera: #. Dano ao equipamento: quem danificar o equipamento da contratada ${o} responde pelo conserto ou pela reposição.`;
const fim = (multa = "multa") => `## Regras finais

### @vinculo Sem vínculo de emprego

:pessoa+: Este contrato é de prestação de serviço e não cria vínculo de emprego entre o contratante e a contratada ou sua equipe.

### @cobranca Cobrança judicial

> Se o caso chegar à Justiça, quem descumpriu o contrato paga as despesas.

:balanca+: Se for preciso cobrar na Justiça, quem descumpriu o contrato paga as custas do processo e os honorários de advogado, no valor de 20%, salvo se o juiz fixar outro.

### @validade Validade e assinatura

> O contrato vale a partir da assinatura. Qualquer mudança é combinada por escrito.

:assinatura+: Este contrato obriga as partes a partir da assinatura, e a desistência segue a Cláusula ⟦${multa}⟧. Mudanças e avisos valem por escrito, inclusive por e-mail ou WhatsApp, nos contatos informados neste contrato. A assinatura à mão ou eletrônica, inclusive pelo gov.br, comprova a vontade e a concordância de quem assina.

### Foro

:balanca+: Fica escolhido o foro de {cidade} para resolver questões deste contrato, com renúncia expressa a qualquer outro, por mais privilegiado que seja.

Por estarem de acordo com todos os termos, as partes assinam este contrato.

{cidade}, {hoje_extenso}`;
const topo = (titulo, ...d) => `# ${titulo} | {cliente}

${d.join("\n")}

${LEIA}`;
const NESTE = `Neste contrato, "contratante" é quem contrata o serviço, seja uma pessoa ou uma empresa, e "contratada" é quem presta o serviço.`;
const autoral = (uso) => `### @autoral O que você pode fazer com o material

${uso}
:balanca: O descumprimento gera as responsabilidades da Lei de Direitos Autorais (Lei 9.610/98).`;

/* ---------- estúdio e ensaios ---------- */
const ESTUDIO = [topo("Contrato de ensaio", ":data!: Data: {data}", ":hora!: Horário: {horario}", ":local!: Local: {local}", ":moeda!: Valor: {total}"), quem(NESTE), `## O que está contratado

### @servico Ensaio, data e local

> A lista abaixo é tudo o que está incluído. O que não estiver nela pode ser contratado à parte, sempre combinado por escrito antes.

{inclui}

:data: Data: {data}
:hora: Horário: {horario}
:local: Local: {local}
?:pessoa: Quem participa: {participantes}
[foto] ?:foto: Fotos incluídas: {qtd_fotos}
?:lista: Trocas de roupa: {trocas}

:hora: #. Atrasos: o ensaio começa a contar no horário combinado. O atraso do contratante diminui o tempo do ensaio, para não atrasar o próximo cliente.
:equipe: #. Acompanhantes: combine antes quem vai junto. No dia, a contratada pode limitar a circulação para o ensaio correr bem.
:talher: #. Roupas e objetos: roupas, maquiagem e objetos só fazem parte quando estiverem na lista acima.
[foto] :foto: #. Fotos extras: fotos além da quantidade incluída podem ser compradas à parte, pelo preço informado na escolha.
:pessoa+: #. Bebês e crianças: o ensaio segue o ritmo da criança, com pausas para mamar, dormir ou trocar. Nada é feito que traga risco ou desconforto, mesmo que uma cena planejada não aconteça. O responsável fica junto o tempo todo.`, pagar(CUSTOS), `## Tratamento e entrega

### @entrega Do ensaio até a entrega

[foto] > Você escolhe suas preferidas na galeria online, a contratada trata e entrega. Os ajustes são pedidos uma vez, tudo junto.
[sovideo] > Você assiste pela galeria online. Se quiser mudar algo, os ajustes são pedidos uma vez, tudo junto.

[sovideo] ~ :camera: Ensaio > até 20 dias > :tela: Vídeo na galeria > até 5 dias > :sim: Ajustes > até 5 dias úteis > :arquivo: Entrega
[foto] ~ :camera: Ensaio > até 7 dias > :tela: Galeria para escolher > até 15 dias > :sim: Sua escolha > até 30 dias > :arquivo: Entrega

?:data: Entrega prevista: {entrega}
[foto] :lista: #. Escolha: o contratante escolhe na galeria online em até 15 dias. Sem resposta em 30 dias, a contratada faz a escolha.
:tela: #. Tratamento: inclui cor, luz e corte, no estilo já apresentado pela contratada. Mudanças no corpo, no rosto ou no fundo são combinadas à parte.
:lista: #. Ajustes: podem ser pedidos quantos ajustes quiser, **em um único pedido**. Novos pedidos dependem de acordo entre as partes.
[foto] :nuvem: #. Forma de entrega: por link digital. Álbum e fotos impressas só entram quando estiverem na lista da Cláusula ⟦servico⟧.
[sovideo] :nuvem: #. Forma de entrega: por link digital.
:arquivo: #. O que não é entregue: imagens descartadas na seleção e arquivos originais da câmera, sem tratamento.

${guarda()}

## Imagem, direitos e dados

### @imagem Onde as imagens podem aparecer

> A contratada pode mostrar o trabalho no portfólio e nas redes sociais. Se você não quiser, é só avisar por escrito antes de assinar ou a qualquer momento depois.

O contratante autoriza o uso gratuito das imagens do ensaio no portfólio, no site, nas redes sociais, em materiais impressos e em concursos da contratada, no Brasil e no exterior. As imagens não são vendidas a terceiros.

:pessoa+: #. Crianças e adolescentes: quem assina declara ser o responsável legal por eles e autoriza a divulgação. A contratada não publica nome completo, escola nem endereço.
:escudo+: #. Ensaios sensuais ou íntimos: só são divulgados com autorização separada, por escrito, para cada imagem.
:troca: #. Mudou de ideia: a autorização pode ser cancelada por escrito. A contratada retira o conteúdo dos canais que controla; materiais já impressos ou publicados por terceiros não podem ser recolhidos.

${autoral(`> As imagens são suas para guardar e compartilhar. A autoria continua sendo de quem criou.

:foto: Dar o crédito à contratada sempre que publicar.
:tela: Não alterar as imagens com filtros, cortes ou outras edições.
:nao: Não vender nem usar para fins comerciais sem autorização.`)}

${dados}

## Desistência e imprevistos

### @multa Mudança de data e desistência

> Pode remarcar uma vez, avisando com 2 dias de antecedência. Quem desiste paga uma multa, que é maior perto da data.

:calendario: #. Remarcar: o contratante pode mudar a data uma vez, sem custo, avisando com pelo menos 2 dias de antecedência. O valor pago vale para a nova data, em até 6 meses.
:alerta: #. Clima e saúde: chuva em ensaio externo, doença ou parto antes da hora mudam a data sem custo.
:porcento: **Desistência com mais de 15 dias:** multa de 20% do valor deste contrato.
:porcento: **Desistência com 15 dias ou menos, ou falta sem aviso:** multa de 50% do valor deste contrato.
:balanca: #. Regra igual para todos: a multa vale para as duas partes. O que já foi pago é usado para quitar a multa, e o que passar dela é devolvido.

${EQUIPE}

${seguro("durante o ensaio")}`, fim()].join("\n\n");

/* ---------- imóveis e arquitetura ---------- */
const IMOVEIS = [topo("Contrato de imagens de imóvel", ":data!: Captação: {data}", ":hora!: Horário: {horario}", ":local!: Imóvel: {local}", ":moeda!: Valor: {total}"), quem(NESTE), `## O que está contratado

### @servico Imóvel, serviço e data

> A lista abaixo é tudo o que está incluído. O que não estiver nela pode ser contratado à parte, sempre combinado por escrito antes.

{inclui}

:local: Endereço: {local}
?:lista: Imóvel: {imovel}
?:tela: Área: {area}
?:pessoa: Quem abre o imóvel: {acesso}
:data: Data: {data}
:hora: Horário: {horario}

:local: #. Autorização: o contratante declara que é o dono do imóvel ou que tem autorização dele para a captação e a divulgação das imagens. Também consegue a autorização do condomínio, quando for preciso.
:drone: #. Drone: quando fizer parte do serviço, o voo depende do clima e das regras do espaço aéreo e do local. Quem decide se é seguro voar é o piloto. Se não der, o voo é remarcado uma vez, sem custo.

### @preparo Como deixar o imóvel

> Imóvel limpo, arrumado e com as luzes funcionando rende imagens muito melhores e evita uma segunda visita.

O contratante entrega o imóvel, no horário combinado:

:sim: Aberto, com alguém responsável no local ou com as chaves disponíveis;
:sim: Limpo e arrumado, sem objetos pessoais ou de valor à vista;
:sim: Com energia ligada e lâmpadas funcionando.
:alerta+: #. Imóvel fora das condições: se não for possível entrar ou trabalhar, a contratada aguarda até 30 minutos. Depois disso, a visita é considerada feita e uma nova visita tem custo à parte.
:nao: #. O que não está incluído: limpeza, mudança de móveis e decoração do ambiente.`, pagar(CUSTOS), `## Tratamento e entrega

### @entrega Da captação até a entrega

> O material chega pronto para anunciar. Se precisar mudar algo, os ajustes são pedidos uma vez, tudo junto.

~ :camera: Captação > até 5 dias úteis > :tela: Material na galeria online > até 5 dias > :sim: Ajustes ou aprovação > até 3 dias úteis > :arquivo: Entrega

?:data: Entrega prevista: {entrega}
:tela: #. Tratamento: inclui cor, luz, corte e correção das linhas do ambiente.
:escudo+: #. Imagem verdadeira: a contratada não esconde defeitos nem muda características do imóvel, como vista, tamanho ou acabamento. Mobília virtual e céu trocado só entram se combinados, e o anúncio precisa informar que a imagem é ilustrativa.
:lista: #. Ajustes: podem ser pedidos quantos ajustes quiser, **em um único pedido**, em até 5 dias. Sem resposta nesse prazo, o material é considerado aprovado.
:nuvem: #. Forma de entrega: por link digital, em tamanho para internet e em alta resolução.

${guarda()}

## Uso das imagens e dados

### @uso Onde você pode usar

> Use as imagens para vender, alugar ou divulgar este imóvel. Para outro fim, ou para passar a outra empresa, combine antes.

:sim: #. O que está liberado: anúncios, portais, site, redes sociais e materiais impressos deste imóvel, enquanto ele estiver à venda, para alugar ou em divulgação pelo contratante.
:nao: #. O que depende de acordo: ceder ou vender as imagens a outra imobiliária, construtora, arquiteto, fornecedor ou ao novo dono, ou usar em outro empreendimento.
:foto: #. Autoria: continua sendo da contratada. O crédito é dado sempre que o espaço permitir, e a marca d'água da contratada, quando houver, não pode ser retirada.
:balanca: #. Uso sem autorização: gera as responsabilidades da Lei de Direitos Autorais (Lei 9.610/98).

### @imagem Portfólio da contratada

> A contratada pode mostrar o trabalho, sem dizer o endereço nem de quem é o imóvel.

O contratante autoriza a contratada a usar as imagens no portfólio, no site e nas redes sociais, sem informar o endereço, o nome do morador ou o valor. A autorização pode ser cancelada por escrito a qualquer momento.

:escudo+: #. Segurança: a contratada não publica imagens de documentos, fotos de família, sistemas de alarme ou chaves.

${dados}

## Mudanças e imprevistos

### @multa Mudança de data e desistência

> Avise com um dia de antecedência para remarcar sem custo. Chuva também remarca sem custo.

:calendario: #. Remarcar: sem custo quando avisado com pelo menos 24 horas de antecedência.
:alerta: #. Clima: chuva ou céu fechado mudam a data das imagens externas, sem custo.
:porcento: **Desistência com mais de 24 horas:** multa de 20% do valor deste contrato.
:porcento: **Desistência com 24 horas ou menos, ou visita perdida:** multa de 50% do valor deste contrato.
:balanca: #. Regra igual para todos: a multa vale para as duas partes. O que já foi pago é usado para quitar a multa, e o que passar dela é devolvido.

${EQUIPE}

${seguro("durante a captação")}
:escudo: #. Cuidado com o imóvel: a contratada responde pelos danos que a sua equipe causar no imóvel durante a captação.`, fim()].join("\n\n");

/* ---------- empresas e publicidade ---------- */
const EMPRESAS = [topo("Contrato de produção de imagens", ":data!: Data: {data}", ":local!: Local: {local}", ":arquivo!: Entrega: {entrega}", ":moeda!: Valor: {total}"), quem(NESTE), `## O que está contratado

### @servico Projeto e entregas

> A lista abaixo é tudo o que está incluído. O que não estiver nela, como novos formatos ou mais um dia de trabalho, é orçado à parte.

{inclui}

?:lista: Projeto: {projeto}
?:tela: Formatos de entrega: {formatos}
:data: Data: {data}
:hora: Horário: {horario}
:local: Local: {local}

[video] :lista: #. Roteiro e informações: o contratante envia textos, logotipos, cores e referências antes da gravação e aprova o roteiro por escrito. Mudanças pedidas depois da aprovação podem ter custo e prazo novos.
[sofoto] :lista: #. Referências e informações: o contratante envia produtos, logotipos, cores e referências antes da sessão e aprova a lista de fotos por escrito. Mudanças pedidas depois da aprovação podem ter custo e prazo novos.
:pessoa: #. Responsável pelas decisões: o contratante indica uma pessoa para aprovar cada etapa. Vale a resposta dela.
:equipe: #. Equipe: a contratada escolhe os profissionais e pode trocar alguém da equipe, mantendo o mesmo nível de qualidade.
:hora: #. Tempo extra: horas ou diárias além das contratadas são combinadas por escrito, com valor à parte, antes de começarem.

### @autoriza Pessoas, marcas e lugares

> Quem aparece nas imagens precisa autorizar. O contratante cuida das pessoas e dos lugares dele; a contratada cuida de quem ela contratar.

:pessoa: #. Pessoas: o contratante consegue a autorização de imagem dos seus funcionários, clientes e convidados. A contratada consegue a dos atores e modelos que ela contratar.
:local: #. Lugares: o contratante libera a entrada e consegue as autorizações dos locais dele.
:escudo+: #. Conteúdo: o contratante responde pelas informações, promessas e marcas que pedir para incluir.`, pagar(CUSTOS + ":dinheiro: #. Nota fiscal: a contratada emite a nota fiscal dos valores recebidos, conforme o seu regime de tributação.\n"), `## Aprovação e entrega

### @entrega Da produção até a entrega

[video] > Você assiste pela galeria online e marca no próprio vídeo o que quer mudar. Os ajustes são pedidos uma vez, tudo junto.
[sofoto] > Você vê as fotos pela galeria online e diz o que quer mudar. Os ajustes são pedidos uma vez, tudo junto.

[video] ~ :lista: Roteiro aprovado > gravação > :camera: Material gravado > até 10 dias úteis > :tela: Primeira versão > até 5 dias úteis > :sim: Ajustes > até 5 dias úteis > :arquivo: Entrega
[sofoto] ~ :lista: Lista aprovada > sessão > :camera: Fotos feitas > até 10 dias úteis > :tela: Fotos na galeria > até 5 dias úteis > :sim: Ajustes > até 5 dias úteis > :arquivo: Entrega

?:data: Entrega prevista: {entrega}
:lista: #. Ajustes: podem ser pedidos quantos ajustes quiser, **em um único pedido**. Novos pedidos são orçados à parte.
[video] :alerta: #. O que não é ajuste: mudar o roteiro aprovado, gravar de novo ou criar outra versão é trabalho novo.
[sofoto] :alerta: #. O que não é ajuste: refazer a sessão, incluir um produto novo ou mudar a ideia aprovada é trabalho novo.
:hora: #. Demora na resposta: cada dia de atraso na aprovação é somado ao prazo de entrega. Sem resposta em 15 dias, a versão é considerada aprovada.
[video] :musica: #. Trilha e banco de imagens: a contratada usa trilhas e imagens com licença para este projeto. Músicas famosas ou locução profissional têm custo à parte.
:arquivo: #. O que não é entregue: material bruto e arquivos do projeto de edição, a não ser que estejam na lista da Cláusula ⟦servico⟧.

${guarda("por um ano")}

## Uso do material, sigilo e dados

### @uso Onde e por quanto tempo usar

> O valor cobre o uso descrito aqui. Para usar em outro lugar, ou por mais tempo, é só combinar a ampliação.

?:globo: Onde: {uso}
?:calendario: Por quanto tempo: {uso_prazo}

:sim: #. O que está liberado: o contratante pode usar o material final nos canais e no prazo indicados acima. Quando não houver indicação, vale o uso nos canais próprios do contratante, sem prazo para terminar.
:nao: #. O que depende de acordo: TV, cinema, mídia externa, uso por outras marcas, revenda ou novas edições do material.
:foto: #. Autoria: continua sendo de quem criou, conforme a Lei de Direitos Autorais (Lei 9.610/98).

### @imagem Portfólio da contratada

> Depois que você publicar, a contratada pode mostrar o trabalho no portfólio dela.

O contratante autoriza a contratada a mostrar o material no portfólio, no site e nas redes sociais, com o nome da marca, depois da primeira publicação feita pelo contratante. Se o projeto for reservado, basta avisar por escrito antes de assinar.

### @sigilo Sigilo

> O que uma parte contar para a outra sobre o negócio fica entre as duas.

:escudo+: As partes mantêm em sigilo preços, estratégias, lançamentos e dados internos que conhecerem por causa deste contrato, durante o trabalho e por dois anos depois dele.

${dados}

## Mudanças e imprevistos

### @multa Mudança de data e desistência

> Remarcar com antecedência não custa nada. Em cima da hora, a equipe e os equipamentos já estão pagos.

:calendario: #. Remarcar: sem custo com pelo menos 5 dias úteis de antecedência. Depois disso, o contratante paga os gastos que não puderem ser cancelados.
:alerta: #. Clima: chuva muda a data dos trabalhos externos. Os gastos com equipe e aluguel que não puderem ser cancelados são divididos entre as partes.
:porcento: **Desistência antes da produção:** multa de 30% do valor deste contrato, mais os gastos já feitos.
:porcento: **Desistência depois da produção:** é devido o valor do que já foi feito e multa de 30% sobre o que falta.
:balanca: #. Regra igual para todos: a multa vale para as duas partes. Quem sofrer prejuízo maior pode cobrar a diferença, desde que comprove.

${EQUIPE}

${seguro()}`, fim()].join("\n\n");

/* ---------- edição ---------- */
const EDICAO = [topo("Contrato de edição", ":data!: Material chega em: {data}", ":arquivo!: Entrega: {entrega}", ":moeda!: Valor: {total}"), quem(NESTE), `## O que está contratado

### @servico Projeto e entregas

> A lista abaixo é tudo o que está incluído. Se o projeto crescer, o valor e o prazo são combinados de novo antes de continuar.

{inclui}

?:lista: Projeto: {projeto}
?:hora: Duração ou quantidade final: {duracao}
?:tela: Formatos de entrega: {formatos}
?:nuvem: Como o material chega: {material}
:data: Material completo até: {data}

:nuvem: #. Material: o contratante envia tudo o que será usado, organizado e em arquivos que abrem sem erro, com a lista do que não pode faltar.
[video] :lista: #. Referências: estilo, ritmo, músicas, textos e nomes são enviados antes de a edição começar. A contratada decide o que não tiver sido informado.
[sofoto] :lista: #. Referências: estilo, cor e quantidade de fotos são enviados antes de a edição começar. A contratada decide o que não tiver sido informado.
[video] :alerta: #. Qualidade do original: a edição melhora o material, mas não corrige tudo. Foco errado, som estourado e imagem tremida podem não ter conserto.
[sofoto] :alerta: #. Qualidade do original: a edição melhora o material, mas não corrige tudo. Foco errado, foto estourada e imagem tremida podem não ter conserto.
:escudo+: #. Direito sobre o material: o contratante declara que pode usar as imagens, os sons, as marcas e as pessoas que aparecem no material que enviar.`, pagar(":hora: #. Urgência: entregas em prazo menor que o combinado dependem da agenda e têm valor à parte.\n", "O trabalho começa depois da entrada, ou da primeira parcela. Se uma parcela atrasar, há multa de 2% e juros, e a entrega fica em espera até o pagamento.", ":data: #. Início: a edição começa depois do pagamento da entrada, ou da primeira parcela, e da chegada de todo o material."), `## Prazos, versões e entrega

### @entrega Do material até a entrega

[video] > Você assiste pela galeria online e marca no próprio vídeo o que quer mudar. Os ajustes são pedidos uma vez, tudo junto.
[sofoto] > Você vê as fotos pela galeria online e diz o que quer mudar. Os ajustes são pedidos uma vez, tudo junto.

~ :nuvem: Material completo > até 10 dias úteis > :tela: Primeira versão > até 5 dias > :sim: Ajustes > até 5 dias úteis > :arquivo: Entrega final

:calendario: #. Contagem do prazo: começa quando chegar o último arquivo. Material enviado depois, ou trocado, reinicia a contagem.
:lista: #. Ajustes: podem ser pedidos quantos ajustes quiser, **em um único pedido**. Novos pedidos são cobrados à parte.
[video] :alerta: #. O que não é ajuste: mudar a ideia aprovada, trocar a música principal depois do corte aprovado ou pedir outra versão é trabalho novo.
[sofoto] :alerta: #. O que não é ajuste: mudar o estilo aprovado ou tratar fotos novas é trabalho novo.
:hora: #. Sem resposta: depois de 15 dias sem resposta, a versão é considerada aprovada e o saldo vence.
:arquivo: #. Projeto aberto: os arquivos do programa de edição não fazem parte da entrega, a não ser que estejam na lista da Cláusula ⟦servico⟧.
[video] :musica: #. Músicas: trilhas pagas ou licenças são por conta do contratante, a não ser que estejam na lista.

### @guarda Guarda dos arquivos

> Mantenha sempre a sua cópia do material original. A contratada apaga tudo 60 dias depois da entrega.

:nuvem+: Tempo de guarda: a contratada guarda o material recebido e o projeto por 60 dias, contados da entrega final. Depois disso, pode apagar tudo.
:alerta+: #. Cópia do original: o contratante mantém a própria cópia de todo o material que enviar. A contratada trabalha com cópias.

## Direitos, sigilo e dados

### @uso De quem é o resultado

> Depois de pago, o resultado final é seu para usar como quiser.

:sim: #. Uso: com o pagamento completo, o contratante pode usar, publicar e entregar ao cliente dele o resultado final, sem limite de tempo ou lugar.
:nao: #. Antes do pagamento: versões e prévias servem só para aprovação e não podem ser publicadas.
:foto: #. Crédito: o crédito de edição é dado quando houver lista de créditos, salvo combinado diferente.

### @sigilo Sigilo e portfólio

> A contratada não fala do projeto nem mostra o material sem a sua autorização.

:escudo+: #. Sigilo: a contratada não divulga o material, os dados dos clientes finais nem os valores, e não procura diretamente os clientes do contratante para este tipo de trabalho.
:tela: #. Portfólio: a contratada só mostra o trabalho com autorização por escrito do contratante.

${dados}

## Desistência e imprevistos

### @multa Desistência

> Quem desiste no meio paga o que já foi feito e uma multa sobre o que falta.

:porcento: **Antes de começar:** multa de 10% do valor deste contrato.
:porcento: **Depois de começar:** é devido o valor do que já foi feito e multa de 20% sobre o que falta.
:balanca: #. Regra igual para todos: a multa vale para as duas partes. Se a contratada desistir, devolve o que recebeu pelo que não entregou e paga a mesma multa.

### @imprevisto Imprevistos

> Se um motivo grave parar o trabalho, o prazo muda, outra pessoa assume ou o dinheiro volta.

Em caso de doença grave, acidente ou perda de equipamento, a contratada avisa em até 2 dias e:

:calendario: Combina um novo prazo com o contratante;
:equipe: Ou indica outro profissional, com a concordância do contratante;
:dinheiro: Ou devolve o valor do que deixou de ser feito.`, fim()].join("\n\n");

/* ---------- diária ---------- */
const DIARIA = [topo("Contrato de freelance", ":data!: Data: {data}", ":hora!: Horário: {horario}", ":local!: Local: {local}", ":moeda!: Valor: {total}"), quem(`Neste contrato, "contratante" é a empresa ou o profissional que chama para o freelance, e "contratada" é quem faz o trabalho.`), `## O trabalho

### @servico Função, data e horário

> Aqui está o que você vai fazer, onde e por quanto tempo. Passou do horário, é hora extra.

{inclui}

?:camera: Função: {funcao}
:data: Data: {data}
:hora: Horário: {horario}
:local: Local: {local}
?:lista: Equipamento: {equipamento}

:hora: #. Hora extra: cada hora além do horário combinado custa 15% do valor do freelance e é avisada na hora ao contratante.
:lista: #. Orientações: o contratante envia, até 2 dias antes, o roteiro, o contato de quem coordena, as configurações de câmera e o estilo esperado.
:talher: #. Alimentação: o contratante oferece alimentação e água em diárias de mais de 5 horas.

### @equipamento Equipamento

> Cada um cuida do seu. Quem estraga o equipamento do outro, conserta.

:camera: #. Equipamento da contratada: vai revisado, com bateria e cartões suficientes para a diária.
:balanca: #. Dano: quem danificar o equipamento da outra parte responde pelo conserto ou pela reposição, salvo desgaste normal de uso.`, pagar(`:carro: #. Deslocamento: transporte, estacionamento, pedágio e hotel fora de {cidade}, cidade da contratada são pagos pelo contratante, com comprovante.
:data: #. Prazo: sem data definida acima, o pagamento é feito em até 5 dias depois do trabalho, mesmo que o cliente final ainda não tenha pago o contratante.
`, "O valor é pela diária, e não depende de o cliente final pagar o contratante. Se atrasar, há multa de 2% e juros.", ":data: #. Reserva da data: a data fica reservada com a assinatura deste contrato."), `## Material e sigilo

### @entrega Entrega do material

> O material bruto é entregue logo depois da diária. A edição não faz parte.

?:nuvem: Como é entregue: {entrega_material}
:arquivo: #. Prazo: salvo outro combinado, o material bruto é entregue em até 2 dias, por cópia direta ou por link.
:nuvem+: #. Cópia de segurança: a contratada guarda uma cópia por 30 dias e só apaga depois que o contratante confirmar que recebeu tudo.
:nao: #. Sem edição: seleção, tratamento e edição só fazem parte se estiverem na lista da Cláusula ⟦servico⟧.

### @uso Direitos e portfólio

> O material é do contratante. Para mostrar no portfólio, espere a publicação e dê o crédito.

:sim: #. Uso: com o pagamento, o contratante pode editar, publicar e entregar o material ao cliente dele, sem limite de tempo ou lugar.
:tela: #. Portfólio: a contratada pode mostrar trechos do que produziu depois da publicação do contratante, com crédito a ele, a não ser que o projeto seja reservado.

### @sigilo Conduta com o cliente final

> No dia, você representa quem chamou. Contato e orçamento com o cliente final passam pelo contratante.

:escudo+: #. Cliente do contratante: a contratada não oferece serviços nem entrega cartão ao cliente final durante o trabalho, e encaminha qualquer pedido ao contratante.
:carta: #. Sigilo: valores, contratos e dados do cliente final não são divulgados.

${dados}

## Desistência e imprevistos

### @multa Desistência

> Quanto mais perto da data, maior a multa, porque fica difícil repor o dia.

:porcento: **Com mais de 15 dias:** sem multa.
:porcento: **De 15 a 3 dias antes:** multa de 30% do valor do freelance.
:porcento: **Com menos de 3 dias:** multa de 50% do valor do freelance.
:balanca: #. Regra igual para todos: a multa vale para as duas partes.
:calendario: #. Evento adiado: se a data mudar, a contratada tem preferência na nova data. Se não puder, não há multa para ninguém.

### @imprevisto Imprevistos

:equipe+: Em caso de doença, acidente ou motivo grave, a contratada avisa o quanto antes e ajuda a encontrar um substituto do mesmo nível, aceito pelo contratante. Nesse caso, não há multa.`, fim()].join("\n\n");

// Modelo inicial, sem revisão de advogado: "rascunho" faz o aviso aparecer acima do texto.
/* ---------- serviço mensal: agência, social media, tráfego, conteúdo ---------- */
const MENSAL = [topo("Contrato de serviço mensal", ":data!: Início: {data}", ":moeda!: Valor: {total}"), quem(NESTE), `## O que está contratado

### @servico Serviço e quantidades do mês

> A lista abaixo é o que está incluído em cada mês. O que passar disso é combinado e cobrado à parte.

{inclui}

?:lista: Marca ou campanha: {projeto}
?:tela: Canais: {canais}
?:tela: Perfis: {perfis}
?:tela: Plataformas de anúncio: {plataformas}
?:lista: Programa: {programa}
?:calendario: Entregas por mês: {entregas_mes}
?:calendario: Episódios: {episodios}
?:play: Cortes: {cortes}
?:hora: Tempo de gravação: {horas_estudio}
?:pessoa: Quem confirma os convidados: {convidados}
?:foto: Peças por mês: {pecas_mes}
?:lista: Objetivo combinado, sem garantia de resultado: {objetivo}
?:arquivo: Relatório e reunião: {relatorio}
?:sim: Ajustes incluídos: {rodadas}
?:nao: Não incluído: {fora}

:lista: #. Quantidade do mês: vale para o mês do serviço. Sobra só passa para o mês seguinte se as partes combinarem por escrito.
:moeda: #. Pedido extra: o que passar da quantidade ou dos ajustes incluídos só começa depois de o contratante aprovar o valor.
:nao: #. Resultado: a contratada se compromete com o trabalho descrito, não com número de vendas, seguidores ou contatos.

### @aprovar Aprovação das peças

> Você recebe um link, aprova ou pede ajuste. Sem aprovação, a peça não é publicada.

?:hora: Prazo do contratante para responder: {resposta}
?:pessoa: Quem aprova: {aprovador}

:sim: #. Registro: a aprovação pelo link vale por escrito e guarda a versão, o nome e a data.
:alerta: #. Sem resposta: a peça não é publicada, e o calendário daquele item muda. O mês continua contando.
:lista: #. Informações: textos, preços, promoções e dados técnicos informados pelo contratante são responsabilidade dele.

### @acessos Acessos e contas

> As contas são suas. A contratada trabalha com acesso de parceiro sempre que a plataforma permitir.

:escudo+: #. Propriedade: perfis, páginas, contas de anúncio e resultados pertencem ao contratante.
:nao: #. Senhas: o acesso é dado pela própria plataforma. Senhas não são enviadas por mensagem.
:troca: #. Saída: no fim do contrato, os acessos da contratada são removidos em até 5 dias úteis.

### @verba Verba de anúncio

> O dinheiro do anúncio é separado do valor do serviço e vai direto para a plataforma.

?:dinheiro: Verba combinada: {verba}
:moeda+: #. Pagamento: a verba é paga pelo contratante direto às plataformas e não faz parte do valor deste contrato.
:alerta: #. Se a contratada repassar a verba, o valor é registrado como repasse, com comprovante, e não como preço do serviço.`, pagar("", "O valor é mensal. Se uma parcela atrasar, há multa de 2% e juros, e o serviço fica em pausa até o pagamento.", ":data: #. Vencimento: cada mês vence na data da lista acima.\n:calendario: #. Reajuste: a cada 12 meses, o valor é corrigido pelo IPCA ou pelo índice que o substituir."), `## Direitos, sigilo e dados

### @uso De quem é o resultado

> Depois de pago, o que foi entregue é seu para usar.

:sim: #. Uso: com o mês pago, o contratante pode usar as peças entregues sem limite de tempo.
:arquivo: #. Arquivos abertos: os arquivos de criação só são entregues se estiverem na lista da Cláusula ⟦servico⟧.
:musica: #. Fontes, fotos e músicas de terceiros seguem a licença de cada uma.

${dados}

## Duração e saída

### @multa Duração, renovação e aviso

> O contrato continua mês a mês. Quem quiser sair avisa 30 dias antes.

:calendario: #. Renovação: o contrato se renova por meses iguais enquanto ninguém avisar que quer sair.
:hora: #. Aviso: a saída é avisada por escrito com 30 dias de antecedência. O mês do aviso é trabalhado e pago.
:porcento: #. Saída sem aviso: é devido o valor de um mês.
:arquivo: #. Entrega final: a contratada entrega o que estiver pronto e pago.`, fim()].join("\n\n");
const NOVOS = { mensal: ["Contrato de serviço mensal", MENSAL, true], estudio: ["Contrato de ensaio e estúdio", ESTUDIO], imoveis: ["Contrato de imagens de imóveis", IMOVEIS], empresas: ["Contrato para empresas e publicidade", EMPRESAS], edicao: ["Contrato de edição", EDICAO], diaria: ["Contrato de freelance", DIARIA] };
export const BASES = { evento: { nome: "Contrato de casamento, 15 anos e eventos", texto: CONTRATO }, ...Object.fromEntries(Object.entries(NOVOS).map(([k, [nome, t, rascunho]]) => [k, { nome, texto: numerar(t), ...(rascunho ? { rascunho } : {}) }])), imagem: { nome: "Termo de uso de imagem", texto: IMAGEM } };

/* ---------- cláusulas prontas para acrescentar ---------- */
// [nome, resumo, itens]. O editor numera e encaixa onde a pessoa escolher.
export const PRONTAS = [
  ["Hora extra", "Passou do horário combinado, cada hora a mais tem um valor.", ":hora: #. Valor: cada hora além do horário combinado custa R$ 0,00.\n:sim: #. Combinado antes: a hora extra depende da disponibilidade da equipe e é confirmada antes de começar."],
  ["Deslocamento e viagem", "Trabalhos fora da cidade têm transporte e hotel à parte.", ":carro: #. Fora da cidade: transporte, hotel e alimentação da equipe são pagos pelo contratante, com valor informado antes."],
  ["Drone", "O voo depende do clima e das regras do local.", ":drone: #. Segurança: quem decide se é seguro voar é o piloto.\n:alerta: #. Se não der para voar: as imagens aéreas são feitas em outra data ou substituídas por outras, em comum acordo."],
  ["Alimentação da equipe", "Em trabalhos longos, a equipe precisa de uma pausa e de refeição.", ":talher+: Em trabalhos com mais de 5 horas, o contratante oferece alimentação e bebida à equipe da contratada."],
  ["Entrega urgente", "Precisa antes do prazo? Dá para combinar, com valor à parte.", ":hora: #. Urgência: entregas antes do prazo dependem da agenda da contratada e têm acréscimo de 30%."],
  ["Ajustes além do incluído", "Os ajustes incluídos estão no contrato. A mais, são cobrados.", ":lista: #. Pedido extra: cada novo pedido de ajustes, além dos incluídos, custa R$ 0,00."],
  ["Material bruto", "Os arquivos originais não fazem parte da entrega.", ":arquivo: #. Originais: arquivos sem edição não são entregues.\n:moeda: #. Se quiser comprar: a entrega do material bruto pode ser contratada à parte, por valor combinado."],
  ["Álbum e impressos", "Você aprova a prévia antes de imprimir.", ":foto: #. Escolha: o contratante escolhe as fotos em até 15 dias.\n:sim: #. Aprovação: a impressão só começa depois da aprovação da prévia. Mudanças depois disso têm custo à parte."],
  ["Sigilo", "O que for contado fica entre as partes.", ":escudo+: As partes mantêm em sigilo as informações que conhecerem por causa deste contrato, durante o trabalho e por dois anos depois dele."],
  ["Não divulgar as imagens", "A contratada não publica nada deste trabalho.", ":nao+: A contratada não usa as imagens deste trabalho em portfólio, site, redes sociais ou concursos, salvo nova autorização por escrito."],
  ["Prazo de uso das imagens", "Depois do prazo, o uso é renovado ou termina.", ":calendario: #. Prazo: o contratante pode usar as imagens por 12 meses, contados da entrega.\n:troca: #. Renovação: para continuar usando, as partes combinam novo prazo e valor."],
  ["Nota fiscal", "A nota é emitida sobre os valores recebidos.", ":dinheiro+: A contratada emite a nota fiscal dos valores recebidos, conforme o seu regime de tributação."],
  ["Desconto por indicação", "Indicou alguém que fechou? Você ganha desconto.", ":porcento+: Se uma pessoa indicada pelo contratante fechar contrato com a contratada, o contratante recebe desconto de R$ 0,00 na próxima parcela ou em produto à escolha."],
  ["Crianças e adolescentes", "Só aparecem na divulgação com autorização dos responsáveis.", ":pessoa+: A divulgação de imagens de crianças e adolescentes depende de autorização dos pais ou responsáveis, e nunca inclui escola, endereço ou nome completo."],
];
