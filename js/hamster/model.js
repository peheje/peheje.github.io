export const HAMSTER_STATE_VERSION = 7;

const stageThresholds = [0, 4, 10];

function safeCount(value) {
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

function safeRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

export function relationshipStage(relationshipCount) {
  const count = safeCount(relationshipCount);
  let stage = 0;

  stageThresholds.forEach((threshold, index) => {
    if (count >= threshold) stage = index;
  });

  return stage;
}

export function createHamsterState(now = Date.now()) {
  return {
    version: HAMSTER_STATE_VERSION,
    createdAt: now,
    updatedAt: now,
    lastSeenAt: null,
    lastEncounterId: null,
    lastEncounterUnread: false,
    encounterCount: 0,
    relationshipCount: 0,
    activeQuestId: null,
    activeQuestExpiresAt: null,
    completedQuestIds: {},
    keepsakes: {},
    shelf: {},
    choices: {},
    secrets: {},
    eventCounts: {},
    lastEventAtByEvent: {},
    pageVisits: {},
    seenEncounterIds: {},
    lastEncounterAtByEvent: {},
    lastRelationshipAtByEvent: {},
  };
}

export function normalizeHamsterState(value, now = Date.now()) {
  const source = safeRecord(value);
  const initial = createHamsterState(now);

  return {
    ...initial,
    createdAt: Number.isFinite(source.createdAt) ? source.createdAt : now,
    updatedAt: Number.isFinite(source.updatedAt) ? source.updatedAt : now,
    lastSeenAt: Number.isFinite(source.lastSeenAt) ? source.lastSeenAt : null,
    lastEncounterId: typeof source.lastEncounterId === "string" ? source.lastEncounterId : null,
    lastEncounterUnread: source.lastEncounterUnread === true,
    encounterCount: safeCount(source.encounterCount),
    relationshipCount: safeCount(source.relationshipCount),
    activeQuestId: typeof source.activeQuestId === "string" ? source.activeQuestId : null,
    activeQuestExpiresAt: Number.isFinite(source.activeQuestExpiresAt) ? source.activeQuestExpiresAt : null,
    completedQuestIds: { ...safeRecord(source.completedQuestIds) },
    keepsakes: { ...safeRecord(source.keepsakes) },
    shelf: { ...safeRecord(source.shelf) },
    choices: { ...safeRecord(source.choices) },
    secrets: { ...safeRecord(source.secrets) },
    eventCounts: { ...safeRecord(source.eventCounts) },
    lastEventAtByEvent: { ...safeRecord(source.lastEventAtByEvent) },
    pageVisits: normalizePageVisits(source.pageVisits),
    seenEncounterIds: { ...safeRecord(source.seenEncounterIds) },
    lastEncounterAtByEvent: { ...safeRecord(source.lastEncounterAtByEvent) },
    lastRelationshipAtByEvent: { ...safeRecord(source.lastRelationshipAtByEvent) },
  };
}

function normalizePageVisits(rawVisits) {
  const visits = { ...safeRecord(rawVisits) };
  if (Object.prototype.hasOwnProperty.call(visits, "/weather.html")) {
    visits["/weather/"] = safeCount(visits["/weather/"]) + safeCount(visits["/weather.html"]);
    delete visits["/weather.html"];
  }
  return visits;
}

function cooldownElapsed(lastAt, cooldownMs, now) {
  return !Number.isFinite(lastAt) || now - lastAt >= cooldownMs;
}

function candidateWeight(candidate) {
  return Number.isFinite(candidate.weight) && candidate.weight > 0 ? candidate.weight : 1 + safeCount(candidate.priority);
}

function chooseCandidate(candidates, state, random, weighted) {
  // A line is a discovery, not a deck to cycle through. Old saved history counts.
  let unseen = candidates.filter((candidate) => !state.seenEncounterIds[candidate.id]);
  if (unseen.length === 0) return null;
  // Dated lines (nightly ones) offer only the newest night, never an older backlog.
  // Lines marked allowBacklog (nightly extras) stay in the pool either way.
  const dated = (candidate) => Number.isFinite(candidate.availableFrom) && !candidate.allowBacklog;
  const newest = Math.max(...unseen.map((candidate) => (dated(candidate) ? candidate.availableFrom : -Infinity)));
  if (Number.isFinite(newest)) {
    unseen = unseen.filter((candidate) => !dated(candidate) || candidate.availableFrom === newest);
  }
  const roll = Math.min(0.999999, Math.max(0, random()));

  if (weighted) {
    // Deliberate visits are a weighted draw, heaviest first, so a low roll
    // still means "the most likely line" and tests stay readable.
    const pool = [...unseen].sort((a, b) => candidateWeight(b) - candidateWeight(a));
    const total = pool.reduce((sum, candidate) => sum + candidateWeight(candidate), 0);
    let target = roll * total;
    for (const candidate of pool) {
      target -= candidateWeight(candidate);
      if (target < 0) return candidate;
    }
    return pool[pool.length - 1];
  }

  // Event reactions (quest endings, milestones) stay predictable.
  const highestPriority = Math.max(...unseen.map((candidate) => safeCount(candidate.priority)));
  const pool = unseen.filter((candidate) => safeCount(candidate.priority) === highestPriority);
  return pool[Math.floor(roll * pool.length)] || null;
}

export function recordHamsterEvent(stateValue, event, options) {
  const {
    catalog,
    policies = {},
    now = Date.now(),
    random = Math.random,
    ignoreDisplayCooldown = false,
  } = options;
  const state = normalizeHamsterState(stateValue, now);
  const type = typeof event?.type === "string" ? event.type : "unknown";
  const page = typeof event?.page === "string" ? event.page : "";
  const detail = safeRecord(event?.detail);
  const eventCount = safeCount(state.eventCounts[type]) + 1;

  state.updatedAt = now;
  state.lastSeenAt = now;
  if (state.activeQuestId && Number.isFinite(state.activeQuestExpiresAt) && now >= state.activeQuestExpiresAt) {
    state.activeQuestId = null;
    state.activeQuestExpiresAt = null;
  }
  state.eventCounts[type] = eventCount;
  state.lastEventAtByEvent[type] = now;

  if (type === "page.viewed" && page) {
    state.pageVisits[page] = safeCount(state.pageVisits[page]) + 1;
  }

  const policy = policies[type] || {};
  const displayCooldownMs = safeCount(policy.displayCooldownMs);
  const cooldownEvents = policy.sharedCooldownEvents || [type];
  const bypassDisplayCooldown = policy.bypassCooldownWithActiveQuest && state.activeQuestId;
  if (!bypassDisplayCooldown && !ignoreDisplayCooldown && cooldownEvents.some((key) => !cooldownElapsed(state.lastEncounterAtByEvent[key], displayCooldownMs, now))) {
    return { state, encounter: null };
  }

  const stage = relationshipStage(state.relationshipCount);
  const candidates = catalog.filter((candidate) => {
    if (candidate.event !== type || safeCount(candidate.stage) > stage) return false;
    if (candidate.page && candidate.page !== page) return false;
    if (safeCount(candidate.minAgeMs) > now - state.createdAt) return false;
    if (Number.isFinite(candidate.availableFrom) && now < candidate.availableFrom) return false;
    if (Number.isFinite(candidate.availableUntil) && now >= candidate.availableUntil) return false;
    if (safeCount(candidate.minDistinctPages) > Object.keys(state.pageVisits).length) return false;
    if (candidate.requiresEvent) {
      const requiredCount = safeCount(state.eventCounts[candidate.requiresEvent]);
      const requiredAt = state.lastEventAtByEvent[candidate.requiresEvent];
      if (requiredCount < Math.max(1, safeCount(candidate.minRequiredEventCount))) return false;
      if (!Number.isFinite(requiredAt)) return false;
      if (now - requiredAt < safeCount(candidate.minTimeSinceRequiredEventMs)) return false;
    }
    if (candidate.requiresCompletedQuest) {
      const completedAt = state.completedQuestIds[candidate.requiresCompletedQuest];
      if (!Number.isFinite(completedAt)) return false;
      if (now - completedAt < safeCount(candidate.minTimeSinceCompletedQuestMs)) return false;
    }
    if (candidate.requiresKeepsake && !state.keepsakes[candidate.requiresKeepsake]) return false;
    if (candidate.requiresChoice) {
      const picked = safeRecord(state.choices[candidate.requiresChoice.id]);
      if (picked.option !== candidate.requiresChoice.option || !Number.isFinite(picked.at)) return false;
      if (now - picked.at < safeCount(candidate.minTimeSinceChoiceMs)) return false;
    }
    if (candidate.startsQuest) {
      if (state.activeQuestId) return false;
      if (state.completedQuestIds[candidate.startsQuest]) return false;
    }
    if (candidate.requiresActiveQuest && state.activeQuestId !== candidate.requiresActiveQuest) return false;
    if (safeCount(candidate.minDurationMs) > safeCount(detail.durationMs)) return false;
    if (candidate.detailEquals && Object.entries(candidate.detailEquals).some(([key, value]) => detail[key] !== value)) return false;
    if (safeCount(candidate.minRelationshipCount) > state.relationshipCount) return false;
    if (Number.isFinite(candidate.maxRelationshipCount) && state.relationshipCount > candidate.maxRelationshipCount) return false;
    if (safeCount(candidate.minEventCount) > eventCount) return false;
    if (Number.isFinite(candidate.maxEventCount) && eventCount > candidate.maxEventCount) return false;
    return true;
  });

  if (candidates.length === 0) {
    return { state, encounter: null };
  }

  const encounter = chooseCandidate(candidates, state, random, policy.weightedChoice === true);
  if (!encounter) return { state, encounter: null };
  state.encounterCount += 1;
  state.lastEncounterId = encounter.id;
  state.lastEncounterUnread = encounter.presentation === "cameo";
  state.seenEncounterIds[encounter.id] = safeCount(state.seenEncounterIds[encounter.id]) + 1;
  state.lastEncounterAtByEvent[type] = now;

  if (encounter.startsQuest) {
    state.activeQuestId = encounter.startsQuest;
    state.activeQuestExpiresAt = safeCount(encounter.questExpiresAfterMs) > 0 ? now + safeCount(encounter.questExpiresAfterMs) : null;
  }
  if (encounter.completesQuest) {
    state.completedQuestIds[encounter.completesQuest] = now;
    if (state.activeQuestId === encounter.completesQuest) {
      state.activeQuestId = null;
      state.activeQuestExpiresAt = null;
    }
    if (encounter.awardsKeepsake) state.keepsakes[encounter.awardsKeepsake] = now;
    // Nightly keepsakes outlive the file that described them.
    if (encounter.awardsKeepsake && encounter.keepsakeDetails) {
      const { name, description } = encounter.keepsakeDetails;
      state.shelf[encounter.awardsKeepsake] = { name, description, at: now };
    }
  }

  const relationshipCooldownMs = safeCount(policy.relationshipCooldownMs);
  if (cooldownElapsed(state.lastRelationshipAtByEvent[type], relationshipCooldownMs, now)) {
    state.relationshipCount += 1;
    state.lastRelationshipAtByEvent[type] = now;
  }

  return {
    state,
    encounter: {
      ...encounter,
      event: type,
      eventCount,
      relationshipStage: relationshipStage(state.relationshipCount),
    },
  };
}

// Saves the visitor's answer to a question line. The first answer stands.
export function recordHamsterChoice(stateValue, encounter, optionIndex, now = Date.now()) {
  const state = normalizeHamsterState(stateValue, now);
  const option = encounter?.choice?.options?.[optionIndex];
  if (!option || state.choices[encounter.id]) return state;
  state.choices[encounter.id] = {
    option: optionIndex,
    label: option.label,
    question: encounter.text,
    reply: option.reply,
    at: now,
  };
  state.updatedAt = now;
  return state;
}
