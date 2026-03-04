const chalk = require('chalk');
const Bot = require('./engine/Bot');
const Battle = require('./engine/Battle');
const BotAI = require('./engine/AI');
const registry = require('./skills/registry');
const scanner = require('./clawhub/scanner');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(chalk.green(`  ✓ ${message}`));
    passed++;
  } else {
    console.log(chalk.red(`  ✗ ${message}`));
    failed++;
  }
}

console.log(chalk.bold('\n═══ BATTLEBOT TEST SUITE ═══\n'));

// Bot tests
console.log(chalk.bold('Bot Creation:'));
const bot = new Bot('TESTBOT', 'Tester');
assert(bot.name === 'TESTBOT', 'Bot has correct name');
assert(bot.hp === 100, 'Bot starts with 100 HP');
assert(bot.energy === 100, 'Bot starts with 100 energy');
assert(bot.skills.length === 0, 'Bot starts with no skills');
assert(bot.isAlive, 'Bot is alive');

// Skill registry tests
console.log(chalk.bold('\nSkill Registry:'));
const allSkills = registry.getAll();
assert(allSkills.length > 0, `Registry has ${allSkills.length} skills`);
assert(registry.get('plasma_cannon') !== null, 'Can retrieve skill by ID');
assert(registry.get('nonexistent') === null, 'Returns null for missing skill');

// Equip/unequip tests
console.log(chalk.bold('\nEquip/Unequip:'));
const plasma = registry.get('plasma_cannon');
const result = bot.equipSkill(plasma);
assert(result.success, 'Can equip a skill');
assert(bot.skills.length === 1, 'Bot has 1 skill after equip');
const dupe = bot.equipSkill(plasma);
assert(!dupe.success, 'Cannot equip duplicate skill');
const unequip = bot.unequipSkill('plasma_cannon');
assert(unequip.success, 'Can unequip a skill');
assert(bot.skills.length === 0, 'Bot has 0 skills after unequip');

// Max skills test
console.log(chalk.bold('\nMax Skills:'));
const skills = allSkills.slice(0, 5);
for (let i = 0; i < 5; i++) {
  const r = bot.equipSkill(skills[i]);
  if (i < 4) assert(r.success, `Equip skill ${i + 1} succeeds`);
  else assert(!r.success, 'Cannot equip 5th skill (max 4)');
}

// Combat tests
console.log(chalk.bold('\nCombat:'));
const attacker = new Bot('ATTACKER', 'Test');
const defender = new Bot('DEFENDER', 'Test');
const basicResult = attacker.basicAttack(defender);
assert(basicResult.success, 'Basic attack succeeds');
assert(defender.hp < 100, `Defender took damage (HP: ${defender.hp})`);

// Damage and healing
console.log(chalk.bold('\nDamage/Healing:'));
defender.takeDamage(50);
const hpAfterDmg = defender.hp;
defender.heal(20);
assert(defender.hp === hpAfterDmg + 20, 'Healing works correctly');
defender.heal(999);
assert(defender.hp === defender.maxHp, 'Cannot heal above max HP');

// Status effects
console.log(chalk.bold('\nStatus Effects:'));
const effectBot = new Bot('EFFECTBOT', 'Test');
effectBot.statusEffects.push({ name: 'Poison', type: 'dot', tickDamage: 5, duration: 2 });
const tickMsgs = effectBot.tickEffects();
assert(effectBot.hp === 95, 'DOT effect deals damage');
assert(tickMsgs.length > 0, 'Tick produces messages');
assert(effectBot.statusEffects.length === 1, 'Effect persists for duration');
effectBot.tickEffects();
assert(effectBot.statusEffects.length === 0, 'Effect expires after duration');

// ClawHub Scanner tests
console.log(chalk.bold('\nClawHub Scanner:'));
const scanResult = scanner.scanForMission('assault');
assert(scanResult.success, 'Scan succeeds for valid mission');
assert(scanResult.skills.length > 0, `Found ${scanResult.skills.length} skills for assault`);
const badScan = scanner.scanForMission('invalid_mission');
assert(!badScan.success, 'Scan fails for invalid mission');

// Auto-equip test
console.log(chalk.bold('\nAuto-Equip:'));
const scanBot = new Bot('SCANBOT', 'Test');
const autoResult = scanner.autoEquipForMission(scanBot, 'tactician');
assert(autoResult.success, 'Auto-equip succeeds');
assert(scanBot.skills.length > 0, `Bot has ${scanBot.skills.length} skills after auto-equip`);
assert(scanBot.mission === 'tactician', 'Bot mission is set');

// AI tests
console.log(chalk.bold('\nAI:'));
const ai = new BotAI('normal');
const aiBot = new Bot('AIBOT', 'AI');
scanner.autoEquipForMission(aiBot, 'assault');
const aiTarget = new Bot('TARGET', 'Test');
const aiAction = ai.chooseAction(aiBot, aiTarget);
assert(aiAction.type === 'basic' || aiAction.type === 'skill', 'AI returns valid action');

// Battle tests
console.log(chalk.bold('\nBattle:'));
const b1 = new Bot('FIGHTER1', 'P1');
const b2 = new Bot('FIGHTER2', 'P2');
scanner.autoEquipForMission(b1, 'assault');
scanner.autoEquipForMission(b2, 'tank');
const battle = new Battle(b1, b2);
assert(battle.turn === 0, 'Battle starts at turn 0');
assert(battle.winner === null, 'No winner at start');
const canContinue = battle.startTurn();
assert(canContinue, 'First turn can proceed');
assert(battle.turn === 1, 'Turn incremented');

// Level up test
console.log(chalk.bold('\nLeveling:'));
const lvlBot = new Bot('LVLBOT', 'Test');
assert(lvlBot.level === 1, 'Starts at level 1');
lvlBot.xp = 90;
const leveled = lvlBot.addXp(20);
assert(leveled, 'Levels up with enough XP');
assert(lvlBot.level === 2, 'Now level 2');

// Summary
console.log(chalk.bold(`\n═══ RESULTS: ${passed} passed, ${failed} failed ═══\n`));
process.exit(failed > 0 ? 1 : 0);
