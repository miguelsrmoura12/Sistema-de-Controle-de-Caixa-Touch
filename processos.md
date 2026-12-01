# Processos do sistema

Os diagramas usam Mermaid e são renderizados pelo GitHub.

## Regras de negócio

1. Existem três cores de caixa: cinza, preta e azul. A cinza tem prioridade.
2. Todo palete está em um só lugar: **Reserva** ou um **passa-palete** (ex.: `PAB-PP1`).
3. Uma passada só começa com **9 cinzas** retiradas da reserva.
4. As caixas em uso na passada **não entram** na contagem de estoque do nível nem da reserva.
5. Na troca, as caixas novas saem da reserva e as substituídas voltam para ela (palete `DEVOLUCAO`).
6. Paletes que chegam a zero caixas saem da reserva automaticamente.

## 1. Recebimento de palete

```mermaid
flowchart TD
  A[Palete chega] --> B[Aba Reserva: informar código e caixas por cor]
  B --> C{Destino}
  C -->|Reserva| D[Fica guardado]
  C -->|Passa-palete| E[Entra no estoque do nível]
```

## 2. Iniciar passada

```mermaid
flowchart TD
  A[Escolher passa-palete parado] --> B{Reserva tem 9 cinzas?}
  B -->|Não| C[Aviso: reserva insuficiente]
  B -->|Sim| D[Retirar 9 cinzas da reserva]
  D --> E[Passada ativa com 9 cinzas em uso]
```

## 3. Troca de caixas

```mermaid
flowchart TD
  A[Passada ativa] --> B[Escolher cor que sai, cor que entra e quantidade]
  B --> C{Passada tem a cor? Reserva tem a nova?}
  C -->|Não| D[Aviso com a quantidade disponível]
  C -->|Sim| E[Nova sai da reserva e entra na passada]
  E --> F[Antiga volta para a reserva no palete DEVOLUCAO]
```

## 4. Encerrar passada

Todas as caixas em uso voltam para a reserva (palete `DEVOLUCAO`) e o passa-palete fica parado.

## 5. Movimentação de palete

No seletor **Mover para** da tabela, escolha a reserva ou outro passa-palete. As quantidades podem ser corrigidas direto na tabela.

## 6. Estimativa de abastecimento

```mermaid
flowchart TD
  P[Parâmetros: consumo/dia, dias de cobertura, trocas/dia, caixas por troca] --> N
  M[Mix de cores = proporção do estoque atual] --> N
  N[Necessário por nível = passadas ativas x consumo + trocas x caixas x dias] --> A
  S[Estoque no nível] --> A[Abastecer = necessário - estoque]
  A --> R{Reserva cobre abastecimento + 9 cinzas por passada parada?}
  R -->|Sim| OK[OK]
  R -->|Não| F[Alerta de falta por cor]
```

## 7. Backup

Aba **Dados**: **Exportar JSON** gera o conteúdo, que pode ser salvo e depois restaurado com **Importar JSON**. É também o jeito de levar os dados de um aparelho para outro.

## Atualização 2.0: login, pedidos e prioridade

```mermaid
flowchart TD
  G[Gestão: aba Abastecimento] --> P[Lista por prioridade: sem caixas primeiro, depois menor cobertura]
  P --> E{Cinza da reserva cobre a falta total?}
  E -->|Sim| C[Sugere cinza]
  E -->|Não| X[Emergência: sugere pretas e azuis]
  C --> Q[Gestão cria pedido]
  X --> Q
  Q --> O[Operador vê pedido pendente]
  O --> R[Retira da reserva e abastece o passa-palete]
  R --> HI[Pedido vira histórico do operador]
  R --> S[Passa-palete pode começar ou trocar com as próprias caixas]
```

Regras novas:
- Necessário por passa-palete = demanda/dia (200) + 9 para começar (se parada) + 9 por troca (1 ou 2).
- Começar ou trocar usa 9 caixas do próprio passa-palete. Sem elas, o passa-palete fica marcado como sem caixas.
- Só cinza começa ou troca. Pretas e azuis só quando a cinza livre da reserva não cobre a falta total.
- Cada palete tem tamanho P (pequena) ou G (grande).
- O login é feito no navegador e não é seguro. Para uso real, é preciso um servidor.

## Atualização 2.2: palete recolhido e P/G no mesmo palete

```mermaid
flowchart TD
  A[Operador vê pedido pendente] --> B[Recolhe um palete na reserva]
  B --> C[Informa o palete no sistema]
  C --> D{Palete tem as caixas do pedido?}
  D -->|Não| E[Aviso: escolha outro palete]
  D -->|Sim| F[Palete sai da reserva e fica no passa-palete]
  F --> G{Pedido completo?}
  G -->|Sim| H[Pedido concluído e entra no histórico]
  G -->|Não| I[Pedido segue pendente, com o que falta]
  I --> B
```

- Um palete pode ter caixas pequenas (P) e grandes (G) de qualquer cor.
- O palete inteiro vai para o passa-palete, com o mesmo código, e aparece na aba Mezaninos.
- Ao começar ou trocar passada, as caixas pequenas saem primeiro.
