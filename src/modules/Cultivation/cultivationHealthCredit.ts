import {normalizeSpeakingLevel, type SpeakingLevel} from '@/modules/Speaking/speakingLevels';

/** Presentation variants keep the same authored-question credit identity. */
export function canonicalCultivationSpeakingQuestionId(turnId: string): string {
  const authoredId = turnId.replace(/-level-(?:2a|10|[1-9])$/, '');
  // Guided introductions repeat the same fixed question at every saved grade.
  // Friend identity is deliberately not part of this adapter's input or key.
  return authoredId.replace(/^(help-guided-[a-z0-9-]+)-g[1-3]-(\d+)$/, '$1-$2');
}

/** Neutral metadata only; this adapter never judges an answer or writes saves. */
export function cultivationHealthCredit(
  turnId: string,
  level: unknown,
  supportedIntroduction = false,
): {speakingQuestionId: string; speakingLevel: SpeakingLevel} {
  return {
    speakingQuestionId: canonicalCultivationSpeakingQuestionId(turnId),
    // Guided phrases and the first rescue remain beginner tasks even when the
    // parent's saved preference is advanced. The preference itself is untouched.
    speakingLevel: supportedIntroduction ? 1 : normalizeSpeakingLevel(level),
  };
}
