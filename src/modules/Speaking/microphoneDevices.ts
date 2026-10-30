const MICROPHONE_DEVICE_KEY = "pokemon-adventure-microphone-device";

export function loadPreferredMicrophone(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(MICROPHONE_DEVICE_KEY) ?? "";
}

export function savePreferredMicrophone(deviceId: string): void {
  localStorage.setItem(MICROPHONE_DEVICE_KEY, deviceId);
}

export function microphoneAudioConstraints(deviceId: string): MediaTrackConstraints {
  return {
    ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
}

function isBuiltInMacMicrophone(device: MediaDeviceInfo): boolean {
  return /(?:macbook|built-in|internal).*(?:microphone|mic)|(?:microphone|mic).*?(?:macbook|built-in|internal)/i.test(device.label);
}

/**
 * Continuity Camera microphones can disappear briefly while macOS asks the
 * iPhone to connect. In that case, let macOS choose its current default input
 * instead of failing the game immediately.
 */
export async function requestMicrophoneStream(deviceId: string): Promise<MediaStream> {
  // macOS can silently change its system default to an iPhone Continuity Camera
  // microphone. For normal play, prefer the child's nearby MacBook microphone
  // whenever the browser can identify it. A clean browser profile may not expose
  // device labels until permission is granted, so safely fall back to the
  // current system default in that case.
  if (!deviceId) {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const builtInMicrophone = devices.find((device) => device.kind === "audioinput" && isBuiltInMacMicrophone(device));
    if (builtInMicrophone) {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: microphoneAudioConstraints(builtInMicrophone.deviceId) });
      } catch (reason) {
        if (!(reason instanceof DOMException) || (reason.name !== "NotFoundError" && reason.name !== "OverconstrainedError" && reason.name !== "NotReadableError")) {
          throw reason;
        }
      }
    }
    return navigator.mediaDevices.getUserMedia({ audio: true });
  }
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: microphoneAudioConstraints(deviceId) });
  } catch (reason) {
    const canUseSystemDefault = Boolean(deviceId)
      && reason instanceof DOMException
      && (reason.name === "NotFoundError" || reason.name === "OverconstrainedError" || reason.name === "NotReadableError");
    if (!canUseSystemDefault) throw reason;
    return navigator.mediaDevices.getUserMedia({ audio: microphoneAudioConstraints("") });
  }
}

export function microphoneErrorMessage(reason: unknown): string {
  if (!(reason instanceof DOMException)) return "Microphone connection failed. Please try again.";
  if (reason.name === "NotFoundError" || reason.name === "OverconstrainedError") {
    return "Selected microphone is not available. Choose it again in Settings.";
  }
  if (reason.name === "NotAllowedError") return "Microphone permission is blocked. Allow it in the browser, then try again.";
  if (reason.name === "NotReadableError") return "That microphone is busy or disconnected. Reconnect iPhone, then try again.";
  return "Microphone connection failed. Please try again.";
}
