const chalk = require('chalk');

const TITLE = chalk.red(`
 ██████╗  █████╗ ████████╗████████╗██╗     ███████╗██████╗  ██████╗ ████████╗
 ██╔══██╗██╔══██╗╚══██╔══╝╚══██╔══╝██║     ██╔════╝██╔══██╗██╔═══██╗╚══██╔══╝
 ██████╔╝███████║   ██║      ██║   ██║     █████╗  ██████╔╝██║   ██║   ██║
 ██╔══██╗██╔══██║   ██║      ██║   ██║     ██╔══╝  ██╔══██╗██║   ██║   ██║
 ██████╔╝██║  ██║   ██║      ██║   ███████╗███████╗██████╔╝╚██████╔╝   ██║
 ╚═════╝ ╚═╝  ╚═╝   ╚═╝      ╚═╝   ╚══════╝╚══════╝╚═════╝  ╚═════╝    ╚═╝
`) + chalk.yellow(`
                    ⚔️  BOT BATTLE ARENA  ⚔️
        Build Skills. Arm Your Bot. Go To War.
`);

const CLAWHUB_HEADER = chalk.cyan(`
  ╔═══════════════════════════════════════╗
  ║     🔍  CLAWHUB SKILL SCANNER  🔍    ║
  ║   Scanning registry for skills...     ║
  ╚═══════════════════════════════════════╝
`);

const ARMORY_HEADER = chalk.blue(`
  ╔═══════════════════════════════════════╗
  ║        🛡️  THE ARMORY  ⚔️             ║
  ║   Browse and equip skills            ║
  ╚═══════════════════════════════════════╝
`);

const BATTLE_INTRO = chalk.red(`
  ╔═══════════════════════════════════════╗
  ║        ⚔️  ENTERING ARENA  ⚔️         ║
  ║      Prepare for combat...           ║
  ╚═══════════════════════════════════════╝
`);

const BOT_ART = {
  default: `
    ╔═══╗
    ║ @ ║
   ╔╩═══╩╗
   ║ BOT ║
   ╠═════╣
   ║║   ║║
   ╚╝   ╚╝
  `,
  damaged: `
    ╔═══╗
    ║ x ║
   ╔╩═~═╩╗
   ║ BOT ║
   ╠══/══╣
   ║║   ║║
   ╚╝   ╚╝
  `,
  victory: `
    ╔═══╗
    ║ ★ ║
   ╔╩═══╩╗
   ║ WIN ║
   ╠═════╣
   ║/   \\║
   ╚╝   ╚╝
  `,
  defeated: `

    ╔═══╗
    ║ X ║
   ╔╩═══╩╗
   ║ RIP ║
   ╚═════╝
   /     \\
  `
};

const VERSUS = chalk.red(`
     ██╗   ██╗███████╗
     ██║   ██║██╔════╝
     ██║   ██║███████╗
     ╚██╗ ██╔╝╚════██║
      ╚████╔╝ ███████║
       ╚═══╝  ╚══════╝
`);

function hpBar(current, max, width = 30) {
  const pct = current / max;
  const filled = Math.round(pct * width);
  const color = pct > 0.5 ? chalk.green : pct > 0.25 ? chalk.yellow : chalk.red;
  return color('█'.repeat(filled)) + chalk.gray('░'.repeat(width - filled));
}

function battleScene(bot1, bot2) {
  const b1HpPct = bot1.hp / bot1.maxHp;
  const b2HpPct = bot2.hp / bot2.maxHp;
  const b1Art = b1HpPct > 0.3 ? 'default' : 'damaged';
  const b2Art = b2HpPct > 0.3 ? 'default' : 'damaged';

  return [
    chalk.gray('━'.repeat(50)),
    '',
    `  ${chalk.bold.cyan(bot1.name)}                    ${chalk.bold.red(bot2.name)}`,
    `  HP [${hpBar(bot1.hp, bot1.maxHp, 15)}] ${bot1.hp}    HP [${hpBar(bot2.hp, bot2.maxHp, 15)}] ${bot2.hp}`,
    `  EN [${chalk.cyan('█'.repeat(Math.round(bot1.energy / bot1.maxEnergy * 15)))}${chalk.gray('░'.repeat(15 - Math.round(bot1.energy / bot1.maxEnergy * 15)))}] ${bot1.energy}    EN [${chalk.cyan('█'.repeat(Math.round(bot2.energy / bot2.maxEnergy * 15)))}${chalk.gray('░'.repeat(15 - Math.round(bot2.energy / bot2.maxEnergy * 15)))}] ${bot2.energy}`,
    '',
    chalk.gray('━'.repeat(50)),
  ].join('\n');
}

module.exports = {
  TITLE,
  CLAWHUB_HEADER,
  ARMORY_HEADER,
  BATTLE_INTRO,
  BOT_ART,
  VERSUS,
  hpBar,
  battleScene
};
