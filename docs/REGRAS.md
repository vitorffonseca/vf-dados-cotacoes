# Regras de negócio combinadas

Decisões que o Vitor já tomou. Não mudar sem perguntar.

## Estrutura da carteira

- Seis classes: Ações (inclui fundos de ações e previdência), Exterior, FIIs, Alternativos, Renda fixa e Caixa. Mais o saldo parado nas corretoras.
- Contas: Nubank (caixa), XP, BTG, Nomad (dólar), Daycoval.
- O LFTB11 é o caixa da carteira de ações. Fica na classe Ações, setor Caixa, com beta zero e preço-teto igual ao preço de tela. DIVO11 também tem teto igual ao preço.
- BTG concentra ações. XP concentra renda fixa, FIIs e previdência.

## Fechamento mensal

- O mês é fechado na aba Fechamento com os arquivos das corretoras: movimentação da B3, extrato da conta XP, posição detalhada da XP, extrato do BTG, extrato da Nomad (PDF).
- Um arquivo novo substitui o antigo do mesmo tipo. Não precisa limpar antes.
- Dá para aplicar uma atualização parcial no meio do mês. Arquivo carregado só fica guardado depois de aplicado.
- Dá para fechar sem um dos arquivos (por exemplo o da Nomad) e depois Reabrir, carregar e fechar de novo. Só o último mês fechado pode ser reaberto. Reabrir descarta arquivos do mês seguinte que estejam na tela.
- Os preços do fechamento são os que o robô gravou no último pregão do mês (`fechM`), não os do dia em que se fecha.
- Lançamentos manuais ficam separados por mês. Os de um mês futuro só aparecem quando esse mês vira o mês aberto.
- Vale o que entrou no extrato. Diferença em CDB entre valor bruto e recebido é imposto.

## Renda fixa

- Critério de valor: **taxa de compra** (curva), não marcação a mercado. Por isso se usa a posição detalhada da XP tirada no primeiro dia útil do mês seguinte, que traz "Saldo na taxa de compra". A posição "histórica" da XP vem a mercado e não serve. Um dia a mais de rendimento é aceito.
- Outubro de 2026 foi fechado a mercado. A distorção é pequena e fica como está.
- Compra de Tesouro soma no valor aplicado do título.
- Tesouro que não aparece em arquivo (custodiado no Nubank): valor do mês = valor anterior x variação do preço oficial entre os dois fins de mês. O usuário pode digitar por cima.
- Vencimento: principal mais juros entram juntos como um resgate só. O título sai das abertas e vai para Encerradas.
- Título novo: tenta casar com a posição da XP por tipo, emissor e vencimento. Se não der, pede cadastro.
- Taxa: se há taxa bruta e imposto, a líquida é calculada. Só líquida significa isento.
- Títulos da Daycoval não têm arquivo. O valor é digitado.

## Caixa

- O saldo do caixa é informado bruto. O imposto aparece de uma vez no resgate ou vencimento, como mês negativo. Isso é aceito.
- Rentabilidade do caixa em mês com resgate e resultado negativo: a base é o saldo inicial, não o meio do mês.
- Rendimento da conta remunerada do BTG conta como provento da classe Ações.

## Rentabilidade

- Regra geral de cada classe no mês: ganho dividido por saldo inicial mais metade do que entrou ou saiu (movimento no meio do mês). O Vitor aceitou essa aproximação.
- "Hoje" usa quantidades do último fechamento (mais o que estiver aplicado do mês aberto) com preços atuais.

## Fundos e previdência

- Valor = cotas x cota da CVM. As cotas têm data de referência. Aplicação feita **a partir** dessa data (inclusive o próprio dia) vira cotas pela cota do dia da aplicação e soma à quantidade informada. Se ainda não existir cota da CVM daquele dia, soma o valor aplicado como está, até a cota sair. Por isso a quantidade de cotas informada não deve incluir aplicações da própria data de referência.
- A cota da CVM só substitui o valor do extrato da corretora quando for de data igual ou posterior ao fim do mês do extrato.
- O extrato do BTG traz a quantidade de cotas. O da XP não traz.

## Exterior

- A Nomad aparece sempre em dólar, com o custo em reais ao passar o mouse.
- Dólar do fechamento: o de mercado gravado pelo robô no último dia útil do mês.
- Provento manual em dólar com imposto: valor bruto no total e imposto no campo Custos.
- Conta sem extrato no mês: o saldo final é estimado pelos lançamentos manuais.
- ETF de bitcoin (IBIT) é Alternativos. Demais ETFs e ações de fora são Exterior.

## Cotações

- A planilha Google é a fonte principal. Consulta externa só para o que ela não traz.
- Ativo que perde o preço na planilha numa rodada mantém o último preço e gera alerta.

## Fundamentos e múltiplos

- Valores em milhões, na moeda em que a empresa divulga. PRIO3 é em dólar.
- Linhas por empresa: EBITDA (ajustado quando o Vitor usa o ajustado), lucro, dívida líquida, fluxo de caixa (FCL, ou FCO nas incorporadoras), patrimônio líquido. Bancos: receita, lucro, ROE informado, patrimônio.
- 12 meses: soma dos 4 últimos trimestres para EBITDA, lucro e fluxo de caixa. Último saldo para dívida líquida e patrimônio.
- Fórmulas: P/L = valor de mercado / lucro. EV/EBITDA = (valor de mercado + dívida líquida) / EBITDA. P/VP = valor de mercado / patrimônio. FCL yield = FCL / valor de mercado. DL/EBITDA = dívida líquida / EBITDA. ROE = lucro / patrimônio (bancos usam o informado).
- Lucro negativo aparece como "prejuízo".
- Nota do trimestre: verde, amarelo, vermelho ou sem nota. É opinião do Vitor.
- Trimestre defasado: quando o último lançado é anterior ao que já deveria ter saído (45 dias depois do fim do trimestre).
- Cores: ROE com vermelho cheio em 0%, neutro em 10%, verde cheio em 35%. DL/EBITDA com verde cheio em -1x, neutro em 0, vermelho cheio em 3x. Os outros múltiplos sem escala.
- Beta: 36 meses quando há pelo menos 140 semanas de histórico. Entre 45 e 139 semanas vale o de 12 meses, com asterisco. Abaixo de 45, sem beta.
- Beta da carteira: média ponderada pelo valor, só na Carteira direta. Ativo sem beta fica de fora e os pesos são reajustados.
- Preço-teto por múltiplo alvo: a página mostra o preço implícito, mas o teto só muda se o Vitor clicar em "Usar este preço". Nunca atualizar sozinho.
- Setor vem da coluna Setor da aba Cotações da planilha Google.
- Filtros da aba Fundamentos: dá para marcar vários setores ao mesmo tempo (aparecem as empresas de qualquer um deles). "Só em carteira" e "Ocultar defasados" são botões à parte e se combinam com os setores. "Todos" limpa setores e carteira. A escolha fica guardada no navegador.

## Tela

- Colunas ordenáveis, larguras ajustáveis, menu Colunas por tabela.
- Depois de lançamento manual não recarregar sozinho: aparece o botão amarelo "Atualizar agora".
- Avisos curtos. Detalhe vai no texto que aparece ao passar o mouse.
- Abrir e fechar grupos não pode mudar a posição da rolagem.

## Como ler o release de cada empresa

Regras confirmadas pelo Vitor. Vale para o trimestre novo de cada release.

Em geral:

- FCL = caixa líquido das atividades operacionais mais o caixa líquido das atividades de investimento, como na demonstração de fluxo de caixa do release. Aplicações financeiras ficam dentro. Não separar capex.
- Várias tabelas de dívida vêm do trimestre mais antigo para o mais novo. Conferir a coluna antes de ler.
- Em releases com tabela em imagem (PRIO3), a leitura é visual, página por página.

Por empresa:

- **SMFT3:** EBITDA ajustado. Lucro **recorrente**, não o contábil. Dívida líquida **ajustada** (tabela Caixa e endividamento, que soma "Outros passivos e ativos"). Patrimônio líquido total do balanço. Número de ações não aparece no texto do release.
- **PRIO3:** tudo em dólar e ex-IFRS 16: EBITDA ajustado e lucro da tabela Resultados do Período, dívida líquida do gráfico de dívida. Patrimônio líquido do balanço. O release traz o EBITDA com decimais e o lançamento foi arredondado para baixo, diferença sem importância.
- **MDNE3:** EBITDA ajustado, lucro líquido do trimestre, dívida líquida da tabela Caixa líquido e endividamento, patrimônio líquido total. Fluxo operacional (FCO, não FCL) da demonstração de fluxo de caixa, primeira coluna. Número de ações: o do último dia do trimestre, que está na tabela de resultados do release.
- **Dívida líquida:** quando a empresa tem mais caixa que dívida, lançar **negativo** (SEER3 e MELK3 estão nesse caso).
- **FCL:** operacional **mais** investimento, com o sinal que vier. O investimento costuma ser negativo, mas em trimestre de resgate de aplicações financeiras pode ser positivo (SBSP3 no 3T26). Quando o release só traz o acumulado do ano, o trimestre é o acumulado menos os trimestres já lançados (TTEN3).
- **TTEN3:** EBITDA ajustado com hedge, lucro líquido, dívida líquida pela tabela do release, patrimônio total. FCL trimestral pela regra do acumulado.
- **SEER3:** EBITDA ajustado, lucro ajustado, dívida líquida (caixa líquido vira negativo), "FCL" = GOC líquida pós-capex, patrimônio consolidado.
- **INBR34:** banco. Lucro líquido, ROE anualizado, patrimônio líquido total (com minoritários). O balanço do release é imagem.
- **MELK3:** EBITDA ajustado, lucro, dívida líquida (caixa líquido vira negativo), FCO, patrimônio total. As tabelas vêm do trimestre mais antigo para o mais novo.
- **MRVE3:** "resultado operacional" = resultado operacional antes do financeiro consolidado. Lucro = resultado líquido consolidado do período (com minoritários). FCO da demonstração. Dívida líquida: empréstimos de curto e longo prazo mais os de ativos mantidos para venda, menos caixa e aplicações financeiras (circulante e não circulante). A plataforma Oceans14, de onde vinha o número antigo, nunca foi conferida contra o release.
- **AXIA3:** EBITDA, lucro IFRS ajustado, dívida líquida ajustada, FCL e patrimônio como o release apresenta, em milhões.
- **SBSP3:** EBITDA e lucro do release. Dívida líquida = empréstimos de curto e longo prazo menos caixa e aplicações financeiras (sem caixa restrito). Patrimônio total. Ações já consideram o desdobramento de 1 para 5.
- **VIVA3:** EBITDA e lucro são os **ajustados** do release (os destacados no resumo). Dívida líquida incluindo risco sacado. FCL = caixa líquido das atividades operacionais mais caixa das atividades de investimento. Patrimônio total.
- **BPAC11:** banco. Receita total, lucro **contábil** (não o ajustado), ROE = ROAE anualizado ajustado, patrimônio líquido. Ações: número total de ações do release dividido por 3 (cada unit tem 3 ações).
