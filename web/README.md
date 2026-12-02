# Crônicas das Cartas Arcanas — Web

## Executar

Na pasta `web`, rode `npm install` e depois `npm start`. Abra `http://localhost:3000`. Para jogar por LAN, os outros jogadores devem abrir o endereço de rede mostrado no terminal e informar o código da sala.

## Novas interações

- Ataques podem usar o desafio de ritmo: pressione Espaço, Enter ou o botão quando o marcador cruzar a faixa azul. Um acerto concede +2 de dano no primeiro golpe; errar não reduz o dano. O controle `Ritmo` no combate liga ou desliga o recurso, e a escolha fica salva na sessão do navegador.
- No solo, `Desfazer` ou a tecla `Z` reverte a última carta jogada enquanto nenhuma outra ação foi feita. O estado e a semente aleatória são restaurados juntos.
- Efeitos sonoros curtos acompanham ações; o controle `Mudo` os desativa. As animações respeitam a preferência do sistema por movimento reduzido.
- O multiplayer mostra mão, compra e descarte do jogador da vez. Cartas cooperativas podem proteger ou curar aliados. Uma desconexão LAN permite reconectar por até 45 segundos usando a mesma aba do navegador.

## Balanceamento

O primeiro ajuste aproxima a vida inicial das classes: Mago 70, Ladino 72, Guardião 86, Necromante 73 e Invocador 74; Guerreiro permanece com 80. Cartas, relíquias e identidades de classe foram preservadas.

## Validar

- `npm test` executa as verificações de conteúdo, combate, ritmo, cartas cooperativas e ciclos de compra/descarte.
- `node test/ws-smoke.js` verifica salas LAN, turnos, mãos separadas e reconexão. Inicie o servidor antes; `WS_URL` permite escolher outro endereço, por exemplo `ws://localhost:3125/ws`.
