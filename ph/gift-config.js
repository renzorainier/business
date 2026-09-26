// Ultra-High Volume Economy
const GIFT_RULES = {
  default: { timer: 1, label: '+1 SECOND', color: '#39ff88', hint: null },
  
  // -----------------------------------------------------
  // THE 1-COIN TUG OF WAR
  // -----------------------------------------------------
  
  // Helper
  Rose: { timer: 1, label: 'CLOUD CLEAR · +1s', color: '#39ff88', hint: null },
  
  // Troll
  GG: { timer: 0, label: 'CLOUD COVER', color: '#ff3b5c', effect: 'troll', hint: null },
  
  // -----------------------------------------------------
  // THE HINT TIERS & SAVES
  // -----------------------------------------------------
  
  // Base Hint (Island) - Cost: 30 Coins
  Doughnut: { timer: 0, label: 'HINT', color: '#1fe8ff', hint: 'island' },
  
  // More Hint (Region) - Cost: 100 Coins
  'Hand Heart': { timer: 0, label: 'MORE HINT', color: '#1fe8ff', hint: 'region' },
  
  // Big Hint (Radar) - Cost: 199 Coins
  Sunglasses: { timer: 0, label: 'BIG HINT', color: '#ffd23f', hint: 'radar' },
  
  // Save Token - Cost: 500 Coins
  'Money Gun': { timer: 0, label: 'SAVE', color: '#ffd23f', effect: 'save', hint: null }
};