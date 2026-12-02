# Histórico do projeto

Resumo do que foi construído antes da migração para o Claude Code, e dos erros que já apareceram. Serve para não repetir.

## Linha do tempo

1. **Protótipo.** A planilha Excel de controle foi estudada e virou um protótipo navegável com as abas e os cálculos.
2. **Página online.** GitHub Pages para a página, Firebase para login e banco, robô no GitHub Actions para cotações. A carga inicial dos dados foi feita por arquivo, pela própria página.
3. **Carteira única.** Um motor só: parte do ponto inicial em 30/09/2026, aplica cada mês fechado e depois o mês aberto. Outubro de 2026 foi o piloto.
4. **Fechamento por arquivos.** Leitura dos arquivos da B3, XP, BTG e Nomad, conferência de entradas e saídas, valores sem fonte, cruzamento entre lançamento manual e arquivo.
5. **Matriz de fluxo.** Uma tabela por mês com contas e classes lado a lado, incluindo o histórico importado da planilha desde mar/23.
6. **Renda fixa.** Vencimentos, cupons, títulos novos, Tesouro com preço oficial, taxa bruta e líquida, notas de risco editáveis.
7. **Cotações.** Planilha Google como fonte principal, lida direto pela página. Robô disparado pela planilha.
8. **Fechamento de novembro de 2026**, o primeiro fora do piloto.
9. **Fundamentos e múltiplos.** Aba Fundamentos, modo Múltiplos na aba Posições, beta calculado na planilha Google, preço-teto por múltiplo alvo.
10. **Migração.** O código, que era montado por um processo de remendos sobre o protótipo, passou a ser editado direto nos quatro arquivos da página.

## Erros que já aconteceram

Cotações e robô:

- O agendamento do GitHub Actions nunca disparou neste repositório. Solução: gatilho na planilha Google.
- Cota da brapi estourada porque todos os ativos passavam por lá e o limite real era bem menor do que o assumido. Sempre confira o limite na página do fornecedor antes de usar.
- HG Brasil: a tabela de preços sugere que o plano grátis traz ações, mas a consulta é recusada.
- Google Finance precisa do prefixo `BVMF:` nos códigos da B3. Não tem LFTB11 nem BITH11. INBR34 já oscilou.
- Arquivo do Tesouro: o servidor do GitHub é bloqueado. Só funciona pelo navegador.
- Cache: a página antiga ficava aparecendo. Por isso existe a versão na barra do topo e a leitura das cotações pela API do GitHub.
- Arquivo mensal da CVM inexistente nos primeiros dias do mês virava erro.

Cálculo:

- Compra de Tesouro não somava no valor aplicado, e a rentabilidade ficava inflada. Passou despercebido porque só patrimônio e aportes tinham sido conferidos, não a rentabilidade título a título. **Lição: conferir linha a linha contra a planilha do Vitor, não só os totais.**
- Fundo com cotas x cota somava a aplicação do mês por cima de um número de cotas que já a incluía. Por isso as cotas ganharam data de referência.
- Cota da CVM mais antiga substituía o valor mais novo do extrato da corretora.
- Conta sem extrato repetia o saldo inicial enquanto as compras manuais aumentavam as posições, inflando o patrimônio.
- Título novo do mês não casava com a posição da XP, porque o casamento só olhava os títulos do fechamento anterior.
- Rentabilidade do caixa dobrava a perda em mês de resgate total, por causa da base no meio do mês.
- Sinal trocado numa análise de fluxo por classe gerou diferenças que não existiam. **Lição: quando um número seu diverge do dele, desconfie primeiro da sua conta.**

Leitura de arquivos:

- BTG: aporte por PIX vem como "TRANSFERÊNCIA A CRÉDITO VIA PIX" e não era reconhecido. O rendimento da conta pode vir na linha do saldo final.
- XP: a posição tirada no dia tem a seção "Fundos Imobiliários" (na histórica é "Posição de Fundos Imobiliários") e um bloco de proventos no fim que não pode ser lido como posição.
- B3: compra de CDB vem como "Compra / Venda" sem o emissor. Vencimento de LCA vem como débito. Juros como "PAGAMENTO DE JUROS".
- Planilha Excel antiga: os blocos da aba de fluxo mudam de colunas ao longo dos anos. Não assumir posição fixa.

Tela:

- Botão Limpar na aba Fechamento desfaz a atualização parcial aplicada, e as posições voltam para o mês anterior. Hoje ele pede confirmação.
- Menus que ficavam sempre abertos por falta de uma regra de CSS para `[hidden]`.
- Nome de variável que parece referência de célula (`d1`) quebra a fórmula `LET` do Google Sheets.

## Combinados de processo

- Mudança que altera números de meses fechados é avisada antes.
- Chave colada na conversa é tratada como exposta e trocada.
- Fonte para qualquer informação de mercado.
