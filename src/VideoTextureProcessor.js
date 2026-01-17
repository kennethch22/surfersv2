import React, { useEffect, useRef, useState } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

const FALLBACK_TEXTURE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/axKRFwAAAAASUVORK5CYII=";

export default function VideoTextureProcessor({
  scrollSpeed = 0.6,
  tunnelRadius = 6,
  tunnelLength = 60,
  tunnelSegments = 32,
}) {
  const [videoTexture, setVideoTexture] = useState(null);
  const fallbackTexture = useLoader(THREE.TextureLoader, FALLBACK_TEXTURE);
  const activeTexture = videoTexture ?? fallbackTexture;
  const videoRef = useRef(null);
  const fileUrlRef = useRef(null);

  useEffect(() => {
    activeTexture.wrapS = THREE.RepeatWrapping;
    activeTexture.wrapT = THREE.RepeatWrapping;
    activeTexture.repeat.set(1, 2);
  }, [activeTexture]);

  useEffect(() => {
    return () => {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.src = "";
      }
      if (fileUrlRef.current) {
        URL.revokeObjectURL(fileUrlRef.current);
      }
    };
  }, []);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (fileUrlRef.current) {
      URL.revokeObjectURL(fileUrlRef.current);
    }

    const url = URL.createObjectURL(file);
    fileUrlRef.current = url;
    const video = document.createElement("video");
    video.src = url;
    video.crossOrigin = "anonymous";
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.play();

    videoRef.current = video;
    const texture = new THREE.VideoTexture(video);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 2);
    texture.needsUpdate = true;

    setVideoTexture(texture);
  };

  useFrame((_, delta) => {
    if (!activeTexture) return;
    activeTexture.offset.y = (activeTexture.offset.y + delta * scrollSpeed) % 1;
  });

  return (
    <group>
      <Html position={[0, tunnelRadius + 1.5, 0]} center>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.5rem",
            background: "rgba(0, 0, 0, 0.6)",
            padding: "0.75rem 1rem",
            borderRadius: "8px",
            color: "white",
            fontFamily: "sans-serif",
            fontSize: "0.9rem",
          }}
        >
          <div>Upload an MP4 for the scrolling tunnel</div>
          <input type="file" accept="video/mp4" onChange={handleFileChange} />
        </div>
      </Html>

      <mesh rotation={[0, 0, 0]}>
        <cylinderGeometry
          args={[tunnelRadius, tunnelRadius, tunnelLength, tunnelSegments, 1, true]}
        />
        <meshStandardMaterial map={activeTexture} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}
