# Crônicas das Cartas Arcanas

RPG roguelite de cartas (deckbuilder) em Python puro, offline e em português. Escolha uma entre **6 classes**, percorra **5 atos** em um mapa ramificado, vença combates por turnos, colete cartas e armas, enfrente eventos, tesouros e chefes com Fase 2. Ao derrotar a Deusa da Morte, encerre a jornada ou continue no **Modo Infinito**.

## Requisitos

- Python 3.10+ (testado com 3.14). Sem dependências externas obrigatórias.
- Interface gráfica: `tkinter`, incluído na instalação padrão do Python no Windows. Se indisponível, o jogo entra automaticamente no modo terminal.

## Como executar

```bash
python main.py                          # GUI (padrão, com fallback para terminal)
python main.py --terminal               # modo texto
python main.py --terminal --seed 1      # modo texto com semente fixa
python main.py --terminal --act 6       # inicia direto no Modo Infinito (Ato 6)
```

No Windows/PowerShell, use `python .\main.py` ou `python .\main.py --terminal --act 6`.

## Conteúdo

- **6 classes jogáveis**, cada uma com relíquia e arma iniciais:
  - **Guerreiro** — Força e dano pesado.
  - **Mago** — energia, compra de cartas e magias em área.
  - **Ladino** — veneno, multi-ataques e debuffs.
  - **Guardião** — Escudo, defesa e contra-ataques.
  - **Necromante** — acumula **Almas** ao derrubar inimigos e as converte em dano.
  - **Invocador** — convoca **Espíritos** que atacam e protegem a cada turno.
- **105 cartas** comuns, incomuns e raras, todas aprimoráveis.
- **26 armas**, incluindo lendárias desbloqueáveis por chefes (4 exigem os atos 4 e 5).
- **46 inimigos** em 5 atos, com **8 chefes** e Fase 2 para todos.
- **16 eventos** com 3 escolhas cada e **20 relíquias**.
- Mapa com Combate, Elite, Evento, Descanso, Loja, **Tesouro (`T`)** e Chefe.
- **Modo Infinito**: continue além do Ato 5 pelo menu "Modo Infinito", por `--act 6` ou ao vencer a campanha; o recorde fica na meta-progressão.
- **Multijogador local, hotseat e LAN para 2 a 4 jogadores**, nos modos cooperativo e PvP.
- **Salvar e carregar** a corrida em `savegame.json`; meta-progressão em `meta_save.json`.

## Controles

- **GUI**: botões e mapa clicáveis; clique nas cartas para jogá-las e escolha o alvo quando houver mais de um inimigo; use "Fim do turno".
- **Terminal**: número da carta para jogar, `f` para encerrar o turno, `i` para ver o baralho e `d` para desistir.
- **Multijogador**: escolha a quantidade de jogadores, as classes e as ações de cada turno (jogar carta, usar poção, passar turno e draft).

## Estrutura

- `main.py` — ponto de entrada e argumentos de linha de comando.
- `cards/` — modelo de cartas, efeitos e biblioteca de 105 cartas.
- `entities/` — classes, combatentes e armas.
- `game/` — regras compartilhadas (`services.py`), conteúdo, mapa, save, meta e multijogador.
- `ui/` — interface gráfica, HUD multijogador, animações e terminal.
- `tests/` — suíte automatizada com testes de smoke e de recursos.

## Como testar

```bash
python -m unittest discover -s tests -v
python -m py_compile tests/test_features.py tests/test_smoke.py
```

A suíte atual executa **28 testes**, cobrindo os bugs corrigidos, os novos conteúdos, o Modo Infinito e o multijogador com 3 e 4 jogadores.
