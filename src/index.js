#!/usr/bin/env node

const inquirer = require('inquirer');
const chalk = require('chalk');
const Bot = require('./engine/Bot');
const Battle = require('./engine/Battle');
const BotAI = require('./engine/AI');
const registry = require('./skills/registry');
const scanner = require('./clawhub/scanner');
const ascii = require('./ui/ascii');

let playerBot = null;
const enemyBots = [
  { name: 'SCRAPHEAP', mission: 'tank', difficulty: 'easy', title: 'The Junkyard Guardian' },
  { name: 'VIPER-X', mission: 'assassin', difficulty: 'normal', title: 'Silent Striker' },
  { name: 'IRONWALL', mission: 'tank', difficulty: 'normal', title: 'The Immovable' },
  { name: 'HAVOC-7', mission: 'berserker', difficulty: 'normal', title: 'Chaos Engine' },
  { name: 'NEUROMANCER', mission: 'tactician', difficulty: 'hard', title: 'The Strategist' },
  { name: 'OMEGA PRIME', mission: 'assault', difficulty: 'hard', title: 'The Final Boss' }
];

async function main() {
  console.log(ascii.TITLE);
  await mainMenu();
}

async function mainMenu() {
  while (true) {
    const choices = [
      { name: '🤖 Create New Bot', value: 'create' },
      ...(playerBot ? [
        { name: `⚔️  Enter the Arena (Battle!)`, value: 'battle' },
        { name: '🔍 ClawHub Scan (Auto-Equip for Mission)', value: 'scan' },
        { name: '🛡️  The Armory (Browse & Equip Skills)', value: 'armory' },
        { name: '📊 View Bot Stats', value: 'stats' },
      ] : []),
      { name: '📖 How to Play', value: 'help' },
      { name: '🚪 Exit', value: 'exit' }
    ];

    const { action } = await inquirer.prompt([{
      type: 'list',
      name: 'action',
      message: playerBot
        ? `What will ${chalk.bold(playerBot.name)} do?`
        : 'Welcome, Commander! What would you like to do?',
      choices
    }]);

    switch (action) {
      case 'create': await createBot(); break;
      case 'battle': await chooseBattle(); break;
      case 'scan': await clawHubScan(); break;
      case 'armory': await armory(); break;
      case 'stats': showStats(); break;
      case 'help': showHelp(); break;
      case 'exit':
        console.log(chalk.yellow('\nUntil next time, Commander! ⚔️\n'));
        process.exit(0);
    }
  }
}

async function createBot() {
  console.log(chalk.cyan('\n═══ BOT CREATION ═══\n'));

  const { name } = await inquirer.prompt([{
    type: 'input',
    name: 'name',
    message: 'Name your battle bot:',
    validate: input => input.trim().length > 0 ? true : 'Your bot needs a name!'
  }]);

  const { owner } = await inquirer.prompt([{
    type: 'input',
    name: 'owner',
    message: 'Your commander name:',
    default: 'Commander'
  }]);

  playerBot = new Bot(name.trim().toUpperCase(), owner.trim());

  console.log(chalk.green(`\n✓ ${playerBot.name} has been assembled!`));
  console.log(chalk.gray('Your bot is unarmed. Visit the Armory or use ClawHub Scan to equip skills.\n'));

  // Offer immediate scan
  const { scanNow } = await inquirer.prompt([{
    type: 'confirm',
    name: 'scanNow',
    message: 'Would you like to scan ClawHub for skills now?',
    default: true
  }]);

  if (scanNow) await clawHubScan();
}

async function clawHubScan() {
  console.log(ascii.CLAWHUB_HEADER);

  const missions = Object.entries(scanner.MISSION_PROFILES).map(([id, profile]) => ({
    name: `${profile.name} - ${chalk.gray(profile.description)}`,
    value: id
  }));

  const { mission } = await inquirer.prompt([{
    type: 'list',
    name: 'mission',
    message: 'Select a mission profile for your bot:',
    choices: missions
  }]);

  // Show scan report
  console.log(scanner.getScanReport(mission));

  const { confirm } = await inquirer.prompt([{
    type: 'confirm',
    name: 'confirm',
    message: 'Auto-equip these skills?',
    default: true
  }]);

  if (confirm) {
    const result = scanner.autoEquipForMission(playerBot, mission);
    if (result.success) {
      console.log(chalk.green(`\n✓ ${result.message}`));
      console.log(chalk.gray(`Skills equipped: ${result.skills.map(s => s.name).join(', ')}\n`));
    } else {
      console.log(chalk.red(`\n✗ ${result.message}\n`));
    }
  }
}

async function armory() {
  console.log(ascii.ARMORY_HEADER);

  while (true) {
    const equipped = playerBot.skills.map(s => s.name).join(', ') || 'None';
    console.log(chalk.bold(`\nCurrently equipped (${playerBot.skills.length}/${playerBot.maxSkills}): ${chalk.cyan(equipped)}\n`));

    const { action } = await inquirer.prompt([{
      type: 'list',
      name: 'action',
      message: 'Armory Options:',
      choices: [
        { name: 'Browse all skills', value: 'browse' },
        { name: 'Equip a skill', value: 'equip' },
        { name: 'Unequip a skill', value: 'unequip' },
        { name: 'Back to main menu', value: 'back' }
      ]
    }]);

    if (action === 'back') break;

    if (action === 'browse') {
      const allSkills = registry.getAll();
      console.log(chalk.bold(`\n═══ ALL AVAILABLE SKILLS (${allSkills.length}) ═══\n`));
      for (const skill of allSkills) {
        console.log(skill.getDisplay());
        console.log('');
      }
    }

    if (action === 'equip') {
      if (playerBot.skills.length >= playerBot.maxSkills) {
        console.log(chalk.red('Bot is fully equipped! Unequip a skill first.'));
        continue;
      }
      const available = registry.getAll().filter(s => !playerBot.skills.find(ps => ps.id === s.id));
      if (available.length === 0) {
        console.log(chalk.yellow('No more skills to equip!'));
        continue;
      }
      const { skillId } = await inquirer.prompt([{
        type: 'list',
        name: 'skillId',
        message: 'Choose a skill to equip:',
        choices: available.map(s => ({
          name: `${s.rarityColor(s.name)} ${chalk.gray(`[${s.type}] ${s.rarity}`)} - ${s.description}`,
          value: s.id
        }))
      }]);
      const skill = registry.get(skillId);
      const result = playerBot.equipSkill(skill);
      console.log(result.success ? chalk.green(`✓ ${result.message}`) : chalk.red(`✗ ${result.message}`));
    }

    if (action === 'unequip') {
      if (playerBot.skills.length === 0) {
        console.log(chalk.yellow('No skills to unequip!'));
        continue;
      }
      const { skillId } = await inquirer.prompt([{
        type: 'list',
        name: 'skillId',
        message: 'Choose a skill to unequip:',
        choices: playerBot.skills.map(s => ({
          name: `${s.name} [${s.type}]`,
          value: s.id
        }))
      }]);
      const result = playerBot.unequipSkill(skillId);
      console.log(result.success ? chalk.green(`✓ ${result.message}`) : chalk.red(`✗ ${result.message}`));
    }
  }
}

async function chooseBattle() {
  if (playerBot.skills.length === 0) {
    console.log(chalk.yellow('\nYour bot has no skills! Visit the Armory or use ClawHub Scan first.\n'));
    return;
  }

  const { opponent } = await inquirer.prompt([{
    type: 'list',
    name: 'opponent',
    message: 'Choose your opponent:',
    choices: enemyBots.map((e, i) => ({
      name: `${e.name} ${chalk.gray(`"${e.title}"`)} - ${chalk.yellow(e.difficulty.toUpperCase())} ${chalk.gray(`(${e.mission})`)}`,
      value: i
    }))
  }]);

  const enemyData = enemyBots[opponent];
  const enemy = new Bot(enemyData.name, enemyData.title);
  scanner.autoEquipForMission(enemy, enemyData.mission);

  await runBattle(playerBot, enemy, enemyData.difficulty);
}

async function runBattle(player, enemy, difficulty) {
  player.resetForBattle();
  enemy.resetForBattle();

  const battle = new Battle(player, enemy);
  const ai = new BotAI(difficulty);

  console.log(ascii.BATTLE_INTRO);
  console.log(battle.getBattleHeader());

  // Show loadouts
  console.log(chalk.bold('Your Loadout:'));
  for (const s of player.skills) console.log(`  - ${s.name} (${s.type})`);
  console.log(chalk.bold('\nEnemy Loadout:'));
  for (const s of enemy.skills) console.log(`  - ${s.name} (${s.type})`);
  console.log('');

  while (!battle.winner) {
    const canContinue = battle.startTurn();
    const turnLog = battle.getFlushLog();
    for (const msg of turnLog) console.log(msg);

    if (!canContinue) break;

    // Show battle scene
    console.log(ascii.battleScene(player, enemy));

    // Determine turn order
    const [first, second] = battle.determineTurnOrder();
    const isPlayerFirst = first === player;

    // First mover acts
    if (first === player) {
      const action = await getPlayerAction(player, enemy);
      battle.executeAction(player, enemy, action);
    } else {
      const action = ai.chooseAction(enemy, player);
      battle.executeAction(enemy, player, action);
    }

    let actionLog = battle.getFlushLog();
    for (const msg of actionLog) console.log(msg);
    if (battle.winner) break;

    // Second mover acts
    if (second === player) {
      console.log(ascii.battleScene(player, enemy));
      const action = await getPlayerAction(player, enemy);
      battle.executeAction(player, enemy, action);
    } else {
      const action = ai.chooseAction(enemy, player);
      battle.executeAction(enemy, player, action);
    }

    actionLog = battle.getFlushLog();
    for (const msg of actionLog) console.log(msg);
  }

  // Battle result
  console.log(battle.getVictoryScreen());

  if (battle.winner === player) {
    player.wins++;
    const xpGain = difficulty === 'hard' ? 75 : difficulty === 'normal' ? 50 : 30;
    const leveled = player.addXp(xpGain);
    console.log(chalk.green(`+${xpGain} XP gained!`));
    if (leveled) {
      console.log(chalk.yellow(`\n🎉 LEVEL UP! ${player.name} is now Level ${player.level}!`));
      console.log(chalk.gray('Stats increased: +2 ATK, +1 DEF, +1 SPD, +10 HP\n'));
    }
  } else {
    player.losses++;
    const xpGain = 10;
    player.addXp(xpGain);
    console.log(chalk.gray(`+${xpGain} XP (consolation)`));
  }

  console.log(chalk.gray(`Record: ${player.wins}W - ${player.losses}L\n`));
}

async function getPlayerAction(player, enemy) {
  const choices = [
    { name: `⚔️  Basic Attack (${chalk.red(player.attack)} ATK)`, value: { type: 'basic' } }
  ];

  for (let i = 0; i < player.skills.length; i++) {
    const skill = player.skills[i];
    const usable = skill.cooldownLeft === 0 && player.energy >= skill.energyCost;
    const display = skill.getBattleDisplay();
    choices.push({
      name: `${usable ? '✦' : chalk.gray('✧')} ${usable ? display : chalk.gray(display)}`,
      value: { type: 'skill', skillIndex: i },
      disabled: usable ? false : (skill.cooldownLeft > 0 ? 'On cooldown' : 'Not enough energy')
    });
  }

  const { action } = await inquirer.prompt([{
    type: 'list',
    name: 'action',
    message: `${player.name}'s turn — choose your action:`,
    choices
  }]);

  return action;
}

function showStats() {
  console.log('\n' + playerBot.getStatusBar());
  console.log(chalk.gray(`\nMission: ${playerBot.mission || 'None'}`));
  console.log(chalk.gray(`Record: ${playerBot.wins}W - ${playerBot.losses}L`));
  console.log(chalk.gray(`XP: ${playerBot.xp}/${playerBot.level * 100}`));
  console.log(chalk.bold('\nEquipped Skills:'));
  if (playerBot.skills.length === 0) {
    console.log(chalk.gray('  No skills equipped'));
  } else {
    for (const skill of playerBot.skills) {
      console.log(`  ${skill.getDisplay()}`);
    }
  }
  console.log('');
}

function showHelp() {
  console.log(`
${chalk.bold.yellow('═══ HOW TO PLAY ═══')}

${chalk.bold('1. Create a Bot')}
   Give your battle bot a name and assemble it.

${chalk.bold('2. Equip Skills')}
   Visit the ${chalk.blue('Armory')} to browse and manually equip skills,
   or use ${chalk.cyan('ClawHub Scan')} to auto-equip based on a mission!

${chalk.bold('3. ClawHub Scanner')}
   Your bot scans the ClawHub skill registry and picks the
   best skills for its mission. Choose a mission profile:
   - ${chalk.red('Assault')}: Pure firepower
   - ${chalk.blue('Tank')}: Maximum defense
   - ${chalk.yellow('Assassin')}: Speed and burst
   - ${chalk.green('Tactician')}: Balanced strategy
   - ${chalk.red('Berserker')}: High risk / high reward
   - ${chalk.cyan('Survivor')}: Outlast your enemy

${chalk.bold('4. Battle!')}
   Enter turn-based combat against AI opponents.
   Use skills strategically — manage energy and cooldowns!

${chalk.bold('Skills have:')}
   - ${chalk.red('Power')}: Damage dealt
   - ${chalk.cyan('Energy Cost')}: Resource to use skill
   - ${chalk.yellow('Cooldown')}: Turns before reuse
   - ${chalk.green('Bonuses')}: Passive stat boosts
   - ${chalk.magenta('Rarity')}: Common → Legendary

${chalk.bold('5. Level Up')}
   Win battles to earn XP and level up your bot!
   Each level increases your base stats.
`);
}

main().catch(err => {
  console.error(chalk.red('Fatal error:'), err);
  process.exit(1);
});
