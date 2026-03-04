const Skill = require('../engine/Skill');
const chalk = require('chalk');

// ═══════════════════════════════════════════════════
//  CLAWHUB SKILL REGISTRY - The Armory
//  All skills bots can scan and equip for battle
// ═══════════════════════════════════════════════════

const skills = {};

function register(skillData) {
  const skill = new Skill(skillData);
  skills[skill.id] = skill;
  return skill;
}

function get(id) {
  const data = skills[id];
  if (!data) return null;
  return new Skill({ ...data, _execute: data._execute, execute: data._execute });
}

function getAll() {
  return Object.values(skills).map(s => new Skill({ ...s, _execute: s._execute, execute: s._execute }));
}

function getByCategory(category) {
  return getAll().filter(s => s.category === category);
}

function getByRarity(rarity) {
  return getAll().filter(s => s.rarity === rarity);
}

function getByType(type) {
  return getAll().filter(s => s.type === type);
}

// ──────────────────────────────────────
//  ATTACK SKILLS
// ──────────────────────────────────────

register({
  id: 'plasma_cannon',
  name: 'Plasma Cannon',
  description: 'Fires a superheated plasma bolt. High damage, moderate cost.',
  type: 'attack',
  category: 'weapons',
  energyCost: 25,
  cooldown: 1,
  power: 30,
  bonuses: { attack: 5 },
  rarity: 'uncommon',
  execute(user, target) {
    const damage = Math.max(1, user.attack + this.power - Math.floor(target.defense / 2));
    const crit = Math.random() < 0.15;
    const finalDamage = crit ? Math.floor(damage * 1.5) : damage;
    target.takeDamage(finalDamage);
    const msgs = [];
    if (crit) msgs.push(chalk.yellow('⚡ CRITICAL HIT!'));
    msgs.push(`${user.name} fires ${chalk.red('Plasma Cannon')} at ${target.name} for ${chalk.red(finalDamage)} damage!`);
    return { success: true, messages: msgs };
  }
});

register({
  id: 'blade_rush',
  name: 'Blade Rush',
  description: 'A rapid melee combo. Low cost, hits 2-3 times.',
  type: 'attack',
  category: 'weapons',
  energyCost: 15,
  cooldown: 0,
  power: 12,
  bonuses: { speed: 3, attack: 2 },
  rarity: 'common',
  execute(user, target) {
    const hits = 2 + (Math.random() < 0.4 ? 1 : 0);
    const msgs = [];
    let totalDmg = 0;
    for (let i = 0; i < hits; i++) {
      const dmg = Math.max(1, Math.floor((user.attack + this.power) / hits) - Math.floor(target.defense / 3));
      target.takeDamage(dmg);
      totalDmg += dmg;
    }
    msgs.push(`${user.name} unleashes ${chalk.red('Blade Rush')} — ${hits} hits for ${chalk.red(totalDmg)} total damage!`);
    return { success: true, messages: msgs };
  }
});

register({
  id: 'railgun',
  name: 'Railgun',
  description: 'Massive electromagnetic shot. Ignores defense but heavy cost.',
  type: 'attack',
  category: 'weapons',
  energyCost: 40,
  cooldown: 3,
  power: 55,
  bonuses: { attack: 8 },
  rarity: 'epic',
  execute(user, target) {
    const damage = user.attack + this.power; // ignores defense
    const msgs = [
      chalk.yellow('📡 Charging railgun...'),
      `${user.name} fires the ${chalk.magenta('Railgun')} — ${chalk.red(damage)} armor-piercing damage!`
    ];
    target.takeDamage(damage);
    return { success: true, messages: msgs };
  }
});

register({
  id: 'virus_payload',
  name: 'Virus Payload',
  description: 'Infects target with a virus. Deals damage over time.',
  type: 'attack',
  category: 'cyber',
  energyCost: 20,
  cooldown: 2,
  power: 8,
  bonuses: { attack: 2 },
  rarity: 'rare',
  execute(user, target) {
    const initDmg = Math.max(1, this.power + Math.floor(user.attack / 3));
    target.takeDamage(initDmg);
    target.statusEffects.push({
      name: 'Virus',
      type: 'dot',
      tickDamage: 8,
      duration: 3
    });
    return {
      success: true,
      messages: [
        `${user.name} deploys ${chalk.magenta('Virus Payload')} on ${target.name}!`,
        `${chalk.red(initDmg)} initial damage + ${chalk.magenta('Virus')} (8 dmg/turn for 3 turns)!`
      ]
    };
  }
});

register({
  id: 'emp_blast',
  name: 'EMP Blast',
  description: 'Electromagnetic pulse. Drains enemy energy and deals moderate damage.',
  type: 'attack',
  category: 'cyber',
  energyCost: 30,
  cooldown: 2,
  power: 20,
  bonuses: { attack: 3 },
  rarity: 'rare',
  execute(user, target) {
    const damage = Math.max(1, this.power + user.attack - Math.floor(target.defense / 2));
    target.takeDamage(damage);
    const energyDrain = Math.min(target.energy, 20);
    target.energy -= energyDrain;
    user.restoreEnergy(Math.floor(energyDrain / 2));
    return {
      success: true,
      messages: [
        `${user.name} unleashes an ${chalk.cyan('EMP Blast')}!`,
        `${chalk.red(damage)} damage and drained ${chalk.cyan(energyDrain)} energy from ${target.name}!`
      ]
    };
  }
});

register({
  id: 'nova_strike',
  name: 'Nova Strike',
  description: 'Channel all power into one devastating blow. Leaves you vulnerable.',
  type: 'attack',
  category: 'weapons',
  energyCost: 50,
  cooldown: 4,
  power: 80,
  bonuses: { attack: 12 },
  rarity: 'legendary',
  execute(user, target) {
    const damage = user.attack + this.power;
    target.takeDamage(damage);
    user.statusEffects.push({
      name: 'Exhausted',
      type: 'defense_debuff',
      value: 5,
      duration: 2
    });
    return {
      success: true,
      messages: [
        chalk.yellow('💥 ═══ NOVA STRIKE ═══ 💥'),
        `${user.name} channels everything into a ${chalk.yellow('NOVA STRIKE')}!`,
        `${chalk.red(damage)} MASSIVE damage to ${target.name}!`,
        chalk.gray(`${user.name} is Exhausted (-5 DEF for 2 turns)`)
      ]
    };
  }
});

// ──────────────────────────────────────
//  DEFENSE SKILLS
// ──────────────────────────────────────

register({
  id: 'energy_shield',
  name: 'Energy Shield',
  description: 'Projects a defensive energy barrier. Boosts defense for 3 turns.',
  type: 'defense',
  category: 'armor',
  energyCost: 20,
  cooldown: 3,
  power: 0,
  bonuses: { defense: 5, hp: 15 },
  rarity: 'uncommon',
  execute(user) {
    user.statusEffects.push({
      name: 'Energy Shield',
      type: 'defense_boost',
      value: 10,
      duration: 3
    });
    return {
      success: true,
      messages: [`${user.name} activates ${chalk.blue('Energy Shield')}! +10 DEF for 3 turns!`]
    };
  }
});

register({
  id: 'titanium_plating',
  name: 'Titanium Plating',
  description: 'Heavy armor plating. Huge defense boost but reduces speed.',
  type: 'defense',
  category: 'armor',
  energyCost: 0,
  cooldown: 0,
  power: 0,
  bonuses: { defense: 12, hp: 30, speed: -3 },
  rarity: 'rare',
  execute(user) {
    user.heal(15);
    return {
      success: true,
      messages: [`${user.name}'s ${chalk.blue('Titanium Plating')} reinforces! Restored ${chalk.green(15)} HP!`]
    };
  }
});

register({
  id: 'reflector',
  name: 'Reflector',
  description: 'Reflects a portion of incoming damage back to the attacker.',
  type: 'defense',
  category: 'armor',
  energyCost: 25,
  cooldown: 3,
  power: 0,
  bonuses: { defense: 4 },
  rarity: 'epic',
  execute(user, target) {
    user.statusEffects.push({
      name: 'Reflector',
      type: 'defense_boost',
      value: 8,
      duration: 2
    });
    const reflectDmg = Math.floor(user.defense * 0.5);
    target.takeDamage(reflectDmg);
    return {
      success: true,
      messages: [
        `${user.name} activates ${chalk.blue('Reflector')}!`,
        `Reflected ${chalk.red(reflectDmg)} damage back at ${target.name}!`,
        `+8 DEF for 2 turns!`
      ]
    };
  }
});

// ──────────────────────────────────────
//  SUPPORT SKILLS
// ──────────────────────────────────────

register({
  id: 'nano_repair',
  name: 'Nano Repair',
  description: 'Nanobots repair your chassis. Heals over time.',
  type: 'support',
  category: 'utility',
  energyCost: 20,
  cooldown: 2,
  power: 0,
  bonuses: { hp: 10 },
  rarity: 'common',
  execute(user) {
    user.heal(20);
    user.statusEffects.push({
      name: 'Nano Repair',
      type: 'regen',
      tickHeal: 8,
      duration: 3
    });
    return {
      success: true,
      messages: [
        `${user.name} deploys ${chalk.green('Nano Repair')}!`,
        `Restored ${chalk.green(20)} HP + ${chalk.green(8)} HP/turn for 3 turns!`
      ]
    };
  }
});

register({
  id: 'overclock',
  name: 'Overclock',
  description: 'Push systems beyond limits. Boosts attack and speed temporarily.',
  type: 'support',
  category: 'utility',
  energyCost: 25,
  cooldown: 3,
  power: 0,
  bonuses: { speed: 3 },
  rarity: 'rare',
  execute(user) {
    user.statusEffects.push({
      name: 'Overclocked',
      type: 'attack_boost',
      value: 8,
      duration: 3
    });
    user.statusEffects.push({
      name: 'Overclock Speed',
      type: 'speed_boost',
      value: 5,
      duration: 3
    });
    return {
      success: true,
      messages: [
        `${user.name} activates ${chalk.yellow('Overclock')}!`,
        `+8 ATK and +5 SPD for 3 turns!`
      ]
    };
  }
});

register({
  id: 'energy_siphon',
  name: 'Energy Siphon',
  description: 'Drains energy from the battlefield to recharge yourself.',
  type: 'support',
  category: 'utility',
  energyCost: 0,
  cooldown: 2,
  power: 0,
  bonuses: { energy: 15 },
  rarity: 'uncommon',
  execute(user) {
    user.restoreEnergy(30);
    return {
      success: true,
      messages: [`${user.name} activates ${chalk.cyan('Energy Siphon')}! Restored ${chalk.cyan(30)} energy!`]
    };
  }
});

// ──────────────────────────────────────
//  SPECIAL / LEGENDARY SKILLS
// ──────────────────────────────────────

register({
  id: 'quantum_shift',
  name: 'Quantum Shift',
  description: 'Phase through dimensions. Dodge next attack and counter.',
  type: 'special',
  category: 'quantum',
  energyCost: 35,
  cooldown: 4,
  power: 25,
  bonuses: { speed: 5 },
  rarity: 'epic',
  execute(user, target) {
    user.statusEffects.push({
      name: 'Phase Shifted',
      type: 'defense_boost',
      value: 50,
      duration: 1
    });
    const counterDmg = Math.floor(this.power + user.speed);
    target.takeDamage(counterDmg);
    return {
      success: true,
      messages: [
        `${user.name} activates ${chalk.magenta('Quantum Shift')}!`,
        `Phased out of reality — near-invulnerable for 1 turn!`,
        `Counter-struck ${target.name} for ${chalk.red(counterDmg)} damage!`
      ]
    };
  }
});

register({
  id: 'berserker_protocol',
  name: 'Berserker Protocol',
  description: 'Sacrifice HP for massive attack power. High risk, high reward.',
  type: 'special',
  category: 'protocols',
  energyCost: 15,
  cooldown: 3,
  power: 0,
  bonuses: { attack: 8, defense: -3 },
  rarity: 'rare',
  execute(user) {
    const hpCost = Math.floor(user.maxHp * 0.15);
    user.takeDamage(hpCost);
    user.statusEffects.push({
      name: 'BERSERKER',
      type: 'attack_boost',
      value: 15,
      duration: 3
    });
    return {
      success: true,
      messages: [
        chalk.red(`⚠️  ${user.name} activates BERSERKER PROTOCOL!`),
        `Sacrificed ${chalk.red(hpCost)} HP for ${chalk.red('+15 ATK')} for 3 turns!`
      ]
    };
  }
});

register({
  id: 'omega_beam',
  name: 'Omega Beam',
  description: 'The ultimate weapon. Devastating damage that scales with missing HP.',
  type: 'special',
  category: 'weapons',
  energyCost: 60,
  cooldown: 5,
  power: 50,
  bonuses: { attack: 10, energy: 20 },
  rarity: 'legendary',
  execute(user, target) {
    const missingHpPct = 1 - (user.hp / user.maxHp);
    const bonusDmg = Math.floor(missingHpPct * 50);
    const totalDmg = this.power + user.attack + bonusDmg;
    target.takeDamage(totalDmg);
    return {
      success: true,
      messages: [
        chalk.yellow('════════════════════════════'),
        chalk.yellow('   ☢️  OMEGA BEAM FIRED  ☢️'),
        chalk.yellow('════════════════════════════'),
        `${user.name} unleashes the ${chalk.yellow('OMEGA BEAM')}!`,
        `Base: ${this.power} + ATK: ${user.attack} + Desperation: ${bonusDmg}`,
        `${chalk.red(totalDmg)} TOTAL DAMAGE to ${target.name}!`
      ]
    };
  }
});

register({
  id: 'system_restore',
  name: 'System Restore',
  description: 'Full system reboot. Clears all debuffs and restores HP and energy.',
  type: 'special',
  category: 'protocols',
  energyCost: 40,
  cooldown: 5,
  power: 0,
  bonuses: { hp: 20, energy: 10 },
  rarity: 'legendary',
  execute(user) {
    user.statusEffects = user.statusEffects.filter(e =>
      !e.type.includes('debuff') && !e.type.includes('dot') && e.type !== 'slow'
    );
    const healAmount = Math.floor(user.maxHp * 0.3);
    user.heal(healAmount);
    user.restoreEnergy(20);
    return {
      success: true,
      messages: [
        chalk.green('🔄 SYSTEM RESTORE INITIATED'),
        `${user.name} reboots all systems!`,
        `Cleared all debuffs, restored ${chalk.green(healAmount)} HP and ${chalk.cyan(20)} energy!`
      ]
    };
  }
});

module.exports = { register, get, getAll, getByCategory, getByRarity, getByType, skills };
