/**
 * Stochastic Weighted Sampling Utility for Baymax Healthcare Engine
 * Generates probabilistic variations for suggestions, activities, and affirmations.
 */

// Weighted Random Choice Algorithm (Stochastic Selection)
export function stochasticWeightedSample(items, weights = null, count = 1) {
  if (!items || items.length === 0) return [];
  if (items.length <= count) return [...items];

  // If no explicit weights, assign uniform random weights with slight temperature noise
  const calculatedWeights = weights || items.map(() => Math.random() + 0.5);
  const totalWeight = calculatedWeights.reduce((a, b) => a + b, 0);

  const selected = [];
  const itemsCopy = [...items];
  const weightsCopy = [...calculatedWeights];

  for (let i = 0; i < count; i++) {
    let rand = Math.random() * totalWeight;
    let cumulative = 0;

    for (let j = 0; j < itemsCopy.length; j++) {
      cumulative += weightsCopy[j];
      if (rand <= cumulative) {
        selected.push(itemsCopy[j]);
        // Remove selected item to prevent duplicates
        itemsCopy.splice(j, 1);
        weightsCopy.splice(j, 1);
        break;
      }
    }
  }

  return selected.length > 0 ? selected : items.slice(0, count);
}

/**
 * Calculates stochastic probability weights based on time of day, distress level, and acoustic energy
 */
export function calculateStochasticWeights(tipsList, distressRating = 3, timeOfDay = "day") {
  const currentHour = new Date().getHours();
  const isNight = currentHour >= 21 || currentHour <= 6;

  return tipsList.map((tip) => {
    let weight = 1.0;
    const lowerTip = tip.toLowerCase();

    // Nighttime weight adjustment
    if (isNight && (lowerTip.includes("sleep") || strokeIncludes(lowerTip, ["dark", "rest", "tea", "cozy", "dim"]))) {
      weight += 1.5;
    }

    // High distress weight adjustment
    if (distressRating >= 7 && (lowerTip.includes("breath") || strokeIncludes(lowerTip, ["vagus", "ice", "sigh", "safe", "grounding"]))) {
      weight += 2.0;
    }

    // Add stochastic temperature noise (0.1 to 0.5)
    const noise = (Math.random() - 0.5) * 0.4;
    return Math.max(0.2, weight + noise);
  });
}

function strokeIncludes(str, keywords) {
  return keywords.some(kw => str.includes(kw));
}
