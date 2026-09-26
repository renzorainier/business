// =====================================================================
//  TIKTOK GIFT -> GAME ACTION MAP
//  Four actions total. Swap the keys for whichever gift names you want
//  to sell; the key must match data.gift.name from the live stream.
// =====================================================================
const GIFT_RULES = {
  // Anything unmapped just prints a thank-you callout.
  default: { label: 'THANKS!', color: '#39ff88', effect: null },

  // ---------------------------------------------------------------
  // HELPER · "The Eliminator" — 1 coin (Rose)
  // Burns exactly ONE random wrong province green per Rose sent. It's
  // always a cold/far province (never close to the real target), and
  // it's picked to sit near something already guessed when possible,
  // so it reads as "expanding the cleared area" rather than a random hint.
  // Sending 5 Roses at once clears 5 provinces, one at a time.
  // ---------------------------------------------------------------
  Rose:        { label: 'ELIMINATOR',    color: '#39ff88', effect: 'eliminate' },

  // ---------------------------------------------------------------
  // TROLL · "The Eraser" — 1 coin (GG)
  // Resets the single most recent chat guess back to the default fill,
  // wiping one step of the red/yellow trail. One gift = one province erased.
  // ---------------------------------------------------------------
  GG:          { label: 'ERASER',        color: '#ff3b5c', effect: 'erase'     },

  // ---------------------------------------------------------------
  // TROLL · "The Point Stealer" — ~20 coins (Perfume)
  // Removes exactly ONE point from the Goal bar. Cheaper troll tier than
  // Wipeout below, for a smaller but repeatable setback.
  // ---------------------------------------------------------------
  Doughnut:     { label: 'POINT STEALER', color: '#ff3b5c', effect: 'sabotage'  },

  // ---------------------------------------------------------------
  // PREMIUM TROLL · "The Wipeout" — 500 coins (Money Gun)
  // Resets the ENTIRE Goal bar back to 0. Red flash + buzzer. This is the
  // gift that costs chat all of its progress toward the goal.
  // ---------------------------------------------------------------
  'Money Gun': { label: 'WIPEOUT',       color: '#ff0033', effect: 'wipeout'   }
};