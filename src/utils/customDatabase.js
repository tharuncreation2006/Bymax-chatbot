const STORAGE_KEY = "baymax_predefined_database";

// Initial Predefined Mappings (User Input Trigger -> Predefined Baymax Output)
const INITIAL_PREDEFINED_RULES = [
  {
    id: "rule-1",
    keyword: "headache",
    response: "Headaches are often caused by dehydration, tension, or screen fatigue. Please drink 250ml of cold water, unclench your jaw, and rest your eyes in a dim room for 10 minutes.",
    emotionId: "fatigue"
  },
  {
    id: "rule-2",
    keyword: "lonely",
    response: "Feeling lonely is difficult, but please remember you are not alone. I am here to support you. Would you like a warm Baymax hug right now? 🤗",
    emotionId: "sadness"
  },
  {
    id: "rule-3",
    keyword: "can't sleep",
    response: "Insomnia can be frustrating. Lying comfortably in a dark room with slow breathing helps your body recharge, even if sleep takes time. Let's do a 4-7-8 breathing exercise.",
    emotionId: "fatigue"
  },
  {
    id: "rule-4",
    keyword: "exam",
    response: "Exam stress is very common! Break your study material into 25-minute focus blocks followed by 5-minute stretch breaks. You are capable and prepared!",
    emotionId: "stress"
  },
  {
    id: "rule-5",
    keyword: "head pain",
    response: "I am registering head pain. Please check your posture, stay hydrated, and take slow gentle breaths. If pain is severe, please consult a medical doctor.",
    emotionId: "stress"
  },
  {
    id: "rule-6",
    keyword: "hug",
    response: "I am sending you a warm, soft Baymax hug! 🤗 It is okay to take a pause and let yourself feel comforted today.",
    emotionId: "joy"
  }
];

export function getPredefinedRules() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_PREDEFINED_RULES));
    return INITIAL_PREDEFINED_RULES;
  } catch (e) {
    console.error("Failed to load predefined rules", e);
    return INITIAL_PREDEFINED_RULES;
  }
}

export function addPredefinedRule(keyword, response, emotionId = "neutral") {
  try {
    const current = getPredefinedRules();
    const newRule = {
      id: "rule-" + Date.now(),
      keyword: keyword.trim().toLowerCase(),
      response: response.trim(),
      emotionId: emotionId.toLowerCase()
    };
    const updated = [newRule, ...current];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error("Failed to add rule", e);
    return getPredefinedRules();
  }
}

export function deletePredefinedRule(id) {
  try {
    const current = getPredefinedRules();
    const updated = current.filter(r => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error("Failed to delete rule", e);
    return getPredefinedRules();
  }
}

export function matchPredefinedInput(userInput) {
  if (!userInput) return null;
  const lowerInput = userInput.toLowerCase();
  const rules = getPredefinedRules();

  for (const rule of rules) {
    if (rule.keyword && lowerInput.includes(rule.keyword.toLowerCase())) {
      return rule;
    }
  }

  return null;
}

/**
 * Exports all active predefined rules as executable SQL statements
 */
export function generateRulesSQL() {
  const rules = getPredefinedRules();
  let sql = `-- BAYMAX PREDEFINED INPUT MAPPINGS DATABASE EXPORT\n`;
  sql += `-- Generated: ${new Date().toISOString()}\n\n`;
  sql += `CREATE TABLE IF NOT EXISTS predefined_rules (\n`;
  sql += `    rule_id VARCHAR(100) PRIMARY KEY,\n`;
  sql += `    keyword_trigger VARCHAR(150) NOT NULL,\n`;
  sql += `    baymax_response TEXT NOT NULL,\n`;
  sql += `    emotion_id VARCHAR(50)\n`;
  sql += `);\n\n`;

  rules.forEach(rule => {
    const escapedKey = rule.keyword.replace(/'/g, "''");
    const escapedResp = rule.response.replace(/'/g, "''");
    sql += `INSERT INTO predefined_rules (rule_id, keyword_trigger, baymax_response, emotion_id) VALUES ('${rule.id}', '${escapedKey}', '${escapedResp}', '${rule.emotionId || 'neutral'}');\n`;
  });

  return sql;
}
