export const EVENTS = [
  {
    "id": "fonte",
    "name": "Fonte Misteriosa",
    "text": "Você encontra uma fonte brilhante em uma clareira silenciosa.",
    "options": [
      {
        "label": "Beber da fonte (cure 30% do HP máximo)",
        "effect": "heal_pct",
        "value": 30
      },
      {
        "label": "Oferecer ouro por bênção (-20 ouro, ganhe 5 HP máx)",
        "effect": "sac_gold_maxhp",
        "gold": 20,
        "value": 5
      },
      {
        "label": "Ignorar e seguir em frente",
        "effect": "none"
      }
    ]
  },
  {
    "id": "altar",
    "name": "Altar Antigo",
    "text": "Um altar esquecido emana uma energia estranha. Runas brilham em sua superfície.",
    "options": [
      {
        "label": "Fazer uma oferenda de sangue (-8 HP, receba uma relíquia)",
        "effect": "blood_relic",
        "value": 8
      },
      {
        "label": "Rezar (cure 12 HP)",
        "effect": "heal_flat",
        "value": 12
      },
      {
        "label": "Saqueá-lo (+40 ouro, receba uma maldição: comece próximo combate com 2 Vulnerável)",
        "effect": "loot_curse",
        "gold": 40
      }
    ]
  },
  {
    "id": "mercador_viajante",
    "name": "Mercador Viajante",
    "text": "Um mercador encapuzado oferece um negócio incomum.",
    "options": [
      {
        "label": "Comprar poção estranha (-30 ouro, cure 20 HP)",
        "effect": "buy_heal",
        "gold": 30,
        "value": 20
      },
      {
        "label": "Comprar carta misteriosa (-40 ouro, ganhe uma carta rara)",
        "effect": "buy_rare_card",
        "gold": 40
      },
      {
        "label": "Recusar educadamente",
        "effect": "none"
      }
    ]
  },
  {
    "id": "goblin_ferido",
    "name": "Goblin Ferido",
    "text": "Você encontra um goblin ferido implorando por ajuda.",
    "options": [
      {
        "label": "Ajudá-lo (cure 5 HP dele... ele te dá 35 ouro)",
        "effect": "help_goblin",
        "value": 35
      },
      {
        "label": "Roubá-lo (+20 ouro)",
        "effect": "gain_gold",
        "value": 20
      },
      {
        "label": "Ignorar",
        "effect": "none"
      }
    ]
  },
  {
    "id": "biblioteca",
    "name": "Biblioteca em Ruínas",
    "text": "Prateleiras empoeiradas guardam tomos de poder.",
    "options": [
      {
        "label": "Estudar um tomo (melhore uma carta aleatória do deck)",
        "effect": "upgrade_random"
      },
      {
        "label": "Procurar por segredos (+25 ouro)",
        "effect": "gain_gold",
        "value": 25
      },
      {
        "label": "Descansar entre os livros (cure 10 HP)",
        "effect": "heal_flat",
        "value": 10
      }
    ]
  },
  {
    "id": "armadilha",
    "name": "Corredor com Armadilhas",
    "text": "O chão à frente está repleto de placas de pressão suspeitas.",
    "options": [
      {
        "label": "Atravessar com cuidado (50%: nada, 50%: -10 HP)",
        "effect": "trap_risk",
        "value": 10
      },
      {
        "label": "Desarmar e saquear (ganhe 30 ouro, -4 HP)",
        "effect": "disarm",
        "gold": 30,
        "hp": 4
      },
      {
        "label": "Dar a volta (perca tempo, nada acontece)",
        "effect": "none"
      }
    ]
  },
  {
    "id": "espirito",
    "name": "Espírito do Guerreiro",
    "text": "Um espírito ancestral oferece fortalecer seu corpo ou sua mente.",
    "options": [
      {
        "label": "Fortalecer corpo (+6 HP máximo)",
        "effect": "gain_maxhp",
        "value": 6
      },
      {
        "label": "Fortalecer mente (ganhe 50 ouro)",
        "effect": "gain_gold",
        "value": 50
      },
      {
        "label": "Pedir bênção dupla (-10 HP, +4 HP máx e +30 ouro)",
        "effect": "spirit_both",
        "hp": 10,
        "maxhp": 4,
        "gold": 30
      }
    ]
  },
  {
    "id": "desafio",
    "name": "Arena Improvisada",
    "text": "Lutadores locais propõem um desafio rápido por apostas.",
    "options": [
      {
        "label": "Apostar alto (-25 ouro, 60% ganhar 60 ouro)",
        "effect": "gamble",
        "cost": 25,
        "win": 60,
        "chance": 60
      },
      {
        "label": "Apostar baixo (-10 ouro, 60% ganhar 25 ouro)",
        "effect": "gamble",
        "cost": 10,
        "win": 25,
        "chance": 60
      },
      {
        "label": "Não participar",
        "effect": "none"
      }
    ]
  },
  {
    "id": "forja",
    "name": "Forja Abandonada",
    "text": "Uma forja ainda quente. Ferramentas espalhadas pelo chão.",
    "options": [
      {
        "label": "Aprimorar uma carta aleatória",
        "effect": "upgrade_random"
      },
      {
        "label": "Aquecer-se na forja (cure 8 HP)",
        "effect": "heal_flat",
        "value": 8
      },
      {
        "label": "Vender sucata (+30 ouro)",
        "effect": "gain_gold",
        "value": 30
      }
    ]
  },
  {
    "id": "cristal",
    "name": "Cristal de Poder",
    "text": "Um cristal pulsante promete poder em troca de vitalidade.",
    "options": [
      {
        "label": "Absorver poder (-12 HP, ganhe uma relíquia)",
        "effect": "blood_relic",
        "value": 12
      },
      {
        "label": "Quebrar o cristal (ganhe 45 ouro)",
        "effect": "gain_gold",
        "value": 45
      },
      {
        "label": "Meditar ao lado dele (cure 15 HP)",
        "effect": "heal_flat",
        "value": 15
      }
    ]
  },
  {
    "id": "cemiterio_almas",
    "name": "Cemitério das Almas",
    "text": "Lápides se movem e sussurram. O ar cheira a terra molhada.",
    "options": [
      {
        "label": "Colher almas para a próxima luta (+5 Almas)",
        "effect": "pending_souls",
        "value": 5
      },
      {
        "label": "Oferecer sangue aos mortos (-12 HP, ganhe relíquia)",
        "effect": "blood_relic",
        "value": 12
      },
      {
        "label": "Retirar-se em silêncio",
        "effect": "none"
      }
    ]
  },
  {
    "id": "portal_espiritual",
    "name": "Portal Espiritual",
    "text": "Um portal oscilante derrama espíritos famintos por um corpo.",
    "options": [
      {
        "label": "Invocar espíritos (+3 Espíritos)",
        "effect": "pending_spirits",
        "value": 3
      },
      {
        "label": "Vender o mapa do portal (+60 ouro)",
        "effect": "gain_gold",
        "value": 60
      },
      {
        "label": "Atravessar ferido (-10 HP, ganhe carta rara)",
        "effect": "blood_rare_card",
        "hp": 10
      }
    ]
  },
  {
    "id": "cofre_arcano",
    "name": "Cofre Arcano",
    "text": "Um cofre flutuante gira devagar, protegido por runas douradas.",
    "options": [
      {
        "label": "Pagar 30 ouro e levar uma arma",
        "effect": "buy_weapon",
        "gold": 30
      },
      {
        "label": "Forçar a tampa e levar 50 ouro",
        "effect": "gain_gold",
        "value": 50
      },
      {
        "label": "Drenar a runa (+8 essência)",
        "effect": "gain_essence",
        "value": 8
      }
    ]
  },
  {
    "id": "mercador_almas",
    "name": "Mercador de Almas",
    "text": "Um comerciante sem rosto pesa almas em uma balança de prata.",
    "options": [
      {
        "label": "Trocar 20 ouro por 6 Almas",
        "effect": "gold_for_pending_souls",
        "gold": 20,
        "value": 6
      },
      {
        "label": "Vender uma memória (-12 HP, +80 ouro)",
        "effect": "gain_gold_hp",
        "gold": 80,
        "hp": 12
      },
      {
        "label": "Recusar o negócio",
        "effect": "none"
      }
    ]
  },
  {
    "id": "estatua_viva",
    "name": "Estatua Viva",
    "text": "A estátua respira. Seus olhos sigem cada movimento seu.",
    "options": [
      {
        "label": "Tocar o peito (-12 HP, +10 HP máximo)",
        "effect": "maxhp_hp",
        "maxhp": 10,
        "hp": 12
      },
      {
        "label": "Pedir sabedoria (melhore uma carta aleatória)",
        "effect": "upgrade_random"
      },
      {
        "label": "Beijar a testa (cure 18 HP)",
        "effect": "heal_flat",
        "value": 18
      }
    ]
  },
  {
    "id": "encruzilhada_infinita",
    "name": "Encruzilhada Infinita",
    "text": "Caminhos se repetem até onde a vista alcança. Um deles não termina.",
    "options": [
      {
        "label": "Seguir o caminho infinito (+10 essência)",
        "effect": "gain_essence",
        "value": 10
      },
      {
        "label": "Correr o risco (50%: +100 ouro, 50%: -15 HP)",
        "effect": "gold_risk",
        "gold": 100,
        "hp": 15
      },
      {
        "label": "Descansar antes da próxima luta (cure 12 HP)",
        "effect": "heal_flat",
        "value": 12
      }
    ]
  }
];
