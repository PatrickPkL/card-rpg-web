# PRD — Crônicas das Cartas Arcanas

> **Documento:** Product Requirements Document descritivo do estado implementado  
> **Projeto:** `card-rpg` — roguelite de cartas em Python puro (stdlib)  
> **Atualização:** 2026-11-27  
> **Idioma:** português do Brasil  
> **Fonte:** código, dados e testes presentes em `C:\Users\aluno.den\Downloads\card-rpg\card-rpg`

---

## 1. Visão geral

Um deckbuilder roguelite offline, com duas interfaces completas (Tkinter e terminal), campanha de **5 atos**, **6 classes**, progressão meta entre corridas, **Modo Infinito** e **multijogador local/hotseat/LAN para 2 a 4 jogadores**. O loop é: escolher classe → percorrer mapa ramificado de 9 linhas → combates, eventos, descanso, loja e tesouro → chefe com Fase 2 → próximo ato → Deusa da Morte → encerrar ou continuar no infinito.

Não há dependências externas obrigatórias. O save é JSON local e versionado; a meta-progressão usa outro JSON.

### 1.1 Números reais do conteúdo

| Item | Quantidade |
|---|---:|
| Classes jogáveis | 6 |
| Cartas em `CARDS` | 105 (todas com `upgrade`) |
| Pools de cartas `CLASS_POOLS` | 6 (um por classe) |
| Armas em `WEAPONS` | 26 (8 lendárias; 4 com `min_act` 4/5) |
| Templates em `ENEMIES` | 46 (8 chefes, todos com Fase 2) |
| Eventos em `EVENTS` | 16 (3 opções cada) |
| Relíquias em `RELICS` | 20 |
| Atos campanha | 5 (`MAX_ACT = 5`) |
| Temas de ato | 5 (`ACT_THEMES`) |
| Modos multiplayer | `local`, `hotseat`, `lan` (2 a 4 jogadores) |
| Testes automatizados | 28 |

`FINAL_BOSS_ID = 'deusa_morte'`. `BOSS_LEGENDARY` associa 5 chefes a armas lendárias (`rei_goblin`, `hidra`, `senhor_abismo`, `rei_das_almas`, `deusa_morte`).

---

## 2. Controle e experiência do jogador

### 2.1 Entrada

`main.py` usa `argparse`:

| Comando | Efeito |
|---|---|
| `python main.py` | GUI Tkinter por padrão; se falhar, faz fallback para terminal |
| `python main.py --terminal` | Terminal direto |
| `python main.py --terminal --seed 1` | Terminal com semente fixa |
| `python main.py --terminal --act 6 --seed 1` | Terminal já no Modo Infinito (Ato 6) |

`Ctrl+C` imprime `Saindo...` e encerra sem traceback.

### 2.2 Interface gráfica

- Menu com Nova Jornada, Continuar, Santuário Arcano, Modo Infinito, Multijogador, Ajuda e Sair.
- Seleção de classe com cartões de atributos e botão "Jogar no Modo Infinito com X" quando aplicável.
- Mapa clicável com legenda `C` Combate, `E` Elite, `?` Evento, `D` Descanso, `$` Loja, `T` Tesouro e `B` Chefe; nós concluídos recebem `x`.
- Combate com mão clicável, alvo escolhido quando há vários inimigos, log, poções, arsenal e "Fim do turno".
- Telas de recompensa de carta/chefe, relíquia, descanso, loja, evento, tesouro, baralho e resultados.
- `ui/animations.py` fornece efeitos visuais; `ui/mp_gui.py` fornece a sala e o HUD do multijogador.

### 2.3 Terminal

- Menu: Novo jogo, Continuar, Santuário Arcano, Multijogador local, Modo Infinito (Ato 6), Ajuda, Sair.
- Combate: número da carta joga, `f` encerra turno, `i` mostra baralho, `d` desiste.
- Mapa: numeração dos nós alcançáveis, além de baralho/arsenal/poções e salvar/sair.

---

## 3. Arquitetura

```text
main.py
├── ui/
│   ├── gui.py          # GameGUI, run_gui
│   ├── mp_gui.py       # MultiplayerMenu, MultiplayerHUD
│   ├── animations.py   # AnimationController, draw_card, efeitos
│   └── terminal.py     # utilitários de texto
├── game/
│   ├── services.py     # regras compartilhadas: RunState, combate, recompensas, save, MAP, infinito
│   ├── engine.py       # menu/fluxo do terminal; delega regras a services
│   ├── combat.py       # renderização e loop de combate do terminal
│   ├── content.py      # ENEMIES, ACT_POOLS, RELICS, EVENTS, temas, chefes
│   ├── mapgen.py       # nós, símbolos e geração do mapa
│   ├── meta.py         # MetaState, essência, melhorias, save da meta
│   ├── multiplayer.py  # MultiplayerGame, MpState, snapshot, LAN e loopback
│   └── save.py         # save versionado e atômico
├── entities/
│   ├── classes.py      # CLASSES (6)
│   ├── combatant.py    # Combatant, Player, Enemy (Fase 2)
│   └── weapons.py      # WEAPONS (26), criação e drop
└── cards/
    ├── base.py         # Card, make_card, upgrade
    ├── library.py      # CARDS (105), CLASS_POOLS, recompensas
    └── effects.py      # efeitos de carta, intenções e ticks de status
```

- `game/services.py` é a camada de regras reutilizada por GUI e terminal.
- `game/engine.py` mantém compatibilidade de API (`new_player`, `serialize_state`, `deserialize_state`, `boss_victory`, etc.) delegando a `services`.
- `cards/effects.py` interpreta efeitos declarativos (listas de dicionários com `type`).
- `game/multiplayer.py` usa `MpState`/`MpResult`, `snapshot()`/`apply_snapshot()` e mensagens JSON por linha via socket para LAN.
- `RunState` concentra `player`, `act`, `rng`, `layers`, posição no mapa, `meta` e marcadores de recursos pendentes.

---

## 4. Conteúdo implementado

### 4.1 Classes

| ID | Nome | HP | Relíquia inicial | Arma inicial | Foco |
|---|---|---:|---|---|---|
| `guerreiro` | Guerreiro | 80 | Amuleto da Força | Espada de Ferro | dano e Força |
| `mago` | Mago | 65 | Cajado Arcano | Cajado do Aprendiz | energia e área |
| `ladino` | Ladino | 70 | Adaga Envenenada | Adaga Oculta | veneno e multi-hit |
| `guardiao` | Guardião | 90 | Escudo Antigo | Escudo da Legião | Escudo e contra-ataque |
| `necromante` | Necromante | 68 | Coroa das Almas | Bastão do Necromante | Almas |
| `invocador` | Invocador | 72 | Totem dos Espíritos | Cajado do Invocador | Espíritos |

Todas começam com 10 cartas e 3 de energia. `CLASS_POOLS` contém apenas IDs válidos de `CARDS`.

### 4.2 Cartas, efeitos e status

- 105 cartas nos tipos ataque, defesa, habilidade e poder; comuns, incomuns e raras.
- Recompensas e loja usam pesos `comum:60`, `incomum:30`, `rara:10`; chefe garante uma rara na primeira opção.
- Efeitos novos: `souls_gain`, `souls_spend_damage`, `summon_spirit`, `spirit_strike`, `block_per_spirit`, além dos clássicos de dano, Escudo, compra, cura e status.
- Status exibidos por `services.STATUS_NAMES` incluem **Almas** (`almas`) e **Espíritos** (`espiritos`), além de Escudo, Força, Vulnerável, Fraqueza, Veneno, Espinhos, Arte do Veneno, Regeneração e Foco.

### 4.3 Armas

- 26 armas com raridades comum, incomum, rara e lendária.
- Bônus: dano, Escudo, energia inicial, crítico, veneno no primeiro ataque, roubo de vida, Almas/Espíritos no início ou ao matar e carta extra.
- Ações: equipar, aprimorar até `+3` e desmontar por ouro; preços por raridade.
- 4 lendárias novas exigem atos mais altos: `cetro_da_morte`, `olho_da_eternidade` (`min_act=4`), `foice_da_deusa` e `cajado_do_trono_abissal` (`min_act=5`).
- `random_weapon_drop(rng, rarity=None, act=1)` respeita `min_act`; drops normais também respeitam o ato e o desbloqueio de lendárias na meta.

### 4.4 Inimigos, eventos e relíquias

- 46 templates em `ENEMIES`, distribuídos em `ACT_POOLS` dos atos 1 a 5, com 8 chefes.
- 16 eventos com 3 opções cada, incluindo efeitos de Almas/Espíritos, essência, armas e risco de ouro/HP.
- 20 relíquias: 4 iniciais para as classes antigas, 2 iniciais para Necromante/Invocador e o restante encontrável. Destaques: `coroa_das_almas`, `totem_dos_espiritos`, `amuleto_da_colheita`, `cristal_de_invocacao`.

---

## 5. Mecânicas novas

### 5.1 Almas (Necromante)

- `gain_souls()` acumula até 10; `spend_souls()` consome o saldo.
- `toque_funesto`, `colheita_almas`, `drenar_alma`, `colheita_final` etc. usam `souls_gain`/`souls_spend_damage`.
- Ao derrotar inimigo, `_on_enemy_killed()` soma Almas de `char_class`, relíquia `amuleto_da_colheita` e bônus `souls_on_kill` da arma.
- `state.pending_souls` guarda Almas de eventos e é transferido para o jogador em `begin_combat()`.

### 5.2 Espíritos (Invocador)

- `gain_spirits()` acumula até 10 e considera `spirit_bonus` da arma equipada.
- `summon_spirit` convoca; `spirit_strike` gasta Espíritos para dano; `block_per_spirit` converte Espíritos em Escudo.
- `tick_statuses_end_player()` faz cada Espírito atacar um inimigo vivo (2 de dano por Espírito, distribuídos entre os alvos).
- `run_enemy_phase()` concede Escudo igual ao número de Espíritos após `start_turn()`.
- `state.pending_spirits` funciona como o equivalente de evento para o próximo combate.

### 5.3 Tesouro

`services.resolve_treasure(state, choice)` aceita `ouro`, `reliquia`/`relíquia`, `arma`, `poção`/`pocao` e `seguir`. O ouro é `60 + ato * 10 + andar * 2`. Os rótulos estão em `TREASURE_OPTIONS`.

### 5.4 Armas e poções

- Até 3 poções na mochila; `pocao_cura`, `pocao_furia`, `pocao_energia`, `pocao_escudo` e `pocao_veneno`.
- Armas são recompensa de combate, loja, tesouro e chefes; o mapping de chefe garante a lendária correspondente quando desbloqueada.

---

## 6. Atos, chefes e Fase 2

`MAX_ACT = 5` e `ACT_THEMES`:

| Ato | Tema | Chefes possíveis |
|---:|---|---|
| 1 | Floresta de Verdantar | Rei Goblin, Capitão Goblin |
| 2 | Cavernas de Pedrancor | Hidra Antiga, Rainha das Aranhas |
| 3 | Fortaleza Abissal | Senhor do Abismo, Dragão Ancião |
| 4 | Cemitério das Almas | Rei das Almas |
| 5 | Trono Etero | Deusa da Morte |

`Enemy` possui `phase2`, `phase2_trigger`, `phase2_intents`, `phase2_name`, `phase2_text` e `check_phase2(log=None)`. Ao cair abaixo do gatilho (padrão `0.5`), o chefe troca de nome, substitui as intenções e registra a mensagem no log. `PHASE2_TEMPLATES` completa os chefes antigos; os demais já declaram Fase 2 diretamente em `ENEMIES`.

Intenções suportadas por `apply_enemy_intent()`: `attack`, `attack_multi`, `defend`, `buff`, `debuff`, `attack_debuff`, `attack_defend`, `poison`, `heal`, `summon`, `drain`, `shield_buff` e `wait`. `summon` reforça o inimigo, `drain` causa dano e cura o inimigo, e `shield_buff` concede Escudo + Força.

A vitória no Ato 5 abre a escolha: encerrar a campanha ou continuar no Modo Infinito.

---

## 7. Modo Infinito

- Entrada direta: menu "Modo Infinito (Ato 6)" ou GUI "Modo Infinito".
- API: `services.create_endless_run(...)`, `services.enter_endless_mode(state)`, `services.advance_act()` e `services.boss_victory(state)`.
- `act_theme()` retorna `Eternidade Infinita - Ciclo N` para `act > 5`.
- `spawn_encounter()` reaproveita `ACT_POOLS[MAX_ACT]` com escala de HP crescente por ato/andar.
- `MetaState.best_endless_act` e `record_endless_act(act)` registram o recorde; `finish_run()` também o atualiza.
- Save preserva `endless`, `pending_souls` e `pending_spirits`.

### 7.1 Plano de teste manual do Modo Infinito

1. **Via linha de comando:** executar `python main.py --terminal --act 6 --seed 1`; conferir cabeçalho do Ato 6, tema `Eternidade Infinita - Ciclo 1`, mapa com nó `T` e combate normal/elite/boss gerado sem erro. Para um smoke não interativo no PowerShell, use:

   ```powershell
   "1`n1`nx`n6`nx`n7`n" | python main.py --terminal --seed 1 --act 6
   ```

   A sequência escolhe classe, salva e volta ao menu, depois sai sem depender de EOF.
2. **Via menu:** executar `python main.py --terminal`, escolher "Modo Infinito (Ato 6)" e repetir a checagem; na GUI, clicar em "Modo Infinito" e escolher uma classe.
3. **Fase 2:** no chefe do ciclo, reduzir o HP até o gatilho e confirmar troca de nome, intenções e mensagem no log.
4. **Recursos pendentes:** usar evento de Almas/Espíritos, salvar e carregar; confirmar que `pending_souls`/`pending_spirits` sobrevivem ao roundtrip e são aplicados no próximo combate.
5. **Progressão:** vencer o chefe, avançar para o Ato 7 e conferir `best_endless_act` no Santuário/estado salvo.
6. **Automação:** `python -m unittest discover -s tests -v` cobre criação do Ato 6, `enter_endless_mode`, recorde da meta e roundtrip de save.

---

## 8. Multijogador 2 a 4 jogadores

`game/multiplayer.py` expõe `MultiplayerGame` e `loopback_test()` (também como método estático). Construtor aceita `mode='local'|'hotseat'|'lan'`, `max_players=2..4`, `pvp`/`is_pvp`, `seed`, `player_names`, `player_classes`, `peer`, `is_host`, `port` e `host`.

- Modos co-op e PvP; turnos alternados por `active_index` e `_proximo_index()`.
- `MULTIPLAYER_CARDS` com 6 cartas próprias; ações `play_card`, `end_turn`, `use_potion`, `start_draft`, `draft`, `action`.
- `MpResult.ok/messages` para retorno uniforme; `snapshot()`/`apply_snapshot()` para sincronização.
- LAN usa `HostServer`, `ClientConnector` e `NetworkPeer` com mensagens JSON linha a linha; `poll()`, `disconnect()` e `loopback_test()` completam o ciclo.

---

## 9. Saves e metadata

- `savegame.json` na raiz, `SAVE_VERSION = 2`, escrita atômica via arquivo `.tmp` + `os.replace`.
- `services.serialize_state()` grava ato, seed/estado do RNG, posição no mapa, `game_won`, kills, armas/poções, `endless`, `pending_souls`, `pending_spirits`, `class_id`, `meta` e player (deck, armas, equipamento, relíquias, poções).
- `services.deserialize_state()` aceita saves legados (sem `version`, sem armas e sem campos novos), aplicando padrões seguros.
- `meta_save.json` (`game/meta.py`) guarda `runs`, `wins`, `kills`, `weapons_found`, `essence`, `upgrades`, `unlocked_legendary` e `best_endless_act`.
- `award_meta()` concede essência por fim de corrida; `MetaState.apply_upgrade()` evolui vida, ouro, drop e lendária.

---

## 10. Testes e validação

Arquivos: `tests/test_smoke.py` e `tests/test_features.py`. Cobertura:

- Bugs antigos preservados: BUG-01 a BUG-06 (incluindo save v2 e legacy load).
- Catálogos: 6 classes, 105 cartas com upgrade, pools válidos, 26 armas, armas iniciais de Necromante/Invocador, 20 relíquias, 16 eventos.
- Mecânicas: Almas ao derrotar inimigo, Espíritos causando dano no fim do turno, intenções `summon`/`drain`/`shield_buff`/`heal`.
- Mundo: 5 atos, encontros nos atos 4/5, 8 chefes com Fase 2, nó `T` no mapa.
- Sistema: tesouro com ouro, save/load com campos do infinito, `MetaState.best_endless_act`, multiplayer local/hotseat com 3 e 4 jogadores.

Comandos obrigatórios:

```bash
python -m unittest discover -s tests -v
python -m py_compile tests/test_features.py tests/test_smoke.py
```

Resultado atual: **28 testes, 28 OK**; `py_compile` sem erros.

---

## 11. Pendências e observações

1. **Hook de Almas por classe:** `cards/effects.py::_on_enemy_killed` aceita `class_id` e `char_class`; `bastao_necromante` não concede `souls_on_kill` para evitar duplicar o bônus da classe.
2. `BOSS_LEGENDARY` cobre 5 dos 8 chefes; os outros três concedem armas pelo drop genérico.
3. A automação não cobre GUI Tkinter nem uma sessão LAN real com sockets; `loopback_test()` cobre a lógica local e snapshot.
4. No terminal, EOF em `ui.choose()` retorna a primeira opção por compatibilidade; por isso o smoke não interativo envia `Sair` explicitamente em vez de depender de fim de entrada.
