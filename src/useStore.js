import { create } from "zustand";

export const GAME_STATES = {
  IDLE: "IDLE",
  PLAYING: "PLAYING",
  GAME_OVER: "GAME_OVER",
};

const useStore = create((set, get) => ({
  status: GAME_STATES.IDLE,
  score: 0,
  highScore: 0,
  currentLane: 0,
  startGame: () =>
    set({
      status: GAME_STATES.PLAYING,
      score: 0,
      currentLane: 0,
    }),
  die: () => {
    const { score, highScore } = get();
    const nextHigh = Math.max(score, highScore);
    set({ status: GAME_STATES.GAME_OVER, highScore: nextHigh });
  },
  restartGame: () => set({ status: GAME_STATES.IDLE, score: 0, currentLane: 0 }),
  setLane: (lane) =>
    set((state) => ({
      currentLane: typeof lane === "function" ? lane(state.currentLane) : lane,
    })),
  addScore: (delta) => set((state) => ({ score: state.score + delta })),
}));

export default useStore;
