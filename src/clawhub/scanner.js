const chalk = require('chalk');
const registry = require('../skills/registry');

// ═══════════════════════════════════════════════════
//  CLAWHUB SCANNER
//  Scans the ClawHub skill registry and auto-equips
//  the best skills for a bot's mission
// ═══════════════════════════════════════════════════

const MISSION_PROFILES = {
  assault: {
    name: 'Assault',
    description: 'Maximum aggression. Overwhelm the enemy with pure firepower.',
    priorities: { attack: 3, special: 2, support: 1, defense: 0 },
    preferredCategories: ['weapons', 'cyber'],
    statWeight: { attack: 3, speed: 2, defense: 0, hp: 1 }
  },
  tank: {
    name: 'Tank',
    description: 'Absorb damage and outlast your opponent.',
    priorities: { defense: 3, support: 2, attack: 1, special: 0 },
    preferredCategories: ['armor', 'utility'],
    statWeight: { defense: 3, hp: 3, attack: 1, speed: 0 }
  },
  assassin: {
    name: 'Assassin',
    description: 'Strike fast and hard. End the fight before it begins.',
    priorities: { attack: 3, special: 3, support: 0, defense: 0 },
    preferredCategories: ['weapons', 'quantum'],
    statWeight: { speed: 3, attack: 3, defense: 0, hp: 0 }
  },
  tactician: {
    name: 'Tactician',
    description: 'Balanced approach. Use debuffs and buffs strategically.',
    priorities: { support: 3, special: 2, attack: 2, defense: 1 },
    preferredCategories: ['utility', 'cyber', 'protocols'],
    statWeight: { attack: 2, defense: 2, speed: 1, hp: 1 }
  },
  berserker: {
    name: 'Berserker',
    description: 'Trade safety for power. High risk, high reward.',
    priorities: { attack: 3, special: 3, defense: -1, support: 1 },
    preferredCategories: ['weapons', 'protocols'],
    statWeight: { attack: 4, speed: 2, defense: -1, hp: 0 }
  },
  survivor: {
    name: 'Survivor',
    description: 'Heal, regenerate, and wear down the enemy over time.',
    priorities: { support: 3, defense: 3, attack: 1, special: 1 },
    preferredCategories: ['utility', 'armor', 'protocols'],
    statWeight: { hp: 3, defense: 2, attack: 1, speed: 1 }
  }
};

function scoreSkill(skill, profile) {
  let score = 0;

  // Type priority
  score += (profile.priorities[skill.type] || 0) * 10;

  // Category match
  if (profile.preferredCategories.includes(skill.category)) {
    score += 15;
  }

  // Rarity bonus
  const rarityScore = { common: 1, uncommon: 3, rare: 6, epic: 10, legendary: 15 };
  score += rarityScore[skill.rarity] || 0;

  // Stat bonuses aligned with mission
  for (const [stat, weight] of Object.entries(profile.statWeight)) {
    const bonus = skill.bonuses[stat] || 0;
    score += bonus * weight;
  }

  // Power scoring
  if (skill.power) {
    score += skill.power * (profile.priorities.attack || 1) * 0.3;
  }

  return score;
}

function scanForMission(missionId, maxSkills = 4) {
  const profile = MISSION_PROFILES[missionId];
  if (!profile) {
    return { success: false, message: `Unknown mission: ${missionId}` };
  }

  const allSkills = registry.getAll();
  const scored = allSkills.map(skill => ({
    skill,
    score: scoreSkill(skill, profile)
  }));

  scored.sort((a, b) => b.score - a.score);

  // Pick top skills, but ensure variety (max 2 of same type)
  const selected = [];
  const typeCounts = {};

  for (const { skill, score } of scored) {
    if (selected.length >= maxSkills) break;
    const typeCount = typeCounts[skill.type] || 0;
    if (typeCount >= 2) continue;
    selected.push({ skill, score });
    typeCounts[skill.type] = typeCount + 1;
  }

  return {
    success: true,
    mission: profile,
    skills: selected
  };
}

function getScanReport(missionId) {
  const result = scanForMission(missionId);
  if (!result.success) return result.message;

  const lines = [
    '',
    chalk.cyan('╔══════════════════════════════════════════════╗'),
    chalk.cyan('║') + chalk.bold.white('       🔍 CLAWHUB SCAN COMPLETE 🔍           ') + chalk.cyan('║'),
    chalk.cyan('╚══════════════════════════════════════════════╝'),
    '',
    chalk.bold(`Mission: ${result.mission.name}`),
    chalk.gray(result.mission.description),
    '',
    chalk.bold('Recommended Loadout:'),
  ];

  for (let i = 0; i < result.skills.length; i++) {
    const { skill, score } = result.skills[i];
    lines.push(`  ${i + 1}. ${skill.getDisplay()}`);
    lines.push(chalk.gray(`      Match Score: ${Math.round(score)}`));
  }

  lines.push('');
  return lines.join('\n');
}

function autoEquipForMission(bot, missionId) {
  const result = scanForMission(missionId, 4);
  if (!result.success) return { success: false, message: result.message };

  // Clear existing skills
  while (bot.skills.length > 0) {
    bot.unequipSkill(bot.skills[0].id);
  }

  bot.mission = missionId;
  const equipped = [];
  for (const { skill } of result.skills) {
    const equipResult = bot.equipSkill(skill);
    if (equipResult.success) {
      equipped.push(skill);
    }
  }

  return {
    success: true,
    message: `Equipped ${equipped.length} skills for ${result.mission.name} mission!`,
    skills: equipped,
    mission: result.mission
  };
}

module.exports = {
  MISSION_PROFILES,
  scanForMission,
  getScanReport,
  autoEquipForMission,
  scoreSkill
};
