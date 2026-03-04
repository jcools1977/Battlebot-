const chalk = require('chalk');

class Battle {
  constructor(bot1, bot2) {
    this.bot1 = bot1;
    this.bot2 = bot2;
    this.turn = 0;
    this.log = [];
    this.winner = null;
    this.maxTurns = 50;
  }

  logMessage(msg) {
    this.log.push(msg);
  }

  logMessages(msgs) {
    for (const m of msgs) this.log.push(m);
  }

  getFlushLog() {
    const msgs = [...this.log];
    this.log = [];
    return msgs;
  }

  determineTurnOrder() {
    if (this.bot1.speed !== this.bot2.speed) {
      return this.bot1.speed >= this.bot2.speed
        ? [this.bot1, this.bot2]
        : [this.bot2, this.bot1];
    }
    return Math.random() < 0.5
      ? [this.bot1, this.bot2]
      : [this.bot2, this.bot1];
  }

  startTurn() {
    this.turn++;
    this.logMessage('');
    this.logMessage(chalk.bold.white(`═══════════ TURN ${this.turn} ═══════════`));

    // Energy regen each turn
    this.bot1.restoreEnergy(5);
    this.bot2.restoreEnergy(5);

    // Tick status effects
    const effects1 = this.bot1.tickEffects();
    const effects2 = this.bot2.tickEffects();
    this.logMessages(effects1);
    this.logMessages(effects2);

    // Tick cooldowns
    this.bot1.tickCooldowns();
    this.bot2.tickCooldowns();

    // Check for deaths from DOT
    if (!this.bot1.isAlive) {
      this.winner = this.bot2;
      this.logMessage(`${chalk.red(this.bot1.name)} was destroyed by status effects!`);
      return false;
    }
    if (!this.bot2.isAlive) {
      this.winner = this.bot1;
      this.logMessage(`${chalk.red(this.bot2.name)} was destroyed by status effects!`);
      return false;
    }

    if (this.turn > this.maxTurns) {
      // Whoever has more HP wins
      if (this.bot1.hp >= this.bot2.hp) {
        this.winner = this.bot1;
      } else {
        this.winner = this.bot2;
      }
      this.logMessage(chalk.yellow('Time limit reached! Winner determined by remaining HP.'));
      return false;
    }

    return true;
  }

  executeAction(attacker, defender, action) {
    if (!attacker.isAlive) return;

    if (action.type === 'skill') {
      const result = attacker.useSkill(action.skillIndex, defender);
      this.logMessages(result.messages);
      if (!result.success) {
        // Fall back to basic attack
        this.logMessage(chalk.gray('Falling back to basic attack...'));
        const basicResult = attacker.basicAttack(defender);
        this.logMessages(basicResult.messages);
      }
    } else {
      const result = attacker.basicAttack(defender);
      this.logMessages(result.messages);
    }

    if (!defender.isAlive) {
      this.winner = attacker;
      this.logMessage('');
      this.logMessage(chalk.red.bold(`💀 ${defender.name} has been DESTROYED!`));
    }
  }

  getBattleHeader() {
    return [
      '',
      chalk.red('╔══════════════════════════════════════════════╗'),
      chalk.red('║') + chalk.bold.white('          ⚔️  BOT BATTLE ARENA  ⚔️           ') + chalk.red('║'),
      chalk.red('╚══════════════════════════════════════════════╝'),
      '',
      `  ${chalk.bold(this.bot1.name)} (${this.bot1.owner})  ${chalk.red('VS')}  ${chalk.bold(this.bot2.name)} (${this.bot2.owner})`,
      ''
    ].join('\n');
  }

  getVictoryScreen() {
    if (!this.winner) return '';
    const loser = this.winner === this.bot1 ? this.bot2 : this.bot1;
    return [
      '',
      chalk.yellow('╔══════════════════════════════════════════════╗'),
      chalk.yellow('║') + chalk.bold.white('            🏆  VICTORY  🏆                  ') + chalk.yellow('║'),
      chalk.yellow('╚══════════════════════════════════════════════╝'),
      '',
      `  ${chalk.bold.green(this.winner.name)} defeats ${chalk.bold.red(loser.name)}!`,
      `  Surviving HP: ${chalk.green(this.winner.hp)}/${this.winner.maxHp}`,
      `  Turns: ${this.turn}`,
      ''
    ].join('\n');
  }
}

module.exports = Battle;
