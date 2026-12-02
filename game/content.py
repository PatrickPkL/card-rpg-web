from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Any, Callable
import random
import copy

from entities.combatant import Enemy


MAX_ACT = 5

ACT_THEMES: Dict[int, str] = {
    1: "Floresta de Verdantar",
    2: "Cavernas de Pedrancor",
    3: "Fortaleza Abissal",
    4: "Cemitério das Almas",
    5: "Trono Etero",
}

FINAL_BOSS_ID = "deusa_morte"

BOSS_LEGENDARY: Dict[str, str] = {
    "rei_goblin": "espada_runica",
    "hidra": "olho_da_eternidade",
    "senhor_abismo": "foice_do_fim",
    "rei_das_almas": "cetro_da_morte",
    "deusa_morte": "foice_da_deusa",
}


def get_act_theme(act: int) -> str:
    if act <= MAX_ACT:
        return ACT_THEMES.get(act, ACT_THEMES[MAX_ACT])
    return f"Eternidade Infinita - Ciclo {act - MAX_ACT}"


def boss_legendary_id(enemy_id: str) -> str | None:
    return BOSS_LEGENDARY.get(enemy_id)


# ---------- Enemy templates ----------

def make_enemy(tpl: Dict[str, Any], rng: random.Random, hp_scale: float = 1.0) -> Enemy:
    hp = int(int(tpl["max_hp"]) * hp_scale)
    e = Enemy(
        name=tpl["name"],
        max_hp=hp,
        hp=hp,
        id=tpl.get("id", tpl["name"]),
        intents=copy.deepcopy(tpl.get("intents", [])),
        gold_reward=int(tpl.get("gold", 10) * (1.0 + (hp_scale - 1.0) * 0.3)),
        act=tpl.get("act", 1),
        is_boss=tpl.get("boss", False),
        phase2_intents=copy.deepcopy(tpl.get("phase2_intents", [])),
        phase2_name=tpl.get("phase2_name", ""),
        phase2_text=tpl.get("phase2_text", ""),
        phase2_trigger=float(tpl.get("phase2_trigger", 0.5)),
    )
    return e


ENEMIES: Dict[str, Dict[str, Any]] = {
    # Ato 1
    "rato": {"id": "rato", "name": "Rato Gigante", "max_hp": 20, "act": 1, "gold": 10,
             "intents": [{"type": "attack", "value": 5, "text": "morde (5)"},
                         {"type": "attack", "value": 6, "text": "morde forte (6)"},
                         {"type": "defend", "value": 4, "text": "rosna (escudo 4)"}]},
    "slime": {"id": "slime", "name": "Slime Ácido", "max_hp": 24, "act": 1, "gold": 12,
              "intents": [{"type": "attack_debuff", "value": 4, "status": "vulneravel", "status_value": 1, "text": "gosma (4 + vulnerável)"},
                          {"type": "defend", "value": 6, "text": "endurece (escudo 6)"},
                          {"type": "attack", "value": 6, "text": "golpe ácido (6)"}]},
    "goblin": {"id": "goblin", "name": "Goblin Saqueador", "max_hp": 22, "act": 1, "gold": 13,
               "intents": [{"type": "attack", "value": 6, "text": "apunhala (6)"},
                           {"type": "attack", "value": 5, "text": "golpe rápido (5)"},
                           {"type": "debuff", "status": "fraqueza", "value": 1, "text": "joga areia (fraqueza 1)"}]},
    "lobo": {"id": "lobo", "name": "Lobo Selvagem", "max_hp": 26, "act": 1, "gold": 13,
             "intents": [{"type": "attack", "value": 7, "text": "mordida (7)"},
                         {"type": "buff", "status": "forca", "value": 2, "text": "uiva (força +2)"},
                         {"type": "attack", "value": 6, "text": "investida (6)"}]},
    "bandido": {"id": "bandido", "name": "Bandido", "max_hp": 28, "act": 1, "gold": 15,
                "intents": [{"type": "attack", "value": 7, "text": "corte (7)"},
                            {"type": "attack_defend", "value": 5, "block": 5, "text": "golpe e guarda (5 dano, 5 escudo)"},
                            {"type": "attack", "value": 8, "text": "golpe pesado (8)"}]},
    "esqueleto": {"id": "esqueleto", "name": "Esqueleto", "max_hp": 23, "act": 1, "gold": 12,
                  "intents": [{"type": "attack", "value": 6, "text": "espada velha (6)"},
                              {"type": "defend", "value": 5, "text": "ossos cruzados (escudo 5)"},
                              {"type": "attack", "value": 7, "text": "golpe ósseo (7)"}]},
    "morcego": {"id": "morcego", "name": "Morcego Faminto", "max_hp": 18, "act": 1, "gold": 10,
                "intents": [{"type": "attack", "value": 4, "text": "arranha (4)"},
                            {"type": "attack_multi", "value": 2, "hits": 3, "text": "enxame (2x3)"},
                            {"type": "debuff", "status": "fraqueza", "value": 1, "text": "guincho (fraqueza 1)"}]},

    # Ato 1 elite
    "ogro_jovem": {"id": "ogro_jovem", "name": "Ogro Jovem", "max_hp": 55, "act": 1, "gold": 30, "elite": True,
                   "intents": [{"type": "attack", "value": 10, "text": "porrada (10)"},
                               {"type": "buff", "status": "forca", "value": 3, "text": "enfurece (força +3)"},
                               {"type": "attack", "value": 12, "text": "esmagar (12)"},
                               {"type": "defend", "value": 8, "text": "resiste (escudo 8)"}]},
    "cultista": {"id": "cultista", "name": "Cultista Sombrio", "max_hp": 48, "act": 1, "gold": 28, "elite": True,
                 "intents": [{"type": "buff", "status": "forca", "value": 3, "text": "ritual (força +3)"},
                             {"type": "attack", "value": 6, "text": "golpe sombrio (6)"},
                             {"type": "attack", "value": 8, "text": "lamina negra (8)"},
                             {"type": "debuff", "status": "vulneravel", "value": 2, "text": "maldição (vulnerável 2)"}]},

    # Ato 2
    "orc": {"id": "orc", "name": "Orc Guerreiro", "max_hp": 40, "act": 2, "gold": 20,
            "intents": [{"type": "attack", "value": 10, "text": "machadada (10)"},
                        {"type": "attack_defend", "value": 7, "block": 6, "text": "golpe e bloqueio (7/6)"},
                        {"type": "buff", "status": "forca", "value": 2, "text": "grito (força +2)"}]},
    "aranha": {"id": "aranha", "name": "Aranha Venenosa", "max_hp": 34, "act": 2, "gold": 18,
               "intents": [{"type": "poison", "value": 3, "text": "presa venenosa (veneno 3)"},
                           {"type": "attack", "value": 7, "text": "mordida (7)"},
                           {"type": "attack_debuff", "value": 5, "status": "fraqueza", "status_value": 1, "text": "teia (5 + fraqueza)"}]},
    "mago_renegado": {"id": "mago_renegado", "name": "Mago Renegado", "max_hp": 36, "act": 2, "gold": 22,
                      "intents": [{"type": "attack", "value": 11, "text": "seta arcana (11)"},
                                  {"type": "debuff", "status": "vulneravel", "value": 2, "text": "marca arcana (vulnerável 2)"},
                                  {"type": "defend", "value": 10, "text": "barreira (escudo 10)"},
                                  {"type": "attack", "value": 9, "text": "explosão (9)"}]},
    "cavaleiro_negro": {"id": "cavaleiro_negro", "name": "Cavaleiro Negro", "max_hp": 45, "act": 2, "gold": 24,
                        "intents": [{"type": "attack", "value": 11, "text": "espada pesada (11)"},
                                    {"type": "defend", "value": 12, "text": "guarda total (escudo 12)"},
                                    {"type": "attack_defend", "value": 8, "block": 8, "text": "golpe firme (8/8)"}]},
    "assassino": {"id": "assassino", "name": "Assassino", "max_hp": 32, "act": 2, "gold": 21,
                  "intents": [{"type": "attack_multi", "value": 4, "hits": 3, "text": "chuva de facas (4x3)"},
                              {"type": "poison", "value": 4, "text": "lâmina tóxica (veneno 4)"},
                              {"type": "attack", "value": 12, "text": "golpe mortal (12)"}]},
    "harpia": {"id": "harpia", "name": "Harpia", "max_hp": 35, "act": 2, "gold": 19,
               "intents": [{"type": "attack", "value": 8, "text": "garra (8)"},
                           {"type": "debuff", "status": "fraqueza", "value": 2, "text": "grito estridente (fraqueza 2)"},
                           {"type": "attack", "value": 10, "text": "mergulho (10)"}]},
    "golem_pedra": {"id": "golem_pedra", "name": "Golem de Pedra", "max_hp": 50, "act": 2, "gold": 23,
                    "intents": [{"type": "attack", "value": 9, "text": "soco (9)"},
                                {"type": "defend", "value": 15, "text": "endurecer (escudo 15)"},
                                {"type": "attack", "value": 13, "text": "esmagar (13)"}]},

    # Ato 2 elite
    "necromante": {"id": "necromante", "name": "Necromante", "max_hp": 75, "act": 2, "gold": 45, "elite": True,
                   "intents": [{"type": "poison", "value": 5, "text": "praga (veneno 5)"},
                               {"type": "attack", "value": 12, "text": "raio da morte (12)"},
                               {"type": "buff", "status": "forca", "value": 3, "text": "poder sombrio (força +3)"},
                               {"type": "attack_debuff", "value": 8, "status": "vulneravel", "status_value": 2, "text": "toque vil (8 + vulnerável 2)"}]},
    "campeao_orc": {"id": "campeao_orc", "name": "Campeão Orc", "max_hp": 85, "act": 2, "gold": 45, "elite": True,
                    "intents": [{"type": "attack", "value": 14, "text": "machado brutal (14)"},
                                {"type": "buff", "status": "forca", "value": 4, "text": "fúria (força +4)"},
                                {"type": "attack_multi", "value": 6, "hits": 2, "text": "duplo golpe (6x2)"},
                                {"type": "attack_defend", "value": 10, "block": 10, "text": "investida (10/10)"}]},

    # Ato 3
    "dragao_jovem": {"id": "dragao_jovem", "name": "Dragão Jovem", "max_hp": 70, "act": 3, "gold": 35,
                     "intents": [{"type": "attack", "value": 14, "text": "garra flamejante (14)"},
                                 {"type": "attack_debuff", "value": 10, "status": "vulneravel", "status_value": 2, "text": "bafo quente (10 + vulnerável 2)"},
                                 {"type": "defend", "value": 12, "text": "escamas (escudo 12)"},
                                 {"type": "buff", "status": "forca", "value": 3, "text": "fúria dracônica (força +3)"}]},
    "demonio": {"id": "demonio", "name": "Demônio Menor", "max_hp": 60, "act": 3, "gold": 32,
                "intents": [{"type": "attack", "value": 13, "text": "chama infernal (13)"},
                            {"type": "poison", "value": 5, "text": "maldição (veneno 5)"},
                            {"type": "attack", "value": 15, "text": "garras do inferno (15)"},
                            {"type": "buff", "status": "forca", "value": 2, "text": "poder sombrio (força +2)"}]},
    "lich_servo": {"id": "lich_servo", "name": "Servo do Lich", "max_hp": 55, "act": 3, "gold": 30,
                   "intents": [{"type": "attack", "value": 12, "text": "toque gélido (12)"},
                               {"type": "debuff", "status": "fraqueza", "value": 2, "text": "drenar vontade (fraqueza 2)"},
                               {"type": "poison", "value": 4, "text": "decomposição (veneno 4)"},
                               {"type": "attack", "value": 14, "text": "golpe necrótico (14)"}]},
    "quimera": {"id": "quimera", "name": "Quimera", "max_hp": 75, "act": 3, "gold": 36,
                "intents": [{"type": "attack_multi", "value": 5, "hits": 3, "text": "múltiplas cabeças (5x3)"},
                            {"type": "poison", "value": 3, "text": "cauda venenosa (veneno 3)"},
                            {"type": "attack", "value": 16, "text": "baforada (16)"},
                            {"type": "buff", "status": "forca", "value": 2, "text": "rugido (força +2)"}]},
    "cavaleiro_abissal": {"id": "cavaleiro_abissal", "name": "Cavaleiro Abissal", "max_hp": 80, "act": 3, "gold": 38,
                          "intents": [{"type": "attack_defend", "value": 12, "block": 12, "text": "golpe sombrio (12/12)"},
                                      {"type": "attack", "value": 16, "text": "execução (16)"},
                                      {"type": "debuff", "status": "vulneravel", "value": 2, "text": "olhar do abismo (vulnerável 2)"}]},

    # Bosses
    "rei_goblin": {"id": "rei_goblin", "name": "Rei Goblin", "max_hp": 120, "act": 1, "gold": 60, "boss": True,
                   "intents": [{"type": "attack", "value": 8, "text": "golpe real (8)"},
                               {"type": "buff", "status": "forca", "value": 3, "text": "chama reforços (força +3)"},
                               {"type": "attack_multi", "value": 4, "hits": 3, "text": "fúria goblin (4x3)"},
                               {"type": "attack_debuff", "value": 10, "status": "vulneravel", "status_value": 2, "text": "ordem cruel (10 + vulnerável 2)"},
                               {"type": "defend", "value": 12, "text": "se esconde (escudo 12)"}]},
    "hidra": {"id": "hidra", "name": "Hidra Antiga", "max_hp": 180, "act": 2, "gold": 90, "boss": True,
              "intents": [{"type": "attack_multi", "value": 5, "hits": 4, "text": "múltiplas mordidas (5x4)"},
                          {"type": "buff", "status": "forca", "value": 2, "text": "regenera cabeças (força +2)"},
                          {"type": "poison", "value": 5, "text": "sangue tóxico (veneno 5)"},
                          {"type": "attack", "value": 18, "text": "mordida devastadora (18)"},
                          {"type": "defend", "value": 15, "text": "escamas duras (escudo 15)"}]},
    "senhor_abismo": {"id": "senhor_abismo", "name": "Senhor do Abismo", "max_hp": 260, "act": 3, "gold": 150, "boss": True,
                      "intents": [{"type": "attack", "value": 18, "text": "corte abissal (18)"},
                                  {"type": "buff", "status": "forca", "value": 4, "text": "poder absoluto (força +4)"},
                                  {"type": "attack_multi", "value": 7, "hits": 3, "text": "tempestade negra (7x3)"},
                                  {"type": "debuff", "status": "vulneravel", "value": 3, "text": "condenação (vulnerável 3)"},
                                  {"type": "attack_debuff", "value": 14, "status": "fraqueza", "status_value": 2, "text": "dreno vital (14 + fraqueza 2)"},
                                  {"type": "defend", "value": 18, "text": "manto das trevas (escudo 18)"}]},
    "xama_goblin": {"id": "xama_goblin", "name": "Xamã Goblin", "max_hp": 48, "act": 1, "gold": 30,
                    "intents": [{"type": "attack", "value": 8, "text": "lança espinhos (8)"},
                                {"type": "debuff", "status": "vulneravel", "value": 2, "text": "maldição (vulnerável 2)"},
                                {"type": "heal", "value": 8, "text": "cura tribal (8)"}]},
    "capitao_goblin": {"id": "capitao_goblin", "name": "Capitão Goblin", "max_hp": 95, "act": 1, "gold": 75, "boss": True,
                       "intents": [{"type": "attack", "value": 12, "text": "ordem de carga (12)"},
                                   {"type": "summon", "value": 2, "text": "chama reforços (força +2)"},
                                   {"type": "shield_buff", "block": 10, "status_value": 1, "text": "bradão e escudo (10 + força)"},
                                   {"type": "attack_debuff", "value": 9, "status": "fraqueza", "status_value": 2, "text": "grito de guerra (9 + fraqueza)"}],
                       "phase2_name": "Capitão Goblin, o Insano",
                       "phase2_text": "O capitão entra em Fase 2 e grita por mais reforços!",
                       "phase2_intents": [{"type": "attack_multi", "value": 6, "hits": 3, "text": "investida frenética (6x3)"},
                                          {"type": "summon", "value": 3, "text": "horda total (força +3)"},
                                          {"type": "drain", "value": 12, "text": "surra vampírica (12)"}]},
    "lobo_cinzento": {"id": "lobo_cinzento", "name": "Lobo Cinzento", "max_hp": 32, "act": 1, "gold": 16,
                      "intents": [{"type": "attack", "value": 7, "text": "mordida (7)"},
                                  {"type": "attack_multi", "value": 3, "hits": 3, "text": "denteada (3x3)"},
                                  {"type": "defend", "value": 5, "text": "se abaixa (escudo 5)"}]},
    "bardo_obscuro": {"id": "bardo_obscuro", "name": "Bardo Obscuro", "max_hp": 54, "act": 2, "gold": 28,
                      "intents": [{"type": "debuff", "status": "fraqueza", "value": 2, "text": "canção lúgubre (fraqueza 2)"},
                                  {"type": "attack", "value": 10, "text": "estalo sônico (10)"},
                                  {"type": "heal", "value": 7, "text": "verso restorative (7)"}]},
    "carrasco": {"id": "carrasco", "name": "Carrasco", "max_hp": 88, "act": 2, "gold": 48,
                 "intents": [{"type": "attack_multi", "value": 5, "hits": 3, "text": "açoites (5x3)"},
                             {"type": "shield_buff", "block": 12, "status_value": 2, "text": "postura de carrasco (12 + força 2)"},
                             {"type": "drain", "value": 11, "text": "garra faminta (11)"}]},
    "rainha_aranhas": {"id": "rainha_aranhas", "name": "Rainha das Aranhas", "max_hp": 145, "act": 2, "gold": 95, "boss": True,
                       "intents": [{"type": "attack", "value": 15, "text": "ferrão real (15)"},
                                   {"type": "poison", "value": 6, "text": "teia venenosa (veneno 6)"},
                                   {"type": "summon", "value": 2, "text": "chama filhotes (força +2)"},
                                   {"type": "defend", "value": 14, "text": "teia densa (escudo 14)"}],
                       "phase2_name": "Rainha das Aranhas, Tecelã da Morte",
                       "phase2_text": "A rainha entra em Fase 2 e tece a teia final!",
                       "phase2_intents": [{"type": "attack_multi", "value": 7, "hits": 4, "text": " chuva de ferrões (7x4)"},
                                          {"type": "poison", "value": 9, "text": "veneno concentrado (veneno 9)"},
                                          {"type": "drain", "value": 16, "text": "suga a presa (16)"}]},
    "mercenario": {"id": "mercenario", "name": "Mercenário", "max_hp": 60, "act": 2, "gold": 34,
                   "intents": [{"type": "attack", "value": 11, "text": "golpe pago (11)"},
                               {"type": "attack_defend", "value": 8, "block": 8, "text": "finta e cobre (8 + escudo 8)"},
                               {"type": "buff", "status": "forca", "value": 2, "text": "afia a lâmina (força 2)"}]},
    "bibliotecario_louco": {"id": "bibliotecario_louco", "name": "Bibliotecário Louco", "max_hp": 66, "act": 3, "gold": 36,
                            "intents": [{"type": "attack", "value": 12, "text": "lança livros (12)"},
                                        {"type": "debuff", "status": "vulneravel", "value": 3, "text": "anotação amaldiçoada (vulnerável 3)"},
                                        {"type": "draw", "value": 0, "text": "folheia os pergaminhos"}]},
    "guardiao_infernal": {"id": "guardiao_infernal", "name": "Guardião Infernal", "max_hp": 105, "act": 3, "gold": 58,
                          "intents": [{"type": "shield_buff", "block": 16, "status_value": 2, "text": "guarda infernal (16 + força 2)"},
                                      {"type": "attack", "value": 16, "text": "martelo ardente (16)"},
                                      {"type": "heal", "value": 10, "text": "reforja (10)"}]},
    "dragao_anciao": {"id": "dragao_anciao", "name": "Dragão Ancião", "max_hp": 230, "act": 3, "gold": 140, "boss": True,
                      "intents": [{"type": "attack", "value": 20, "text": "garras anciãs (20)"},
                                  {"type": "heal", "value": 20, "text": "respiração renovadora (20)"},
                                  {"type": "attack_multi", "value": 8, "hits": 3, "text": "rajada de escamas (8x3)"},
                                  {"type": "defend", "value": 20, "text": "couro dracônico (escudo 20)"}],
                      "phase2_name": "Dragão Ancião, Fúria do Amanhecer",
                      "phase2_text": "O Dragão Ancião entra em Fase 2 com chamas brancas!",
                      "phase2_intents": [{"type": "attack", "value": 28, "text": "chama branca (28)"},
                                         {"type": "shield_buff", "block": 18, "status_value": 3, "text": "couro em brasa (18 + força 3)"},
                                         {"type": "attack_multi", "value": 9, "hits": 4, "text": "tempestade de garras (9x4)"}]},
    "sacerdote_abissal": {"id": "sacerdote_abissal", "name": "Sacerdote Abissal", "max_hp": 72, "act": 3, "gold": 40,
                          "intents": [{"type": "drain", "value": 13, "text": "drenagem obscura (13)"},
                                      {"type": "buff", "status": "forca", "value": 3, "text": "sermão profano (força 3)"},
                                      {"type": "heal", "value": 12, "text": "oração profana (12)"}]},
    "esqueleto_armado": {"id": "esqueleto_armado", "name": "Esqueleto Armado", "max_hp": 78, "act": 4, "gold": 44,
                         "intents": [{"type": "attack", "value": 14, "text": "corte ósseo (14)"},
                                     {"type": "attack_defend", "value": 10, "block": 10, "text": "guarda de ossos (10 + escudo 10)"},
                                     {"type": "shield_buff", "block": 8, "status_value": 1, "text": "formação (8 + força)"}]},
    "wight": {"id": "wight", "name": "Wight", "max_hp": 84, "act": 4, "gold": 48,
              "intents": [{"type": "drain", "value": 14, "text": "roubo de vida (14)"},
                          {"type": "debuff", "status": "fraqueza", "value": 3, "text": "olhar gélido (fraqueza 3)"},
                          {"type": "attack", "value": 16, "text": "lâmina de necrose (16)"}]},
    "necromante_mor": {"id": "necromante_mor", "name": "Necromante Mor", "max_hp": 120, "act": 4, "gold": 70,
                       "intents": [{"type": "summon", "value": 3, "text": "erguer mortos (força +3)"},
                                   {"type": "drain", "value": 15, "text": "sifão de almas (15)"},
                                   {"type": "heal", "value": 14, "text": "ritual de restauração (14)"}]},
    "guardiao_tumulo": {"id": "guardiao_tumulo", "name": "Guardião do Túmulo", "max_hp": 132, "act": 4, "gold": 76,
                        "intents": [{"type": "shield_buff", "block": 20, "status_value": 2, "text": "sepultura viva (20 + força 2)"},
                                    {"type": "attack_multi", "value": 7, "hits": 3, "text": "ossos voadores (7x3)"},
                                    {"type": "attack", "value": 22, "text": " Investida tumular (22)"}]},
    "rei_das_almas": {"id": "rei_das_almas", "name": "Rei das Almas", "max_hp": 300, "act": 4, "gold": 180, "boss": True,
                      "intents": [{"type": "drain", "value": 20, "text": "coleta real (20)"},
                                  {"type": "summon", "value": 4, "text": "exército de ossos (força +4)"},
                                  {"type": "heal", "value": 24, "text": "trono eterno (24)"},
                                  {"type": "attack_debuff", "value": 18, "status": "vulneravel", "status_value": 3, "text": "decreto mortal (18 + vulnerável 3)"}],
                      "phase2_name": "Rei das Almas, Coroa Podre",
                      "phase2_text": "O Rei das Almas entra em Fase 2 e o cemitério treme!",
                      "phase2_intents": [{"type": "drain", "value": 26, "text": "colheita final (26)"},
                                         {"type": "attack_multi", "value": 11, "hits": 3, "text": "lamento dos mortos (11x3)"},
                                         {"type": "shield_buff", "block": 22, "status_value": 4, "text": "coroa podre (22 + força 4)"}]},
    "abissal": {"id": "abissal", "name": "Abissal", "max_hp": 96, "act": 5, "gold": 56,
                "intents": [{"type": "attack", "value": 18, "text": "garras do vazio (18)"},
                            {"type": "drain", "value": 16, "text": "sugar a luz (16)"},
                            {"type": "debuff", "status": "vulneravel", "value": 4, "text": "marca do nada (vulnerável 4)"}]},
    "sombra_eterna": {"id": "sombra_eterna", "name": "Sombra Eterna", "max_hp": 88, "act": 5, "gold": 52,
                      "intents": [{"type": "attack_multi", "value": 6, "hits": 4, "text": "facadas sombrias (6x4)"},
                                  {"type": "defend", "value": 18, "text": "dissipar (escudo 18)"},
                                  {"type": "drain", "value": 17, "text": "sombra faminta (17)"}]},
    "arauto_do_fim": {"id": "arauto_do_fim", "name": "Arauto do Fim", "max_hp": 150, "act": 5, "gold": 90,
                      "intents": [{"type": "shield_buff", "block": 24, "status_value": 3, "text": "proclamação (24 + força 3)"},
                                  {"type": "attack", "value": 26, "text": "trombeta final (26)"},
                                  {"type": "heal", "value": 18, "text": "renascer (18)"}]},
    "deusa_morte": {"id": "deusa_morte", "name": "Deusa da Morte", "max_hp": 380, "act": 5, "gold": 240, "boss": True,
                    "intents": [{"type": "attack", "value": 24, "text": "toque final (24)"},
                                {"type": "drain", "value": 22, "text": "beijo da mortalha (22)"},
                                {"type": "summon", "value": 5, "text": "legião de sombras (força +5)"},
                                {"type": "heal", "value": 30, "text": "renovação etérea (30)"},
                                {"type": "debuff", "status": "fraqueza", "value": 4, "text": "peso do além (fraqueza 4)"}],
                    "phase2_name": "Deusa da Morte, Fim sem Volta",
                    "phase2_text": "A Deusa da Morte entra em Fase 2. O trono abissal despertou!",
                    "phase2_intents": [{"type": "attack_multi", "value": 12, "hits": 4, "text": "dança das mortes (12x4)"},
                                       {"type": "drain", "value": 30, "text": "colheita divina (30)"},
                                       {"type": "shield_buff", "block": 28, "status_value": 5, "text": "mortalha absoluta (28 + força 5)"},
                                       {"type": "attack", "value": 36, "text": "sentença final (36)"}]},
}

PHASE2_TEMPLATES: Dict[str, Dict[str, Any]] = {
    "rei_goblin": {
        "name": "Rei Goblin, Coroa de Sangue",
        "text": "O Rei Goblin entra na Fase 2!",
        "intents": [
            {"type": "attack_multi", "value": 7, "hits": 3, "text": "investida desesperada (7x3)"},
            {"type": "summon", "value": 3, "text": "clã inteiro (força +3)"},
            {"type": "shield_buff", "block": 12, "status_value": 2, "text": "coroa de sangue (12 + força 2)"},
        ],
    },
    "hidra": {
        "name": "Hidra Antiga, Cabeças Infinitas",
        "text": "A Hidra entra na Fase 2 e regenera cabeças!",
        "intents": [
            {"type": "attack_multi", "value": 6, "hits": 5, "text": "bocado infinito (6x5)"},
            {"type": "heal", "value": 18, "text": "regeneração (18)"},
            {"type": "poison", "value": 8, "text": "sangue corrosivo (veneno 8)"},
        ],
    },
    "senhor_abismo": {
        "name": "Senhor do Abismo, Vazio Total",
        "text": "O Senhor do Abismo entra na Fase 2!",
        "intents": [
            {"type": "attack", "value": 28, "text": "corte do nada (28)"},
            {"type": "drain", "value": 22, "text": "abismo faminto (22)"},
            {"type": "shield_buff", "block": 24, "status_value": 4, "text": "manto absoluto (24 + força 4)"},
        ],
    },
}

for enemy_id, phase2 in PHASE2_TEMPLATES.items():
    tpl = ENEMIES[enemy_id]
    tpl.setdefault("phase2_name", phase2["name"])
    tpl.setdefault("phase2_text", phase2["text"])
    tpl.setdefault("phase2_intents", phase2["intents"])

ACT_POOLS = {
    1: {"normal": ["rato", "slime", "goblin", "lobo", "bandido", "esqueleto", "morcego", "lobo_cinzento", "xama_goblin"],
        "elite": ["ogro_jovem", "cultista", "xama_goblin"],
        "boss": ["rei_goblin", "capitao_goblin"]},
    2: {"normal": ["orc", "aranha", "mago_renegado", "cavaleiro_negro", "assassino", "harpia", "golem_pedra", "bardo_obscuro", "mercenario"],
        "elite": ["necromante", "campeao_orc", "carrasco"],
        "boss": ["hidra", "rainha_aranhas"]},
    3: {"normal": ["dragao_jovem", "demonio", "lich_servo", "quimera", "cavaleiro_abissal", "bibliotecario_louco", "sacerdote_abissal"],
        "elite": ["necromante", "campeao_orc", "quimera", "guardiao_infernal"],
        "boss": ["senhor_abismo", "dragao_anciao"]},
    4: {"normal": ["esqueleto_armado", "wight", "necromante_mor", "sacerdote_abissal", "esqueleto"],
        "elite": ["necromante_mor", "guardiao_tumulo", "carrasco"],
        "boss": ["rei_das_almas"]},
    5: {"normal": ["abissal", "sombra_eterna", "demonio", "lich_servo", "cavaleiro_abissal"],
        "elite": ["arauto_do_fim", "guardiao_infernal", "necromante_mor"],
        "boss": ["deusa_morte"]},
}


def spawn_encounter(act: int, kind: str, rng: random.Random, floor: int = 0) -> List[Enemy]:
    pool = ACT_POOLS.get(act, ACT_POOLS[MAX_ACT] if act >= MAX_ACT else ACT_POOLS[1])
    hp_scale = 1.0 + (act - 1) * 0.12 + floor * 0.03
    if kind == "boss":
        eid = rng.choice(pool["boss"])
        return [make_enemy(ENEMIES[eid], rng, hp_scale=hp_scale * 1.0)]
    if kind == "elite":
        eid = rng.choice(pool["elite"])
        return [make_enemy(ENEMIES[eid], rng, hp_scale=hp_scale)]
    # normal: 1 or 2 enemies
    if act == 1:
        count = 1 if rng.random() < 0.7 else 2
    elif act == 2:
        count = 1 if rng.random() < 0.45 else 2
    else:
        count = 1 if rng.random() < 0.35 else 2
    picks = rng.sample(pool["normal"], k=min(count, len(pool["normal"])))
    return [make_enemy(ENEMIES[e], rng, hp_scale=hp_scale) for e in picks]


# ---------- Relics ----------

RELICS: Dict[str, Dict[str, Any]] = {
    "amuleto_forca": {"id": "amuleto_forca", "name": "Amuleto da Força", "desc": "Comece cada combate com +1 de Força.", "rarity": "inicial"},
    "cajado_arcano": {"id": "cajado_arcano", "name": "Cajado Arcano", "desc": "Comece cada combate com 1 carta extra.", "rarity": "inicial"},
    "adaga_envenenada": {"id": "adaga_envenenada", "name": "Adaga Envenenada", "desc": "Comece cada combate aplicando 3 de Veneno a TODOS os inimigos.", "rarity": "inicial"},
    "escudo_antigo": {"id": "escudo_antigo", "name": "Escudo Antigo", "desc": "Comece cada combate com 6 de Escudo.", "rarity": "inicial"},

    "anel_vigor": {"id": "anel_vigor", "name": "Anel de Vigor", "desc": "+8 HP máximo.", "rarity": "comum"},
    "moeda_sorte": {"id": "moeda_sorte", "name": "Moeda da Sorte", "desc": "Ganhe 25% mais ouro em combates.", "rarity": "comum"},
    "botas_agilidade": {"id": "botas_agilidade", "name": "Botas da Agilidade", "desc": "Compre 1 carta adicional no primeiro turno.", "rarity": "comum"},
    "pedra_vital": {"id": "pedra_vital", "name": "Pedra Vital", "desc": "Cure 6 HP após cada combate.", "rarity": "comum"},
    "capa_sombras": {"id": "capa_sombras", "name": "Capa das Sombras", "desc": "Comece cada combate com 1 Energia extra no primeiro turno (efeito: +1 energia).", "rarity": "incomum"},
    "coracao_ferro": {"id": "coracao_ferro", "name": "Coração de Ferro", "desc": "Ao subir de ato, ganhe +10 HP máximo e cure 10.", "rarity": "incomum"},
    "espinhos_malditos": {"id": "espinhos_malditos", "name": "Espinhos Malditos", "desc": "Comece cada combate com 2 de Espinhos.", "rarity": "incomum"},
    "tomo_poder": {"id": "tomo_poder", "name": "Tomo do Poder", "desc": "No início de cada combate ganhe 2 de Força.", "rarity": "rara"},
    "reliquia_dragao": {"id": "reliquia_dragao", "name": "Relíquia do Dragão", "desc": "Sua primeira carta de ataque em cada combate causa +8 de dano (simpl.: +2 Força no 1º turno).", "rarity": "rara"},
    "ampulheta": {"id": "ampulheta", "name": "Ampulheta Mística", "desc": "Cure 3 HP no início de cada turno.", "rarity": "rara"},
    "bolsa_mercador": {"id": "bolsa_mercador", "name": "Bolsa do Mercador", "desc": "Descontos de 20% na loja.", "rarity": "comum"},
    "sangue_berserker": {"id": "sangue_berserker", "name": "Sangue de Berserker", "desc": "Sempre que perder HP em combate, ganhe 1 Força.", "rarity": "rara"},
    "coroa_das_almas": {"id": "coroa_das_almas", "name": "Coroa das Almas", "desc": "Comece cada combate com 2 Almas.", "rarity": "inicial"},
    "totem_dos_espiritos": {"id": "totem_dos_espiritos", "name": "Totem dos Espíritos", "desc": "Comece cada combate com 1 Espírito.", "rarity": "inicial"},
    "amuleto_da_colheita": {"id": "amuleto_da_colheita", "name": "Amuleto da Colheita", "desc": "+1 Alma sempre que um inimigo cai.", "rarity": "incomum"},
    "cristal_de_invocacao": {"id": "cristal_de_invocacao", "name": "Cristal de Invocação", "desc": "Comece cada combate com 2 Espíritos.", "rarity": "rara"},
}

RELIC_POOL = [rid for rid, r in RELICS.items() if r["rarity"] != "inicial"]


def random_relic(rng: random.Random, owned: List[str]) -> str | None:
    avail = [r for r in RELIC_POOL if r not in owned]
    if not avail:
        return None
    return rng.choice(avail)


# ---------- Events ----------

@dataclass
class EventDef:
    id: str
    name: str
    text: str
    options: List[Dict[str, Any]]


EVENTS: List[EventDef] = [
    EventDef("fonte", "Fonte Misteriosa",
             "Você encontra uma fonte brilhante em uma clareira silenciosa.",
             [
                 {"label": "Beber da fonte (cure 30% do HP máximo)", "effect": "heal_pct", "value": 30},
                 {"label": "Oferecer ouro por bênção (-20 ouro, ganhe 5 HP máx)", "effect": "sac_gold_maxhp", "gold": 20, "value": 5},
                 {"label": "Ignorar e seguir em frente", "effect": "none"},
             ]),
    EventDef("altar", "Altar Antigo",
             "Um altar esquecido emana uma energia estranha. Runas brilham em sua superfície.",
             [
                 {"label": "Fazer uma oferenda de sangue (-8 HP, receba uma relíquia)", "effect": "blood_relic", "value": 8},
                 {"label": "Rezar (cure 12 HP)", "effect": "heal_flat", "value": 12},
                 {"label": "Saqueá-lo (+40 ouro, receba uma maldição: comece próximo combate com 2 Vulnerável)", "effect": "loot_curse", "gold": 40},
             ]),
    EventDef("mercador_viajante", "Mercador Viajante",
             "Um mercador encapuzado oferece um negócio incomum.",
             [
                 {"label": "Comprar poção estranha (-30 ouro, cure 20 HP)", "effect": "buy_heal", "gold": 30, "value": 20},
                 {"label": "Comprar carta misteriosa (-40 ouro, ganhe uma carta rara)", "effect": "buy_rare_card", "gold": 40},
                 {"label": "Recusar educadamente", "effect": "none"},
             ]),
    EventDef("goblin_ferido", "Goblin Ferido",
             "Você encontra um goblin ferido implorando por ajuda.",
             [
                 {"label": "Ajudá-lo (cure 5 HP dele... ele te dá 35 ouro)", "effect": "help_goblin", "value": 35},
                 {"label": "Roubá-lo (+20 ouro)", "effect": "gain_gold", "value": 20},
                 {"label": "Ignorar", "effect": "none"},
             ]),
    EventDef("biblioteca", "Biblioteca em Ruínas",
             "Prateleiras empoeiradas guardam tomos de poder.",
             [
                 {"label": "Estudar um tomo (melhore uma carta aleatória do deck)", "effect": "upgrade_random"},
                 {"label": "Procurar por segredos (+25 ouro)", "effect": "gain_gold", "value": 25},
                 {"label": "Descansar entre os livros (cure 10 HP)", "effect": "heal_flat", "value": 10},
             ]),
    EventDef("armadilha", "Corredor com Armadilhas",
             "O chão à frente está repleto de placas de pressão suspeitas.",
             [
                 {"label": "Atravessar com cuidado (50%: nada, 50%: -10 HP)", "effect": "trap_risk", "value": 10},
                 {"label": "Desarmar e saquear (ganhe 30 ouro, -4 HP)", "effect": "disarm", "gold": 30, "hp": 4},
                 {"label": "Dar a volta (perca tempo, nada acontece)", "effect": "none"},
             ]),
    EventDef("espirito", "Espírito do Guerreiro",
             "Um espírito ancestral oferece fortalecer seu corpo ou sua mente.",
             [
                 {"label": "Fortalecer corpo (+6 HP máximo)", "effect": "gain_maxhp", "value": 6},
                 {"label": "Fortalecer mente (ganhe 50 ouro)", "effect": "gain_gold", "value": 50},
                 {"label": "Pedir bênção dupla (-10 HP, +4 HP máx e +30 ouro)", "effect": "spirit_both", "hp": 10, "maxhp": 4, "gold": 30},
             ]),
    EventDef("desafio", "Arena Improvisada",
             "Lutadores locais propõem um desafio rápido por apostas.",
             [
                 {"label": "Apostar alto (-25 ouro, 60% ganhar 60 ouro)", "effect": "gamble", "cost": 25, "win": 60, "chance": 60},
                 {"label": "Apostar baixo (-10 ouro, 60% ganhar 25 ouro)", "effect": "gamble", "cost": 10, "win": 25, "chance": 60},
                 {"label": "Não participar", "effect": "none"},
             ]),
    EventDef("forja", "Forja Abandonada",
             "Uma forja ainda quente. Ferramentas espalhadas pelo chão.",
             [
                 {"label": "Aprimorar uma carta aleatória", "effect": "upgrade_random"},
                  {"label": "Aquecer-se na forja (cure 8 HP)", "effect": "heal_flat", "value": 8},
                 {"label": "Vender sucata (+30 ouro)", "effect": "gain_gold", "value": 30},
             ]),
    EventDef("cristal", "Cristal de Poder",
             "Um cristal pulsante promete poder em troca de vitalidade.",
             [
                 {"label": "Absorver poder (-12 HP, ganhe uma relíquia)", "effect": "blood_relic", "value": 12},
                 {"label": "Quebrar o cristal (ganhe 45 ouro)", "effect": "gain_gold", "value": 45},
                 {"label": "Meditar ao lado dele (cure 15 HP)", "effect": "heal_flat", "value": 15},
             ]),
    EventDef("cemiterio_almas", "Cemitério das Almas",
             "Lápides se movem e sussurram. O ar cheira a terra molhada.",
             [
                 {"label": "Colher almas para a próxima luta (+5 Almas)", "effect": "pending_souls", "value": 5},
                 {"label": "Oferecer sangue aos mortos (-12 HP, ganhe relíquia)", "effect": "blood_relic", "value": 12},
                 {"label": "Retirar-se em silêncio", "effect": "none"},
             ]),
    EventDef("portal_espiritual", "Portal Espiritual",
             "Um portal oscilante derrama espíritos famintos por um corpo.",
             [
                 {"label": "Invocar espíritos (+3 Espíritos)", "effect": "pending_spirits", "value": 3},
                 {"label": "Vender o mapa do portal (+60 ouro)", "effect": "gain_gold", "value": 60},
                 {"label": "Atravessar ferido (-10 HP, ganhe carta rara)", "effect": "blood_rare_card", "hp": 10},
             ]),
    EventDef("cofre_arcano", "Cofre Arcano",
             "Um cofre flutuante gira devagar, protegido por runas douradas.",
             [
                 {"label": "Pagar 30 ouro e levar uma arma", "effect": "buy_weapon", "gold": 30},
                 {"label": "Forçar a tampa e levar 50 ouro", "effect": "gain_gold", "value": 50},
                 {"label": "Drenar a runa (+8 essência)", "effect": "gain_essence", "value": 8},
             ]),
    EventDef("mercador_almas", "Mercador de Almas",
             "Um comerciante sem rosto pesa almas em uma balança de prata.",
             [
                 {"label": "Trocar 20 ouro por 6 Almas", "effect": "gold_for_pending_souls", "gold": 20, "value": 6},
                 {"label": "Vender uma memória (-12 HP, +80 ouro)", "effect": "gain_gold_hp", "gold": 80, "hp": 12},
                 {"label": "Recusar o negócio", "effect": "none"},
             ]),
    EventDef("estatua_viva", "Estatua Viva",
             "A estátua respira. Seus olhos sigem cada movimento seu.",
             [
                 {"label": "Tocar o peito (-12 HP, +10 HP máximo)", "effect": "maxhp_hp", "maxhp": 10, "hp": 12},
                 {"label": "Pedir sabedoria (melhore uma carta aleatória)", "effect": "upgrade_random"},
                 {"label": "Beijar a testa (cure 18 HP)", "effect": "heal_flat", "value": 18},
             ]),
    EventDef("encruzilhada_infinita", "Encruzilhada Infinita",
             "Caminhos se repetem até onde a vista alcança. Um deles não termina.",
             [
                 {"label": "Seguir o caminho infinito (+10 essência)", "effect": "gain_essence", "value": 10},
                 {"label": "Correr o risco (50%: +100 ouro, 50%: -15 HP)", "effect": "gold_risk", "gold": 100, "hp": 15},
                 {"label": "Descansar antes da próxima luta (cure 12 HP)", "effect": "heal_flat", "value": 12},
             ]),
]


def get_random_event(rng: random.Random) -> EventDef:
    return copy.deepcopy(rng.choice(EVENTS))
