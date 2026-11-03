import {isAccountGame} from '@/modules/Save/accountGame';
import type { Difficulty, GrammarFocus, SpeechSound } from "@/modules/Speaking/contracts";
import { ROOM_SLOT_COUNT } from "@/modules/Room/floorSpots";
import { normalizeAdventureLedger, mergeAdventureCredit, type AdventureLedger } from "./adventureWallet";
import { readSnapshot, writeSnapshot } from "./saveSafety";
import {normalizeSpeakingLevel,legacySpeakingLevel,type SpeakingLevel} from '@/modules/Speaking/speakingLevels';
import {normalizePlayerProfile,type PlayerProfile} from './playerProfile';
import {normalizeSpeakingHealthProgress,recordSpeakingHealthAnswer,mergeSpeakingHealthSave,type SpeakingHealthProgress} from './speakingHealth';
import {meaningfulAttempt} from '@/modules/Speaking/repeatAfterModel';
import {normalizePhraseProgress,type PhraseProgress} from '@/modules/PhraseAdventure/content.mjs';
import {mergePhraseProgressSave} from './phraseAdventureProgress';

export type CaptureRecord = {
  pokemonId: number;
  name: string;
  image: string;
  firstCapturedAt: string;
  lastCapturedAt: string;
  totalCaptures: number;
};

export type Settings = {
  chineseAssistance?: boolean;
  speakingLevel?: SpeakingLevel;
  microphoneVolume: number;
  music: boolean;
  soundEffects: boolean;
};

export type SaveData = {
  phraseAdventure?:PhraseProgress;
  player?: PlayerProfile | null;
  adventureWallet?: AdventureLedger;
  captures: CaptureRecord[];
  settings: Settings;
  learning: LearningProgress;
  learner: LearnerProfile;
  missions: MissionProgress;
  rescue: RescueProgress;
  cultivation: CultivationProgress;
  reading: ReadingProgress;
  schoolCourse: SchoolCourseProgress;
  grammarQuest: GrammarQuestProgress;
  room: RoomProgress;
  updatedAt: string | null;
};

export type RoomProgress = {
  /** Derived display value; player remains the saved source of truth. */
  heroGender?: 'boy'|'girl';
  theme: string;
  unlockedThemeIds: string[];
  outfit: string;
  hat: string;
  avatarId: string;
  islandArmor?: "waterfall-jade-armor" | null;
  preIslandArmorAvatarId?: string | null;
  unlockedAvatarIds: string[];
  unlockedAccessoryIds: string[];
  accessories: {
    head: string | null;
    hand: string | null;
    back: string | null;
    aura: string | null;
    shoes?: string | null;
  };
  unlockedDecorationIds: string[];
  decorations: string[];
  decorationLayouts?: Record<string, string[]>;
  companionId: string | null;
};

export type SaveSlot = 1 | 2 | 3 | "test";

export type SaveSlotSummary = {
  slot: SaveSlot;
  isEmpty: boolean;
  captures: number;
  level: string;
  updatedAt: string | null;
};

export type LearningProgress = {
  skillPoints: number;
  correctAnswers: number;
  attempts: number;
  recentQuestionIds: string[];
  recentPerformance: number[];
};

export type LearnerProfile = {
  knownWords: string[];
  spokenWordStats: Record<string, SpokenWordRecord>;
  recentUtterances: SpokenUtterance[];
  grammar: Record<"past_tense" | "pronouns", { attempts: number; correct: number }>;
  pronunciationNeeds: Record<SpeechSound, number>;
  longestSpeakingSeconds: number;
  totalSpeakingSeconds: number;
  answersObserved: number;
  favoriteTheme: "pokemon";
};

export type SpokenWordRecord = {
  totalUses: number;
  successfulUses: number;
  firstSeenAt: string;
  lastSeenAt: string;
};

export type SpokenUtterance = {
  at: string;
  source: string;
  text?: string;
  words: string[];
  correct: boolean;
  speakingSupport?: 'independent'|'hint'|'model';
};

export type MissionProgress = {
  completed: Record<string, number>;
  inventory: Record<string, number>;
  recentTurnIds: string[];
};

export type RescueProgress = {
  completed: Record<string, number>;
  targetWordEncounters: Record<string, number>;
  recentQuestIds: string[];
};

export type CultivationProgress = {
  speakingHealth?: SpeakingHealthProgress;
  completed: Record<string, number>;
  inventory: Record<string, number>;
  targetWordEncounters: Record<string, number>;
  recentQuestIds: string[];
};

export type LearningAssessment = {
  /** Local authored speaking metadata; never supplied by the answer model. */
  speakingQuestionId?: string;
  speakingLevel?: number;
  correct: boolean;
  speakingSupport?: 'independent'|'hint'|'model';
  answerLevel: number;
  durationSeconds?: number;
  observedVocabulary?: string[];
  heardText?: string;
  source?: string;
  grammarFocus?: GrammarFocus;
  grammarResult?: "correct" | "needs_practice" | "not_observed";
  pronunciationNeeds?: SpeechSound[];
};

export type ReadingProgress = {
  completedPassages: Record<string, number>;
  friendshipBadges: Record<string, boolean>;
  contentVersion: number;
};

export type SchoolCourseProgress = {
  completedLessons: Record<string, number>;
};

export type GrammarGradeStats = {
  attempts: number;
  correct: number;
};

export type GrammarQuestProgress = {
  completedUnits: Record<string, number>;
  gradeStats: Record<"1" | "2", GrammarGradeStats>;
};

const LEGACY_SAVE_KEY = "pokemon-adventure-save-v1";
const ACTIVE_SLOT_KEY = "pokemon-adventure-active-slot";
const slotKey = (slot: SaveSlot) => {if(isAccountGame()&&slot!==1)throw Error('This save belongs to a different adventure');return `pokemon-adventure-save-v2-slot-${slot}`;};
const failedSlots = new Set<SaveSlot>();

function isSaveSnapshot(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const data = value as Record<string, unknown>;
  if (!Array.isArray(data.captures)) return false;
  for (const key of ["settings", "learning", "learner", "missions", "rescue", "cultivation", "reading", "schoolCourse", "grammarQuest", "room"]) {
    if (data[key] !== undefined && (!data[key] || typeof data[key] !== "object" || Array.isArray(data[key]))) return false;
  }
  try { normalizeSave(data as Partial<SaveData>); return true; } catch { return false; }
}

export const DEFAULT_SAVE: SaveData = {
  phraseAdventure:normalizePhraseProgress(null),
  player: null,
  captures: [],
  settings: { chineseAssistance:false, speakingLevel:1, microphoneVolume: 1, music: true, soundEffects: true },
  learning: { skillPoints: 0, correctAnswers: 0, attempts: 0, recentQuestionIds: [], recentPerformance: [] },
  learner: {
    knownWords: [],
    spokenWordStats: {},
    recentUtterances: [],
    grammar: { past_tense: { attempts: 0, correct: 0 }, pronouns: { attempts: 0, correct: 0 } },
    pronunciationNeeds: { th: 0, r: 0, l: 0 },
    longestSpeakingSeconds: 0,
    totalSpeakingSeconds: 0,
    answersObserved: 0,
    favoriteTheme: "pokemon",
  },
  missions: { completed: {}, inventory: {}, recentTurnIds: [] },
  rescue: { completed: {}, targetWordEncounters: {}, recentQuestIds: [] },
  cultivation: { completed: {}, inventory: {}, targetWordEncounters: {}, recentQuestIds: [], speakingHealth:{version:1,credits:{}} },
  reading: { completedPassages: {}, friendshipBadges: {}, contentVersion: 2 },
  schoolCourse: { completedLessons: {} },
  grammarQuest: {
    completedUnits: {},
    gradeStats: { "1": { attempts: 0, correct: 0 }, "2": { attempts: 0, correct: 0 } },
  },
  room: {
    theme: "sunny",
    unlockedThemeIds: ["sunny"],
    outfit: "green",
    hat: "cap",
    avatarId: "forest-explorer",
    unlockedAvatarIds: ["forest-explorer"],
    unlockedAccessoryIds: ["leaf-headband"],
    accessories: { head: null, hand: null, back: null, aura: null },
    unlockedDecorationIds: [],
    decorations: Array(ROOM_SLOT_COUNT).fill("none"),
    companionId: null,
  },
  updatedAt: null,
};

function normalizeReadingScores(scores: unknown): Record<string, number> {
  if (!scores || typeof scores !== "object") return {};
  return Object.fromEntries(
    Object.entries(scores).map(([passageId, value]) => [
      passageId,
      Math.min(5, Math.max(0, typeof value === "number" ? Math.round(value) : 0)),
    ]),
  );
}

const ORIGINAL_READING_IDS = new Set([
  "g1-pikachu-berry", "g1-squirtle-rain", "g1-charmander-light", "g1-eevee-nap",
  "g2-bulbasaur-garden", "g2-piplup-bridge", "g2-jigglypuff-song", "g2-pikachu-kite",
  "g3-lucario-echo", "g3-squirtle-reservoir", "g3-eevee-choice", "g3-charizard-storm",
]);

function migrateReadingScores(scores: Record<string, number>, contentVersion: number | undefined): Record<string, number> {
  if ((contentVersion ?? 1) >= 2) return scores;
  return Object.fromEntries(Object.entries(scores).map(([passageId, score]) => {
    if (score < 2 || ORIGINAL_READING_IDS.has(passageId)) return [passageId, score];
    return [passageId, passageId.startsWith("g3-") ? Math.max(score, 4) : Math.max(score, 3)];
  }));
}

function normalizeSave(parsed: Partial<SaveData> | null): SaveData {
  return {
    phraseAdventure:normalizePhraseProgress(parsed?.phraseAdventure),
    player: normalizePlayerProfile(parsed?.player),
    captures: Array.isArray(parsed?.captures) ? parsed.captures : [],
    settings: { ...DEFAULT_SAVE.settings, ...(parsed?.settings ?? {}), chineseAssistance:parsed?.settings?.chineseAssistance===true, speakingLevel:normalizeSpeakingLevel(parsed?.settings?.speakingLevel,parsed?.updatedAt?legacySpeakingLevel(1):1) },
    learning: {
      ...DEFAULT_SAVE.learning,
      ...(parsed?.learning ?? {}),
      recentQuestionIds: Array.isArray(parsed?.learning?.recentQuestionIds)
        ? parsed.learning.recentQuestionIds
        : [],
      recentPerformance: Array.isArray(parsed?.learning?.recentPerformance)
        ? parsed.learning.recentPerformance.filter((value) => typeof value === "number").slice(-12)
        : [],
    },
    learner: {
      ...DEFAULT_SAVE.learner,
      ...(parsed?.learner ?? {}),
      knownWords: Array.isArray(parsed?.learner?.knownWords) ? parsed.learner.knownWords : [],
      spokenWordStats: parsed?.learner?.spokenWordStats && typeof parsed.learner.spokenWordStats === "object"
        ? parsed.learner.spokenWordStats
        : {},
      recentUtterances: Array.isArray(parsed?.learner?.recentUtterances)
        ? parsed.learner.recentUtterances.slice(-40)
        : [],
      grammar: {
        past_tense: { ...DEFAULT_SAVE.learner.grammar.past_tense, ...(parsed?.learner?.grammar?.past_tense ?? {}) },
        pronouns: { ...DEFAULT_SAVE.learner.grammar.pronouns, ...(parsed?.learner?.grammar?.pronouns ?? {}) },
      },
      pronunciationNeeds: { ...DEFAULT_SAVE.learner.pronunciationNeeds, ...(parsed?.learner?.pronunciationNeeds ?? {}) },
    },
    missions: {
      completed: parsed?.missions?.completed && typeof parsed.missions.completed === "object" ? parsed.missions.completed : {},
      inventory: parsed?.missions?.inventory && typeof parsed.missions.inventory === "object" ? parsed.missions.inventory : {},
      recentTurnIds: Array.isArray(parsed?.missions?.recentTurnIds) ? parsed.missions.recentTurnIds : [],
    },
    rescue: {
      completed: parsed?.rescue?.completed && typeof parsed.rescue.completed === "object" ? parsed.rescue.completed : {},
      targetWordEncounters: parsed?.rescue?.targetWordEncounters && typeof parsed.rescue.targetWordEncounters === "object" ? parsed.rescue.targetWordEncounters : {},
      recentQuestIds: Array.isArray(parsed?.rescue?.recentQuestIds) ? parsed.rescue.recentQuestIds : [],
    },
    cultivation: {
      speakingHealth: normalizeSpeakingHealthProgress(parsed?.cultivation?.speakingHealth),
      completed: parsed?.cultivation?.completed && typeof parsed.cultivation.completed === "object" ? parsed.cultivation.completed : {},
      inventory: parsed?.cultivation?.inventory && typeof parsed.cultivation.inventory === "object" ? parsed.cultivation.inventory : {},
      targetWordEncounters: parsed?.cultivation?.targetWordEncounters && typeof parsed.cultivation.targetWordEncounters === "object" ? parsed.cultivation.targetWordEncounters : {},
      recentQuestIds: Array.isArray(parsed?.cultivation?.recentQuestIds) ? parsed.cultivation.recentQuestIds : [],
    },
    adventureWallet: normalizeAdventureLedger(parsed?.adventureWallet),
    reading: {
      completedPassages: migrateReadingScores(
        normalizeReadingScores(parsed?.reading?.completedPassages),
        parsed?.reading?.contentVersion,
      ),
      friendshipBadges: parsed?.reading?.friendshipBadges && typeof parsed.reading.friendshipBadges === "object"
        ? parsed.reading.friendshipBadges
        : {},
      contentVersion: 2,
    },
    schoolCourse: {
      completedLessons: parsed?.schoolCourse?.completedLessons && typeof parsed.schoolCourse.completedLessons === "object"
        ? normalizeReadingScores(parsed.schoolCourse.completedLessons)
        : {},
    },
    grammarQuest: {
      completedUnits: parsed?.grammarQuest?.completedUnits && typeof parsed.grammarQuest.completedUnits === "object"
        ? normalizeReadingScores(parsed.grammarQuest.completedUnits)
        : {},
      gradeStats: {
        "1": {
          attempts: Math.max(0, Math.round(parsed?.grammarQuest?.gradeStats?.["1"]?.attempts ?? 0)),
          correct: Math.max(0, Math.round(parsed?.grammarQuest?.gradeStats?.["1"]?.correct ?? 0)),
        },
        "2": {
          attempts: Math.max(0, Math.round(parsed?.grammarQuest?.gradeStats?.["2"]?.attempts ?? 0)),
          correct: Math.max(0, Math.round(parsed?.grammarQuest?.gradeStats?.["2"]?.correct ?? 0)),
        },
      },
    },
    room: {
      theme: typeof parsed?.room?.theme === "string" ? parsed.room.theme : DEFAULT_SAVE.room.theme,
      unlockedThemeIds: Array.from(new Set(["sunny", ...(Array.isArray(parsed?.room?.unlockedThemeIds) ? parsed.room.unlockedThemeIds.filter((id): id is string => typeof id === "string") : [typeof parsed?.room?.theme === "string" ? parsed.room.theme : "sunny"])])),
      outfit: typeof parsed?.room?.outfit === "string" ? parsed.room.outfit : DEFAULT_SAVE.room.outfit,
      hat: typeof parsed?.room?.hat === "string" ? parsed.room.hat : DEFAULT_SAVE.room.hat,
      avatarId: typeof parsed?.room?.avatarId === "string" ? parsed.room.avatarId : DEFAULT_SAVE.room.avatarId,
      islandArmor: parsed?.room?.islandArmor === "waterfall-jade-armor" ? "waterfall-jade-armor" : null,
      preIslandArmorAvatarId: typeof parsed?.room?.preIslandArmorAvatarId === "string" ? parsed.room.preIslandArmorAvatarId : null,
      unlockedAvatarIds: Array.isArray(parsed?.room?.unlockedAvatarIds)
        ? Array.from(new Set(["forest-explorer", ...parsed.room.unlockedAvatarIds.filter((item): item is string => typeof item === "string")]))
        : [...DEFAULT_SAVE.room.unlockedAvatarIds],
      unlockedAccessoryIds: Array.isArray(parsed?.room?.unlockedAccessoryIds)
        ? Array.from(new Set(["leaf-headband", ...parsed.room.unlockedAccessoryIds.filter((item): item is string => typeof item === "string")]))
        : [...DEFAULT_SAVE.room.unlockedAccessoryIds],
      accessories: {
        shoes: typeof parsed?.room?.accessories?.shoes === "string" ? parsed.room.accessories.shoes : null,
        head: typeof parsed?.room?.accessories?.head === "string" ? parsed.room.accessories.head : null,
        hand: typeof parsed?.room?.accessories?.hand === "string" ? parsed.room.accessories.hand : null,
        back: typeof parsed?.room?.accessories?.back === "string" ? parsed.room.accessories.back : null,
        aura: typeof parsed?.room?.accessories?.aura === "string" ? parsed.room.accessories.aura : null,
      },
      unlockedDecorationIds: Array.isArray(parsed?.room?.unlockedDecorationIds)
        ? Array.from(new Set([
          ...parsed.room.unlockedDecorationIds.filter((item): item is string => typeof item === "string"),
          ...(Array.isArray(parsed?.room?.decorations) ? parsed.room.decorations.filter((item): item is string => typeof item === "string" && item !== "none") : []),
        ]))
        : Array.from(new Set(Array.isArray(parsed?.room?.decorations) ? parsed.room.decorations.filter((item): item is string => typeof item === "string" && item !== "none") : [])),
      decorations: Array.isArray(parsed?.room?.decorations)
        ? Array.from({ length: ROOM_SLOT_COUNT }, (_, index) => { const id = parsed?.room?.decorations?.[index]; return typeof id === "string" ? id : "none"; })
        : [...DEFAULT_SAVE.room.decorations],
      decorationLayouts: Object.fromEntries(Object.keys(parsed?.room?.decorationLayouts ?? {}).filter(theme => /^[a-z][a-z0-9-]{0,63}$/.test(theme)).flatMap(theme => {
        const entries = parsed?.room?.decorationLayouts?.[theme];
        return Array.isArray(entries) ? [[theme, Array.from({length: ROOM_SLOT_COUNT}, (_, index) => typeof entries[index] === "string" ? entries[index] : "none")]] : [];
      })),
      companionId: typeof parsed?.room?.companionId === "string" ? parsed.room.companionId : null,
    },
    updatedAt: typeof parsed?.updatedAt === "string" ? parsed.updatedAt : null,
  };
}

export function loadActiveSlot(): SaveSlot {
  if (typeof window === "undefined"||isAccountGame()) return 1;
  let slot: string | null = null;
  try { slot = localStorage.getItem(ACTIVE_SLOT_KEY); } catch { return 1; }
  if (slot === "test") return "test";
  return slot === "2" ? 2 : slot === "3" ? 3 : 1;
}

export function selectSaveSlot(slot: SaveSlot): void {
  if(isAccountGame()){if(slot!==1)throw Error("Only the account adventure is available");return;}
  localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
}

// Only call after an explicit New adventure confirmation. Never normalize,
// repair, or replace an existing slot while showing a slot picker.
export function initializeEmptySaveSlot(slot: SaveSlot, storage: Pick<Storage,"getItem"|"setItem"|"removeItem"> = localStorage): boolean {
  if (![1,2,3,"test"].includes(slot)) throw Error("Invalid save slot");
  const key=slotKey(slot);
  if (storage.getItem(key)!==null) return false;
  const prior=storage.getItem(key+'.backup')??(slot===1?storage.getItem(LEGACY_SAVE_KEY):null);
  if (prior!==null) {
    // Keep the exact legacy original; a damaged legacy save is not empty.
    writeSnapshot(storage,key,prior,isSaveSnapshot);
  } else {
    const next={...structuredClone(DEFAULT_SAVE),updatedAt:new Date().toISOString()};
    writeSnapshot(storage,key,JSON.stringify(next),isSaveSnapshot);
  }
  return true;
}

export function loadSave(slot: SaveSlot = loadActiveSlot()): SaveData {
  if (typeof window === "undefined") return DEFAULT_SAVE;
  try {
    let stored = readSnapshot(localStorage, slotKey(slot), isSaveSnapshot).raw;
    if (!stored && slot === 1) {
      // A damaged current save must never be replaced by a stale legacy save.
      if (!localStorage.getItem(slotKey(1))) {
        const legacy = localStorage.getItem(LEGACY_SAVE_KEY);
        if (legacy && isSaveSnapshot(JSON.parse(legacy))) { stored = legacy; writeSnapshot(localStorage, slotKey(1), stored, isSaveSnapshot); }
      }
    }
    return normalizeSave(JSON.parse(stored ?? "null") as Partial<SaveData> | null);
  } catch {
    return DEFAULT_SAVE;
  }
}

export function listSaveSlots(): SaveSlotSummary[] {
  if (typeof window === "undefined") return [];
  return ((isAccountGame()?[1]:[1, 2, 3, "test"]) as SaveSlot[]).map((slot) => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(slotKey(slot)) || (slot === 1 ? localStorage.getItem(LEGACY_SAVE_KEY) : null); } catch {}
    const save = loadSave(slot);
    return {
      slot,
      isEmpty: !stored,
      captures: save.captures.length,
      level: learningLevelName(save.learning),
      updatedAt: save.updatedAt,
    };
  });
}

export function rememberQuestions(save: SaveData, questionIds: string[]): SaveData {
  return {
    ...save,
    learning: {
      ...save.learning,
      recentQuestionIds: [...questionIds, ...save.learning.recentQuestionIds]
        .filter((id, index, all) => all.indexOf(id) === index)
        .slice(0, 15),
    },
  };
}

export function learningDifficulty(progress: LearningProgress): Difficulty {
  if (progress.recentPerformance.length >= 5) {
    const average = progress.recentPerformance.reduce((total, value) => total + value, 0) / progress.recentPerformance.length;
    if (average >= 2.35) return 3;
    if (average >= 1.35) return 2;
    return 1;
  }
  if (progress.skillPoints >= 24) return 3;
  if (progress.skillPoints >= 9) return 2;
  return 1;
}

export function learningLevelName(progress: LearningProgress): string {
  const difficulty = learningDifficulty(progress);
  return difficulty === 1 ? "Sprout" : difficulty === 2 ? "Trainer" : "Explorer";
}

export function recordLearningAnswer(
  save: SaveData,
  assessment: LearningAssessment,
): SaveData {
  const quality = Math.min(3, Math.max(1, Math.round(assessment.answerLevel)));
  const independent=assessment.speakingSupport!=='hint'&&assessment.speakingSupport!=='model';
  const performance = assessment.correct ? quality : 0;
  const duration = Math.min(180, Math.max(0, assessment.durationSeconds ?? 0));
  const vocabulary = [
    ...(assessment.observedVocabulary ?? []),
    ...(assessment.heardText?.match(/[A-Za-z]+(?:['-][A-Za-z]+)*/g) ?? []),
  ]
    .map((word) => word.toLowerCase().replace(/[^a-z'-]/g, "").trim())
    .filter((word) => word.length > 0)
    .filter((word, index, all) => all.indexOf(word) === index);
  const utteranceText = assessment.heardText?.trim().replace(/\s+/g, " ").slice(0, 240) ?? "";
  const now = new Date().toISOString();
  const spokenWordStats = { ...save.learner.spokenWordStats };
  for (const word of vocabulary) {
    const previous = spokenWordStats[word];
    spokenWordStats[word] = {
      totalUses: (previous?.totalUses ?? 0) + 1,
      successfulUses: (previous?.successfulUses ?? 0) + (assessment.correct ? 1 : 0),
      firstSeenAt: previous?.firstSeenAt ?? now,
      lastSeenAt: now,
    };
  }
  const grammar = {
    past_tense: { ...save.learner.grammar.past_tense },
    pronouns: { ...save.learner.grammar.pronouns },
  };
  if (assessment.grammarFocus && assessment.grammarFocus !== "none" && assessment.grammarResult !== "not_observed") {
    grammar[assessment.grammarFocus].attempts += 1;
    if (assessment.grammarResult === "correct") grammar[assessment.grammarFocus].correct += 1;
  }
  const pronunciationNeeds = { ...save.learner.pronunciationNeeds };
  for (const sound of new Set(assessment.pronunciationNeeds ?? [])) pronunciationNeeds[sound] += 1;
  return {
    ...save,
    learning: {
      ...save.learning,
      attempts: save.learning.attempts + 1,
      correctAnswers: save.learning.correctAnswers + (assessment.correct ? 1 : 0),
      skillPoints: save.learning.skillPoints + (assessment.correct&&independent ? quality : 0),
      recentPerformance: independent?[...save.learning.recentPerformance, performance].slice(-12):save.learning.recentPerformance,
    },
    learner: {
      ...save.learner,
      knownWords: assessment.correct&&independent
        ? [...new Set([...save.learner.knownWords, ...vocabulary])].slice(-1000)
        : save.learner.knownWords,
      spokenWordStats,
      recentUtterances: utteranceText || vocabulary.length
        ? [...save.learner.recentUtterances, {
            at: now,
            source: assessment.source ?? "Speaking",
            text: utteranceText || vocabulary.join(" "),
            words: vocabulary,
            correct: assessment.correct,
            speakingSupport: assessment.speakingSupport==='independent'||assessment.speakingSupport==='hint'||assessment.speakingSupport==='model'?assessment.speakingSupport:undefined,
          }].slice(-40)
        : save.learner.recentUtterances,
      grammar,
      pronunciationNeeds,
      longestSpeakingSeconds: Math.max(save.learner.longestSpeakingSeconds, duration),
      totalSpeakingSeconds: save.learner.totalSpeakingSeconds + duration,
      answersObserved: save.learner.answersObserved + 1,
    },
  };
}

export function recordMissionTurn(save: SaveData, turnId: string, assessment: LearningAssessment): SaveData {
  const next = recordLearningAnswer(save, { ...assessment, source: assessment.source ?? "Life Mission" });
  return {
    ...next,
    missions: {
      ...next.missions,
      recentTurnIds: [turnId, ...next.missions.recentTurnIds.filter((id) => id !== turnId)].slice(0, 15),
    },
  };
}

export function recordRescueTurn(
  save: SaveData,
  questId: string,
  assessment: LearningAssessment,
  targetWords: string[],
): SaveData {
  const next = recordLearningAnswer(save, { ...assessment, source: assessment.source ?? "Rescue Chapter" });
  const targetWordEncounters = { ...next.rescue.targetWordEncounters };
  for (const word of new Set(targetWords.map((item) => item.toLowerCase()))) {
    targetWordEncounters[word] = (targetWordEncounters[word] ?? 0) + 1;
  }
  return {
    ...next,
    rescue: {
      ...next.rescue,
      targetWordEncounters,
      recentQuestIds: [questId, ...next.rescue.recentQuestIds.filter((id) => id !== questId)].slice(0, 12),
    },
  };
}

export function completeRescueQuest(save: SaveData, questId: string, rewardName: string, rewardKind: "item" | "pokemon" = "item"): SaveData {
  return {
    ...save,
    rescue: {
      ...save.rescue,
      completed: { ...save.rescue.completed, [questId]: (save.rescue.completed[questId] ?? 0) + 1 },
    },
    missions: rewardKind === "item" ? {
      ...save.missions,
      inventory: { ...save.missions.inventory, [rewardName]: (save.missions.inventory[rewardName] ?? 0) + 1 },
    } : save.missions,
  };
}

export function recordCultivationTurn(
  save: SaveData,
  questId: string,
  assessment: LearningAssessment,
  targetWords: string[],
): SaveData {
  const next = recordLearningAnswer(save, { ...assessment, source: assessment.source ?? "Immortal Cultivation World" });
  const targetWordEncounters = { ...next.cultivation.targetWordEncounters };
  for (const word of new Set(targetWords.map((item) => item.toLowerCase()))) {
    targetWordEncounters[word] = (targetWordEncounters[word] ?? 0) + 1;
  }
  return {
    ...next,
    cultivation: {
      ...next.cultivation,
      speakingHealth: recordSpeakingHealthAnswer(next.cultivation.speakingHealth,{questionId:assessment.speakingQuestionId,level:assessment.speakingLevel,correct:assessment.correct,spoken:meaningfulAttempt(assessment.heardText)}),
      targetWordEncounters,
      recentQuestIds: [questId, ...next.cultivation.recentQuestIds.filter((id) => id !== questId)].slice(0, 12),
    },
  };
}

export function completeCultivationQuest(save: SaveData, questId: string, rewardName: string): SaveData {
  return {
    ...save,
    cultivation: {
      ...save.cultivation,
      completed: { ...save.cultivation.completed, [questId]: (save.cultivation.completed[questId] ?? 0) + 1 },
      inventory: { ...save.cultivation.inventory, [rewardName]: (save.cultivation.inventory[rewardName] ?? 0) + 1 },
    },
  };
}

export function completeMission(save: SaveData, missionId: string, rewardName: string, rewardKind: "item" | "pokemon" = "item"): SaveData {
  return {
    ...save,
    missions: {
      ...save.missions,
      completed: { ...save.missions.completed, [missionId]: (save.missions.completed[missionId] ?? 0) + 1 },
      inventory: rewardKind === "item"
        ? { ...save.missions.inventory, [rewardName]: (save.missions.inventory[rewardName] ?? 0) + 1 }
        : save.missions.inventory,
    },
  };
}

export function recordReadingResult(save: SaveData, passageId: string, score: number): SaveData {
  const previousBest = Math.min(5, save.reading.completedPassages[passageId] ?? 0);
  const safeScore = Math.min(5, Math.max(0, Math.round(score)));
  const berryReward = Math.max(0, safeScore - previousBest);
  return {
    ...save,
    missions: berryReward > 0 ? {
      ...save.missions,
      inventory: {
        ...save.missions.inventory,
        "Friendship Berry": (save.missions.inventory["Friendship Berry"] ?? 0) + berryReward,
      },
    } : save.missions,
    reading: {
      ...save.reading,
      completedPassages: {
        ...save.reading.completedPassages,
        [passageId]: Math.max(previousBest, safeScore),
      },
    },
  };
}

export function recordReadingFriendship(save: SaveData, passageId: string): SaveData {
  const firstFriendship = !save.reading.friendshipBadges[passageId];
  return {
    ...save,
    missions: firstFriendship ? {
      ...save.missions,
      inventory: {
        ...save.missions.inventory,
        "Friendship Berry": (save.missions.inventory["Friendship Berry"] ?? 0) + 1,
      },
    } : save.missions,
    reading: {
      ...save.reading,
      friendshipBadges: { ...save.reading.friendshipBadges, [passageId]: true },
    },
  };
}

export function recordSchoolCourseResult(save: SaveData, lessonId: string, score: number): SaveData {
  const previousBest = Math.min(4, save.schoolCourse.completedLessons[lessonId] ?? 0);
  const safeScore = Math.min(4, Math.max(0, Math.round(score)));
  const reward = Math.max(0, safeScore - previousBest);
  return {
    ...save,
    missions: reward > 0 ? {
      ...save.missions,
      inventory: {
        ...save.missions.inventory,
        "School Star": (save.missions.inventory["School Star"] ?? 0) + reward,
      },
    } : save.missions,
    schoolCourse: {
      completedLessons: {
        ...save.schoolCourse.completedLessons,
        [lessonId]: Math.max(previousBest, safeScore),
      },
    },
  };
}

export function recordGrammarQuestResult(
  save: SaveData,
  unitId: string,
  grade: 1 | 2,
  score: number,
  total: number,
): SaveData {
  const key = String(grade) as "1" | "2";
  const safeScore = Math.min(total, Math.max(0, Math.round(score)));
  const previousBest = Math.min(total, save.grammarQuest.completedUnits[unitId] ?? 0);
  const firstPass = previousBest < Math.ceil(total * 0.8) && safeScore >= Math.ceil(total * 0.8);
  return {
    ...save,
    missions: firstPass ? {
      ...save.missions,
      inventory: {
        ...save.missions.inventory,
        "Grammar Candy": (save.missions.inventory["Grammar Candy"] ?? 0) + 1,
      },
    } : save.missions,
    grammarQuest: {
      completedUnits: {
        ...save.grammarQuest.completedUnits,
        [unitId]: Math.max(previousBest, safeScore),
      },
      gradeStats: {
        ...save.grammarQuest.gradeStats,
        [key]: {
          attempts: save.grammarQuest.gradeStats[key].attempts + total,
          correct: save.grammarQuest.gradeStats[key].correct + safeScore,
        },
      },
    },
  };
}

export function persistSave(save: SaveData, slot: SaveSlot = loadActiveSlot()): void {
  try {
  let latest:SaveData|null=null;
  try{latest=JSON.parse(localStorage.getItem(slotKey(slot))||'null');}catch{}
  const merged={...mergePhraseProgressSave(mergeSpeakingHealthSave(mergeAdventureCredit(save,latest),latest),latest),player:normalizePlayerProfile(latest?.player)??normalizePlayerProfile(save.player)};
  writeSnapshot(localStorage, slotKey(slot), JSON.stringify({ ...merged, updatedAt: new Date().toISOString() }), isSaveSnapshot);
  failedSlots.delete(slot);
  try{if(typeof window!=='undefined'&&typeof window.dispatchEvent==='function')window.dispatchEvent(new Event('game-speaking-health-change'));}catch{}
  } catch (error) { failedSlots.add(slot); throw error; }
}

// Profile reads never create or migrate a slot. Dedicated writes patch the raw
// selected snapshot so old progress and unknown recovery fields remain intact.
export function readPlayerProfile(slot:SaveSlot,storage:Pick<Storage,'getItem'>=localStorage):PlayerProfile|null{
 if(![1,2,3,'test'].includes(slot))return null;
 try{
  const raw=storage.getItem(slotKey(slot))??storage.getItem(slotKey(slot)+'.backup')??(slot===1?storage.getItem(LEGACY_SAVE_KEY):null);
  return raw?normalizePlayerProfile(JSON.parse(raw)?.player):null;
 }catch{return null;}
}
export function savePlayerProfile(slot:SaveSlot,value:PlayerProfile,storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>=localStorage):SaveData{
 if(![1,2,3,'test'].includes(slot))throw Error('Choose a save first.');
 const player=normalizePlayerProfile(value);if(!player)throw Error('Choose a boy or girl and a nickname of 1–16 letters.');
 const snapshot=readSnapshot(storage,slotKey(slot),isSaveSnapshot);
 if(snapshot.status==='damaged')throw Error('This save needs help. Ask a grown-up. Your progress is unchanged.');
 const raw=snapshot.raw??storage.getItem(slotKey(slot)+'.backup')??(slot===1?storage.getItem(LEGACY_SAVE_KEY):null);
 if(raw!==null&&!isSaveSnapshot(JSON.parse(raw)))throw Error('This save needs help. Your progress is unchanged.');
 const previous=raw?JSON.parse(raw):structuredClone(DEFAULT_SAVE);
 const next={...previous,player,updatedAt:new Date().toISOString()};
 writeSnapshot(storage,slotKey(slot),JSON.stringify(next),isSaveSnapshot);
 return normalizeSave(next);
}

export function saveHealth(slot: SaveSlot = loadActiveSlot()): string {
  try { const status = readSnapshot(localStorage, slotKey(slot), isSaveSnapshot).status; return failedSlots.has(slot) && status !== "damaged" ? "write-failed" : status; } catch { return "unavailable"; }
}

export function exportSlotBackup(slot: SaveSlot): string {
  const snapshot = readSnapshot(localStorage, slotKey(slot), isSaveSnapshot);
  if (!snapshot.raw) throw Error("This slot has no readable save to export.");
  return JSON.stringify({ format: "local-adventure-slot", version: 1, slot, savedAt: new Date().toISOString(), save: JSON.parse(snapshot.raw) });
}

export function inspectSlotBackup(text: string, slot: SaveSlot): SaveData {
  if (text.length > 10_000_000) throw Error("This backup is too large.");
  const data = JSON.parse(text);
  if (data?.format !== "local-adventure-slot" || data.version !== 1 || String(data.slot) !== String(slot) || !isSaveSnapshot(data.save)) {
    throw Error("Choose a valid backup for this same slot. Nothing was changed.");
  }
  return normalizeSave(data.save);
}

export function importSlotBackup(text: string, slot: SaveSlot): void {
  const next = inspectSlotBackup(text, slot);
  writeSnapshot(localStorage, slotKey(slot), JSON.stringify(next), isSaveSnapshot, true);
  failedSlots.delete(slot);
}

export function restoreSlotBackup(slot: SaveSlot): void {
  const text = localStorage.getItem(slotKey(slot) + ".backup");
  if (!text || !isSaveSnapshot(JSON.parse(text))) throw Error("No readable previous save was found.");
  writeSnapshot(localStorage, slotKey(slot), text, isSaveSnapshot, true);
  failedSlots.delete(slot);
}

export function hasPreviousBackup(slot: SaveSlot): boolean {
  try { const text = localStorage.getItem(slotKey(slot) + ".backup"); return !!text && isSaveSnapshot(JSON.parse(text)); } catch { return false; }
}

export function addCapture(save: SaveData, pokemon: {id:number;name:string;slug:string}): SaveData {
  const timestamp = new Date().toISOString();
  const existing = save.captures.find((capture) => capture.pokemonId === pokemon.id);
  const capture: CaptureRecord = existing
    ? { ...existing, lastCapturedAt: timestamp, totalCaptures: existing.totalCaptures + 1 }
    : {
        pokemonId: pokemon.id,
        name: pokemon.name,
        image: `/assets/pokemon/${pokemon.slug}.png`,
        firstCapturedAt: timestamp,
        lastCapturedAt: timestamp,
        totalCaptures: 1,
      };

  return {
    ...save,
    captures: existing
      ? save.captures.map((item) => (item.pokemonId === pokemon.id ? capture : item))
      : [...save.captures, capture],
  };
}

export function resetSave(slot: SaveSlot = loadActiveSlot()): SaveData {
  const empty = normalizeSave(null);
  // An explicit reset is recoverable and cannot resurrect Slot 1's old schema.
  writeSnapshot(localStorage, slotKey(slot), JSON.stringify(empty), isSaveSnapshot, true);
  failedSlots.delete(slot);
  return empty;
}
