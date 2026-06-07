// server/services/turnoverService.js
// Tracks cumulative turnover and fires milestone alerts.
// COD unlocks at ₹30L milestone (M-1 permanently logged).
const AutomatonAlert = require('../models/AutomatonAlert');

const MILESTONES = [
  100000, 500000, 1000000, 2000000, 2500000,
  3000000, 5000000, 10000000,
];

const MILESTONE_LABELS = {
  100000:   '₹1 Lakh',
  500000:   '₹5 Lakh',
  1000000:  '₹10 Lakh',
  2000000:  '₹20 Lakh',
  2500000:  '₹25 Lakh',
  3000000:  '₹30 Lakh — COD Unlocked!',
  5000000:  '₹50 Lakh',
  10000000: '₹1 Crore',
};

async function recordSale(amount) {
  try {
    const TurnoverTracker = require('../models/TurnoverTracker');
    const tracker = await TurnoverTracker.findOneAndUpdate(
      {},
      { $inc: { cumulative: amount } },
      { new: true, upsert: true }
    );

    const previous = tracker.cumulative - amount;

    for (const milestone of MILESTONES) {
      if (previous < milestone && tracker.cumulative >= milestone) {
        await AutomatonAlert.create({
          automatonName: 'AbhiSilks Automaton',
          severity:      'normal',
          title:         `🎉 Milestone: ${MILESTONE_LABELS[milestone]}`,
          message:       `AbhiSilks has reached ${MILESTONE_LABELS[milestone]} in total turnover!`,
          channel:       milestone === 3000000 ? 'owner' : 'family',
          meta: {
            kind:        'milestone',
            amount:      milestone,
            label:       MILESTONE_LABELS[milestone],
            codUnlocked: milestone === 3000000,
          },
          read: false,
        });
      }
    }
  } catch (err) {
    console.warn('[Turnover] Tracking failed:', err.message);
  }
}

module.exports = { recordSale };
