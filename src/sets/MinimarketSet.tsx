import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import {
  ContactShadow,
  Glow,
  INK_COLOR,
  InkBox,
  InkCylinder,
  InkShape,
  InkSphere,
} from "./cartoonPrimitives";
import {
  asphaltWetTexture,
  bumpTexture,
  doorSpillTexture,
  puddleMaskTexture,
  roughnessTexture,
  minimarketShelfTexture,
  minimarketSignTexture,
  softBokehTexture,
} from "./cartoonTextures";
import { CreviceAO, PuddleReflector, SssGlow } from "./dioramaLighting";
import type { SetProps } from "./types";

/** side length of the square street plane */
const FLOOR = 11;

/** Deterministic street that streams past a runner (three parallax depths) */
const RunStreet: React.FC<{ travelled: number; isNight: boolean }> = ({ travelled, isNight }) => {
  const wrapX = (x: number, span: number) => ((((x + span / 2) % span) + span) % span) - span / 2;
  return (
    <group>
      {/* Steady street light so the passing blocks stay readable after the shop leaves */}
      {[-1.5, 1.5].map((x) => (
        <pointLight key={x} position={[x, 2.5, -0.4]} color="#ffd59a" intensity={isNight ? 2.4 : 0.8} distance={6} decay={2} />
      ))}
      {/* FAR: rooftops and trees of the neighbourhood (slowest) */}
      {Array.from({ length: 11 }, (_, i) => {
        const x = wrapX(i * 1.45 - travelled * 0.35, 16);
        const h = 2.3 + ((i * 7) % 5) * 0.34;
        return (
          <group key={`far-${i}`} position={[x, 0, -5.2]}>
            <InkShape
              color={isNight ? (i % 2 ? "#22386a" : "#2b467c") : "#8c5670"}
              points={[[-0.62, 0], [0.62, 0], [0.62, h], [0, h + 0.42], [-0.62, h]]}
            />
            {[0, 1, 2].map((w) => (
              <mesh key={w} position={[-0.3 + w * 0.3, h - 0.45 - ((i + w) % 3) * 0.3, 0.01]}>
                <planeGeometry args={[0.13, 0.17]} />
                <meshBasicMaterial color={(i + w) % 3 === 0 ? "#8fc0ff" : "#ffcf75"} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* MID: shutters, garden fences, trees and street lamps (with the ground) */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = 2.9 + i * 1.3 - travelled;
        if (x < -3 || x > 4) return null;
        const kind = i % 3;
        return (
          <group key={`mid-${i}`} position={[x, 0, -2.1]}>
            {kind === 0 && (
              <group>
                <InkBox args={[1.1, 2.1, 0.3]} position={[0, 1.05, -0.15]} color={isNight ? "#8a7f9e" : "#c99a70"} />
                {[0.35, 0.62, 0.89, 1.16, 1.43].map((y) => (
                  <InkBox key={y} args={[0.82, 0.2, 0.04]} position={[0, y, 0.02]} color="#a9b6d0" edgeWidth={1.0} />
                ))}
                <InkShape position={[0, 2.1, 0.05]} color="#b0485a" points={[[-0.68, 0], [0.68, 0], [0.5, 0.36], [-0.5, 0.36]]} />
              </group>
            )}
            {kind === 1 && (
              <group>
                <InkBox args={[1.15, 0.07, 0.06]} position={[0, 0.86, 0]} color="#7786ad" />
                {[-0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48].map((fx) => (
                  <InkBox key={fx} args={[0.05, 0.9, 0.05]} position={[fx, 0.45, 0]} color="#7786ad" edgeWidth={1.0} />
                ))}
                <InkCylinder args={[0.07, 0.09, 1.7, 8]} position={[0.1, 0.85, -0.5]} color="#5a3c30" />
                <InkSphere position={[0.1, 1.9, -0.5]} radius={0.46} color={isNight ? "#4f8f78" : "#5a8248"} />
                <InkSphere position={[-0.24, 1.62, -0.42]} radius={0.3} color={isNight ? "#417a66" : "#4b7042"} />
              </group>
            )}
            {kind === 2 && (
              <group>
                <InkCylinder args={[0.05, 0.06, 2.5, 10]} position={[0, 1.25, 0.2]} color="#3a4454" />
                <InkBox args={[0.34, 0.04, 0.04]} position={[0.15, 2.48, 0.2]} color="#3a4454" />
                <InkSphere position={[0.32, 2.38, 0.2]} radius={0.09} color="#ffe39a" unlit />
                <Glow position={[0.32, 2.36, 0.3]} size={1.1} color="#ffd27a" opacity={isNight ? 0.6 : 0.15} />
              </group>
            )}
          </group>
        );
      })}

      {/* Destination: stairs up to the station bridge, arriving at the end */}
      <group position={[7.6 - travelled, 0, -1.75]}>
        {[0, 1, 2, 3, 4, 5].map((step) => (
          <InkBox
            key={step}
            args={[0.34, 0.2 * (step + 1), 0.9]}
            position={[step * 0.33 - 0.7, 0.1 * (step + 1), 0]}
            color={isNight ? "#56688c" : "#c4b49e"}
          />
        ))}
        <InkBox args={[2.1, 0.06, 0.06]} position={[0.12, 1.62, 0.46]} rotation={[0, 0, 0.55]} color="#8a4f38" />
        <group position={[-0.78, 1.55, 0.3]}>
          <InkBox args={[0.06, 1.1, 0.06]} position={[0, -0.55, 0]} color="#59616c" />
          <InkBox args={[0.82, 0.3, 0.05]} color="#2a5a4c" />
          {/* arrow pointing up the stairs */}
          <InkShape
            position={[0, 0, 0.04]}
            color="#fff1cc"
            points={[[-0.28, -0.035], [0.08, -0.035], [0.08, -0.1], [0.28, 0], [0.08, 0.1], [0.08, 0.035], [-0.28, 0.035]]}
            edgeWidth={1.0}
          />
        </group>
      </group>

      {/* Lamp sheen on the wet road behind the runner, so dark legs read clearly */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0.05]} scale={[1, 0.62, 1]}>
        <planeGeometry args={[3.8, 2.6]} />
        <meshBasicMaterial map={softBokehTexture("#ffd9a8")} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Road: lane dashes and puddles rushing past under the feet */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={`dash-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[wrapX(i * 0.8 - travelled, 9.6), 0.002, 0.95]}>
          <planeGeometry args={[0.42, 0.07]} />
          <meshBasicMaterial color={isNight ? "#8d9ac0" : "#f4ead8"} transparent opacity={0.7} depthWrite={false} />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh
          key={`puddle-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[wrapX(i * 1.6 + 0.4 - travelled, 9.6), 0.004, (i % 2) * 0.9 - 0.2]}
          scale={[1, 0.42, 1]}
        >
          <circleGeometry args={[0.34 + (i % 3) * 0.08, 24]} />
          <meshBasicMaterial color="#8fb4ff" transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}

      {/* NEAR: bollards sweeping past in front (fastest, strongest speed cue) */}
      {Array.from({ length: 4 }, (_, i) => (
        <group key={`near-${i}`} position={[wrapX(i * 2.3 + 1.2 - travelled * 1.75, 9.2), 0, 1.7]}>
          <InkCylinder args={[0.055, 0.065, 0.5, 10]} position={[0, 0.25, 0]} color="#232c45" />
          <InkSphere position={[0, 0.53, 0]} radius={0.07} color="#e0b447" />
        </group>
      ))}
    </group>
  );
};

/**
 * MinimarketSet — clean outlined storefront sized for 9:16 (sign 2.5 wide, never
 * cropped), bright shelves behind clear glass, checkout counter for the NPC
 * cashier, pavement furniture and a glossy wet street with reflections.
 * NPCs come ONLY from shot.npcs[].
 *
 * options.scrollSpeed (world units / second) turns the storefront into a running
 * street: the block slides past with far / near parallax layers, the wet road
 * scrolls, and the station stairs arrive at the end of the run.
 */
export const MinimarketSet: React.FC<SetProps> = ({ mood, options }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  const flicker = 0.97 + Math.sin(t * 7.8) * 0.03;
  const scrollSpeed =
    typeof options?.scrollSpeed === "number" ? (options.scrollSpeed as number) : 0;
  const travelled = scrollSpeed * t;

  const signTex = useMemo(() => minimarketSignTexture(), []);
  const shelfTex = useMemo(() => minimarketShelfTexture(false), []);
  // Wet-vs-dry street: cloned maps only when the road has to scroll under a runner
  const road = useMemo(() => {
    const color = asphaltWetTexture(isNight);
    const rough = roughnessTexture(5);
    const bump = bumpTexture("asphalt", 3, 3);
    const mask = puddleMaskTexture(5);
    if (!scrollSpeed) return { color, rough, bump, mask };
    const own = (tex: THREE.Texture) => {
      const copy = tex.clone();
      copy.needsUpdate = true;
      return copy;
    };
    return { color: own(color), rough: own(rough), bump: own(bump), mask };
  }, [isNight, scrollSpeed]);
  if (scrollSpeed) {
    road.color.offset.x = (travelled / FLOOR) * road.color.repeat.x;
    road.bump.offset.x = (travelled / FLOOR) * road.bump.repeat.x;
    road.rough.offset.x = travelled / FLOOR;
  }
  const wall = isNight ? "#41557c" : "#e8dac6";
  const spillTex = useMemo(() => doorSpillTexture(), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[FLOOR, FLOOR]} />
        <meshStandardMaterial
          map={road.color}
          color={isNight ? "#e8eeff" : "#ffffff"}
          roughnessMap={road.rough}
          roughness={1}
          bumpMap={road.bump}
          bumpScale={1.4}
          metalness={0.18}
        />
      </mesh>
      <PuddleReflector
        position={[0, -0.008, 0]}
        size={[FLOOR, FLOOR]}
        mask={road.mask}
        strength={isNight ? 0.46 : 0.28}
        shiftX={travelled}
      />
      {scrollSpeed > 0 && <RunStreet travelled={travelled} isNight={isNight} />}
      {!scrollSpeed &&
        [-3.6, -2.55, 2.5, 3.5].map((x, i) => (
          <group key={x} position={[x, 0, -6.4]}>
            <InkShape
              color={isNight ? (i % 2 ? "#22386a" : "#2b467c") : "#8c5670"}
              points={[[-0.6, 0], [0.6, 0], [0.6, 3.4 + (i % 3) * 0.5], [0, 3.9 + (i % 3) * 0.5], [-0.6, 3.4 + (i % 3) * 0.5]]}
            />
            {[0.9, 1.7, 2.5].map((y, w) => (
              <mesh key={y} position={[(w % 2 ? 0.24 : -0.2), y + (i % 2) * 0.2, 0.01]}>
                <planeGeometry args={[0.16, 0.2]} />
                <meshBasicMaterial color={(i + w) % 3 === 0 ? "#8fc0ff" : "#ffcf75"} toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}

      {/* Everything belonging to the minimarket block slides away while running */}
      <group position={[-travelled, 0, 0]}>
      {/* Shop light spilling across the wet road: shadows cut into this pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.15, 0.004, 0.62]} renderOrder={1}>
        <planeGeometry args={[4.6, 3.4]} />
        <meshBasicMaterial
          map={spillTex}
          color="#ffe6c4"
          transparent
          opacity={(isNight ? 0.36 : 0.14) * flicker}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Raised terrace with yellow lip */}
      <InkBox args={[3.9, 0.14, 1.3]} position={[0, 0.07, -1.7]} color={isNight ? "#56688c" : "#c4b49e"} />
      <InkBox args={[3.9, 0.04, 0.05]} position={[0, 0.142, -1.03]} color="#f0c24b" />

      {/* AO where the street meets the terrace and the terrace meets the wall */}
      <CreviceAO position={[0, 0.021, -0.9]} size={[3.9, 0.3]} rotation={[-Math.PI / 2, 0, 0]} />
      <CreviceAO position={[0, 0.146, -2.27]} size={[3.3, 0.32]} rotation={[-Math.PI / 2, 0, 0]} />

      {/* Building shell + tiled roof */}
      <InkBox args={[3.3, 3.5, 0.5]} position={[0, 1.89, -2.68]} color={wall} />
      <InkShape
        position={[0, 3.62, -2.3]}
        color={isNight ? "#6b3140" : "#b4533f"}
        points={[
          [-1.82, 0],
          [1.82, 0],
          [1.5, 0.62],
          [-1.5, 0.62],
        ]}
      />
      {[-1.3, -0.87, -0.43, 0, 0.43, 0.87, 1.3].map((x) => (
        <InkBox key={x} args={[0.025, 0.56, 0.02]} position={[x, 3.93, -2.27]} color={INK_COLOR} edgeWidth={0.8} />
      ))}

      {/* warm light wrapping the thin eave tiles from below */}
      <SssGlow position={[0, 3.68, -2.26]} size={[3.9, 0.5]} opacity={isNight ? 0.24 : 0.1} />

      {/* Lit storefront */}
      <mesh position={[0, 1.36, -2.4]}>
        <planeGeometry args={[2.7, 2.02]} />
        <meshBasicMaterial map={shelfTex} color={isNight ? "#f4efe2" : "#ffffff"} toneMapped={false} />
      </mesh>
      {/* Checkout counter (cashier NPC stands behind it) */}
      <InkBox args={[0.92, 0.56, 0.1]} position={[0.78, 0.6, -2.18]} color="#2f79b5" />
      <InkBox args={[1.0, 0.07, 0.14]} position={[0.78, 0.9, -2.18]} color="#f2e9d8" />
      <InkBox args={[0.2, 0.14, 0.06]} position={[1.06, 1.01, -2.18]} color="#39404c" />
      {/* Window frames: two panes + sliding door */}
      {[-1.34, -0.45, 0.45, 1.34].map((x) => (
        <InkBox key={x} args={[0.06, 2.04, 0.06]} position={[x, 1.36, -2.1]} color="#cfd6de" />
      ))}
      <InkBox args={[2.76, 0.08, 0.08]} position={[0, 2.38, -2.1]} color="#cfd6de" />
      <InkBox args={[2.76, 0.14, 0.1]} position={[0, 0.34, -2.1]} color="#8f9aa8" />
      <InkBox args={[0.04, 0.4, 0.04]} position={[-0.1, 1.3, -2.06]} color="#5a636e" />
      <InkBox args={[0.04, 0.4, 0.04]} position={[0.1, 1.3, -2.06]} color="#5a636e" />
      {[-0.95, 0.1].map((x, i) => (
        <mesh key={x} position={[x, 1.4, -2.07]} rotation={[0, 0, -0.5]}>
          <planeGeometry args={[0.09 + i * 0.05, 1.7]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      ))}

      {/* Fascia sign */}
      <group position={[0, 2.82, -2.1]}>
        <InkBox args={[2.58, 0.76, 0.26]} color="#8c2620" />
        <mesh position={[0, 0, 0.134]}>
          <planeGeometry args={[2.5, 0.7]} />
          <meshBasicMaterial map={signTex} color={new THREE.Color(flicker, flicker, flicker)} toneMapped={false} />
        </mesh>
        <Glow position={[0, -0.1, 0.24]} size={[3.5, 1.5]} color="#ffd9a0" opacity={isNight ? 0.2 : 0.06} />
        {/* tight additive halo = cheap, deterministic bloom on the lettering */}
        <Glow position={[0, 0.04, 0.2]} size={[2.9, 0.9]} color="#ffb59a" opacity={isNight ? 0.17 : 0.05} />
        <pointLight position={[0, -0.55, 1.0]} color="#ffdca0" intensity={isNight ? 2.0 : 0.8} distance={6} decay={2} />
      </group>
      <Glow position={[0, 1.2, -1.9]} size={[3.6, 2.8]} color="#ffe7b0" opacity={isNight ? 0.14 : 0.05} />

      {/* Blue chair, round table with iced coffee, red chair */}
      <group position={[-0.98, 0.14, -1.34]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.6, 0.46]} opacity={0.55} />
        <InkBox args={[0.4, 0.05, 0.38]} position={[0, 0.4, 0]} color="#2c75b8" />
        <InkBox args={[0.4, 0.4, 0.045]} position={[0, 0.63, -0.17]} color="#2c75b8" />
        {[[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]].map(([x, z], i) => (
          <InkBox key={i} args={[0.045, 0.4, 0.045]} position={[x, 0.2, z]} color="#245f96" />
        ))}
      </group>
      <group position={[-0.46, 0.14, -1.3]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.6, 0.44]} opacity={0.55} />
        <InkCylinder args={[0.2, 0.22, 0.04, 16]} position={[0, 0.02, 0]} color="#c4bfb6" />
        <InkCylinder args={[0.04, 0.045, 0.6, 10]} position={[0, 0.33, 0]} color="#b4afa6" />
        <InkCylinder args={[0.3, 0.3, 0.045, 18]} position={[0, 0.65, 0]} color="#f2ece0" />
        <InkCylinder args={[0.065, 0.048, 0.18, 12]} position={[-0.06, 0.77, 0.02]} color="#a06e46" />
        <InkBox args={[0.016, 0.16, 0.016]} position={[-0.04, 0.9, 0.02]} rotation={[0, 0, -0.22]} color="#d94638" />
      </group>
      <group position={[1.12, 0.14, -1.32]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.6, 0.46]} opacity={0.55} />
        <InkBox args={[0.4, 0.05, 0.38]} position={[0, 0.4, 0]} color="#d94638" />
        <InkBox args={[0.4, 0.06, 0.045]} position={[0, 0.82, -0.17]} color="#d94638" />
        {[-0.13, -0.04, 0.04, 0.13].map((x) => (
          <InkBox key={x} args={[0.04, 0.38, 0.035]} position={[x, 0.61, -0.17]} color="#d94638" />
        ))}
        {[[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]].map(([x, z], i) => (
          <InkBox key={i} args={[0.045, 0.4, 0.045]} position={[x, 0.2, z]} color="#b0362a" />
        ))}
      </group>

      {/* Street lamp swaying on the utility pole */}
      <InkBox args={[0.46, 0.04, 0.04]} position={[1.55, 2.3, -1.68]} color="#3a4454" />
      <group position={[1.34, 2.3, -1.66]} rotation={[0, 0, Math.sin(t * 3.1) * 0.13]}>
        <InkBox args={[0.016, 0.22, 0.016]} position={[0, -0.11, 0]} color={INK_COLOR} />
        <InkShape color="#2c5b50" position={[0, -0.24, 0]} points={[[-0.15, -0.04], [-0.06, 0.07], [0.06, 0.07], [0.15, -0.04]]} />
        <Glow position={[0, -0.31, 0.08]} size={0.7} color="#ffd27a" opacity={isNight ? 0.6 : 0.15} />
      </group>

      {/* Water gallons, bin, potted plant, utility pole + cables */}
      {[-1.56, -1.34].map((x) => (
        <group key={x}>
          <InkCylinder args={[0.1, 0.1, 0.36, 12]} position={[x, 0.32, -1.95]} color="#3f8fd0" />
          <InkCylinder args={[0.04, 0.04, 0.07, 8]} position={[x, 0.53, -1.95]} color="#2d5f96" />
        </group>
      ))}
      <InkCylinder args={[0.15, 0.12, 0.44, 12]} position={[1.55, 0.36, -1.85]} color="#4a7a5c" />
      <InkCylinder args={[0.06, 0.075, 4.6, 10]} position={[1.78, 2.2, -1.7]} color="#3a4454" />
      {[3.95, 4.25].map((y, i) => (
        <InkBox key={y} args={[7, 0.02, 0.02]} position={[0, y, -1.7]} rotation={[0, 0, i === 0 ? -0.04 : 0.025]} color={INK_COLOR} />
      ))}
      </group>
    </group>
  );
};
