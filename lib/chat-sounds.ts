let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined" || !window.AudioContext) return null;

  try {
    audioContext ??= new window.AudioContext();
    return audioContext;
  } catch (error) {
    console.error("Could not initialize chat audio:", error);
    return null;
  }
}

export function unlockChatAudio(): void {
  const context = getAudioContext();
  if (!context || context.state === "running") return;

  void context.resume().catch((error: unknown) => {
    console.error("Could not enable chat sounds:", error);
  });
}

function playTone(frequencies: number[]): void {
  const context = getAudioContext();
  if (!context) return;

  const play = () => {
    if (context.state !== "running") return;

    try {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;

      oscillator.type = "sine";
      frequencies.forEach((frequency, index) => {
        oscillator.frequency.setValueAtTime(frequency, now + index * 0.08);
      });
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + frequencies.length * 0.08 + 0.12
      );
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + frequencies.length * 0.08 + 0.13);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    } catch (error) {
      console.error("Could not play a chat sound:", error);
    }
  };

  if (context.state === "running") {
    play();
    return;
  }

  void context.resume().then(play).catch((error: unknown) => {
    console.error("Could not resume chat audio:", error);
  });
}

export function playMessageSentSound(): void {
  playTone([740, 880]);
}

export function playMessageReceivedSound(): void {
  playTone([620, 740]);
}
