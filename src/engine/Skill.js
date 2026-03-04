const chalk = require('chalk');

class Skill {
  constructor({
    id,
    name,
    description,
    type,       // 'attack', 'defense', 'support', 'special'
    category,   // skill category for ClawHub scanning
    energyCost,
    cooldown,
    power,
    bonuses,    // { hp, energy, attack, defense, speed }
    rarity,     // 'common', 'uncommon', 'rare', 'epic', 'legendary'
    execute     // function(user, target) => { success, messages }
  }) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.type = type;
    this.category = category || type;
    this.energyCost = energyCost || 0;
    this.cooldown = cooldown || 0;
    this.cooldownLeft = 0;
    this.power = power || 0;
    this.bonuses = bonuses || {};
    this.rarity = rarity || 'common';
    this._execute = execute;
  }

  execute(user, target) {
    return this._execute(user, target);
  }

  get rarityColor() {
    const colors = {
      common: chalk.white,
      uncommon: chalk.green,
      rare: chalk.blue,
      epic: chalk.magenta,
      legendary: chalk.yellow
    };
    return colors[this.rarity] || chalk.white;
  }

  get typeIcon() {
    const icons = {
      attack: '⚔️ ',
      defense: '🛡️ ',
      support: '💊',
      special: '⚡'
    };
    return icons[this.type] || '❓';
  }

  getDisplay() {
    const rarityTag = this.rarityColor(`[${this.rarity.toUpperCase()}]`);
    const stats = [];
    if (this.power) stats.push(`PWR:${this.power}`);
    if (this.energyCost) stats.push(`EN:${this.energyCost}`);
    if (this.cooldown) stats.push(`CD:${this.cooldown}`);
    const bonusStr = Object.entries(this.bonuses)
      .filter(([, v]) => v !== 0)
      .map(([k, v]) => `${k}:${v > 0 ? '+' : ''}${v}`)
      .join(' ');

    return [
      `${this.typeIcon} ${chalk.bold(this.name)} ${rarityTag}`,
      `   ${chalk.gray(this.description)}`,
      `   ${stats.join(' | ')}${bonusStr ? ' | ' + chalk.cyan(bonusStr) : ''}`
    ].join('\n');
  }

  getBattleDisplay() {
    const cost = this.energyCost > 0 ? chalk.cyan(`[${this.energyCost} EN]`) : chalk.green('[FREE]');
    const cd = this.cooldownLeft > 0 ? chalk.red(` (CD: ${this.cooldownLeft})`) : '';
    return `${this.name} ${cost}${cd}`;
  }
}

module.exports = Skill;
