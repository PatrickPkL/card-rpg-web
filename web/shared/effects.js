import { weaponBonus } from "./models.js";

export function calcDamage(source, base, rng = null) {
  const rhythmBonus = Number(source.rhythm_damage_bonus || 0);
  let damage = base + source.getStatus("forca") + rhythmBonus;
  if (rhythmBonus) source.rhythm_damage_bonus = 0;
  if (source.getStatus("fraqueza") > 0) damage = Math.floor((damage * 3) / 4);
  if (rng && source.equipped_weapon) {
    const chance = Number(weaponBonus(source.equipped_weapon, "crit_chance", 0) || 0);
    if (chance > 0 && rng.random() < chance) damage *= 2;
  }
  return Math.max(0, damage);
}

function targetsFor(effect, enemies, target) {
  if (effect.hits_all || effect._all) return enemies.filter((enemy) => enemy.alive);
  if (target?.alive) return [target];
  return enemies.filter((enemy) => enemy.alive).slice(0, 1);
}

export function gainSouls(player, amount, log) {
  if (amount <= 0) return 0;
  const total = Math.min(10, player.getStatus("almas") + amount);
  const gained = total - player.getStatus("almas");
  if (gained > 0) {
    player.setStatus("almas", total);
    log.push(`Você ganhou ${gained} Alma(s).`);
  }
  return gained;
}

export function spendSouls(player, amount) {
  if (amount <= 0) return 0;
  const available = player.getStatus("almas");
  const spent = Math.min(available, amount);
  if (spent > 0) player.addStatus("almas", -spent);
  return spent;
}

export function gainSpirits(player, amount, log) {
  if (amount <= 0) return 0;
  const bonus = Number(weaponBonus(player.equipped_weapon, "spirit_bonus", 0) || 0);
  const total = Math.min(10, player.getStatus("espiritos") + amount + bonus);
  const gained = total - player.getStatus("espiritos");
  if (gained > 0) {
    player.setStatus("espiritos", total);
    log.push(`Você invocou ${gained} Espírito(s).`);
  }
  return gained;
}

function playerHit(player, target, value, rng, log, label, ignoreVulnerable = false) {
  if (!target.alive) return 0;
  const before = target.hp;
  const damage = calcDamage(player, value, rng);
  const dealt = target.takeDamage(damage, ignoreVulnerable);
  log.push(`${label}: ${dealt} de dano a ${target.name}.`);
  if (target.alive) target.checkPhase2(log);
  if (dealt > 0) onPlayerAttack(player, target, dealt, log);
  if (before > 0 && !target.alive) log.push(`${target.name} foi derrotado!`);
  if (!target.alive) onEnemyKilled(player, target, log);
  return dealt;
}

export function applyEffect(effect, player, enemies, target, rng, log) {
  const type = effect.type;
  const value = Number(effect.value || 0);
  const aliveEnemies = enemies.filter((enemy) => enemy.alive);

  switch (type) {
    case "damage":
      for (const enemy of targetsFor(effect, enemies, target)) {
        playerHit(player, enemy, value, rng, log, "Você causou");
      }
      break;
    case "damage_all":
      for (const enemy of aliveEnemies) playerHit(player, enemy, value, rng, log, "Você causou");
      break;
    case "block": {
      const gained = player.gainBlock(value);
      log.push(`Você ganhou ${gained} de Escudo.`);
      break;
    }
    case "draw": {
      const drawn = player.draw(value, rng);
      log.push(`Você comprou ${drawn.length} carta(s).`);
      break;
    }
    case "gain_energy":
      player.energy += value;
      log.push(`Você ganhou ${value} de Energia.`);
      break;
    case "heal": {
      const healed = player.heal(value);
      log.push(`Você curou ${healed} de HP.`);
      break;
    }
    case "lose_hp": {
      const lost = player.loseHp(value);
      log.push(`Você perdeu ${lost} de HP.`);
      break;
    }
    case "apply_status": {
      const status = effect.status || "";
      const targetType = effect.target || "enemy";
      if (targetType === "self") {
        player.addStatus(status, value);
        log.push(`Você recebeu ${status} ${value}.`);
      } else if (targetType === "enemy") {
        if (target?.alive) {
          target.addStatus(status, value);
          log.push(`${target.name} recebeu ${status} ${value}.`);
        } else if (aliveEnemies.length) {
          aliveEnemies[0].addStatus(status, value);
          log.push(`${aliveEnemies[0].name} recebeu ${status} ${value}.`);
        }
      } else if (targetType === "all_enemies") {
        for (const enemy of aliveEnemies) {
          enemy.addStatus(status, value);
          log.push(`${enemy.name} recebeu ${status} ${value}.`);
        }
      }
      break;
    }
    case "damage_per_strike": {
      const hits = Number(effect.hits || 1);
      for (const enemy of targetsFor(effect, enemies, target)) {
        for (let hit = 0; hit < hits; hit += 1) {
          if (!enemy.alive) break;
          playerHit(player, enemy, value, rng, log, `Golpe ${hit + 1}`);
        }
      }
      break;
    }
    case "block_per_enemy": {
      const count = aliveEnemies.length || 1;
      const gained = player.gainBlock(value * count);
      log.push(`Você ganhou ${gained} de Escudo.`);
      break;
    }
    case "if_target_vulnerable_bonus":
      if (target?.alive) {
        if (target.getStatus("vulneravel") > 0) {
          playerHit(
            player,
            target,
            value + Number(effect.bonus || 0),
            rng,
            log,
            "Golpe oportunista",
            true,
          );
        } else {
          playerHit(player, target, value, rng, log, "Você causou");
        }
      }
      break;
    case "damage_equal_block":
      if (target?.alive) playerHit(player, target, player.block(), rng, log, "Investida com escudo");
      break;
    case "draw_if_kill_energy":
      if (target?.alive) {
        const dealt = playerHit(player, target, value, rng, log, "Você causou");
        if (dealt && !target.alive) {
          player.energy += 1;
          log.push("Você ganhou 1 Energia.");
        }
      }
      break;
    case "block_and_draw": {
      player.gainBlock(value);
      const drawn = player.draw(Number(effect.draw || 1), rng);
      log.push(`Você ganhou ${value} Escudo e comprou ${drawn.length} carta(s).`);
      break;
    }
    case "add_temp_card_hand":
      log.push("Uma carta etérea surge em sua mão.");
      break;
    case "souls_gain":
      gainSouls(player, value, log);
      break;
    case "souls_spend_damage": {
      const spent = spendSouls(player, Number(effect.max_souls ?? value));
      const damage = Number(effect.base || 0) + spent * Number(effect.per_soul ?? 2);
      if (spent > 0) log.push(`Você consumiu ${spent} Alma(s).`);
      for (const enemy of targetsFor(effect, enemies, target)) {
        playerHit(player, enemy, damage, rng, log, "Drenagem de Almas");
      }
      break;
    }
    case "block_per_spirit": {
      const gained = player.gainBlock(player.getStatus("espiritos") * value);
      log.push(`Você ganhou ${gained} de Escudo.`);
      break;
    }
    case "summon_spirit":
      gainSpirits(player, value, log);
      break;
    case "spirit_strike": {
      const spirits = player.getStatus("espiritos");
      const used = Math.min(spirits, Number(effect.max_spirits ?? value));
      if (used > 0) player.addStatus("espiritos", -used);
      const damage = Number(effect.base || 0) + used * Number(effect.per_spirit ?? 3);
      if (used > 0) log.push(`${used} Espírito(s) avançam.`);
      for (const enemy of targetsFor(effect, enemies, target)) {
        playerHit(player, enemy, damage, rng, log, "Investida Espiritual");
      }
      break;
    }
    case "retain_block":
      player.addStatus("retenção", 1);
      log.push("Você manterá seu Escudo neste turno.");
      break;
    default:
      break;
  }
}

export function onEnemyKilled(player, target, log) {
  let gained = 0;
  const classId = String(player.class_id || "").toLowerCase();
  const className = String(player.char_class || "").toLowerCase();
  if (classId === "necromante" || className === "necromante") gained += 1;
  if (player.relics.includes("amuleto_da_colheita")) gained += 1;
  gained += Number(weaponBonus(player.equipped_weapon, "souls_on_kill", 0) || 0);
  if (gained > 0) gainSouls(player, gained, log);
}

export function onPlayerAttack(player, target, dealt, log) {
  if (dealt <= 0) return;
  const weapon = player.equipped_weapon;
  if (weapon) {
    const poison = Number(weaponBonus(weapon, "poison_on_first_hit", 0) || 0);
    if (poison > 0 && player.getStatus("veneno_primeiro_ataque") > 0) {
      if (target.alive) {
        target.addStatus("veneno", poison);
        log.push(`  -> ${weapon.name} aplicou ${poison} de Veneno.`);
      }
      player.setStatus("veneno_primeiro_ataque", 0);
    }
    if (!target.alive) {
      const lifesteal = Number(weaponBonus(weapon, "lifesteal_on_kill", 0) || 0);
      if (lifesteal > 0) {
        const healed = player.heal(lifesteal);
        if (healed) log.push(`  -> ${weapon.name} curou ${healed} de HP.`);
      }
    }
  }
  const art = player.getStatus("arte_veneno");
  if (art > 0 && target.alive) {
    target.addStatus("veneno", art);
    log.push(`  -> ${target.name} recebeu ${art} de Veneno (Arte do Veneno).`);
  }
  const thorns = target.getStatus("espinhos");
  if (thorns > 0) {
    const dealtBack = player.takeDamage(thorns);
    if (dealtBack > 0) log.push(`  -> Espinhos causaram ${dealtBack} de dano a você.`);
  }
}

function enemyHit(enemy, player, value, rng, log, label) {
  const damage = calcDamage(enemy, value, rng);
  const dealt = player.takeDamage(damage);
  log.push(`${label}: ${dealt} de dano.`);
  const thorns = player.getStatus("espinhos");
  if (thorns > 0 && dealt > 0 && enemy.alive) {
    const dealtBack = enemy.takeDamage(thorns);
    if (dealtBack > 0) log.push(`  -> Espinhos causaram ${dealtBack} de dano a ${enemy.name}.`);
  }
  return dealt;
}

export function applyEnemyIntent(enemy, player, rng, log) {
  const intent = enemy.current_intent || { type: "wait", text: "espera" };
  const type = intent.type;
  const value = Number(intent.value || 0);
  if (!enemy.alive) return;

  switch (type) {
    case "attack":
      enemyHit(enemy, player, value, rng, log, `${enemy.name} ataca`);
      break;
    case "attack_multi": {
      const hits = Number(intent.hits || 2);
      let total = 0;
      for (let index = 0; index < hits; index += 1) {
        if (!player.alive) break;
        total += enemyHit(enemy, player, value, rng, log, `${enemy.name} ataca`);
      }
      log.push(`${enemy.name} ataca ${hits}x e causa ${total} de dano total.`);
      break;
    }
    case "defend":
      enemy.gainBlock(value);
      log.push(`${enemy.name} ganha ${value} de Escudo.`);
      break;
    case "buff": {
      const status = intent.status || "forca";
      enemy.addStatus(status, value);
      log.push(`${enemy.name} ganha ${status} ${value}.`);
      break;
    }
    case "debuff": {
      const status = intent.status || "vulneravel";
      player.addStatus(status, value);
      log.push(`${enemy.name} aplica ${status} ${value} em você.`);
      break;
    }
    case "attack_debuff": {
      enemyHit(enemy, player, value, rng, log, `${enemy.name} ataca`);
      const status = intent.status || "vulneravel";
      const statusValue = Number(intent.status_value || 1);
      player.addStatus(status, statusValue);
      log.push(`${enemy.name} aplica ${status} ${statusValue}.`);
      break;
    }
    case "attack_defend": {
      enemyHit(enemy, player, value, rng, log, `${enemy.name} ataca`);
      const blockValue = Number(intent.block || 5);
      enemy.gainBlock(blockValue);
      log.push(`${enemy.name} ganha ${blockValue} de Escudo!`);
      break;
    }
    case "poison":
      player.addStatus("veneno", value);
      log.push(`${enemy.name} envenena você com ${value} de Veneno!`);
      break;
    case "heal": {
      const healed = enemy.heal(value);
      log.push(`${enemy.name} recupera ${healed} de HP.`);
      break;
    }
    case "summon": {
      const reinforcements = Math.max(1, value);
      enemy.addStatus("forca", reinforcements);
      log.push(`${enemy.name} invoca reforços e ganha ${reinforcements} de Força.`);
      break;
    }
    case "drain": {
      const drained = enemyHit(enemy, player, value, rng, log, `${enemy.name} drena`);
      const healed = enemy.heal(drained);
      if (healed > 0) log.push(`${enemy.name} recupera ${healed} de HP com a drenagem.`);
      break;
    }
    case "shield_buff": {
      const blockValue = Number(intent.block ?? value);
      const statusValue = Number(intent.status_value || 1);
      enemy.gainBlock(blockValue);
      enemy.addStatus("forca", statusValue);
      log.push(`${enemy.name} ganha ${blockValue} de Escudo e ${statusValue} de Força.`);
      break;
    }
    case "wait":
      log.push(`${enemy.name} observa cautelosamente.`);
      break;
    default:
      log.push(`${enemy.name} hesita.`);
      break;
  }
}

export function tickStatusesEndPlayer(player, enemies, log, rng) {
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const poison = enemy.getStatus("veneno");
    if (poison > 0) {
      enemy.loseHp(poison);
      enemy.addStatus("veneno", -1);
      log.push(`${enemy.name} sofre ${poison} de Veneno.`);
      if (enemy.alive) enemy.checkPhase2(log);
      if (!enemy.alive) {
        log.push(`${enemy.name} sucumbiu ao veneno!`);
        onEnemyKilled(player, enemy, log);
      }
    }
  }
  const spirits = player.getStatus("espiritos");
  if (spirits > 0) {
    const alive = enemies.filter((enemy) => enemy.alive);
    if (alive.length) {
      for (let index = 0; index < spirits; index += 1) {
        const target = alive[index % alive.length];
        playerHit(player, target, 2, rng, log, `Espírito ${index + 1}`);
      }
    }
  }
  const regeneration = player.getStatus("regeneracao");
  if (regeneration > 0) {
    const healed = player.heal(regeneration);
    if (healed) log.push(`Regeneração curou ${healed} de HP.`);
  }
}

export function tickStatusesStartPlayer(player, log) {
  const poison = player.getStatus("veneno");
  if (poison > 0) {
    const lost = player.loseHp(poison);
    player.addStatus("veneno", -1);
    log.push(`Você sofre ${lost} de Veneno.`);
  }
  for (const status of ["vulneravel", "fraqueza"]) {
    if (player.getStatus(status) > 0) player.addStatus(status, -1);
  }
}

export function tickStatusesEndEnemy(enemy, log) {
  if (!enemy.alive) return;
  if (enemy.block() > 0) {
    enemy.setStatus("escudo", 0);
    log.push(`Escudo de ${enemy.name} se desfez.`);
  }
  for (const status of ["vulneravel", "fraqueza"]) {
    if (enemy.getStatus(status) > 0) enemy.addStatus(status, -1);
  }
}
