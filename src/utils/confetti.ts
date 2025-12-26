import confetti from "canvas-confetti";

let audio: HTMLAudioElement | null = null;

const playSound = () => {
  try {
    if (!audio) {
      audio = new Audio("/sounds/success.mp3");
      audio.volume = 0.6; // 🔊 soft but satisfying
    }

    audio.currentTime = 0; // allow replay
    audio.play().catch(() => {
      // autoplay may fail silently on some browsers — OK
    });
  } catch {
    // fail silently
  }
};

export const fireConfetti = () => {
  playSound(); // 🔥 SOUND FIRST

  const duration = 1500;
  const end = Date.now() + duration;

  const frame = () => {
    confetti({
      particleCount: 6,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
    });

    confetti({
      particleCount: 6,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };

  frame();
};
