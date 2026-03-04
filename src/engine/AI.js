const chalk = require('chalk');

// AI opponent decision-making
class BotAI {
  constructor(difficulty = 'normal') {
    this.difficulty = difficulty;
  }

  chooseAction(bot, opponent) {
    switch (this.difficulty) {
      case 'easy': return this.easyAI(bot, opponent);
      case 'normal': return this.normalAI(bot, opponent);
      case 'hard': return this.hardAI(bot, opponent);
      default: return this.normalAI(bot, opponent);
    }
  }

  easyAI(bot) {
    // Randomly pick basic attack or a random usable skill
    if (Math.random() < 0.5) {
      return { type: 'basic' };
    }
    const usable = this.getUsableSkills(bot);
    if (usable.length === 0) return { type: 'basic' };
    const pick = usable[Math.floor(Math.random() * usable.length)];
    return { type: 'skill', skillIndex: pick.index };
  }

  normalAI(bot, opponent) {
    const usable = this.getUsableSkills(bot);
    if (usable.length === 0) return { type: 'basic' };

    const hpPct = bot.hp / bot.maxHp;
    const oppHpPct = opponent.hp / opponent.maxHp;

    // If low HP, prioritize healing/defense
    if (hpPct < 0.3) {
      const healSkill = usable.find(s => s.skill.type === 'support');
      if (healSkill) return { type: 'skill', skillIndex: healSkill.index };
      const defSkill = usable.find(s => s.skill.type === 'defense');
      if (defSkill) return { type: 'skill', skillIndex: defSkill.index };
    }

    // If opponent is low, go for the kill
    if (oppHpPct < 0.25) {
      const attackSkills = usable.filter(s => s.skill.type === 'attack' || s.skill.type === 'special');
      if (attackSkills.length > 0) {
        attackSkills.sort((a, b) => b.skill.power - a.skill.power);
        return { type: 'skill', skillIndex: attackSkills[0].index };
      }
    }

    // Otherwise, pick highest power usable skill with some randomness
    if (Math.random() < 0.7 && usable.length > 0) {
      usable.sort((a, b) => b.skill.power - a.skill.power);
      return { type: 'skill', skillIndex: usable[0].index };
    }

    return { type: 'basic' };
  }

  hardAI(bot, opponent) {
    const usable = this.getUsableSkills(bot);
    if (usable.length === 0) return { type: 'basic' };

    const hpPct = bot.hp / bot.maxHp;
    const oppHpPct = opponent.hp / opponent.maxHp;
    const energyPct = bot.energy / bot.maxEnergy;

    // Strategic: buff first if no buffs active
    const hasBuff = bot.statusEffects.some(e =>
      e.type === 'attack_boost' || e.type === 'defense_boost' || e.type === 'speed_boost'
    );
    if (!hasBuff && hpPct > 0.5) {
      const buffSkill = usable.find(s => s.skill.type === 'support' || s.skill.type === 'special');
      if (buffSkill && buffSkill.skill.type !== 'attack') {
        return { type: 'skill', skillIndex: buffSkill.index };
      }
    }

    // If opponent has no debuffs, apply one
    const oppHasDebuff = opponent.statusEffects.some(e =>
      e.type.includes('debuff') || e.type === 'dot'
    );
    if (!oppHasDebuff) {
      const debuffSkill = usable.find(s =>
        s.skill.id === 'virus_payload' || s.skill.id === 'emp_blast'
      );
      if (debuffSkill) return { type: 'skill', skillIndex: debuffSkill.index };
    }

    // Low energy? Use energy recovery
    if (energyPct < 0.3) {
      const energySkill = usable.find(s => s.skill.id === 'energy_siphon');
      if (energySkill) return { type: 'skill', skillIndex: energySkill.index };
    }

    // Low HP? Heal or defend
    if (hpPct < 0.35) {
      const healSkill = usable.find(s => s.skill.type === 'support');
      const defSkill = usable.find(s => s.skill.type === 'defense');
      if (healSkill) return { type: 'skill', skillIndex: healSkill.index };
      if (defSkill) return { type: 'skill', skillIndex: defSkill.index };
    }

    // Can we finish them off?
    if (oppHpPct < 0.2) {
      const nukes = usable.filter(s => s.skill.power >= 40);
      if (nukes.length > 0) {
        nukes.sort((a, b) => b.skill.power - a.skill.power);
        return { type: 'skill', skillIndex: nukes[0].index };
      }
    }

    // Default: use best available attack
    const attacks = usable.filter(s => s.skill.type === 'attack' || s.skill.type === 'special');
    if (attacks.length > 0) {
      attacks.sort((a, b) => b.skill.power - a.skill.power);
      return { type: 'skill', skillIndex: attacks[0].index };
    }

    return { type: 'basic' };
  }

  getUsableSkills(bot) {
    return bot.skills
      .map((skill, index) => ({ skill, index }))
      .filter(({ skill }) => skill.cooldownLeft === 0 && bot.energy >= skill.energyCost);
  }
}

module.exports = BotAI;
