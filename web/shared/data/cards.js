export const CARDS = {
  "golpe": {
    "id": "golpe",
    "name": "Golpe",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 6 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 6
      }
    ],
    "upgrade": {
      "description": "Cause 9 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 9
        }
      ]
    }
  },
  "defesa": {
    "id": "defesa",
    "name": "Defesa",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 5 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 5
      }
    ],
    "upgrade": {
      "description": "Ganhe 8 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 8
        }
      ]
    }
  },
  "golpe_pesado": {
    "id": "golpe_pesado",
    "name": "Golpe Pesado",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 12 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 12
      }
    ],
    "upgrade": {
      "cost": 2,
      "description": "Cause 17 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 17
        }
      ]
    }
  },
  "investida": {
    "id": "investida",
    "name": "Investida",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 8 de dano. Receba 2 de Vulnerável.",
    "effects": [
      {
        "type": "damage",
        "value": 8
      },
      {
        "type": "apply_status",
        "status": "vulneravel",
        "value": 2,
        "target": "self"
      }
    ],
    "upgrade": {
      "description": "Cause 12 de dano. Receba 2 de Vulnerável.",
      "effects": [
        {
          "type": "damage",
          "value": 12
        },
        {
          "type": "apply_status",
          "status": "vulneravel",
          "value": 2,
          "target": "self"
        }
      ]
    }
  },
  "fúria": {
    "id": "fúria",
    "name": "Fúria",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 2 de Força. Exaurir.",
    "effects": [
      {
        "type": "apply_status",
        "status": "forca",
        "value": 2,
        "target": "self"
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Ganhe 3 de Força. Exaurir.",
      "effects": [
        {
          "type": "apply_status",
          "status": "forca",
          "value": 3,
          "target": "self"
        }
      ],
      "exhaust": true
    }
  },
  "gêmeos": {
    "id": "gêmeos",
    "name": "Golpe Duplo",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 4 de dano duas vezes.",
    "effects": [
      {
        "type": "damage_per_strike",
        "value": 4,
        "hits": 2
      }
    ],
    "upgrade": {
      "description": "Cause 6 de dano duas vezes.",
      "effects": [
        {
          "type": "damage_per_strike",
          "value": 6,
          "hits": 2
        }
      ]
    }
  },
  "grito_guerra": {
    "id": "grito_guerra",
    "name": "Grito de Guerra",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 1 Energia e compre 1 carta. Exaurir.",
    "effects": [
      {
        "type": "gain_energy",
        "value": 1
      },
      {
        "type": "draw",
        "value": 1
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Ganhe 1 Energia e compre 2 cartas. Exaurir.",
      "effects": [
        {
          "type": "gain_energy",
          "value": 1
        },
        {
          "type": "draw",
          "value": 2
        }
      ],
      "exhaust": true
    }
  },
  "cleave": {
    "id": "cleave",
    "name": "Corte Amplo",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "todos_inimigos",
    "description": "Cause 7 de dano a TODOS os inimigos.",
    "effects": [
      {
        "type": "damage_all",
        "value": 7
      }
    ],
    "upgrade": {
      "description": "Cause 10 de dano a TODOS os inimigos.",
      "effects": [
        {
          "type": "damage_all",
          "value": 10
        }
      ]
    }
  },
  "armadura_ferro": {
    "id": "armadura_ferro",
    "name": "Armadura de Ferro",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 7 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 7
      }
    ],
    "upgrade": {
      "description": "Ganhe 10 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 10
        }
      ]
    }
  },
  "oferta_sangue": {
    "id": "oferta_sangue",
    "name": "Oferta de Sangue",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Perca 3 HP. Ganhe 2 Energia.",
    "effects": [
      {
        "type": "lose_hp",
        "value": 3
      },
      {
        "type": "gain_energy",
        "value": 2
      }
    ],
    "upgrade": {
      "description": "Perca 2 HP. Ganhe 2 Energia.",
      "effects": [
        {
          "type": "lose_hp",
          "value": 2
        },
        {
          "type": "gain_energy",
          "value": 2
        }
      ]
    }
  },
  "executar": {
    "id": "executar",
    "name": "Executar",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Cause 20 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 20
      }
    ],
    "upgrade": {
      "description": "Cause 28 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 28
        }
      ]
    }
  },
  "demolir": {
    "id": "demolir",
    "name": "Demolir",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Cause 10 de dano. Se Vulnerável, cause 18.",
    "effects": [
      {
        "type": "if_target_vulnerable_bonus",
        "value": 10,
        "bonus": 8
      }
    ],
    "upgrade": {
      "description": "Cause 14 de dano. Se Vulnerável, cause 24.",
      "effects": [
        {
          "type": "if_target_vulnerable_bonus",
          "value": 14,
          "bonus": 10
        }
      ]
    }
  },
  "firme": {
    "id": "firme",
    "name": "Postura Firme",
    "cost": 1,
    "ctype": "poder",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 1 de Força.",
    "effects": [
      {
        "type": "apply_status",
        "status": "forca",
        "value": 1,
        "target": "self"
      }
    ],
    "upgrade": {
      "cost": 0,
      "description": "Ganhe 1 de Força.",
      "effects": [
        {
          "type": "apply_status",
          "status": "forca",
          "value": 1,
          "target": "self"
        }
      ]
    }
  },
  "terremoto": {
    "id": "terremoto",
    "name": "Terremoto",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "todos_inimigos",
    "description": "Cause 10 de dano e aplique 1 Vulnerável a TODOS.",
    "effects": [
      {
        "type": "damage_all",
        "value": 10
      },
      {
        "type": "apply_status",
        "status": "vulneravel",
        "value": 1,
        "target": "all_enemies"
      }
    ],
    "upgrade": {
      "description": "Cause 14 de dano e aplique 2 Vulnerável a TODOS.",
      "effects": [
        {
          "type": "damage_all",
          "value": 14
        },
        {
          "type": "apply_status",
          "status": "vulneravel",
          "value": 2,
          "target": "all_enemies"
        }
      ]
    }
  },
  "impacto_brutal": {
    "id": "impacto_brutal",
    "name": "Impacto Brutal",
    "cost": 3,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Cause 30 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 30
      }
    ],
    "upgrade": {
      "cost": 2,
      "description": "Cause 30 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 30
        }
      ]
    }
  },
  "vigor": {
    "id": "vigor",
    "name": "Vigor",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 5 Escudo e compre 1 carta.",
    "effects": [
      {
        "type": "block",
        "value": 5
      },
      {
        "type": "draw",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Ganhe 8 Escudo e compre 1 carta.",
      "effects": [
        {
          "type": "block",
          "value": 8
        },
        {
          "type": "draw",
          "value": 1
        }
      ]
    }
  },
  "faisca": {
    "id": "faisca",
    "name": "Faísca",
    "cost": 0,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 3 de dano. Compre 1 carta.",
    "effects": [
      {
        "type": "damage",
        "value": 3
      },
      {
        "type": "draw",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Cause 5 de dano. Compre 1 carta.",
      "effects": [
        {
          "type": "damage",
          "value": 5
        },
        {
          "type": "draw",
          "value": 1
        }
      ]
    }
  },
  "barreira_arcana": {
    "id": "barreira_arcana",
    "name": "Barreira Arcana",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 6 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 6
      }
    ],
    "upgrade": {
      "description": "Ganhe 9 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 9
        }
      ]
    }
  },
  "rajada_arcana": {
    "id": "rajada_arcana",
    "name": "Rajada Arcana",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 9 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 9
      }
    ],
    "upgrade": {
      "description": "Cause 13 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 13
        }
      ]
    }
  },
  "canalizar": {
    "id": "canalizar",
    "name": "Canalizar",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 1 Energia. Exaurir.",
    "effects": [
      {
        "type": "gain_energy",
        "value": 1
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Ganhe 2 Energia. Exaurir.",
      "effects": [
        {
          "type": "gain_energy",
          "value": 2
        }
      ],
      "exhaust": true
    }
  },
  "bola_fogo": {
    "id": "bola_fogo",
    "name": "Bola de Fogo",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "todos_inimigos",
    "description": "Cause 12 de dano a TODOS os inimigos.",
    "effects": [
      {
        "type": "damage_all",
        "value": 12
      }
    ],
    "upgrade": {
      "description": "Cause 17 de dano a TODOS os inimigos.",
      "effects": [
        {
          "type": "damage_all",
          "value": 17
        }
      ]
    }
  },
  "raio_congelante": {
    "id": "raio_congelante",
    "name": "Raio Congelante",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 6 de dano e aplique 1 Fraqueza.",
    "effects": [
      {
        "type": "damage",
        "value": 6
      },
      {
        "type": "apply_status",
        "status": "fraqueza",
        "value": 1,
        "target": "enemy"
      }
    ],
    "upgrade": {
      "description": "Cause 9 de dano e aplique 2 Fraqueza.",
      "effects": [
        {
          "type": "damage",
          "value": 9
        },
        {
          "type": "apply_status",
          "status": "fraqueza",
          "value": 2,
          "target": "enemy"
        }
      ]
    }
  },
  "tempestade_mana": {
    "id": "tempestade_mana",
    "name": "Tempestade de Mana",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Compre 3 cartas.",
    "effects": [
      {
        "type": "draw",
        "value": 3
      }
    ],
    "upgrade": {
      "cost": 0,
      "description": "Compre 3 cartas.",
      "effects": [
        {
          "type": "draw",
          "value": 3
        }
      ]
    }
  },
  "meteoro": {
    "id": "meteoro",
    "name": "Meteoro",
    "cost": 3,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "todos_inimigos",
    "description": "Cause 25 de dano a TODOS os inimigos.",
    "effects": [
      {
        "type": "damage_all",
        "value": 25
      }
    ],
    "upgrade": {
      "description": "Cause 32 de dano a TODOS os inimigos.",
      "effects": [
        {
          "type": "damage_all",
          "value": 32
        }
      ]
    }
  },
  "escudo_magico": {
    "id": "escudo_magico",
    "name": "Escudo Mágico",
    "cost": 2,
    "ctype": "defesa",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 14 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 14
      }
    ],
    "upgrade": {
      "description": "Ganhe 19 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 19
        }
      ]
    }
  },
  "drenar_vida": {
    "id": "drenar_vida",
    "name": "Drenar Vida",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Cause 6 de dano e cure 4 HP. Exaurir.",
    "effects": [
      {
        "type": "damage",
        "value": 6
      },
      {
        "type": "heal",
        "value": 4
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Cause 9 de dano e cure 6 HP. Exaurir.",
      "effects": [
        {
          "type": "damage",
          "value": 9
        },
        {
          "type": "heal",
          "value": 6
        }
      ],
      "exhaust": true
    }
  },
  "intelecto": {
    "id": "intelecto",
    "name": "Intelecto Superior",
    "cost": 1,
    "ctype": "poder",
    "rarity": "rara",
    "target": "self",
    "description": "Ganhe 1 Energia máxima neste combate (simpl.: +1 energia agora e status).",
    "effects": [
      {
        "type": "gain_energy",
        "value": 1
      },
      {
        "type": "apply_status",
        "status": "foco",
        "value": 1,
        "target": "self"
      }
    ],
    "upgrade": {
      "cost": 0,
      "description": "Ganhe 1 Energia e Foco.",
      "effects": [
        {
          "type": "gain_energy",
          "value": 1
        },
        {
          "type": "apply_status",
          "status": "foco",
          "value": 1,
          "target": "self"
        }
      ]
    }
  },
  "choque": {
    "id": "choque",
    "name": "Choque",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 5 de dano e aplique 1 Vulnerável.",
    "effects": [
      {
        "type": "damage",
        "value": 5
      },
      {
        "type": "apply_status",
        "status": "vulneravel",
        "value": 1,
        "target": "enemy"
      }
    ],
    "upgrade": {
      "description": "Cause 8 de dano e aplique 1 Vulnerável.",
      "effects": [
        {
          "type": "damage",
          "value": 8
        },
        {
          "type": "apply_status",
          "status": "vulneravel",
          "value": 1,
          "target": "enemy"
        }
      ]
    }
  },
  "lamina_vento": {
    "id": "lamina_vento",
    "name": "Lâmina de Vento",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "todos_inimigos",
    "description": "Cause 4 de dano a TODOS os inimigos.",
    "effects": [
      {
        "type": "damage_all",
        "value": 4
      }
    ],
    "upgrade": {
      "description": "Cause 7 de dano a TODOS os inimigos.",
      "effects": [
        {
          "type": "damage_all",
          "value": 7
        }
      ]
    }
  },
  "sobrecarga": {
    "id": "sobrecarga",
    "name": "Sobrecarga",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Cause 15 de dano. Ganhe 1 Energia.",
    "effects": [
      {
        "type": "damage",
        "value": 15
      },
      {
        "type": "gain_energy",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Cause 20 de dano. Ganhe 1 Energia.",
      "effects": [
        {
          "type": "damage",
          "value": 20
        },
        {
          "type": "gain_energy",
          "value": 1
        }
      ]
    }
  },
  "clarividencia": {
    "id": "clarividencia",
    "name": "Clarividência",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Compre 2 cartas. Exaurir.",
    "effects": [
      {
        "type": "draw",
        "value": 2
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Compre 2 cartas.",
      "effects": [
        {
          "type": "draw",
          "value": 2
        }
      ],
      "exhaust": false
    }
  },
  "prisma": {
    "id": "prisma",
    "name": "Prisma Protetor",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 4 Escudo e compre 1 carta.",
    "effects": [
      {
        "type": "block",
        "value": 4
      },
      {
        "type": "draw",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Ganhe 7 Escudo e compre 1 carta.",
      "effects": [
        {
          "type": "block",
          "value": 7
        },
        {
          "type": "draw",
          "value": 1
        }
      ]
    }
  },
  "punhalada": {
    "id": "punhalada",
    "name": "Punhalada",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 6 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 6
      }
    ],
    "upgrade": {
      "description": "Cause 9 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 9
        }
      ]
    }
  },
  "esquiva": {
    "id": "esquiva",
    "name": "Esquiva",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 5 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 5
      }
    ],
    "upgrade": {
      "description": "Ganhe 8 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 8
        }
      ]
    }
  },
  "preparar": {
    "id": "preparar",
    "name": "Preparar",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Compre 2 cartas.",
    "effects": [
      {
        "type": "draw",
        "value": 2
      }
    ],
    "upgrade": {
      "description": "Compre 3 cartas.",
      "effects": [
        {
          "type": "draw",
          "value": 3
        }
      ]
    }
  },
  "bomba_fumaca": {
    "id": "bomba_fumaca",
    "name": "Bomba de Fumaça",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Aplique 2 Fraqueza ao inimigo.",
    "effects": [
      {
        "type": "apply_status",
        "status": "fraqueza",
        "value": 2,
        "target": "enemy"
      }
    ],
    "upgrade": {
      "description": "Aplique 3 Fraqueza ao inimigo.",
      "effects": [
        {
          "type": "apply_status",
          "status": "fraqueza",
          "value": 3,
          "target": "enemy"
        }
      ]
    }
  },
  "leque_facas": {
    "id": "leque_facas",
    "name": "Leque de Facas",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "todos_inimigos",
    "description": "Cause 4 de dano a TODOS os inimigos 2 vezes.",
    "effects": [
      {
        "type": "damage_per_strike",
        "value": 4,
        "hits": 2,
        "hits_all": true
      }
    ],
    "upgrade": {
      "description": "Cause 8 de dano a TODOS os inimigos 2 vezes.",
      "effects": [
        {
          "type": "damage_per_strike",
          "value": 8,
          "hits": 2,
          "hits_all": true
        }
      ]
    }
  },
  "veneno_rapido": {
    "id": "veneno_rapido",
    "name": "Veneno Rápido",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Aplique 4 de Veneno.",
    "effects": [
      {
        "type": "apply_status",
        "status": "veneno",
        "value": 4,
        "target": "enemy"
      }
    ],
    "upgrade": {
      "description": "Aplique 6 de Veneno.",
      "effects": [
        {
          "type": "apply_status",
          "status": "veneno",
          "value": 6,
          "target": "enemy"
        }
      ]
    }
  },
  "ataque_furtivo": {
    "id": "ataque_furtivo",
    "name": "Ataque Furtivo",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Cause 14 de dano. Se Vulnerável, cause 22.",
    "effects": [
      {
        "type": "if_target_vulnerable_bonus",
        "value": 14,
        "bonus": 8
      }
    ],
    "upgrade": {
      "description": "Cause 18 de dano. Se Vulnerável, cause 28.",
      "effects": [
        {
          "type": "if_target_vulnerable_bonus",
          "value": 18,
          "bonus": 10
        }
      ]
    }
  },
  "adrenalina": {
    "id": "adrenalina",
    "name": "Adrenalina",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 2 Energia e compre 2 cartas. Exaurir.",
    "effects": [
      {
        "type": "gain_energy",
        "value": 2
      },
      {
        "type": "draw",
        "value": 2
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Ganhe 2 Energia e compre 3 cartas. Exaurir.",
      "effects": [
        {
          "type": "gain_energy",
          "value": 2
        },
        {
          "type": "draw",
          "value": 3
        }
      ],
      "exhaust": true
    }
  },
  "mil_cortes": {
    "id": "mil_cortes",
    "name": "Mil Cortes",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Cause 4 de dano 6 vezes.",
    "effects": [
      {
        "type": "damage_per_strike",
        "value": 4,
        "hits": 6
      }
    ],
    "upgrade": {
      "description": "Cause 5 de dano 6 vezes.",
      "effects": [
        {
          "type": "damage_per_strike",
          "value": 5,
          "hits": 6
        }
      ]
    }
  },
  "catalisador": {
    "id": "catalisador",
    "name": "Catalisador",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Dobre o Veneno do inimigo (simpl.: aplique 8 Veneno). Exaurir.",
    "effects": [
      {
        "type": "apply_status",
        "status": "veneno",
        "value": 8,
        "target": "enemy"
      }
    ],
    "exhaust": true,
    "upgrade": {
      "cost": 0,
      "description": "Aplique 8 Veneno. Exaurir.",
      "effects": [
        {
          "type": "apply_status",
          "status": "veneno",
          "value": 8,
          "target": "enemy"
        }
      ],
      "exhaust": true
    }
  },
  "danca_laminas": {
    "id": "danca_laminas",
    "name": "Dança das Lâminas",
    "cost": 1,
    "ctype": "poder",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe Arte do Veneno 2 (ataques aplicam 2 Veneno).",
    "effects": [
      {
        "type": "apply_status",
        "status": "arte_veneno",
        "value": 2,
        "target": "self"
      }
    ],
    "upgrade": {
      "description": "Ganhe Arte do Veneno 3.",
      "effects": [
        {
          "type": "apply_status",
          "status": "arte_veneno",
          "value": 3,
          "target": "self"
        }
      ]
    }
  },
  "passo_sombra": {
    "id": "passo_sombra",
    "name": "Passo das Sombras",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 8 Escudo e aplique 1 Vulnerável a um inimigo.",
    "effects": [
      {
        "type": "block",
        "value": 8
      },
      {
        "type": "apply_status",
        "status": "vulneravel",
        "value": 1,
        "target": "enemy"
      }
    ],
    "upgrade": {
      "description": "Ganhe 11 Escudo e aplique 2 Vulnerável a um inimigo.",
      "effects": [
        {
          "type": "block",
          "value": 11
        },
        {
          "type": "apply_status",
          "status": "vulneravel",
          "value": 2,
          "target": "enemy"
        }
      ]
    }
  },
  "golpe_baixo": {
    "id": "golpe_baixo",
    "name": "Golpe Baixo",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 5 de dano e aplique 2 Vulnerável.",
    "effects": [
      {
        "type": "damage",
        "value": 5
      },
      {
        "type": "apply_status",
        "status": "vulneravel",
        "value": 2,
        "target": "enemy"
      }
    ],
    "upgrade": {
      "description": "Cause 7 de dano e aplique 2 Vulnerável.",
      "effects": [
        {
          "type": "damage",
          "value": 7
        },
        {
          "type": "apply_status",
          "status": "vulneravel",
          "value": 2,
          "target": "enemy"
        }
      ]
    }
  },
  "eviscerar": {
    "id": "eviscerar",
    "name": "Eviscerar",
    "cost": 3,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Cause 7 de dano 4 vezes.",
    "effects": [
      {
        "type": "damage_per_strike",
        "value": 7,
        "hits": 4
      }
    ],
    "upgrade": {
      "cost": 2,
      "description": "Cause 7 de dano 4 vezes.",
      "effects": [
        {
          "type": "damage_per_strike",
          "value": 7,
          "hits": 4
        }
      ]
    }
  },
  "truque_cartola": {
    "id": "truque_cartola",
    "name": "Truque de Cartola",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 4 Escudo e compre 1 carta.",
    "effects": [
      {
        "type": "block",
        "value": 4
      },
      {
        "type": "draw",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Ganhe 7 Escudo e compre 1 carta.",
      "effects": [
        {
          "type": "block",
          "value": 7
        },
        {
          "type": "draw",
          "value": 1
        }
      ]
    }
  },
  "golpe_escudo": {
    "id": "golpe_escudo",
    "name": "Golpe de Escudo",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 5 de dano e ganhe 5 Escudo.",
    "effects": [
      {
        "type": "damage",
        "value": 5
      },
      {
        "type": "block",
        "value": 5
      }
    ],
    "upgrade": {
      "description": "Cause 7 de dano e ganhe 7 Escudo.",
      "effects": [
        {
          "type": "damage",
          "value": 7
        },
        {
          "type": "block",
          "value": 7
        }
      ]
    }
  },
  "bloquear": {
    "id": "bloquear",
    "name": "Bloquear",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 6 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 6
      }
    ],
    "upgrade": {
      "description": "Ganhe 9 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 9
        }
      ]
    }
  },
  "fortificar": {
    "id": "fortificar",
    "name": "Fortificar",
    "cost": 2,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 13 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 13
      }
    ],
    "upgrade": {
      "description": "Ganhe 18 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 18
        }
      ]
    }
  },
  "provocar": {
    "id": "provocar",
    "name": "Provocar",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Aplique 2 Vulnerável e ganhe 4 Escudo.",
    "effects": [
      {
        "type": "apply_status",
        "status": "vulneravel",
        "value": 2,
        "target": "enemy"
      },
      {
        "type": "block",
        "value": 4
      }
    ],
    "upgrade": {
      "description": "Aplique 3 Vulnerável e ganhe 4 Escudo.",
      "effects": [
        {
          "type": "apply_status",
          "status": "vulneravel",
          "value": 3,
          "target": "enemy"
        },
        {
          "type": "block",
          "value": 4
        }
      ]
    }
  },
  "contra_ataque": {
    "id": "contra_ataque",
    "name": "Contra-Ataque",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Ganhe 5 Escudo. Cause 5 de dano.",
    "effects": [
      {
        "type": "block",
        "value": 5
      },
      {
        "type": "damage",
        "value": 5
      }
    ],
    "upgrade": {
      "description": "Ganhe 7 Escudo. Cause 7 de dano.",
      "effects": [
        {
          "type": "block",
          "value": 7
        },
        {
          "type": "damage",
          "value": 7
        }
      ]
    }
  },
  "barreira_aco": {
    "id": "barreira_aco",
    "name": "Barreira de Aço",
    "cost": 1,
    "ctype": "poder",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 4 Escudo e 1 de Força.",
    "effects": [
      {
        "type": "block",
        "value": 4
      },
      {
        "type": "apply_status",
        "status": "forca",
        "value": 1,
        "target": "self"
      }
    ],
    "upgrade": {
      "description": "Ganhe 6 Escudo e 1 de Força.",
      "effects": [
        {
          "type": "block",
          "value": 6
        },
        {
          "type": "apply_status",
          "status": "forca",
          "value": 1,
          "target": "self"
        }
      ]
    }
  },
  "julgamento": {
    "id": "julgamento",
    "name": "Julgamento",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Cause dano igual ao seu Escudo atual.",
    "effects": [
      {
        "type": "damage_equal_block"
      }
    ],
    "upgrade": {
      "cost": 1,
      "description": "Cause dano igual ao seu Escudo atual.",
      "effects": [
        {
          "type": "damage_equal_block"
        }
      ]
    }
  },
  "muralha": {
    "id": "muralha",
    "name": "Muralha",
    "cost": 2,
    "ctype": "defesa",
    "rarity": "rara",
    "target": "self",
    "description": "Ganhe 20 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 20
      }
    ],
    "upgrade": {
      "description": "Ganhe 28 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 28
        }
      ]
    }
  },
  "revidar": {
    "id": "revidar",
    "name": "Revidar",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 8 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 8
      }
    ],
    "upgrade": {
      "description": "Cause 11 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 11
        }
      ]
    }
  },
  "pele_pedra": {
    "id": "pele_pedra",
    "name": "Pele de Pedra",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 8 Escudo e 2 Espinhos.",
    "effects": [
      {
        "type": "block",
        "value": 8
      },
      {
        "type": "apply_status",
        "status": "espinhos",
        "value": 2,
        "target": "self"
      }
    ],
    "upgrade": {
      "description": "Ganhe 11 Escudo e 3 Espinhos.",
      "effects": [
        {
          "type": "block",
          "value": 11
        },
        {
          "type": "apply_status",
          "status": "espinhos",
          "value": 3,
          "target": "self"
        }
      ]
    }
  },
  "baluarte": {
    "id": "baluarte",
    "name": "Baluarte",
    "cost": 2,
    "ctype": "poder",
    "rarity": "rara",
    "target": "self",
    "description": "Ganhe 2 de Força e 10 de Escudo.",
    "effects": [
      {
        "type": "apply_status",
        "status": "forca",
        "value": 2,
        "target": "self"
      },
      {
        "type": "block",
        "value": 10
      }
    ],
    "upgrade": {
      "description": "Ganhe 3 de Força e 12 de Escudo.",
      "effects": [
        {
          "type": "apply_status",
          "status": "forca",
          "value": 3,
          "target": "self"
        },
        {
          "type": "block",
          "value": 12
        }
      ]
    }
  },
  "escudo_vivo": {
    "id": "escudo_vivo",
    "name": "Escudo Vivo",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 5 Escudo e compre 1 carta.",
    "effects": [
      {
        "type": "block",
        "value": 5
      },
      {
        "type": "draw",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Ganhe 8 Escudo e compre 1 carta.",
      "effects": [
        {
          "type": "block",
          "value": 8
        },
        {
          "type": "draw",
          "value": 1
        }
      ]
    }
  },
  "pisao": {
    "id": "pisao",
    "name": "Pisão",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "todos_inimigos",
    "description": "Cause 8 de dano e aplique 1 Vulnerável a TODOS.",
    "effects": [
      {
        "type": "damage_all",
        "value": 8
      },
      {
        "type": "apply_status",
        "status": "vulneravel",
        "value": 1,
        "target": "all_enemies"
      }
    ],
    "upgrade": {
      "description": "Cause 11 de dano e aplique 1 Vulnerável a TODOS.",
      "effects": [
        {
          "type": "damage_all",
          "value": 11
        },
        {
          "type": "apply_status",
          "status": "vulneravel",
          "value": 1,
          "target": "all_enemies"
        }
      ]
    }
  },
  "ira_ancoes": {
    "id": "ira_ancoes",
    "name": "Ira dos Anciões",
    "cost": 3,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Cause 22 de dano e ganhe 10 Escudo.",
    "effects": [
      {
        "type": "damage",
        "value": 22
      },
      {
        "type": "block",
        "value": 10
      }
    ],
    "upgrade": {
      "cost": 2,
      "description": "Cause 22 de dano e ganhe 10 Escudo.",
      "effects": [
        {
          "type": "damage",
          "value": 22
        },
        {
          "type": "block",
          "value": 10
        }
      ]
    }
  },
  "defesa_absoluta": {
    "id": "defesa_absoluta",
    "name": "Defesa Absoluta",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 11 de Escudo. Exaurir.",
    "effects": [
      {
        "type": "block",
        "value": 11
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Ganhe 15 de Escudo. Exaurir.",
      "effects": [
        {
          "type": "block",
          "value": 15
        }
      ],
      "exhaust": true
    }
  },
  "curativo": {
    "id": "curativo",
    "name": "Curativo Improvisado",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Cure 6 HP. Exaurir.",
    "effects": [
      {
        "type": "heal",
        "value": 6
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Cure 9 HP. Exaurir.",
      "effects": [
        {
          "type": "heal",
          "value": 9
        }
      ],
      "exhaust": true
    }
  },
  "golpe_preciso": {
    "id": "golpe_preciso",
    "name": "Golpe Preciso",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 7 de dano e aplique 1 Vulnerável.",
    "effects": [
      {
        "type": "damage",
        "value": 7
      },
      {
        "type": "apply_status",
        "status": "vulneravel",
        "value": 1,
        "target": "enemy"
      }
    ],
    "upgrade": {
      "description": "Cause 10 de dano e aplique 1 Vulnerável.",
      "effects": [
        {
          "type": "damage",
          "value": 10
        },
        {
          "type": "apply_status",
          "status": "vulneravel",
          "value": 1,
          "target": "enemy"
        }
      ]
    }
  },
  "tatico": {
    "id": "tatico",
    "name": "Pensamento Tático",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Compre 2 cartas.",
    "effects": [
      {
        "type": "draw",
        "value": 2
      }
    ],
    "upgrade": {
      "description": "Compre 3 cartas.",
      "effects": [
        {
          "type": "draw",
          "value": 3
        }
      ]
    }
  },
  "frasco_veneno": {
    "id": "frasco_veneno",
    "name": "Frasco de Veneno",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Aplique 5 de Veneno.",
    "effects": [
      {
        "type": "apply_status",
        "status": "veneno",
        "value": 5,
        "target": "enemy"
      }
    ],
    "upgrade": {
      "description": "Aplique 7 de Veneno.",
      "effects": [
        {
          "type": "apply_status",
          "status": "veneno",
          "value": 7,
          "target": "enemy"
        }
      ]
    }
  },
  "sede_sangue": {
    "id": "sede_sangue",
    "name": "Sede de Sangue",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Cause 7 de dano. Se matar, ganhe 1 Energia.",
    "effects": [
      {
        "type": "draw_if_kill_energy",
        "value": 7
      }
    ],
    "upgrade": {
      "description": "Cause 10 de dano. Se matar, ganhe 1 Energia.",
      "effects": [
        {
          "type": "draw_if_kill_energy",
          "value": 10
        }
      ]
    }
  },
  "suborno": {
    "id": "suborno",
    "name": "Energia Oculta",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "rara",
    "target": "self",
    "description": "Ganhe 2 Energia. Exaurir.",
    "effects": [
      {
        "type": "gain_energy",
        "value": 2
      }
    ],
    "exhaust": true,
    "upgrade": {
      "description": "Ganhe 3 Energia. Exaurir.",
      "effects": [
        {
          "type": "gain_energy",
          "value": 3
        }
      ],
      "exhaust": true
    }
  },
  "golpe_furioso": {
    "id": "golpe_furioso",
    "name": "Golpe Furioso",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 3 de dano 3 vezes.",
    "effects": [
      {
        "type": "damage_per_strike",
        "value": 3,
        "hits": 3
      }
    ],
    "upgrade": {
      "description": "Cause 4 de dano 3 vezes.",
      "effects": [
        {
          "type": "damage_per_strike",
          "value": 4,
          "hits": 3
        }
      ]
    }
  },
  "paciencia": {
    "id": "paciencia",
    "name": "Paciência",
    "cost": 1,
    "ctype": "defesa",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 8 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 8
      }
    ],
    "upgrade": {
      "description": "Ganhe 11 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 11
        }
      ]
    }
  },
  "segundo_folego": {
    "id": "segundo_folego",
    "name": "Segundo Fôlego",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Cure 4 HP e ganhe 4 Escudo.",
    "effects": [
      {
        "type": "heal",
        "value": 4
      },
      {
        "type": "block",
        "value": 4
      }
    ],
    "upgrade": {
      "description": "Cure 6 HP e ganhe 6 Escudo.",
      "effects": [
        {
          "type": "heal",
          "value": 6
        },
        {
          "type": "block",
          "value": 6
        }
      ]
    }
  },
  "investida_final": {
    "id": "investida_final",
    "name": "Investida Final",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Cause 18 de dano e compre 2 cartas.",
    "effects": [
      {
        "type": "damage",
        "value": 18
      },
      {
        "type": "draw",
        "value": 2
      }
    ],
    "upgrade": {
      "description": "Cause 24 de dano e compre 2 cartas.",
      "effects": [
        {
          "type": "damage",
          "value": 24
        },
        {
          "type": "draw",
          "value": 2
        }
      ]
    }
  },
  "pancada": {
    "id": "pancada",
    "name": "Pancada",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 13 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 13
      }
    ],
    "upgrade": {
      "description": "Cause 17 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 17
        }
      ]
    }
  },
  "toque_funesto": {
    "id": "toque_funesto",
    "name": "Toque Funesto",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 6 de dano e ganhe 1 Alma.",
    "effects": [
      {
        "type": "damage",
        "value": 6
      },
      {
        "type": "souls_gain",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Cause 9 de dano e ganhe 1 Alma.",
      "effects": [
        {
          "type": "damage",
          "value": 9
        },
        {
          "type": "souls_gain",
          "value": 1
        }
      ]
    }
  },
  "colheita_almas": {
    "id": "colheita_almas",
    "name": "Colheita de Almas",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 3 Almas.",
    "effects": [
      {
        "type": "souls_gain",
        "value": 3
      }
    ],
    "upgrade": {
      "description": "Ganhe 5 Almas.",
      "effects": [
        {
          "type": "souls_gain",
          "value": 5
        }
      ]
    }
  },
  "lancar_osso": {
    "id": "lancar_osso",
    "name": "Lançar Osso",
    "cost": 0,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 4 de dano.",
    "effects": [
      {
        "type": "damage",
        "value": 4
      }
    ],
    "upgrade": {
      "description": "Cause 6 de dano.",
      "effects": [
        {
          "type": "damage",
          "value": 6
        }
      ]
    }
  },
  "barreira_ossea": {
    "id": "barreira_ossea",
    "name": "Barreira Óssea",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 7 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 7
      }
    ],
    "upgrade": {
      "description": "Ganhe 10 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 10
        }
      ]
    }
  },
  "pacto_sangue": {
    "id": "pacto_sangue",
    "name": "Pacto de Sangue",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Perda 3 HP e ganhe 2 Almas.",
    "effects": [
      {
        "type": "lose_hp",
        "value": 3
      },
      {
        "type": "souls_gain",
        "value": 2
      }
    ],
    "upgrade": {
      "description": "Perda 3 HP e ganhe 3 Almas.",
      "effects": [
        {
          "type": "lose_hp",
          "value": 3
        },
        {
          "type": "souls_gain",
          "value": 3
        }
      ]
    }
  },
  "invocar_sombra": {
    "id": "invocar_sombra",
    "name": "Invocar Sombra",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 1 Alma e 1 Força neste combate.",
    "effects": [
      {
        "type": "souls_gain",
        "value": 1
      },
      {
        "type": "apply_status",
        "status": "forca",
        "value": 1,
        "target": "self"
      }
    ],
    "upgrade": {
      "description": "Ganhe 2 Almas e 1 Força.",
      "effects": [
        {
          "type": "souls_gain",
          "value": 2
        },
        {
          "type": "apply_status",
          "status": "forca",
          "value": 1,
          "target": "self"
        }
      ]
    }
  },
  "drenar_alma": {
    "id": "drenar_alma",
    "name": "Drenar Alma",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Consuma até 3 Almas: cause 3 + 3 por Alma.",
    "effects": [
      {
        "type": "souls_spend_damage",
        "value": 3,
        "max_souls": 3,
        "base": 3,
        "per_soul": 3
      }
    ],
    "upgrade": {
      "description": "Consuma até 4 Almas: cause 4 + 4 por Alma.",
      "effects": [
        {
          "type": "souls_spend_damage",
          "value": 4,
          "max_souls": 4,
          "base": 4,
          "per_soul": 4
        }
      ]
    }
  },
  "ritual_da_morte": {
    "id": "ritual_da_morte",
    "name": "Ritual da Morte",
    "cost": 2,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 5 Almas e cure 5 HP.",
    "effects": [
      {
        "type": "souls_gain",
        "value": 5
      },
      {
        "type": "heal",
        "value": 5
      }
    ],
    "upgrade": {
      "description": "Ganhe 7 Almas e cure 7 HP.",
      "effects": [
        {
          "type": "souls_gain",
          "value": 7
        },
        {
          "type": "heal",
          "value": 7
        }
      ]
    }
  },
  "exercito_ossos": {
    "id": "exercito_ossos",
    "name": "Exército de Ossos",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Cause 3 de dano 4 vezes.",
    "effects": [
      {
        "type": "damage_per_strike",
        "value": 3,
        "hits": 4
      }
    ],
    "upgrade": {
      "description": "Cause 4 de dano 4 vezes.",
      "effects": [
        {
          "type": "damage_per_strike",
          "value": 4,
          "hits": 4
        }
      ]
    }
  },
  "sepultamento": {
    "id": "sepultamento",
    "name": "Sepultamento",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 5 de Escudo e 1 Alma por inimigo vivo.",
    "effects": [
      {
        "type": "block",
        "value": 5
      },
      {
        "type": "souls_gain",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Ganhe 8 de Escudo e 1 Alma por inimigo vivo.",
      "effects": [
        {
          "type": "block",
          "value": 8
        },
        {
          "type": "souls_gain",
          "value": 1
        }
      ]
    }
  },
  "colheita_final": {
    "id": "colheita_final",
    "name": "Colheita Final",
    "cost": 3,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "todos",
    "description": "Cause 12 de dano a todos e ganhe 3 Almas.",
    "effects": [
      {
        "type": "damage",
        "value": 12,
        "hits_all": true
      },
      {
        "type": "souls_gain",
        "value": 3
      }
    ],
    "upgrade": {
      "description": "Cause 16 de dano a todos e ganhe 4 Almas.",
      "effects": [
        {
          "type": "damage",
          "value": 16,
          "hits_all": true
        },
        {
          "type": "souls_gain",
          "value": 4
        }
      ]
    }
  },
  "senhor_tumulos": {
    "id": "senhor_tumulos",
    "name": "Senhor dos Túmulos",
    "cost": 2,
    "ctype": "poder",
    "rarity": "rara",
    "target": "self",
    "description": "Ganhe 3 Almas e 1 Força permanentemente neste combate.",
    "effects": [
      {
        "type": "souls_gain",
        "value": 3
      },
      {
        "type": "apply_status",
        "status": "forca",
        "value": 1,
        "target": "self"
      }
    ],
    "upgrade": {
      "description": "Ganhe 5 Almas e 2 Força.",
      "effects": [
        {
          "type": "souls_gain",
          "value": 5
        },
        {
          "type": "apply_status",
          "status": "forca",
          "value": 2,
          "target": "self"
        }
      ]
    }
  },
  "convocar_espirito": {
    "id": "convocar_espirito",
    "name": "Convocar Espírito",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 1 Espírito.",
    "effects": [
      {
        "type": "summon_spirit",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Ganhe 2 Espíritos.",
      "effects": [
        {
          "type": "summon_spirit",
          "value": 2
        }
      ]
    }
  },
  "investida_espiritual": {
    "id": "investida_espiritual",
    "name": "Investida Espiritual",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 5 de dano e ganhe 1 Escudo.",
    "effects": [
      {
        "type": "damage",
        "value": 5
      },
      {
        "type": "block",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Cause 8 de dano e ganhe 2 Escudo.",
      "effects": [
        {
          "type": "damage",
          "value": 8
        },
        {
          "type": "block",
          "value": 2
        }
      ]
    }
  },
  "aura_protetora": {
    "id": "aura_protetora",
    "name": "Aura Protetora",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 6 de Escudo. Se houver Espíritos, ganhe 2 extra.",
    "effects": [
      {
        "type": "block",
        "value": 6
      },
      {
        "type": "block_per_spirit",
        "value": 2
      }
    ],
    "upgrade": {
      "description": "Ganhe 9 de Escudo. Se houver Espíritos, ganhe 3 extra.",
      "effects": [
        {
          "type": "block",
          "value": 9
        },
        {
          "type": "block_per_spirit",
          "value": 3
        }
      ]
    }
  },
  "eco_arcano": {
    "id": "eco_arcano",
    "name": "Eco Arcano",
    "cost": 0,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 3 de dano e compre 1 carta.",
    "effects": [
      {
        "type": "damage",
        "value": 3
      },
      {
        "type": "draw",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Cause 5 de dano e compre 1 carta.",
      "effects": [
        {
          "type": "damage",
          "value": 5
        },
        {
          "type": "draw",
          "value": 1
        }
      ]
    }
  },
  "pacto_elemental": {
    "id": "pacto_elemental",
    "name": "Pacto Elemental",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 1 Espírito e 1 Energia.",
    "effects": [
      {
        "type": "summon_spirit",
        "value": 1
      },
      {
        "type": "gain_energy",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Ganhe 2 Espíritos e 1 Energia.",
      "effects": [
        {
          "type": "summon_spirit",
          "value": 2
        },
        {
          "type": "gain_energy",
          "value": 1
        }
      ]
    }
  },
  "espirito_guardiao": {
    "id": "espirito_guardiao",
    "name": "Espírito Guardião",
    "cost": 1,
    "ctype": "poder",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 1 Espírito e 2 de Escudo.",
    "effects": [
      {
        "type": "summon_spirit",
        "value": 1
      },
      {
        "type": "block",
        "value": 2
      }
    ],
    "upgrade": {
      "description": "Ganhe 2 Espíritos e 3 de Escudo.",
      "effects": [
        {
          "type": "summon_spirit",
          "value": 2
        },
        {
          "type": "block",
          "value": 3
        }
      ]
    }
  },
  "tempestade_espiritual": {
    "id": "tempestade_espiritual",
    "name": "Tempestade Espiritual",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "todos",
    "description": "Cause 8 de dano a todos.",
    "effects": [
      {
        "type": "damage",
        "value": 8,
        "hits_all": true
      }
    ],
    "upgrade": {
      "description": "Cause 11 de dano a todos.",
      "effects": [
        {
          "type": "damage",
          "value": 11,
          "hits_all": true
        }
      ]
    }
  },
  "canalizacao_anima": {
    "id": "canalizacao_anima",
    "name": "Canalização Anímica",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Compre 2 cartas e ganhe 1 Espírito.",
    "effects": [
      {
        "type": "draw",
        "value": 2
      },
      {
        "type": "summon_spirit",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Compre 3 cartas e ganhe 1 Espírito.",
      "effects": [
        {
          "type": "draw",
          "value": 3
        },
        {
          "type": "summon_spirit",
          "value": 1
        }
      ]
    }
  },
  "legiao_eterea": {
    "id": "legiao_eterea",
    "name": "Legião Etérea",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "inimigo",
    "description": "Consuma até 2 Espíritos: cause 4 + 4 por Espírito.",
    "effects": [
      {
        "type": "spirit_strike",
        "value": 2,
        "max_spirits": 2,
        "base": 4,
        "per_spirit": 4
      }
    ],
    "upgrade": {
      "description": "Consuma até 3 Espíritos: cause 5 + 4 por Espírito.",
      "effects": [
        {
          "type": "spirit_strike",
          "value": 3,
          "max_spirits": 3,
          "base": 5,
          "per_spirit": 4
        }
      ]
    }
  },
  "refugio_espiritual": {
    "id": "refugio_espiritual",
    "name": "Refúgio Espiritual",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 4 de Escudo por Espírito.",
    "effects": [
      {
        "type": "block_per_spirit",
        "value": 4
      }
    ],
    "upgrade": {
      "description": "Ganhe 6 de Escudo por Espírito.",
      "effects": [
        {
          "type": "block_per_spirit",
          "value": 6
        }
      ]
    }
  },
  "apoteose": {
    "id": "apoteose",
    "name": "Apoteose",
    "cost": 2,
    "ctype": "poder",
    "rarity": "rara",
    "target": "self",
    "description": "Ganhe 2 Espíritos e 1 Foco.",
    "effects": [
      {
        "type": "summon_spirit",
        "value": 2
      },
      {
        "type": "apply_status",
        "status": "foco",
        "value": 1,
        "target": "self"
      }
    ],
    "upgrade": {
      "description": "Ganhe 3 Espíritos e 1 Foco.",
      "effects": [
        {
          "type": "summon_spirit",
          "value": 3
        },
        {
          "type": "apply_status",
          "status": "foco",
          "value": 1,
          "target": "self"
        }
      ]
    }
  },
  "manifestacao_suprema": {
    "id": "manifestacao_suprema",
    "name": "Manifestação Suprema",
    "cost": 3,
    "ctype": "ataque",
    "rarity": "rara",
    "target": "inimigo",
    "description": "Ganhe 2 Espíritos e cause 10 de dano.",
    "effects": [
      {
        "type": "summon_spirit",
        "value": 2
      },
      {
        "type": "damage",
        "value": 10
      }
    ],
    "upgrade": {
      "description": "Ganhe 3 Espíritos e cause 14 de dano.",
      "effects": [
        {
          "type": "summon_spirit",
          "value": 3
        },
        {
          "type": "damage",
          "value": 14
        }
      ]
    }
  },
  "sopro_vital": {
    "id": "sopro_vital",
    "name": "Sopro Vital",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Cure 6 HP.",
    "effects": [
      {
        "type": "heal",
        "value": 6
      }
    ],
    "upgrade": {
      "description": "Cure 9 HP.",
      "effects": [
        {
          "type": "heal",
          "value": 9
        }
      ]
    }
  },
  "golpe_sincronizado": {
    "id": "golpe_sincronizado",
    "name": "Golpe Sincronizado",
    "cost": 1,
    "ctype": "ataque",
    "rarity": "comum",
    "target": "inimigo",
    "description": "Cause 7 de dano e ganhe 4 de Escudo.",
    "effects": [
      {
        "type": "damage",
        "value": 7
      },
      {
        "type": "block",
        "value": 4
      }
    ],
    "upgrade": {
      "description": "Cause 10 de dano e ganhe 6 de Escudo.",
      "effects": [
        {
          "type": "damage",
          "value": 10
        },
        {
          "type": "block",
          "value": 6
        }
      ]
    }
  },
  "escudo_compartilhado": {
    "id": "escudo_compartilhado",
    "name": "Escudo Compartilhado",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Ganhe 8 de Escudo.",
    "effects": [
      {
        "type": "block",
        "value": 8
      }
    ],
    "upgrade": {
      "description": "Ganhe 11 de Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 11
        }
      ]
    }
  },
  "danca_das_almas": {
    "id": "danca_das_almas",
    "name": "Dança das Almas",
    "cost": 2,
    "ctype": "ataque",
    "rarity": "incomum",
    "target": "todos",
    "description": "Cause 6 de dano a todos e ganhe 1 Alma.",
    "effects": [
      {
        "type": "damage",
        "value": 6,
        "hits_all": true
      },
      {
        "type": "souls_gain",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Cause 9 de dano a todos e ganhe 2 Almas.",
      "effects": [
        {
          "type": "damage",
          "value": 9,
          "hits_all": true
        },
        {
          "type": "souls_gain",
          "value": 2
        }
      ]
    }
  },
  "meditacao_profunda": {
    "id": "meditacao_profunda",
    "name": "Meditação Profunda",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "comum",
    "target": "self",
    "description": "Compre 2 cartas.",
    "effects": [
      {
        "type": "draw",
        "value": 2
      }
    ],
    "upgrade": {
      "description": "Compre 3 cartas.",
      "effects": [
        {
          "type": "draw",
          "value": 3
        }
      ]
    }
  },
  "ultima_defesa": {
    "id": "ultima_defesa",
    "name": "Última Defesa",
    "cost": 1,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 6 de Escudo e mantenha o Escudo neste turno.",
    "effects": [
      {
        "type": "block",
        "value": 6
      },
      {
        "type": "retain_block"
      }
    ],
    "upgrade": {
      "description": "Ganhe 9 de Escudo e mantenha o Escudo.",
      "effects": [
        {
          "type": "block",
          "value": 9
        },
        {
          "type": "retain_block"
        }
      ]
    }
  },
  "transmutacao": {
    "id": "transmutacao",
    "name": "Transmutação",
    "cost": 0,
    "ctype": "habilidade",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 1 Energia e compre 1 carta.",
    "effects": [
      {
        "type": "gain_energy",
        "value": 1
      },
      {
        "type": "draw",
        "value": 1
      }
    ],
    "upgrade": {
      "description": "Ganhe 2 Energia e compre 1 carta.",
      "effects": [
        {
          "type": "gain_energy",
          "value": 2
        },
        {
          "type": "draw",
          "value": 1
        }
      ]
    }
  },
  "fervoro": {
    "id": "fervoro",
    "name": "Fervoro",
    "cost": 1,
    "ctype": "poder",
    "rarity": "incomum",
    "target": "self",
    "description": "Ganhe 1 de Força neste combate.",
    "effects": [
      {
        "type": "apply_status",
        "status": "forca",
        "value": 1,
        "target": "self"
      }
    ],
    "upgrade": {
      "description": "Ganhe 2 de Força neste combate.",
      "effects": [
        {
          "type": "apply_status",
          "status": "forca",
          "value": 2,
          "target": "self"
        }
      ]
    }
  }
};

export const CLASS_POOLS = {
  "guerreiro": [
    "golpe",
    "defesa",
    "golpe_pesado",
    "investida",
    "fúria",
    "gêmeos",
    "grito_guerra",
    "cleave",
    "armadura_ferro",
    "oferta_sangue",
    "executar",
    "demolir",
    "firme",
    "terremoto",
    "impacto_brutal",
    "vigor",
    "golpe_preciso",
    "tatico",
    "sede_sangue",
    "segundo_folego",
    "investida_final",
    "pancada",
    "curativo",
    "sopro_vital",
    "golpe_sincronizado",
    "escudo_compartilhado",
    "danca_das_almas",
    "meditacao_profunda",
    "ultima_defesa",
    "transmutacao",
    "fervoro"
  ],
  "mago": [
    "faisca",
    "barreira_arcana",
    "rajada_arcana",
    "canalizar",
    "bola_fogo",
    "raio_congelante",
    "tempestade_mana",
    "meteoro",
    "escudo_magico",
    "drenar_vida",
    "intelecto",
    "choque",
    "lamina_vento",
    "sobrecarga",
    "clarividencia",
    "prisma",
    "golpe_preciso",
    "tatico",
    "frasco_veneno",
    "suborno",
    "curativo",
    "pancada",
    "paciencia",
    "sopro_vital",
    "golpe_sincronizado",
    "escudo_compartilhado",
    "danca_das_almas",
    "meditacao_profunda",
    "ultima_defesa",
    "transmutacao",
    "fervoro"
  ],
  "ladino": [
    "punhalada",
    "esquiva",
    "preparar",
    "bomba_fumaca",
    "leque_facas",
    "veneno_rapido",
    "ataque_furtivo",
    "adrenalina",
    "mil_cortes",
    "catalisador",
    "danca_laminas",
    "passo_sombra",
    "golpe_baixo",
    "eviscerar",
    "truque_cartola",
    "golpe_preciso",
    "tatico",
    "frasco_veneno",
    "golpe_furioso",
    "suborno",
    "curativo",
    "paciencia",
    "sopro_vital",
    "golpe_sincronizado",
    "escudo_compartilhado",
    "danca_das_almas",
    "meditacao_profunda",
    "ultima_defesa",
    "transmutacao",
    "fervoro"
  ],
  "guardiao": [
    "golpe_escudo",
    "bloquear",
    "fortificar",
    "provocar",
    "contra_ataque",
    "barreira_aco",
    "julgamento",
    "muralha",
    "revidar",
    "pele_pedra",
    "baluarte",
    "escudo_vivo",
    "pisao",
    "ira_ancoes",
    "defesa_absoluta",
    "golpe_preciso",
    "tatico",
    "segundo_folego",
    "curativo",
    "pancada",
    "paciencia",
    "investida_final",
    "sopro_vital",
    "golpe_sincronizado",
    "escudo_compartilhado",
    "danca_das_almas",
    "meditacao_profunda",
    "ultima_defesa",
    "transmutacao",
    "fervoro"
  ],
  "necromante": [
    "toque_funesto",
    "colheita_almas",
    "lancar_osso",
    "barreira_ossea",
    "pacto_sangue",
    "invocar_sombra",
    "drenar_alma",
    "ritual_da_morte",
    "exercito_ossos",
    "sepultamento",
    "colheita_final",
    "senhor_tumulos",
    "sopro_vital",
    "golpe_sincronizado",
    "escudo_compartilhado",
    "danca_das_almas",
    "meditacao_profunda",
    "ultima_defesa",
    "transmutacao",
    "fervoro"
  ],
  "invocador": [
    "convocar_espirito",
    "investida_espiritual",
    "aura_protetora",
    "eco_arcano",
    "pacto_elemental",
    "espirito_guardiao",
    "tempestade_espiritual",
    "canalizacao_anima",
    "legiao_eterea",
    "refugio_espiritual",
    "apoteose",
    "manifestacao_suprema",
    "sopro_vital",
    "golpe_sincronizado",
    "escudo_compartilhado",
    "danca_das_almas",
    "meditacao_profunda",
    "ultima_defesa",
    "transmutacao",
    "fervoro"
  ]
};

export const RARITY_WEIGHTS = {
  "comum": 60,
  "incomum": 30,
  "rara": 10
};
