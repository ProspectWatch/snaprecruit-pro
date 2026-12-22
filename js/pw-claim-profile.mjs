// Mirror of ProspectWatch/pw-hs-dashboard lib/claimProfileOutreach.cjs. Update there first.
/**
 * Prospect Watch free-profile outreach, 2026-11-17.
 * Pure renderer: no network, database, sending, tracking writes or storage.
 * Call only AFTER the application's existing recipient/consent/suppression gates.
 * This module adds validation; it does not replace or waive those gates.
 */
// Class program names for the class-offer DMs (lib/classRelaunchCopy.js in pw-hs-dashboard).
const CLASS_PROGRAM = Object.freeze({ 2028: 'Primetime Recruiting', 2029: 'Sophomore Rising', 2030: 'Freshman Foundation', 2031: 'Launch Year' });
// Class names for the link-free DM (CEO 2026-12-17 display names; mirrors pw-hs-dashboard lib/claimProfileOutreach.cjs).
const NOLINK_PROGRAM = Object.freeze({ 2027: 'Primetime', 2028: 'Primetime', 2029: 'Rising', 2030: 'Next', 2031: 'Launch' });
const VERSION = 'pw-free-profile-claim/2026-12-13.v4-stuart';
const BASE = 'https://verified.prospect-watch.com';
const CONTACT = 'stephanie@prospect-watch.com';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clean = (s) => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '';
const bad = (s) => /\[|\]|\{|\}|<|>|\u2014|[\r\n]/.test(s);
const name = (s) => { const t = clean(s); return t && t.length <= 50 && !bad(t) ? t : ''; };
const year = (v) => /^20\d{2}$/.test(String(v || '')) ? String(v) : '';
// The sport word in the claim DM (CEO pop-up 2026-11-27 "Yes, same text, swap sport"). Unknown sports are refused,
// never guessed. The membership line is true only for volleyball today (Find Schools covers Division I volleyball;
// lacrosse School Intelligence is staff-only), so other sports get the same DM without that line.
const SPORT_WORD = Object.freeze({
  volleyball: 'volleyball', 'boys-volleyball': 'volleyball', softball: 'softball', basketball: 'basketball',
  soccer: 'soccer', 'girls-soccer': 'soccer', 'boys-soccer': 'soccer', lacrosse: 'lacrosse', 'girls-lacrosse': 'lacrosse',
  'boys-lacrosse': 'lacrosse', 'girls-hockey': 'hockey', 'field-hockey': 'field hockey', 'field hockey': 'field hockey',
  'girls-gymnastics': 'gymnastics', 'gymnastics-tt': 'trampoline and tumbling', football: 'football', baseball: 'baseball',
  'girls-track': 'track and field', 'girls-swimming': 'swimming', 'water-polo': 'water polo',
});
const sportWord = (v) => (v == null || v === '' ? 'volleyball' : SPORT_WORD[String(v).trim().toLowerCase()] || null);

function safeClaimUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol !== 'https:' || u.hostname !== 'verified.prospect-watch.com' || u.port || u.username || u.password) return null;
    if (!(['/claim', '/invite'].includes(u.pathname) || /^\/c\/[0-9a-f]{10}$/.test(u.pathname))) return null;
    if (/\{|\}|\[|\]|\s/.test(String(raw))) return null;
    // Do not turn a paid-offer intent or a checkout link into a free-claim CTA.
    if (/founding|paid|purchase|checkout/i.test(u.searchParams.get('intent') || '')) return null;
    if (u.hash && /founding|offer|checkout/i.test(u.hash)) return null;
    return u.toString();
  } catch { return null; }
}

/** Direct claim route already present in pages/claim.js; no new route/feature. */
function buildClaimUrl(athleteId) {
  if (typeof athleteId !== 'string' || !UUID.test(athleteId)) return null;
  return `${BASE}/claim?id=${athleteId.toLowerCase()}`;
}

function safeRankingUrl(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    const pw = u.hostname === 'prospect-watch.com' || u.hostname.endsWith('.prospect-watch.com');
    const ig = ['instagram.com', 'www.instagram.com'].includes(u.hostname) && /^\/(p|reel)\/[^/]+/.test(u.pathname);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || !(pw || ig)) return null;
    if (/\{|\}|\[|\]|\s/.test(String(raw)) || u.pathname === '/' || u.pathname.startsWith('/api/')) return null;
    return u.toString();
  } catch { return null; }
}

function publication(ctx) {
  const rank = Number(ctx.finalRank);
  const state = name(ctx.stateName), grad = year(ctx.gradYear), url = safeRankingUrl(ctx.rankingUrl);
  // Existing campaign scope: published FINAL Future Watch top-100 rank.
  // Auto rank, provisional rank, PIR and a score are NOT a publication.
  return ctx.publicationVerified === true && ctx.rankSource === 'published_future_watch_final' &&
    Number.isInteger(rank) && rank >= 1 && rank <= 100 && state && grad && url
    ? { rank, state, grad, url } : null;
}

/**
 * @param {object} ctx Athlete facts and app-verified eligibility flags.
 * @param {{tone?:'content'|'basic',channel?:'dm'|'email',audience?:'athlete'|'guardian',variant?:'general'|'ranked'|'followup',includeFooter?:boolean}} opts
 * @returns {{ok:boolean,version:string,subject:string|null,body:string|null,reasons:string[],variant:string,chars:number}}
 */
function render(ctx = {}, opts = {}) {
  const channel = opts.channel || 'dm', audience = opts.audience || 'athlete', variant = opts.variant || 'general';
  // Claim DM tone (CEO 2026-12-15): 'content' is the first-outreach wording (default, unchanged); 'basic' drops "I enjoyed checking out your content".
  const basic = opts.tone === 'basic';
  // Personal opening line (CEO pop-up 2026-12-21, DM safety): one true sentence from the stored profile in place of
  // "I enjoyed checking out your content" (pw-hs-dashboard lib/dmSafety.js builds it; hs-search sends it as
  // personal_line). Only a plain sentence is accepted: no link, no em dash, no placeholder.
  const personalRaw = opts.audience === 'guardian' ? ctx.personalLineGuardian : ctx.personalLine;
  const personal = typeof personalRaw === 'string' && personalRaw.length <= 160 && /^[A-Z].*[.]$/.test(personalRaw) && !/https?:|www\.|\u2014|[{}<>]/.test(personalRaw) ? personalRaw : '';
  const reasons = [];
  const result = (subject, body) => ({ ok: reasons.length === 0, version: VERSION, subject: reasons.length ? null : subject,
    body: reasons.length ? null : body, reasons, variant, chars: body ? [...body].length : 0 });
  if (opts.tone !== undefined && !['content', 'basic', 'nolink'].includes(opts.tone)) reasons.push('Invalid DM tone.');
  // Link-free first DM (CEO pop-up 2026-12-21, "Approve as written"): no link in the message; the athlete taps the link
  // in our bio or replies, and the reply gets the personal claim link. First claim DM on Instagram only.
  const noLink = opts.tone === 'nolink';
  if (noLink && (channel !== 'dm' || variant !== 'general')) reasons.push('The no-link wording is only for the first claim DM on Instagram.');
  if (!['dm', 'email'].includes(channel) || !['athlete', 'guardian'].includes(audience) || !['general', 'ranked', 'followup'].includes(variant)) reasons.push('Invalid channel, audience or template.');
  if (ctx.eligibilityChecked !== true) reasons.push('Use the existing app contact, identity and consent checks first.');
  if (ctx.suppressionChecked !== true || ctx.suppressed === true) reasons.push('Recipient suppression and opt-out check must pass.');
  if (ctx.profileUnclaimed !== true) reasons.push('Confirm this profile is still unclaimed; do not invite an existing claimant to claim again.');
  if (ctx.hasReplied === true) reasons.push('A reply needs staff handling; stop the claim-reminder sequence.');
  const first = name(ctx.athleteFirst), parent = name(ctx.recipientFirst), grad = year(ctx.gradYear);
  if (!first) reasons.push('A verified athlete first name is required.');
  const link = ctx.athleteId ? buildClaimUrl(ctx.athleteId) : safeClaimUrl(ctx.claimUrl);
  const sport = sportWord(ctx.sport);
  if (!sport) reasons.push('This sport has no approved claim wording yet.');
  // The membership line names Division I volleyball research, which covers women's programs only.
  const memberLine = sport === 'volleyball' && String(ctx.sport || 'volleyball').toLowerCase() !== 'boys-volleyball' && String(ctx.gender || 'F').toUpperCase() !== 'M';
  if (!link) reasons.push('Use the app\'s verified personal claim/invite link or canonical athlete UUID, not a checkout link.');
  const pub = variant === 'ranked' ? publication(ctx) : null;
  if (variant === 'ranked' && !pub) reasons.push('Ranked copy needs a verified published FINAL rank, state, class and accessible publication link.');
  if (variant === 'followup' && (ctx.priorClaimMessageSent !== true || !Number.isInteger(ctx.followupCount) || ctx.followupCount !== 0)) reasons.push('Use this reminder only after one real initial claim message, with no prior claim follow-up.');
  if (channel === 'email' && opts.includeFooter && (!clean(ctx.marketingFooter) || /\[[^\]]+\]|\{\{/.test(ctx.marketingFooter))) reasons.push('Supply the existing recipient-specific PW Office marketing footer without placeholders.');
  if (reasons.length) return result(null, null);
  const toGuardian = audience === 'guardian';
  // Free-profile DMs come from Stuart (CEO 2026-12-13, hybrid claim DM). Emails stay signed by Stephanie.
  const greeting = channel === 'dm'
    ? `Hey ${toGuardian ? (parent ? `${parent} and ${first}` : `${first}'s family`) : first}! It's Stuart from Prospect Watch.`
    : `Hi ${toGuardian ? (parent ? `${parent} and ${first}` : `${first}'s family`) : first},`;
  const SIGN = 'Stuart Brown\nProspect Watch\nCo-Founder';
  const possessive = toGuardian ? `${first}'s` : 'your';
  const profile = toGuardian ? `${first}'s` : 'Your';
  let body, subject = null;
  // CEO 2026-12-15: the second DM for a volleyball class-offer athlete (2028 to 2031) is the class offer plus the claim,
  // linking to the personal invitation (ctx.inviteUrl). Mirrors lib/classOfferDm.js; anything else keeps the reminder.
  const program = CLASS_PROGRAM[Number(ctx.gradYear)] || null;
  const inviteOk = typeof ctx.inviteUrl === 'string' && /^https:\/\/verified\.prospect-watch\.com\/(c|f|invite)[\/?]/.test(ctx.inviteUrl);
  if (variant === 'followup' && channel === 'dm' && program && inviteOk && sport === 'volleyball') {
    const hello = toGuardian ? `Hey ${parent ? `${parent} and ${first}` : `${first}'s family`}` : `Hey ${first}`;
    const who = toGuardian ? `${first}'s` : 'your';
    body = [
      // CEO 2026-12-21: no "it's Stuart from Prospect Watch" after the first DM (repetitive); the signature still names him.
      `${hello}! ${toGuardian ? `${first}'s` : 'Your'} free Class of ${ctx.gradYear} profile is ready to claim, and ${toGuardian ? 'your family has' : "you've"} been invited to ${program}, our program for the Class of ${ctx.gradYear}.`,
      `Claim ${who} profile and see what's included in ${who} personal invitation:\n${ctx.inviteUrl}`,
      `When you join, our staff reviews ${toGuardian ? 'the' : 'your'} film, academics and athletic info, and ${who} public profile shows "Reviewed by Prospect Watch."`,
      SIGN,
    ].join('\n\n');
  } else if (variant === 'followup') {
    // CEO 2026-12-21: the follow-up DM drops "It's Stuart from Prospect Watch." (said in the first DM; the signature names him).
    const intro = channel === 'dm' ? `Hey ${toGuardian ? (parent ? `${parent} and ${first}` : `${first}'s family`) : first}!` : `${greeting}\n\nIt's Stephanie from Prospect Watch.`;
    body = `${intro}\n\nJust following up with the link to claim ${possessive} free Prospect Watch profile:\n${link}\n\nNo purchase is required. ${channel === 'dm' ? 'DM me back' : 'Reply'} if you need help; otherwise, I'll leave it with you and won't send another claim reminder.`;
    if (channel === 'dm') body += `\n\n${SIGN}`;
    else { subject = `The link to claim ${first}'s free Prospect Watch profile`; body += `\n\nStephanie\nProspect Watch\n${CONTACT}`; }
  } else if (variant === 'general') {
    const playerProfile = `${possessive}${grad ? ` Class of ${grad}` : ''} ${channel === 'dm' ? sport : 'volleyball'} profile`;
    const playerProfileFree = `${possessive} free Prospect Watch${grad ? ` Class of ${grad}` : ''} ${sport} profile`;
    if (channel === 'dm') {
      // CEO 2026-12-13 hybrid claim DM: short, personal, one link. The PW Verified and Founding Athlete line is only
      // for women's volleyball (the Founding offer is volleyball-only); every other sport gets a plain next step.
      // CEO 2026-12-13 (pop-up), brought to this app 2026-12-15: the Class of 2028 names its program, Primetime Recruiting.
      const next = memberLine
        ? `I'll take a personal look and let you know if we can fast-track ${toGuardian ? `${first}'s` : 'your'} PW Verified status and our ${grad === '2028' ? 'Primetime Recruiting' : 'Founding Athlete'} offer.`
        : "I'll take a personal look and let you know the next steps.";
      body = noLink
        ? `${greeting}${personal ? ` ${personal}` : ''} We've set up a free${grad ? ` Class of ${grad}` : ''} ${sport} profile for ${toGuardian ? first : 'you'}. Tap the link in our bio to claim it${memberLine ? ` and be considered for PW Verified${NOLINK_PROGRAM[grad] ? ` ${NOLINK_PROGRAM[grad]}` : ''}` : ''}, or reply here and I'll send you the link.

${SIGN}`
        : `${greeting} ${basic ? "I'd like" : personal ? `${personal} I'd like` : `I enjoyed checking out ${toGuardian ? `${first}'s` : 'your'} content and would like`} to invite ${toGuardian ? 'your family' : 'you'} to claim ${playerProfileFree}:
${link}

DM me back once ${toGuardian ? "it's claimed" : "you've claimed it"}. ${next}

${SIGN}`;
    } else {
      subject = toGuardian ? `${first}'s Prospect Watch volleyball profile is ready` : `${first}, your Prospect Watch volleyball profile is ready`;
      // CEO final email correction, 2026-11-18. Free profile and paid
      // membership are kept apart, and every line is checked against the
      // production plan in lib/acFeatures.js: Player Profile (stats, photos,
      // video) and the Recruiting Roadmap are 'free'; School Intelligence,
      // Athlete Intelligence and Find Schools (college research) are 'member'.
      // No price here: pricing, renewal and eligibility live on the offer page.
      const your = toGuardian ? `${first}'s` : 'your';
      body = `${greeting}

I'm Stephanie from Prospect Watch. We've created ${playerProfile}, and I'd like to invite ${toGuardian ? 'your family' : 'you'} to claim it.

Claiming the profile is FREE. With the free profile, ${toGuardian ? 'your family' : 'you'} can:

Review ${your} information: Check the playing details and request corrections.

Build ${your} recruiting profile: Add stats, player photos and highlight video.

Follow the Recruiting Roadmap: See the next steps in ${your} recruiting.

CLAIM ${toGuardian ? `${first.toUpperCase()}'S` : 'YOUR'} FREE PROFILE
${link}

There is no purchase required to claim the profile.

Optional paid Athlete Center membership
College research, School Intelligence and Athlete Intelligence require a paid Athlete Center membership. They are not part of the free profile.

${toGuardian ? `${first} is` : "You're"} also eligible to review our Founding Athlete membership offer. Pricing, renewal terms and eligibility are shown on the offer page:
${BASE}/founding-athlete

Stephanie
Prospect Watch
https://prospect-watch.com`;
    }
  } else if (channel === 'dm') {
    const opener = pub
      ? `${toGuardian ? first + ' is' : "You're"} ranked #${pub.rank} on Prospect Watch's ${pub.state} Class of ${pub.grad} Future Watch list.`
      : `${profile}${grad ? ` Class of ${grad}` : ''} volleyball profile is ready to claim for FREE.`;
    body = `${greeting}\n\n${opener}\n\nClaim ${possessive} free profile to review the playing information, request corrections, and add stats, a photo and highlight film:\n${link}`;
    if (pub) body += `\n\nView the published ranking:\n${pub.url}`;
    body += `\n\nNo purchase required. Questions? Reply here or email ${CONTACT}`;
  } else {
    subject = pub ? `${first}, your published ranking and free Prospect Watch profile` : `Claim ${first}'s FREE Prospect Watch profile`;
    const opener = pub
      ? `${toGuardian ? first + ' is' : "You're"} ranked #${pub.rank} on Prospect Watch's ${pub.state} Class of ${pub.grad} Future Watch list.`
      : `${profile}${grad ? ` Class of ${grad}` : ''} volleyball profile is ready to claim for free.`;
    body = `${greeting}\n\nI'm Stephanie from Prospect Watch. ${opener}\n\nClaiming the profile lets ${toGuardian ? 'your family' : 'you'} review the playing information, request corrections, and add stats, a profile photo and highlight film.\n\nClaim ${possessive} free profile:\n${link}`;
    if (pub) body += `\n\nView the published ranking:\n${pub.url}`;
    body += `\n\nNo purchase is required to claim the profile. ${pub ? 'Claiming or purchasing a membership does not change a ranking.\n\n' : ''}Reply if you need help finding the profile or completing the claim.\n\nStephanie\nProspect Watch\n${CONTACT}`;
  }
  if (channel === 'email' && opts.includeFooter) body += `\n\n${String(ctx.marketingFooter).trim()}`;
  // Never cut a personal link, proof, or mandatory text to squeeze into a DM.
  if (channel === 'dm' && [...body].length > 700) reasons.push('DM exceeds 700 characters. Use the existing verified short link or reduce optional details; never truncate a link.');
  return result(subject, body);
}

export { VERSION, SPORT_WORD, sportWord, buildClaimUrl, safeClaimUrl, safeRankingUrl, render };
