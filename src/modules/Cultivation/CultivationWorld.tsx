"use client";


import {UiText} from "@/modules/UI/GameIcon";
import Image from "next/image";
import { useState } from "react";
import { useMissionRealtime } from "@/modules/Speaking/useMissionRealtime";
import {coinMissionKey} from '@/modules/Speaking/coinMissionKey';
import {CoinVoiceConsent} from '@/modules/Speaking/CoinVoiceConsent';
import type { CultivationProgress, LearningAssessment, SaveSlot } from "@/modules/Save/storage";
import { CULTIVATION_QUESTS, type CultivationQuest } from "@/modules/Cultivation/cultivationContent";
import {palaceQuestsForLevel} from './leveledContent';
import {cultivationHealthCredit} from './cultivationHealthCredit';
import {SPEAKING_LEVELS,supportedSpeakingLevel,type SpeakingLevel} from '@/modules/Speaking/speakingLevels';
import { SpeakableText } from "@/modules/UI/SpeakableText";
import {SpeakingHealthProgress} from '@/modules/UI/SpeakingHealthProgress';
import { orderChoices } from "@/modules/UI/orderChoices";
import { CultivationBeastArt } from "./CultivationBeastArt";
import { PalaceMotion } from "./PalaceMotion";
import {SpeakingWordStudy} from '@/modules/Speaking/SpeakingWordStudy';
import {SpeakingHelp} from '@/modules/Speaking/SpeakingHelp';
import {beginnerChoicePicture} from '@/modules/Speaking/beginnerPictures';
import {QuestionReplay} from '@/modules/Speaking/QuestionReplay';
import {LessonDemonstration} from './LessonDemonstration';
import {lessonDemonstration} from './lessonDemonstrations';
import {ChineseMissionHelp} from './ChineseMissionHelp';
import {MissionPictureClue} from './MissionPictureClue';
import {MissionStoryArtwork} from './MissionStoryArtwork';
import {hasMissionStoryArt,missionStoryArt,missionStoryAfterArt} from './missionStoryArt';
import storyStyles from './MissionStoryArtwork.module.css';

type Props = {
  saveSlot: SaveSlot;
  speakingLevel: SpeakingLevel;
  progress: CultivationProgress;
  microphoneVolume: number;
  microphoneDeviceId: string;
  onMainMenu: () => void;
  onRoom: () => void;
  onDashboard: () => void;
  onAnswer: (quest: CultivationQuest, assessment: LearningAssessment) => void;
  onComplete: (quest: CultivationQuest) => void;
};

type View = "home" | "trail" | "quest" | "house";

export function CultivationWorld({ saveSlot, progress, speakingLevel, microphoneVolume, microphoneDeviceId, onMainMenu, onRoom, onDashboard, onAnswer, onComplete }: Props) {
  const [view, setView] = useState<View>("home");
  const availableQuests=palaceQuestsForLevel(CULTIVATION_QUESTS,speakingLevel);
  const [quest, setQuest] = useState<CultivationQuest | null>(null);
  const [questLevel,setQuestLevel]=useState<SpeakingLevel>(speakingLevel);
  const [choiceMessage, setChoiceMessage] = useState("");
  const [objectSolved, setObjectSolved] = useState(false);
  const [rewardShown, setRewardShown] = useState(false);
  const voice = useMissionRealtime(
    quest ? { ...quest, voiceIntro: quest.speakingOpening??quest.opening,recordingManifest:'/assets/cultivation/speech-mini-v1/manifest.json',coinKey:coinMissionKey('palace',quest.id,questLevel) } : null,
    quest?.turns ?? [],
    supportedSpeakingLevel(questLevel)?1:3,
    microphoneVolume,
    microphoneDeviceId,
    (turnId, assessment) => {
      if (quest) onAnswer(quest, { ...assessment, ...cultivationHealthCredit(turnId, questLevel), source: "Immortal Cultivation World" });
    },
    () => {
      if (quest) onComplete(quest);
      setRewardShown(true);
    },
    false,
  );

  const openQuest = (nextQuest: CultivationQuest) => {
    voice.reset();
    setQuest(nextQuest);
    setQuestLevel(speakingLevel);
    setChoiceMessage("");
    setObjectSolved(false);
    setRewardShown(false);
    setView("quest");
  };

  const leaveQuest = () => {
    voice.reset();
    setQuest(null);
    setObjectSolved(false);
    setRewardShown(false);
    setView("trail");
  };

  const healthProgress = <SpeakingHealthProgress progress={progress.speakingHealth} level={quest ? questLevel : speakingLevel}/>;

  if (view === "home") {
    return (
      <main className="game-shell cultivation-screen cultivation-home">
        <CultivationBar onMainMenu={onMainMenu} onRoom={onRoom} onDashboard={onDashboard} />
        {healthProgress}
        <section className="cultivation-palace-hero">
          <Image className="cultivation-palace-art" src="/assets/cultivation/sky-palace-hero.png" alt="Sky Palace above a sea of clouds" fill sizes="100vw" priority />
          <div className="cultivation-palace-shade" />
          <PalaceMotion />
          <div className="cultivation-hero-copy">
            <small>SPEAKING MODE · SKY PALACE</small>
            <h1>Speaking<br /><span>Adventure</span></h1>
            <p><SpeakableText text="Enter the Sky Palace, help spirit beasts, and master words through adventure." /></p>
            <div className="cultivation-hero-actions">
              <button className="cultivation-primary" onClick={() => setView("trail")}>Enter Sky Palace →</button>
              <a className="cultivation-home-button" href="/labs/palace-phrases"><UiText text={"🌿 Play & learn · Fruit garden"}/></a>
              <button className="cultivation-home-button" onClick={onRoom}><UiText text={"🏠 My Room"}/></button>
            </div>
            <div className="cultivation-word-note"><UiText text={"🔊 Tap any English word to hear it. No API tokens are used."}/></div>
          </div>
        </section>
      </main>
    );
  }

  if (view === "house") {
    const rescuedBeasts = CULTIVATION_QUESTS.filter((item) => (progress.completed[item.id] ?? 0) > 0)
      .filter((item, index, list) => list.findIndex((other) => other.beastName === item.beastName) === index);
    const rewards = Object.entries(progress.inventory).filter(([, count]) => count > 0).slice(0, 12);
    return (
      <main className="game-shell cultivation-screen">
        <CultivationBar onMainMenu={onMainMenu} onRoom={onRoom} onDashboard={onDashboard} />
        {healthProgress}
        <section className="spirit-home">
          <button className="cultivation-back" onClick={() => setView("home")}>‹ Sky Palace</button>
          <header><small>YOUR PEACEFUL PLACE</small><h1>Spirit Home</h1><p>Your rescued spirit beasts can rest, wander, and play here.</p></header>
          <div className="spirit-home-garden">
            <Image src="/assets/cultivation/sky-palace-hero.png" alt="A peaceful Sky Palace garden" fill sizes="(max-width: 900px) 100vw, 1080px" priority />
            <div className="spirit-home-shade" />
            {rescuedBeasts.length ? rescuedBeasts.map((beast, index) => (
              <article className="spirit-home-pet" style={{ animationDelay: `${index * -1.4}s` }} key={beast.beastName}>
                <Image src={beast.beastImage} alt={beast.beastName} width={190} height={190} style={{ objectFit: "contain" }} />
                <strong>{beast.beastName}</strong>
              </article>
            )) : <div className="spirit-home-empty"><span><UiText text={"☯"}/></span><h2>Your home is waiting.</h2><p>Rescue a spirit beast, then it will come here to visit.</p><button className="cultivation-primary" onClick={() => setView("trail")}>Find a spirit beast →</button></div>}
          </div>
          <section className="spirit-home-rewards"><div><small>SKY PALACE TREASURE SHELF</small><h2>Your rescue treasures</h2></div>{rewards.length ? <div className="spirit-home-reward-list">{rewards.map(([name, count]) => <span key={name}>✦ {name} × {count}</span>)}</div> : <p>Complete a rescue to add your first treasure.</p>}</section>
        </section>
      </main>
    );
  }

  if (view === "trail" || !quest) {
    return (
      <main className="game-shell cultivation-screen">
        <CultivationBar onMainMenu={onMainMenu} onRoom={onRoom} onDashboard={onDashboard} />
        {healthProgress}
        <section className="cultivation-trail">
          <button className="cultivation-back" onClick={() => setView("home")}>‹ Sky Palace</button>
          <header><small>SKY PALACE WORD PATH</small><h1>Spirit Rescue</h1><p><SpeakableText text="Pick a friend. Listen. Then help!" /></p></header>
          <details className="cultivation-grade-summary"><summary>For parents · Level {speakingLevel===2.5?'2A':speakingLevel}</summary><p>{SPEAKING_LEVELS.find(item=>item.level===speakingLevel)?.detail}</p><a href="/labs/speaking-settings">調整兩邊共用的口說難度 →</a></details>
          <div className="cultivation-quest-grid">
            {availableQuests.map((nextQuest) => {
              const done = (progress.completed[nextQuest.id] ?? 0) > 0;
              return (
                <article className="cultivation-quest-node" key={nextQuest.id}>
                  <CultivationBeastArt name={nextQuest.beastName} image={nextQuest.beastImage} />
                  <div>
                    <small>{done ? "✓ RESCUED · PLAY AGAIN" : "SPIRIT BEAST NEEDS HELP"}</small>
                    <h2><SpeakableText text={nextQuest.title} /></h2>
                    <p><SpeakableText text={nextQuest.location} /></p>
                    <button className="cultivation-primary" onClick={() => openQuest(nextQuest)}>{done ? "Visit again →" : "Begin rescue →"}</button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    );
  }

  const currentTurn = voice.currentTurn ?? quest.turns[0];
  const storyArt = missionStoryArt({sceneId:quest.id,turnId:currentTurn.id})||missionStoryAfterArt({sceneId:quest.id,turnId:currentTurn.id});
  const storyIllustrated = hasMissionStoryArt(quest.id);
  const demoDefinition = storyIllustrated?undefined:lessonDemonstration(currentTurn.id);
  const turnContext = voice.turnIndex === 0 ? 'You chose an idea that can help. Listen to your friend.' : 'Now hear the next part of the story.';
  return (
    <main className="game-shell cultivation-screen">
      <CultivationBar onMainMenu={onMainMenu} onRoom={onRoom} onDashboard={onDashboard} />
      {healthProgress}
      <section className="cultivation-stage">
        <button className="cultivation-back" onClick={leaveQuest}>‹ Spirit Path</button>
        {rewardShown ? (
          <section className="cultivation-reward-card">
            <span><UiText text={quest.reward.icon}/></span><small>SPIRIT RESCUE COMPLETE</small>
            <h1><SpeakableText text={`${quest.beastName} trusts you!`} /></h1>
            <p><SpeakableText text={quest.successLine}/></p>
            <p><SpeakableText text={`You earned ${quest.reward.name}.`} /></p>
            <p>{(progress.completed[quest.id]??0)<=1?8:4} coins added for My Room!</p>
            <CultivationBeastArt name={quest.beastName} image={quest.beastImage} />
            <button className="cultivation-primary" onClick={leaveQuest}>Continue →</button>
          </section>
        ) : !objectSolved ? (
          <section className="cultivation-story-card">
            <div className={`cultivation-story-art ${storyIllustrated?storyStyles.panel:''}`}>{storyIllustrated?<MissionStoryArtwork sceneId={quest.id} priority/>:<CultivationBeastArt name={quest.beastName} image={quest.beastImage} priority/>}<div><SpeakableText text={quest.beastName} /></div></div>
            <div className="cultivation-story-copy">
              <blockquote><SpeakableText text={quest.opening} /></blockquote>
              <h2><SpeakableText text={quest.choicePrompt} /></h2>
              <QuestionReplay text={quest.opening+' '+quest.choicePrompt} manifest="/assets/cultivation/speech-mini-v1/manifest.json" volume={microphoneVolume}/>
              <ChineseMissionHelp key={'zh-choice-'+quest.id} prompt={quest.choicePrompt} opening={quest.opening} volume={microphoneVolume}/>
              {!storyIllustrated&&<MissionPictureClue sceneId={quest.id} level={questLevel}/>}
              <div className="cultivation-choice-grid">{orderChoices(quest.id, quest.choices).map((choice) => {
                const picture=questLevel<=2?beginnerChoicePicture(choice.label):'';
                const icon=picture&&picture!=='👀'?picture:choice.emoji;
                return <article key={choice.label}><span aria-hidden="true">{icon.startsWith('/')?<Image src={icon} alt="" width={72} height={64} style={{objectFit:'contain'}}/>:<UiText text={icon}/>}</span><SpeakableText text={choice.label} /><button onClick={() => { setChoiceMessage(choice.response); if (choice.correct) setObjectSolved(true); }}>Choose</button></article>;
              })}</div>
              {choiceMessage && <p className="cultivation-choice-feedback"><SpeakableText text={choiceMessage} /></p>}
            </div>
          </section>
        ) : (
          <section className="cultivation-talk-card">
            <div className={`cultivation-talk-art ${storyArt?storyStyles.panel:''}`}>{storyArt?<MissionStoryArtwork sceneId={quest.id} turnId={currentTurn.id} priority/>:<CultivationBeastArt name={quest.beastName} image={quest.beastImage} priority/>}<div>Let’s help together.</div></div>
            <div className="cultivation-talk-copy">
              <SpeakingWordStudy turnId={currentTurn.id} slot={saveSlot}>
              <div className="cultivation-progress"><span style={{ width: `${((voice.turnIndex + 1) / quest.turns.length) * 100}%` }} /></div>
              <small>SPIRIT BOND {Math.min(voice.turnIndex + 1, quest.turns.length)} / {quest.turns.length}</small>
              <p className="cultivation-turn-context">{turnContext}</p>
              {voice.turnIndex===0&&choiceMessage&&<p data-reviewed-answer>{choiceMessage}</p>}
              <h1>{currentTurn.prompt}</h1>
              <QuestionReplay text={currentTurn.prompt} manifest="/assets/cultivation/speech-mini-v1/manifest.json" voice={voice} volume={microphoneVolume}/>
              <ChineseMissionHelp key={'zh-'+currentTurn.id} prompt={currentTurn.prompt} opening={quest.speakingOpening??quest.opening} voiceState={voice.state} onPause={voice.cancelAttempt} onSupport={voice.markSupport} volume={microphoneVolume}/>
              <SpeakingHelp key={currentTurn.id} options={quest.turns[voice.turnIndex]?.beginnerChoices} sceneVisual={<MissionPictureClue turnId={currentTurn.id}/>} onSupport={voice.markSupport} onPause={voice.cancelAttempt} visualPlacement={storyIllustrated?'external':'inline'} supported={supportedSpeakingLevel(questLevel)} turnId={currentTurn.id} prompt={currentTurn.prompt} hint={currentTurn.hints[questLevel===4?1:voice.adaptiveLevel]} context={quest.speakingOpening??quest.opening} image={quest.beastImage} name={quest.beastName} retry={voice.retryHelp} manifest="/assets/cultivation/speech-mini-v1/manifest.json" voiceState={voice.state} demonstration={demoDefinition?(run,paused)=><LessonDemonstration key={currentTurn.id} definition={demoDefinition} run={run} paused={paused}/>:undefined}/>
              {voice.feedback && !voice.retryHelp && <p className="voice-feedback">{voice.feedback}</p>}
              {voice.error && <p className="voice-error">{voice.error}</p>}
              {voice.coin?.balance!=null&&<p role="status">Speaking coins: {voice.coin.balance}</p>}
              {voice.coin?.needsConsent&&<CoinVoiceConsent pending={voice.state==='connecting'} onAgree={()=>void voice.coin?.consent()}/>}
              {voice.coin?.needsConsent?null:voice.probing?<p role="status">Checking speaking access…</p>:!voice.coin&&typeof document!=='undefined'&&document.documentElement.dataset.voiceMode==='disabled'?<div role="note"><p>Listen to the story. Live speaking is not open here yet.</p><a href="/play?practice=phrases">Play Phrase Adventure · 情境片語</a></div>:voice.state === "idle" || voice.state === "error" ? <button className="cultivation-primary" onClick={() => void voice.connect()}>{voice.coin?.label??<> <UiText text={"🎙 Talk to "}/>{quest.beastName}</>}</button> : voice.state === "ready" ? <button className="cultivation-primary" onClick={voice.continueToPrompt}><UiText text={voice.replayReady?'🎙 Answer now':'🔊 Hear the question →'}/></button> : <>
                <button className={`mic-button ${voice.state === "listening" ? "mic-button--live" : ""}`} onClick={voice.stopListening} disabled={voice.state !== "listening"}>
                  <span className="mic-icon">●</span><span>{voice.state === "connecting" ? "Getting ready…" : voice.state === "speaking" ? `${quest.beastName} is speaking · Mic is OFF` : voice.state === "thinking" ? "Checking your answer…" : "Finished"}</span>
                  {voice.state === "listening" && <span className="sound-waves">▂▅▇▅▂</span>}
                </button>
                {voice.state === "speaking" && <button className="rescue-listen-now" onClick={voice.startListeningNow}><UiText text={"🎙 "}/>{voice.speechActionLabel}</button>}
              </>}
              {typeof document!=='undefined'&&document.documentElement.dataset.voiceMode!=='disabled'&&<small className="mission-instruction">Speak in English, then tap Finished.</small>}
              </SpeakingWordStudy>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

function CultivationBar({ onMainMenu, onRoom, onDashboard }: { onMainMenu: () => void; onRoom: () => void; onDashboard: () => void }) {
  return <header className="cultivation-bar"><div><span><UiText text={"☯"}/></span><strong>Immortal Cultivation World</strong></div><nav><button onClick={onMainMenu}>← Main Menu</button><button onClick={onRoom}><UiText text={"🏠 My Room"}/></button><button onClick={onDashboard}><UiText text={"📊 Parent Dashboard"}/></button></nav></header>;
}
