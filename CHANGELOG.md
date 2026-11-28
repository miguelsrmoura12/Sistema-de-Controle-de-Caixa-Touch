# Mudanças

## 2.2.0
- Palete com caixas P e G misturadas, por cor.
- Operador informa o palete recolhido na reserva; ele vai inteiro para o passa-palete (entrega parcial permitida).
- Front-end separado em `css/` e `js/` (dados, regras, telas, eventos).
- Workflow do Pages publica só o front-end.

## 2.1.0
- Servidor Node com banco SQLite e API REST (login com hash, token, perfis, histórico de movimentações).
- O front-end usa a API quando servido pelo servidor e continua no modo local fora dele.
- Testes de fluxo (`npm test`), Dockerfile e `.env.example`.

## 2.0.0
- Login por perfil: Gestão e Operador (demonstração: gestor/gestor123, operador1/op123).
- Gestão: abastecimento por passa-palete em ordem de prioridade (demanda 200/dia, 9 para começar, 1 a 2 trocas), marcação de passa-palete sem caixas para começar ou trocar, pedidos aos operadores.
- Operador: vê os pedidos do gestor, retira da reserva e abastece, com histórico próprio.
- Só cinza começa ou troca passada. Pretas e azuis só em emergência (cinza insuficiente na reserva).
- Caixas diferenciadas por tamanho: P (pequena) e G (grande).
- Começar e trocar passada passam a usar as caixas do próprio passa-palete.

## 1.0.0
- Versão inicial: reserva, mezaninos, passa-paletes, passada de 9 cinzas, estimativa e API local.
