import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import VideoTextureProcessor from "./VideoTextureProcessor";
import useStore, { GAME_STATES } from "./useStore";

const LANES = [-2, 0, 2];
const PLAYER_SIZE = new THREE.Vector3(1, 1, 1);
const OBSTACLE_SIZE = new THREE.Vector3(1.4, 1.4, 1.4);
const OBSTACLE_SPEED = 18;
const OBSTACLE_SPAWN_INTERVAL = 1.4;
const JUMP_DURATION = 0.8;
const JUMP_HEIGHT = 1.6;
const PENDING_JUMP = "pending";

const Player = React.forwardRef(function Player({ jumpRef }, ref) {
  const currentLane = useStore((state) => state.currentLane);
  const status = useStore((state) => state.status);

  useFrame((state) => {
    if (!ref.current) return;
    const laneIndex = currentLane + 1;
    ref.current.position.x = LANES[laneIndex] ?? 0;

    if (jumpRef.current === PENDING_JUMP) {
      jumpRef.current = state.clock.getElapsedTime();
    }

    let y = 0;
    if (status === GAME_STATES.PLAYING && jumpRef.current !== null) {
      const t = state.clock.getElapsedTime() - jumpRef.current;
      if (t >= JUMP_DURATION) {
        jumpRef.current = null;
      } else {
        y = Math.sin((t / JUMP_DURATION) * Math.PI) * JUMP_HEIGHT;
      }
    }
    ref.current.position.y = y;
    ref.current.position.z = 2;
  });

  return (
    <mesh ref={ref}>
      <boxGeometry args={[PLAYER_SIZE.x, PLAYER_SIZE.y, PLAYER_SIZE.z]} />
      <meshStandardMaterial color="#00d4ff" />
    </mesh>
  );
});

function Obstacles({ playerRef }) {
  const [obstacles, setObstacles] = useState([]);
  const spawnTimer = useRef(0);
  const status = useStore((state) => state.status);
  const die = useStore((state) => state.die);

  useEffect(() => {
    if (status !== GAME_STATES.PLAYING) {
      setObstacles([]);
      spawnTimer.current = 0;
    }
  }, [status]);

  useFrame((state, delta) => {
    if (status !== GAME_STATES.PLAYING) return;

    spawnTimer.current += delta;
    const shouldSpawn = spawnTimer.current >= OBSTACLE_SPAWN_INTERVAL;

    setObstacles((prev) => {
      const next = prev
        .map((obstacle) => ({ ...obstacle, z: obstacle.z + OBSTACLE_SPEED * delta }))
        .filter((obstacle) => obstacle.z < 12);

      if (shouldSpawn) {
        spawnTimer.current = 0;
        const lane = LANES[Math.floor(Math.random() * LANES.length)];
        next.push({ id: crypto.randomUUID(), x: lane, z: -50 });
      }

      return next;
    });

    if (!playerRef.current) return;

    obstacles.forEach((obstacle) => {
      const dx = Math.abs(playerRef.current.position.x - obstacle.x);
      const dy = Math.abs(playerRef.current.position.y - 0);
      const dz = Math.abs(playerRef.current.position.z - obstacle.z);

      const hitX = dx < (PLAYER_SIZE.x + OBSTACLE_SIZE.x) / 2;
      const hitY = dy < (PLAYER_SIZE.y + OBSTACLE_SIZE.y) / 2;
      const hitZ = dz < (PLAYER_SIZE.z + OBSTACLE_SIZE.z) / 2;

      if (hitX && hitY && hitZ) {
        die();
      }
    });
  });

  return (
    <group>
      {obstacles.map((obstacle) => (
        <mesh key={obstacle.id} position={[obstacle.x, 0, obstacle.z]}>
          <boxGeometry args={[OBSTACLE_SIZE.x, OBSTACLE_SIZE.y, OBSTACLE_SIZE.z]} />
          <meshStandardMaterial color="#ff4d4f" />
        </mesh>
      ))}
    </group>
  );
}

function ScoreTicker() {
  const status = useStore((state) => state.status);
  const addScore = useStore((state) => state.addScore);

  useFrame((_, delta) => {
    if (status === GAME_STATES.PLAYING) {
      addScore(delta * 10);
    }
  });

  return null;
}

export default function GameScene() {
  const status = useStore((state) => state.status);
  const score = useStore((state) => state.score);
  const highScore = useStore((state) => state.highScore);
  const startGame = useStore((state) => state.startGame);
  const restartGame = useStore((state) => state.restartGame);
  const setLane = useStore((state) => state.setLane);

  const playerRef = useRef(null);
  const jumpRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (status !== GAME_STATES.PLAYING) return;

      if (event.key === "ArrowLeft") {
        setLane((prev) => Math.max(prev - 1, -1));
      }
      if (event.key === "ArrowRight") {
        setLane((prev) => Math.min(prev + 1, 1));
      }
      if (event.code === "Space") {
        if (jumpRef.current === null) {
          jumpRef.current = PENDING_JUMP;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setLane, status]);

  const leaderboard = useMemo(() => [3210, 2450, 1980], []);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100vh",
        overflow: "hidden",
        background: "#05070f",
      }}
    >
      <Canvas camera={{ position: [0, 2, 8], fov: 60 }}>
        <color attach="background" args={["#05070f"]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[2, 5, 3]} intensity={1} />
        <VideoTextureProcessor scrollSpeed={0.5} />
        <Player ref={playerRef} jumpRef={jumpRef} />
        <Obstacles playerRef={playerRef} />
        <ScoreTicker />
      </Canvas>

      {status === GAME_STATES.IDLE && (
        <div style={overlayStyles}>
          <h1 style={{ margin: 0 }}>Neon Runner</h1>
          <p style={{ margin: "0.5rem 0 1rem" }}>Upload a video and hit start.</p>
          <button style={buttonStyles} type="button" onClick={startGame}>
            Start Game
          </button>
        </div>
      )}

      {status === GAME_STATES.PLAYING && (
        <div style={{ ...overlayStyles, top: "1.5rem", alignItems: "flex-start" }}>
          <div style={{ fontSize: "1.2rem" }}>Score: {Math.floor(score)}</div>
        </div>
      )}

      {status === GAME_STATES.GAME_OVER && (
        <div style={overlayStyles}>
          <h2 style={{ margin: 0 }}>Game Over</h2>
          <p style={{ margin: "0.5rem 0" }}>Final Score: {Math.floor(score)}</p>
          <p style={{ margin: "0 0 1rem" }}>High Score: {Math.floor(highScore)}</p>
          <button style={buttonStyles} type="button" onClick={restartGame}>
            Home
          </button>
          <div style={{ marginTop: "1.5rem", textAlign: "left" }}>
            <h3 style={{ margin: "0 0 0.5rem" }}>Leaderboard</h3>
            <ol style={{ margin: 0, paddingLeft: "1.2rem" }}>
              {leaderboard.map((entry) => (
                <li key={entry}>{entry}</li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

const overlayStyles = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "0.5rem",
  color: "white",
  fontFamily: "system-ui, sans-serif",
  textShadow: "0 2px 8px rgba(0, 0, 0, 0.6)",
};

const buttonStyles = {
  background: "#00d4ff",
  border: "none",
  color: "#05070f",
  padding: "0.6rem 1.5rem",
  borderRadius: "999px",
  cursor: "pointer",
  fontWeight: 600,
};
