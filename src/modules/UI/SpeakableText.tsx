"use client";

type Props = {
  text: string;
  className?: string;
};

const WORD_PATTERN = /([A-Za-z]+(?:['-][A-Za-z]+)*)/g;
const WHOLE_WORD_PATTERN = /^[A-Za-z]+(?:['-][A-Za-z]+)*$/;

const CHILD_FRIENDLY_MEANINGS: Record<string, string> = {
  thirsty: "Thirsty means you want a drink.", tired: "Tired means you need to rest.", hungry: "Hungry means you want food.",
  water: "Water is a drink that helps your body.", drink: "To drink is to have water or juice.", rescue: "To rescue means to help someone who needs help.",
  help: "Help means to do something kind for someone.", safe: "Safe means nothing can hurt you.", warm: "Warm means a little hot and cozy.",
  cold: "Cold means not warm.", dry: "Dry means not wet.", wet: "Wet means covered with water.",
  cloud: "A cloud is soft and white in the sky.", fox: "A fox is a small animal with a fluffy tail.",
  looks: "Looks tells what you can see.", ask: "Ask means to say a question.", offer: "Offer means to give something kindly.",
  lantern: "A lantern is a light you can carry.", bunny: "A bunny is a small rabbit.",
  spring: "A spring is water that comes out of the ground.", leaf: "A leaf grows on a tree.", bird: "A bird is an animal with wings.",
};

function childMeaning(word: string) {
  const clean = word.toLocaleLowerCase();
  return CHILD_FRIENDLY_MEANINGS[clean] ?? `${word} is an English word. Click to hear how it sounds.`;
}

export function speakEnglish(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.72;
  utterance.pitch = 1.02;
  window.speechSynthesis.speak(utterance);
}

export function SpeakableText({ text, className = "" }: Props) {
  return (
    <span className={`speakable-text ${className}`.trim()}>
      {text.split(WORD_PATTERN).map((part, index) => WHOLE_WORD_PATTERN.test(part)
        ? <button className="speakable-word" type="button" onClick={() => speakEnglish(part)} aria-label={`Hear ${part}`} title={childMeaning(part)} key={`${part}-${index}`}>{part}</button>
        : <span key={`punctuation-${index}`}>{part}</span>)}
    </span>
  );
}
