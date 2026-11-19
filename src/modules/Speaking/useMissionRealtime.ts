"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Difficulty, MissionTurn } from "@/modules/Speaking/contracts";
import type { LearningAssessment } from "@/modules/Save/storage";
import { microphoneErrorMessage, requestMicrophoneStream } from "@/modules/Speaking/microphoneDevices";
import { variedReaction, naturalCoaching } from "@/modules/Speaking/responseVariety";
import {loadFixedSpeech,playFixedSpeech} from "@/modules/Speaking/fixedSpeech";
import {retryMessage,type RetrySupport} from '@/modules/Speaking/retrySupport';
import { createUsageRecorder } from '@/modules/Speaking/usageMeter';
import {playDeviceSpeech} from "@/modules/Speaking/localNarration";
import {mergeAnswerSupport,type AnswerSupport} from '@/modules/Speaking/answerSupport';
import {meaningfulAttempt,modelAfterErrors,repeatEvaluation} from './repeatAfterModel';
import {useCoinMission} from './useCoinMission';

type VoiceState = "idle" | "connecting" | "speaking" | "ready" | "listening" | "thinking" | "complete" | "error";
type RealtimeEvent = {
  type?: string;
  response_id?: string;
  error?: { code?: string; event_id?: string };
  name?: string;
  arguments?: string;
  item?: { type?: string; name?: string; arguments?: string };
  response?: { id?: string; status?: string; metadata?: { request_id?: string }; output?: Array<{ type?: string; name?: string; arguments?: string; call_id?: string }> };
};

type ActiveResponse = {
  requestId: string;
  id: string | null;
  kind: "speech" | "evaluation";
  generated: boolean;
  interrupted: boolean;
  clearSent: boolean;
  cancelEventId?: string;
};

export function useMissionRealtime(
  mission: { id: string; voiceIntro?: string; recordingManifest?:string; coinKey?:string } | null,
  turns: MissionTurn[],
  difficulty: Difficulty,
  microphoneVolume: number,
  microphoneDeviceId: string,
  onAnswer: (turnId: string, assessment: LearningAssessment) => void,
  onComplete: () => void,
  adaptive = false,
){
  const legacy=useLegacyMissionRealtime(mission,turns,difficulty,microphoneVolume,microphoneDeviceId,onAnswer,onComplete,adaptive);
  const pilot=useCoinMission(mission?.coinKey,turns,difficulty,microphoneVolume,onAnswer,onComplete);
  const reset=()=>{legacy.reset();pilot.reset();};
  const close=()=>{legacy.close();pilot.close();};
  if(pilot.coin||pilot.probing)return {...pilot,reset,close,connect:pilot.probing?async()=>{}:pilot.connect};
  return {...legacy,coin:null,probing:false,reset,close};
}

function useLegacyMissionRealtime(
  mission: { id: string; voiceIntro?: string;recordingManifest?:string } | null,
  turns: MissionTurn[],
  difficulty: Difficulty,
  microphoneVolume: number,
  microphoneDeviceId: string,
  onAnswer: (turnId: string, assessment: LearningAssessment) => void,
  onComplete: () => void,
  adaptive = false,
) {
  const [state, setState] = useState<VoiceState>("idle");
  const [turnIndex, setTurnIndex] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [retryHelp,setRetryHelp]=useState<RetrySupport|null>(null);
  const retryCountsRef=useRef<Record<string,number>>({});
  const repeatModelsRef=useRef<Record<string,string>>({});
  const supportRef=useRef<{mission:string;turns:Record<string,AnswerSupport>}>({mission:'',turns:{}});
  const [error, setError] = useState("");
  const [adaptiveLevel, setAdaptiveLevel] = useState<Difficulty>(difficulty);
  const [inputLevel, setInputLevel] = useState(0);
  const [speechActionLabel, setSpeechActionLabel] = useState("Start answering now");
  const [replayReady,setReplayReady]=useState(false);
  const replayReadyRef=useRef(false);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RTCDataChannel | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const turnIndexRef = useRef(0);
  const markSupport=useCallback((kind:AnswerSupport)=>{
    const id=mission?.id||'';if(supportRef.current.mission!==id)supportRef.current={mission:id,turns:{}};
    const turn=turns[turnIndexRef.current];if(turn)supportRef.current.turns[turn.id]=mergeAnswerSupport(supportRef.current.turns[turn.id],kind);
  },[mission?.id,turns]);
  const handledRef = useRef(false);
  const listenAfterRef = useRef(false);
  const finishAfterSpeechRef = useRef(false);
  const speechPlaybackActiveRef = useRef(false);
  const listeningStartedRef = useRef(0);
  const durationRef = useRef(0);
  const adaptiveLevelRef = useRef<Difficulty>(difficulty);
  const successStreakRef = useRef(0);
  const speakingExpectedRef = useRef(false);
  const speechFallbackRef = useRef<number | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);
  const meterTimerRef = useRef<number | null>(null);
  const listeningActiveRef = useRef(false);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastReactionRef = useRef("");
  const localPlaybackRef=useRef<null|(()=>void)>(null);
  const activeSpeechResponseIdRef = useRef<string | null>(null);
  const responseRef = useRef<ActiveResponse | null>(null);
  const requestNumberRef = useRef(0);
  const connectionGenerationRef = useRef(0);
  const connectingRef = useRef(false);
  const pendingListenRef = useRef(false);
  const replayClearPendingRef=useRef(0);
  const cancellationIdsRef = useRef(new Set<string>());

  const clearSpeechTimers = useCallback(() => {
    if (speechFallbackRef.current !== null) window.clearTimeout(speechFallbackRef.current);
    if (speechWatchdogRef.current !== null) window.clearTimeout(speechWatchdogRef.current);
    speechFallbackRef.current = null;
    speechWatchdogRef.current = null;
  }, []);

  const close = useCallback(() => {
    localPlaybackRef.current?.();localPlaybackRef.current=null;
    connectionGenerationRef.current += 1;
    connectingRef.current = false;
    pendingListenRef.current = false;
    replayClearPendingRef.current=0;
    cancellationIdsRef.current.clear();
    responseRef.current = null;
    activeSpeechResponseIdRef.current = null;
    clearSpeechTimers();
    if (meterTimerRef.current !== null) window.clearInterval(meterTimerRef.current);
    const channel = channelRef.current, peer = peerRef.current;
    channelRef.current = null;
    peerRef.current = null;
    peer?.getSenders().forEach(sender => { if (sender.track) { sender.track.enabled = false; sender.track.stop(); } });
    channel?.close();
    peer?.close();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    void contextRef.current?.close().catch(() => {});
    channelRef.current = null;
    peerRef.current = null;
    streamRef.current = null;
    contextRef.current = null;
    gainRef.current = null;
    analyserRef.current = null;
    remoteAudioRef.current?.pause();
    remoteAudioRef.current = null;
    meterTimerRef.current = null;
    speakingExpectedRef.current = false;
    listeningActiveRef.current = false;
    lastReactionRef.current = "";
    window.speechSynthesis?.cancel();
    setInputLevel(0);
  }, [clearSpeechTimers]);

  const fail = useCallback((message: string) => {
    // Release the old peer so the existing Talk button can genuinely reconnect.
    close();
    setError(message);
    setState("error");
  }, [close]);

  const reset = useCallback(() => {
    close();
    turnIndexRef.current = 0;
    handledRef.current = false;
    listenAfterRef.current = false;
    finishAfterSpeechRef.current = false;
    speechPlaybackActiveRef.current = false;
    speakingExpectedRef.current = false;
    listeningActiveRef.current = false;
    setTurnIndex(0);
    setRetryHelp(null);
    retryCountsRef.current={};
    repeatModelsRef.current={};
    supportRef.current={mission:'',turns:{}};
    setFeedback("");
    setError("");
    setState("idle");
    replayReadyRef.current=false;setReplayReady(false);
    adaptiveLevelRef.current = difficulty;
    successStreakRef.current = 0;
    setAdaptiveLevel(difficulty);
  }, [close, difficulty]);

  // Disconnect only the unfinished attempt, keeping the earned previous turns.
  const cancelAttempt = useCallback(() => {
    fail("Paused. Tap Talk to try this question again.");
  }, [fail]);

  const send = useCallback((event: object) => {
    if (channelRef.current?.readyState === "open") channelRef.current.send(JSON.stringify(event));
  }, []);

  const beginListening = useCallback(() => {
    if (pendingListenRef.current || listeningActiveRef.current) return;
    replayReadyRef.current=false;setReplayReady(false);
    clearSpeechTimers();
    const track = peerRef.current?.getSenders().find((sender) => sender.track?.kind === "audio")?.track;
    if (!track || channelRef.current?.readyState !== "open") {
      fail("The microphone disconnected. Tap Talk to try again.");
      return;
    }
    track.enabled = false;
    speakingExpectedRef.current = false;
    pendingListenRef.current = true;
    handledRef.current = false;
    setFeedback("");
    setError("");
    setInputLevel(0);
    send({ type: "input_audio_buffer.clear" });
    // Audio and control travel separately over WebRTC. Wait for the clear ACK
    // before allowing the first words through, rather than clearing them late.
    setState("connecting");
    speechWatchdogRef.current = window.setTimeout(() => fail("The microphone is not ready. Tap Talk to try again."), 8000);
  }, [clearSpeechTimers, fail, send]);

  const finishPokemonSpeech = useCallback(() => {
    if (!speakingExpectedRef.current) return;
    clearSpeechTimers();
    speakingExpectedRef.current = false;
    speechPlaybackActiveRef.current = false;
    responseRef.current = null;
    activeSpeechResponseIdRef.current = null;
    if (finishAfterSpeechRef.current) {
      finishAfterSpeechRef.current = false;
      close();
      setState("complete");
      onComplete();
    } else if (listenAfterRef.current) {
      listenAfterRef.current = false;
      beginListening();
    } else {
      // Explicit replay/review stays paused. Initial scene + question playback
      // is one sequence and uses listenAfter, so it never stops at this gate.
      setState("ready");
    }
  }, [beginListening, clearSpeechTimers, close, onComplete]);

  const speak = useCallback((words: string, listenAfter = true, finishAfter = false, localOnly = false, recordedOnly = false) => {
    if (responseRef.current || channelRef.current?.readyState !== "open") return;
    clearSpeechTimers();
    listenAfterRef.current = listenAfter;
    finishAfterSpeechRef.current = finishAfter;
    speechPlaybackActiveRef.current = false;
    speakingExpectedRef.current = true;
    activeSpeechResponseIdRef.current = null;
    listeningActiveRef.current = false;
    const track = peerRef.current?.getSenders().find(sender => sender.track?.kind === "audio")?.track;
    if (track) track.enabled = false;
    if (remoteAudioRef.current) remoteAudioRef.current.muted = false;
    const requestId = `speech-${++requestNumberRef.current}`;
    responseRef.current = { requestId, id: null, kind: "speech", generated: false, interrupted: false, clearSent: false };
    setSpeechActionLabel(finishAfter ? "Continue" : listenAfter ? "Start answering now" : "Skip introduction");
    setInputLevel(0);
    setState("speaking");
    if(mission?.recordingManifest){
      const done=()=>{localPlaybackRef.current=null;finishPokemonSpeech();};
      const failed=()=>fail("The recording could not play. Tap Talk to try again.");
      // Changed authored lines never fall back to paid generation or stale audio.
      const local=playFixedSpeech(words,done,failed,microphoneVolume,mission.recordingManifest)||(!recordedOnly?playDeviceSpeech(words,done,failed,microphoneVolume):null);
      if(local){localPlaybackRef.current=local;if(responseRef.current){responseRef.current.id=`local-${requestId}`;responseRef.current.generated=true;}if(remoteAudioRef.current)remoteAudioRef.current.muted=true;return;}
      fail("Sound is unavailable. Tap Talk to try again.");return;
    }
    if(localOnly){fail("The question recording is unavailable. Tap Talk to try again.");return;}
    send({
      type: "response.create",
      response: {
        output_modalities: ["audio"],
        metadata: { request_id: requestId },
        max_output_tokens: Math.min(1500, Math.max(400, words.trim().split(/\s+/).length * 24 + 100)),
        tool_choice: "none",
        instructions: `Say exactly this in a warm, child-friendly voice. Speak slowly and clearly. Do not add, skip, explain, or rush any words: ${words}`,
      },
    });
    // A timeout is a recoverable failure, never proof the child heard the end.
    const timeout = Math.min(120000, Math.max(45000, words.trim().split(/\s+/).length * 1200 + 15000));
    speechWatchdogRef.current = window.setTimeout(() => fail("The voice paused. Tap Talk to hear this question again."), timeout);
  }, [clearSpeechTimers, fail, send,mission,finishPokemonSpeech,microphoneVolume]);

  const continueToPrompt = useCallback(() => {
    if (speakingExpectedRef.current || listeningActiveRef.current || pendingListenRef.current || responseRef.current) return;
    if(replayReadyRef.current){replayReadyRef.current=false;setReplayReady(false);beginListening();return;}
    const turn = turns[turnIndexRef.current];
    if (turn) speak(turn.prompt);
  }, [beginListening,speak, turns]);

  const replayPrompt = useCallback(() => {
    // Replay only the authored current prompt, never the last reaction or hint.
    // Discard an unfinished answer; replay is not an evaluation or a new turn.
    if (!mission?.recordingManifest || channelRef.current?.readyState !== "open" ||
        speakingExpectedRef.current || pendingListenRef.current || responseRef.current) return;
    const turn = turns[turnIndexRef.current];if(!turn)return;
    listeningActiveRef.current=false;
    const track=peerRef.current?.getSenders().find(sender=>sender.track?.kind==="audio")?.track;
    if(track)track.enabled=false;
    durationRef.current=0;listeningStartedRef.current=0;
    setInputLevel(0);setFeedback("");setError("");
    replayReadyRef.current=true;setReplayReady(true);
    replayClearPendingRef.current+=1;
    send({type:"input_audio_buffer.clear"});
    // After replay the microphone stays off until the child presses Answer now.
    speak(turn.prompt,false,false,true);
  }, [mission, send, speak, turns]);

  const startListeningNow = useCallback(() => {
    if(localPlaybackRef.current){localPlaybackRef.current();localPlaybackRef.current=null;listenAfterRef.current=true;finishPokemonSpeech();return;}
    const active = responseRef.current;
    if (!speakingExpectedRef.current || !active || active.interrupted) return;
    clearSpeechTimers();
    active.interrupted = true;
    // Mute immediately; open the mic only after generation and playback stop.
    if (remoteAudioRef.current) remoteAudioRef.current.muted = true;
    if (active.id && !active.generated) {
      active.cancelEventId = `cancel-${active.requestId}`;
      cancellationIdsRef.current.add(active.cancelEventId);
      send({ type: "response.cancel", response_id: active.id, event_id: active.cancelEventId });
    } else if (active.generated) {
      active.clearSent = true;
      send({ type: "output_audio_buffer.clear" });
    }
    // If response.created is still in flight, its handler sends the cancel.
    speechWatchdogRef.current = window.setTimeout(() => fail("The voice could not pause. Tap Talk to try again."), 8000);
  }, [clearSpeechTimers, fail, send,finishPokemonSpeech]);

  const handleTool = useCallback((item?: { name?: string; arguments?: string }) => {
    if (!item || item.name !== "report_answer" || !item.arguments || handledRef.current) return;
    try {
      const result = JSON.parse(item.arguments) as {
        correct?: boolean;
        answer_level?: number;
        reply?: string;
        feedback?: string;
        recast?: string;
        observed_vocabulary?: string[];
        heard_text?: string;
        grammar_focus?: "none" | "past_tense" | "pronouns";
        grammar_result?: "correct" | "needs_practice" | "not_observed";
        pronunciation_needs?: Array<"th" | "r" | "l">;
      };
      handledRef.current = true;
      const index = turnIndexRef.current;
      const turn = turns[index];
      if (!turn) return;
      const correct = result.correct === true && meaningfulAttempt(result.heard_text);
      const answerLevel = typeof result.answer_level === "number" ? Math.min(3, Math.max(1, Math.round(result.answer_level))) as Difficulty : 1;
      let nextAdaptiveLevel = adaptiveLevelRef.current;
      if (adaptive && (supportRef.current.mission!==mission?.id||!supportRef.current.turns[turn.id]||supportRef.current.turns[turn.id]==='independent')) {
        if (!correct) {
          successStreakRef.current = 0;
          nextAdaptiveLevel = Math.max(1, adaptiveLevelRef.current - 1) as Difficulty;
        } else if (answerLevel >= adaptiveLevelRef.current) {
          successStreakRef.current += 1;
          if (successStreakRef.current >= 2) {
            nextAdaptiveLevel = Math.min(3, adaptiveLevelRef.current + 1) as Difficulty;
            successStreakRef.current = 0;
          }
        } else {
          successStreakRef.current = 0;
        }
        adaptiveLevelRef.current = nextAdaptiveLevel;
        setAdaptiveLevel(nextAdaptiveLevel);
      }
      const reply = variedReaction(mission?.recordingManifest?"":result.reply, correct, lastReactionRef.current,turn.prompt+" "+turn.goal);
      const coaching = correct?naturalCoaching(result.feedback,true,turn.hints[nextAdaptiveLevel],reply):retryMessage({prompt:turn.prompt,goal:turn.goal,hint:turn.hints[nextAdaptiveLevel],feedback:result.feedback,heardText:result.heard_text});
      // Silence gets listening support, not an accumulated wrong-answer penalty.
      if(!correct&&meaningfulAttempt(result.heard_text))retryCountsRef.current[turn.id]=(retryCountsRef.current[turn.id]??0)+1;
      setRetryHelp(correct?null:{turnId:turn.id,message:coaching});
      if(!correct)setRetryHelp({turnId:turn.id,message:coaching,attempts:retryCountsRef.current[turn.id]??0});
      lastReactionRef.current = reply;
      setFeedback(coaching||reply);
      onAnswer(turn.id, {
        correct,
        speakingSupport: supportRef.current.mission===mission?.id?supportRef.current.turns[turn.id]||'independent':'independent',
        answerLevel,
        durationSeconds: durationRef.current,
        observedVocabulary: Array.isArray(result.observed_vocabulary) ? result.observed_vocabulary.slice(0, 30) : [],
        heardText: typeof result.heard_text === "string" ? result.heard_text : "",
        grammarFocus: result.grammar_focus ?? "none",
        grammarResult: result.grammar_result ?? "not_observed",
        pronunciationNeeds: Array.isArray(result.pronunciation_needs) ? result.pronunciation_needs : [],
      });

      if (!correct) {
        if(modelAfterErrors(retryCountsRef.current[turn.id]??0,correct,result.heard_text)){
          const model=repeatModelsRef.current[turn.id]||turn.hints[nextAdaptiveLevel];
          repeatModelsRef.current[turn.id]=model;markSupport('model');
          setRetryHelp({turnId:turn.id,message:'Listen, then say it with me.',attempts:retryCountsRef.current[turn.id],modelAnswer:model});
          setFeedback('Listen, then say it with me.');
          // Only the authored local recording. Playback cannot complete a turn.
          speak(model,true,false,true,true);return;
        }
        markSupport('hint');
        // The individual clue stays visible. Do not send an unrecorded AI
        // feedback sentence into the device-voice fallback of a fixed bank.
        speak(mission?.recordingManifest?turn.prompt:`${reply} ${coaching} ${turn.prompt}`);
        return;
      }
      const nextIndex = index + 1;
      const nextTurn = turns[nextIndex];
      if (nextTurn) {
        turnIndexRef.current = nextIndex;
        setTurnIndex(nextIndex);
        // One short reaction and the next authored question form one sequence.
        // Never stop at a second Hear question gate between accepted turns.
        // speak keeps capture muted through the whole sequence and waits for
        // the input-buffer clear ACK before accepting the next answer.
        speak(`${reply} ${nextTurn.prompt}`);
      } else {
        setFeedback("You helped your friend! Your gift is ready!");
        speak(variedReaction("",true,reply,"","complete"), false, true);
      }
    } catch {
      setError("I couldn't understand that yet. Please try again!");
      const turn = turns[turnIndexRef.current];
      if (turn) speak(`Let's try again. ${turn.prompt}`);
    }
  }, [adaptive, mission, onAnswer, speak, turns,markSupport]);

  const connect = useCallback(async () => {
    if (!mission || !turns.length || peerRef.current || connectingRef.current) return;
    // Check before requesting microphone permission or creating any paid session.
    if(document.documentElement.dataset.voiceMode==='disabled'||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
      setState('error');setError('Speaking is not enabled in this preview. You can listen to the recorded example.');return;
    }
    connectingRef.current = true;
    replayReadyRef.current=false;setReplayReady(false);
    const generation = ++connectionGenerationRef.current;
    setState("connecting");
    setError("");
    clearSpeechTimers();
    speechWatchdogRef.current=window.setTimeout(()=>fail("Connecting took too long. Tap Talk to try again."),30000);
    try {
      if(mission.recordingManifest){await loadFixedSpeech(mission.recordingManifest);if(generation!==connectionGenerationRef.current)return;}
      const stream = await requestMicrophoneStream(microphoneDeviceId);
      if (generation !== connectionGenerationRef.current) { stream.getTracks().forEach(track => track.stop()); return; }
      streamRef.current = stream;
      const context = new AudioContext();
      if(context.state==='suspended')await context.resume();
      const source = context.createMediaStreamSource(stream);
      const gain = context.createGain();
      const analyser = context.createAnalyser();
      const destination = context.createMediaStreamDestination();
      analyser.fftSize = 256;
      gain.gain.value = microphoneVolume;
      source.connect(gain).connect(destination);
      source.connect(analyser);
      contextRef.current = context;
      gainRef.current = gain;
      analyserRef.current = analyser;
      const meterData = new Uint8Array(analyser.fftSize);
      meterTimerRef.current = window.setInterval(() => {
        if (!listeningActiveRef.current || !analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(meterData);
        let energy = 0;
        for (const sample of meterData) {
          const centered = (sample - 128) / 128;
          energy += centered * centered;
        }
        setInputLevel(Math.min(1, Math.sqrt(energy / meterData.length) * 10));
      }, 100);

      const peer = new RTCPeerConnection();
      peerRef.current = peer;
      const outgoingTrack = destination.stream.getAudioTracks()[0];
      outgoingTrack.enabled = false;
      peer.addTrack(outgoingTrack, destination.stream);
      const audio = document.createElement("audio");
      audio.autoplay = true;
      remoteAudioRef.current = audio;
      peer.ontrack = (event) => {
        if (peerRef.current !== peer) return;
        audio.srcObject = event.streams[0];
        // Keep this audio element alive for the full three-turn rescue.  A local
        // element can otherwise be released between turns on some browsers.
        void audio.play().catch(() => {
          if (peerRef.current === peer) fail("Sound could not play. Tap Talk to try again.");
        });
      };

      const channel = peer.createDataChannel("oai-events");
      channelRef.current = channel;
      const recordUsage = createUsageRecorder();
      channel.onmessage = (message) => {
        if (channelRef.current !== channel) return;
        let event:RealtimeEvent;
        try{event=JSON.parse(message.data) as RealtimeEvent;}catch{fail("The voice sent an unreadable message. Tap Talk to try again.");return;}
        recordUsage(event);
        const active = responseRef.current;
        if (event.type === "input_audio_buffer.cleared") {
          // Clear ACKs are ordered on this data channel. A late replay ACK must
          // not be mistaken for the new answer buffer's clear acknowledgment.
          if(replayClearPendingRef.current>0)replayClearPendingRef.current-=1;
          else if(pendingListenRef.current){
            clearSpeechTimers();
            pendingListenRef.current = false;
            listeningActiveRef.current = true;
            listeningStartedRef.current = performance.now();
            outgoingTrack.enabled = true;
            setState("listening");
          }
        }
        if (event.type === "response.created" && active && event.response?.metadata?.request_id === active.requestId) {
          active.id = event.response.id ?? null;
          if (active.interrupted && active.id) {
            active.cancelEventId = `cancel-${active.requestId}`;
            cancellationIdsRef.current.add(active.cancelEventId);
            send({ type: "response.cancel", response_id: active.id, event_id: active.cancelEventId });
          }
        }
        if (event.type === "response.done") {
          if (!active || event.response?.id !== active.id) return;
          active.generated = true;
          if (active.interrupted) {
            if (!active.clearSent) { active.clearSent = true; send({ type: "output_audio_buffer.clear" }); }
          } else if (event.response?.status !== "completed") {
            fail("The voice stopped early. Tap Talk to try this question again.");
          } else if (active.kind === "evaluation") {
            clearSpeechTimers();
            responseRef.current = null;
            const result = event.response.output?.find(item => item.type === "function_call" && item.name === "report_answer");
            if (!result?.arguments || !result.call_id) { fail("I couldn't check that. Tap Talk to try again."); return; }
            send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: result.call_id, output: "Answer received." } });
            handleTool(result);
          }
        }
        if (event.type === "output_audio_buffer.stopped"
          && active?.kind === "speech" && active.generated && !active.interrupted
          && event.response_id === active.id) {
          finishPokemonSpeech();
        }
        if (event.type === "output_audio_buffer.cleared" && active?.interrupted && active.clearSent && event.response_id === active.id) {
          finishPokemonSpeech();
        }
        if (event.type === "error") {
          if (event.error?.code === "response_cancel_not_active" && cancellationIdsRef.current.has(event.error.event_id ?? "")) {
            if (active && active.cancelEventId === event.error.event_id && !active.clearSent) {
              active.generated = true; active.clearSent = true;
              send({ type: "output_audio_buffer.clear" });
            }
            return;
          }
          fail("The mission voice disconnected. Tap Talk to try again.");
        }
      };
      channel.onclose = () => { if (channelRef.current === channel) fail("The voice disconnected. Tap Talk to try again."); };
      channel.onerror = () => { if (channelRef.current === channel) fail("The voice disconnected. Tap Talk to try again."); };
      channel.onopen = () => {
        if (channelRef.current !== channel) return;
        connectingRef.current = false;
        // One Talk click plays the scene and active question as one sequence.
        // The microphone remains muted until all playback ends and the input
        // buffer clear is acknowledged. Reconnects resume the current turn.
        const turn=turns[turnIndexRef.current];
        if(!turn){fail("This question is not ready. Please open the task again.");return;}
        const intro=turnIndexRef.current===0?mission.voiceIntro?.trim():'';
        // Some authored questions already include their complete scene. Read
        // that scene once, not twice before the child can start answering.
        speak(intro&&turn.prompt.startsWith(intro)?turn.prompt:intro&&!intro.endsWith(turn.prompt)?`${intro} ${turn.prompt}`:intro||turn.prompt);
      };

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      if (generation !== connectionGenerationRef.current) return;
      const response = await fetch("/api/realtime", {
        method: "POST",
        headers: { "Content-Type": "application/sdp", "x-mission-id": mission.id },
        body: offer.sdp,
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(detail?.error ?? "Could not start the mission voice");
      }
      const sdp = await response.text();
      if (generation !== connectionGenerationRef.current) return;
      await peer.setRemoteDescription({ type: "answer", sdp });
    } catch (reason) {
      if (generation === connectionGenerationRef.current) fail(microphoneErrorMessage(reason));
    }
  }, [clearSpeechTimers, fail, finishPokemonSpeech, handleTool, microphoneDeviceId, microphoneVolume, mission, send, speak, turns]);

  const stopListening = useCallback(() => {
    if (!listeningActiveRef.current || responseRef.current) return;
    listeningActiveRef.current = false;
    setInputLevel(0);
    const track = peerRef.current?.getSenders().find((sender) => sender.track?.kind === "audio")?.track;
    if (track) track.enabled = false;
    durationRef.current = listeningStartedRef.current ? Math.max(0, (performance.now() - listeningStartedRef.current) / 1000) : 0;
    setState("thinking");
    send({ type: "input_audio_buffer.commit" });
    const turn = turns[turnIndexRef.current];
    const requestId = `evaluation-${++requestNumberRef.current}`;
    responseRef.current = { requestId, id: null, kind: "evaluation", generated: false, interrupted: false, clearSent: false };
    send({
      type: "response.create",
      response: {
        output_modalities: ["text"],
        metadata: { request_id: requestId },
        max_output_tokens: 1024,
        tool_choice: "required",
        instructions: `Evaluate only the child's latest English answer. The prompt was: "${turn?.prompt ?? ""}". The communication goal is: ${turn?.goal ?? "respond appropriately"}. The current support level is ${adaptiveLevelRef.current}. Judge meaning generously. A short understandable child answer can be correct. Set answer_level to 1 for a relevant word, 2 for a clear phrase, or 3 for a complete thought. Put a best-effort transcription of every clearly heard English word in heard_text and list those individual words in observed_vocabulary, even when the answer is incorrect. Report past_tense or pronouns only if actually tested, otherwise none and not_observed. Add th, r, or l only for a confident repeated pronunciation pattern and never make it incorrect for pronunciation. Give one kind improvement under ten words. For an incorrect answer, feedback must name the missing or opposite scene idea in simple English, such as "Tell me where the water is." Base it only on the current communication goal and actually heard words. Do not just say try again. Do not require a full sentence, exact hint words, perfect grammar, or pronunciation. For a correct answer, set recast to one natural corrected sentence only if the target grammar needs practice; otherwise set recast to an empty string. Do not say grammar mistake. If correct is false, reply must not praise the answer or say great, good job, awesome, excellent, perfect, correct, or well done. For correct answers, react naturally to this scene, never good job, nice talking, well done or stock praise. Do not invent completed actions. Avoid the previous reaction: ${JSON.stringify(lastReactionRef.current)}. Call report_answer exactly once and do not speak first.`+repeatEvaluation(turn?repeatModelsRef.current[turn.id]||'':''),
      },
    });
    speechWatchdogRef.current = window.setTimeout(() => fail("Checking took too long. Tap Talk to try again."), 30000);
  }, [fail, send, turns]);

  useEffect(() => { if (gainRef.current) gainRef.current.gain.value = microphoneVolume; }, [microphoneVolume]);
  useEffect(() => close, [close]);

  return {
    state,
    markSupport,
    turnIndex,
    feedback,
    retryHelp,
    error,
    adaptiveLevel,
    inputLevel,
    speechActionLabel,
    currentTurn: turns[turnIndex] ?? null,
    cancelAttempt,
    connect,
    stopListening,
    startListeningNow,
    continueToPrompt,
    replayPrompt,
    replayReady,
    reset,
    close,
  };
}
