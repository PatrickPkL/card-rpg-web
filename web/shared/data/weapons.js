export const WEAPONS = {
  "espada_ferro": {
    "id": "espada_ferro",
    "name": "Espada de Ferro",
    "rarity": "comum",
    "class_affinity": "guerreiro",
    "description": "Uma espada simples e confiável, dada a todo guerreiro iniciante.",
    "icon_type": "espada",
    "bonuses": {
      "attack_bonus": 1,
      "bonus_card_id": "golpe"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "machado_guerra": {
    "id": "machado_guerra",
    "name": "Machado de Guerra",
    "rarity": "incomum",
    "class_affinity": "guerreiro",
    "description": "Um machado pesado que recompensa golpes diretos com mais dano.",
    "icon_type": "machado",
    "bonuses": {
      "attack_bonus": 2
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "espada_runica": {
    "id": "espada_runica",
    "name": "Espada Rúnica",
    "rarity": "rara",
    "class_affinity": "guerreiro",
    "description": "Runas antigas aumentam o dano e melhoram a sorte dos ataques.",
    "icon_type": "espada",
    "bonuses": {
      "attack_bonus": 3,
      "crit_chance": 0.1
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "cajado_aprendiz": {
    "id": "cajado_aprendiz",
    "name": "Cajado do Aprendiz",
    "rarity": "comum",
    "class_affinity": "mago",
    "description": "Um cajado modesto que guarda um pouco de energia para o primeiro turno.",
    "icon_type": "cajado",
    "bonuses": {
      "start_energy": 1,
      "bonus_card_id": "faisca"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "cajado_arcano": {
    "id": "cajado_arcano",
    "name": "Cajado Arcano",
    "rarity": "incomum",
    "class_affinity": "mago",
    "description": "Canaliza mana com facilidade e concede uma faísca extra.",
    "icon_type": "cajado",
    "bonuses": {
      "start_energy": 1,
      "crit_chance": 0.05,
      "bonus_card_id": "faisca"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "foice_eterea": {
    "id": "foice_eterea",
    "name": "Foice Etérea",
    "rarity": "rara",
    "class_affinity": "mago",
    "description": "Uma lâmina fantasmal que devolve parte do dano em vida ao matar.",
    "icon_type": "foice",
    "bonuses": {
      "attack_bonus": 2,
      "lifesteal_on_kill": 1
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "adaga_oculta": {
    "id": "adaga_oculta",
    "name": "Adaga Oculta",
    "rarity": "comum",
    "class_affinity": "ladino",
    "description": "Lâmina curta e silenciosa, ideal para um primeiro golpe traiçoeiro.",
    "icon_type": "adaga",
    "bonuses": {
      "attack_bonus": 1,
      "crit_chance": 0.05,
      "bonus_card_id": "punhalada"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "adaga_envenenada": {
    "id": "adaga_envenenada",
    "name": "Adaga Envenenada",
    "rarity": "incomum",
    "class_affinity": "ladino",
    "description": "O veneno cobra seu preço logo no primeiro impacto.",
    "icon_type": "adaga",
    "bonuses": {
      "poison_on_first_hit": 2,
      "bonus_card_id": "punhalada"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "arco_sombras": {
    "id": "arco_sombras",
    "name": "Arco das Sombras",
    "rarity": "rara",
    "class_affinity": "ladino",
    "description": "Flechas disparadas da escuridão encontram pontos fracos com frequência.",
    "icon_type": "arco",
    "bonuses": {
      "attack_bonus": 2,
      "crit_chance": 0.15,
      "bonus_card_id": "esquiva"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "escudo_legiao": {
    "id": "escudo_legiao",
    "name": "Escudo da Legião",
    "rarity": "comum",
    "class_affinity": "guardiao",
    "description": "Escudo de ferro forjado para proteger a linha de batalha.",
    "icon_type": "escudo",
    "bonuses": {
      "block_bonus": 2,
      "bonus_card_id": "bloquear"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "escudo_torres": {
    "id": "escudo_torres",
    "name": "Escudo das Torres",
    "rarity": "incomum",
    "class_affinity": "guardiao",
    "description": "Reforçado com placas de pedra, segura o impacto das investidas.",
    "icon_type": "escudo",
    "bonuses": {
      "block_bonus": 4
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "machado_ancoes": {
    "id": "machado_ancoes",
    "name": "Machado dos Anciões",
    "rarity": "rara",
    "class_affinity": "guardiao",
    "description": "Arma cerimonial que protege seu portador e reforça a defesa.",
    "icon_type": "machado",
    "bonuses": {
      "attack_bonus": 2,
      "block_bonus": 3
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "aurora_eterna": {
    "id": "aurora_eterna",
    "name": "Aurora Eterna",
    "rarity": "lendaria",
    "class_affinity": "neutra",
    "description": "Espada de luz que desperta com energia renovada a cada combate.",
    "icon_type": "espada",
    "bonuses": {
      "attack_bonus": 4,
      "start_energy": 1,
      "crit_chance": 0.1
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "olho_do_abismo": {
    "id": "olho_do_abismo",
    "name": "Olho do Abismo",
    "rarity": "lendaria",
    "class_affinity": "neutra",
    "description": "Cajado que sussurra segredos e transforma conhecimento em vantagem.",
    "icon_type": "cajado",
    "bonuses": {
      "start_energy": 2,
      "crit_chance": 0.2,
      "bonus_card_id": "barreira_arcana"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "crepusculo": {
    "id": "crepusculo",
    "name": "Crepúsculo",
    "rarity": "lendaria",
    "class_affinity": "neutra",
    "description": "Arco que envenena o primeiro alvo e recompensa cada vitória.",
    "icon_type": "arco",
    "bonuses": {
      "attack_bonus": 3,
      "poison_on_first_hit": 3,
      "lifesteal_on_kill": 1
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "foice_do_fim": {
    "id": "foice_do_fim",
    "name": "Foice do Fim",
    "rarity": "lendaria",
    "class_affinity": "neutra",
    "description": "A foice que colhe batalhas e devolve vida ao seu portador.",
    "icon_type": "foice",
    "bonuses": {
      "attack_bonus": 5,
      "lifesteal_on_kill": 2,
      "crit_chance": 0.15
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "bastao_necromante": {
    "id": "bastao_necromante",
    "name": "Bastão do Necromante",
    "rarity": "comum",
    "class_affinity": "necromante",
    "description": "Impacta com Toque Funesto e aumenta o dano do Necromante.",
    "icon_type": "cajado",
    "bonuses": {
      "attack_bonus": 1,
      "bonus_card_id": "toque_funesto"
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "cajado_invocador": {
    "id": "cajado_invocador",
    "name": "Cajado do Invocador",
    "rarity": "comum",
    "class_affinity": "invocador",
    "description": "Fortalece Convocar Espírito e inicia cada combate com 1 Espírito.",
    "icon_type": "cajado",
    "bonuses": {
      "bonus_card_id": "convocar_espirito",
      "spirits_on_start": 1
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "foice_cemitereal": {
    "id": "foice_cemitereal",
    "name": "Foice Cemitereal",
    "rarity": "incomum",
    "class_affinity": "necromante",
    "description": "Dano extra e mais Almas quando um inimigo cai.",
    "icon_type": "foice",
    "bonuses": {
      "attack_bonus": 2,
      "souls_on_kill": 1
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "orbe_da_colheita": {
    "id": "orbe_da_colheita",
    "name": "Orbe da Colheita",
    "rarity": "rara",
    "class_affinity": "necromante",
    "description": "Acumula Almas em dobro a cada queda.",
    "icon_type": "orbe",
    "bonuses": {
      "attack_bonus": 1,
      "souls_on_kill": 2
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "bastao_da_legiao": {
    "id": "bastao_da_legiao",
    "name": "Bastão da Legião",
    "rarity": "incomum",
    "class_affinity": "invocador",
    "description": "Mais defesa e um Espírito extra no início da luta.",
    "icon_type": "cajado",
    "bonuses": {
      "block_bonus": 2,
      "spirits_on_start": 1
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "lanterna_eterea": {
    "id": "lanterna_eterea",
    "name": "Lanterna Etérea",
    "rarity": "rara",
    "class_affinity": "invocador",
    "description": "Ilumina o campo: Espíritos mais fortes e energia inicial extra.",
    "icon_type": "orbe",
    "bonuses": {
      "spirit_bonus": 1,
      "spirits_on_start": 1,
      "start_energy": 1
    },
    "upgrade_level": 0,
    "min_act": 1
  },
  "cetro_da_morte": {
    "id": "cetro_da_morte",
    "name": "Cetro da Morte",
    "rarity": "lendaria",
    "class_affinity": "necromante",
    "description": "Troféu do Rei das Almas. Começa com Almas e colhe mais a cada queda.",
    "icon_type": "cajado",
    "bonuses": {
      "attack_bonus": 3,
      "souls_on_start": 3,
      "souls_on_kill": 1
    },
    "upgrade_level": 0,
    "min_act": 4
  },
  "olho_da_eternidade": {
    "id": "olho_da_eternidade",
    "name": "Olho da Eternidade",
    "rarity": "lendaria",
    "class_affinity": "neutra",
    "description": "Troféu do Guardião do Cemitério. Um olhar que atravessa quatro atos.",
    "icon_type": "orbe",
    "bonuses": {
      "attack_bonus": 3,
      "crit_chance": 0.2,
      "block_bonus": 2
    },
    "upgrade_level": 0,
    "min_act": 4
  },
  "foice_da_deusa": {
    "id": "foice_da_deusa",
    "name": "Foice da Deusa",
    "rarity": "lendaria",
    "class_affinity": "neutra",
    "description": "Troféu final da Deusa da Morte. Cada vitória devolve vida.",
    "icon_type": "foice",
    "bonuses": {
      "attack_bonus": 5,
      "lifesteal_on_kill": 3,
      "crit_chance": 0.15
    },
    "upgrade_level": 0,
    "min_act": 5
  },
  "cajado_do_trono_abissal": {
    "id": "cajado_do_trono_abissal",
    "name": "Cajado do Trono Abissal",
    "rarity": "lendaria",
    "class_affinity": "invocador",
    "description": "Troféu final do Trono Abissal. Invocações passam a dominar o campo.",
    "icon_type": "cajado",
    "bonuses": {
      "attack_bonus": 2,
      "spirit_bonus": 2,
      "spirits_on_start": 2
    },
    "upgrade_level": 0,
    "min_act": 5
  }
};

export const DROP_WEIGHTS = {
  "comum": 25,
  "incomum": 40,
  "rara": 25,
  "lendaria": 10
};
