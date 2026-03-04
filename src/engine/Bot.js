const chalk = require('chalk');

class Bot {
  constructor(name, owner) {
    this.name = name;
    this.owner = owner;
    this.maxHp = 100;
    this.hp = 100;
    this.maxEnergy = 100;
    this.energy = 100;
    this.skills = [];
    this.maxSkills = 4;
    this.statusEffects = [];
    this.mission = null;
    this.level = 1;
    this.xp = 0;
    this.wins = 0;
    this.losses = 0;
    this.baseAttack = 10;
    this.baseDefense = 5;
    this.baseSpeed = 5;
  }

  get attack() {
    let atk = this.baseAttack;
    for (const skill of this.skills) {
      atk += skill.bonuses.attack || 0;
    }
    for (const effect of this.statusEffects) {
      if (effect.type === 'attack_boost') atk += effect.value;
      if (effect.type === 'attack_debuff') atk -= effect.value;
    }
    return Math.max(1, atk);
  }

  get defense() {
    let def = this.baseDefense;
    for (const skill of this.skills) {
      def += skill.bonuses.defense || 0;
    }
    for (const effect of this.statusEffects) {
      if (effect.type === 'defense_boost') def += effect.value;
      if (effect.type === 'defense_debuff') def -= effect.value;
    }
    return Math.max(0, def);
  }

  get speed() {
    let spd = this.baseSpeed;
    for (const skill of this.skills) {
      spd += skill.bonuses.speed || 0;
    }
    for (const effect of this.statusEffects) {
      if (effect.type === 'speed_boost') spd += effect.value;
      if (effect.type === 'slow') spd -= effect.value;
    }
    return Math.max(1, spd);
  }

  equipSkill(skill) {
    if (this.skills.length >= this.maxSkills) {
      return { success: false, message: `${this.name} already has ${this.maxSkills} skills equipped! Unequip one first.` };
    }
    if (this.skills.find(s => s.id === skill.id)) {
      return { success: false, message: `${this.name} already has ${skill.name} equipped!` };
    }
    this.skills.push(skill);
    this.maxHp += skill.bonuses.hp || 0;
    this.hp += skill.bonuses.hp || 0;
    this.maxEnergy += skill.bonuses.energy || 0;
    this.energy += skill.bonuses.energy || 0;
    return { success: true, message: `${this.name} equipped ${skill.name}!` };
  }

  unequipSkill(skillId) {
    const idx = this.skills.findIndex(s => s.id === skillId);
    if (idx === -1) return { success: false, message: 'Skill not found!' };
    const skill = this.skills.splice(idx, 1)[0];
    this.maxHp -= skill.bonuses.hp || 0;
    this.hp = Math.min(this.hp, this.maxHp);
    this.maxEnergy -= skill.bonuses.energy || 0;
    this.energy = Math.min(this.energy, this.maxEnergy);
    return { success: true, message: `${this.name} unequipped ${skill.name}.` };
  }

  useSkill(skillIndex, target) {
    if (skillIndex < 0 || skillIndex >= this.skills.length) {
      return { success: false, messages: ['Invalid skill!'] };
    }
    const skill = this.skills[skillIndex];
    if (this.energy < skill.energyCost) {
      return { success: false, messages: [`Not enough energy! Need ${skill.energyCost}, have ${this.energy}.`] };
    }
    if (skill.cooldownLeft > 0) {
      return { success: false, messages: [`${skill.name} is on cooldown for ${skill.cooldownLeft} more turn(s)!`] };
    }

    this.energy -= skill.energyCost;
    skill.cooldownLeft = skill.cooldown;

    return skill.execute(this, target);
  }

  basicAttack(target) {
    const damage = Math.max(1, this.attack - Math.floor(target.defense / 2));
    const variance = Math.floor(Math.random() * 5) - 2;
    const finalDamage = Math.max(1, damage + variance);
    target.takeDamage(finalDamage);
    return {
      success: true,
      messages: [`${this.name} strikes ${target.name} for ${chalk.red(finalDamage)} damage!`]
    };
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  restoreEnergy(amount) {
    this.energy = Math.min(this.maxEnergy, this.energy + amount);
  }

  tickEffects() {
    const messages = [];
    const remaining = [];
    for (const effect of this.statusEffects) {
      if (effect.tickDamage) {
        this.takeDamage(effect.tickDamage);
        messages.push(`${this.name} takes ${chalk.magenta(effect.tickDamage)} ${effect.name} damage!`);
      }
      if (effect.tickHeal) {
        this.heal(effect.tickHeal);
        messages.push(`${this.name} regenerates ${chalk.green(effect.tickHeal)} HP!`);
      }
      effect.duration--;
      if (effect.duration > 0) {
        remaining.push(effect);
      } else {
        messages.push(`${chalk.gray(effect.name)} wore off on ${this.name}.`);
      }
    }
    this.statusEffects = remaining;
    return messages;
  }

  tickCooldowns() {
    for (const skill of this.skills) {
      if (skill.cooldownLeft > 0) skill.cooldownLeft--;
    }
  }

  resetForBattle() {
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.statusEffects = [];
    for (const skill of this.skills) {
      skill.cooldownLeft = 0;
    }
  }

  get isAlive() {
    return this.hp > 0;
  }

  addXp(amount) {
    this.xp += amount;
    const needed = this.level * 100;
    if (this.xp >= needed) {
      this.xp -= needed;
      this.level++;
      this.baseAttack += 2;
      this.baseDefense += 1;
      this.baseSpeed += 1;
      this.maxHp += 10;
      this.hp = this.maxHp;
      return true;
    }
    return false;
  }

  getStatusBar() {
    const hpPct = this.hp / this.maxHp;
    const hpBarLen = 20;
    const hpFilled = Math.round(hpPct * hpBarLen);
    const hpColor = hpPct > 0.5 ? chalk.green : hpPct > 0.25 ? chalk.yellow : chalk.red;
    const hpBar = hpColor('█'.repeat(hpFilled)) + chalk.gray('░'.repeat(hpBarLen - hpFilled));

    const enPct = this.energy / this.maxEnergy;
    const enBarLen = 20;
    const enFilled = Math.round(enPct * enBarLen);
    const enBar = chalk.cyan('█'.repeat(enFilled)) + chalk.gray('░'.repeat(enBarLen - enFilled));

    return [
      `${chalk.bold(this.name)} ${chalk.gray(`[Lv.${this.level}]`)}`,
      `HP  [${hpBar}] ${this.hp}/${this.maxHp}`,
      `EN  [${enBar}] ${this.energy}/${this.maxEnergy}`,
      `ATK: ${chalk.red(this.attack)}  DEF: ${chalk.blue(this.defense)}  SPD: ${chalk.yellow(this.speed)}`,
      this.statusEffects.length > 0
        ? `Effects: ${this.statusEffects.map(e => chalk.magenta(e.name + `(${e.duration})`)).join(', ')}`
        : ''
    ].filter(Boolean).join('\n');
  }

  toJSON() {
    return {
      name: this.name,
      owner: this.owner,
      level: this.level,
      xp: this.xp,
      wins: this.wins,
      losses: this.losses,
      baseAttack: this.baseAttack,
      baseDefense: this.baseDefense,
      baseSpeed: this.baseSpeed,
      maxHp: this.maxHp,
      maxEnergy: this.maxEnergy,
      skills: this.skills.map(s => s.id),
      mission: this.mission
    };
  }
}

module.exports = Bot;
