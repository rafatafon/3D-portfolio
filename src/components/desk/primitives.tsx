"use client";

import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Shared building blocks for the procedural desk objects: a rounded box with
// the standard material, and canvas-painted textures (the scene uses no
// external 3D assets or images beyond the wallpaper; see DESIGN.md).
export type Vec3 = [number, number, number];
const white = "#e8e8e5";

export function textureFromCanvas(
  draw: (ctx: CanvasRenderingContext2D) => void,
  width = 512,
  height = 512,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function keyboardTexture(dark = false) {
  return textureFromCanvas(
    (ctx) => {
      ctx.fillStyle = dark ? "#17181b" : "#bdbec0";
      ctx.fillRect(0, 0, 1024, 384);
      const rows = [
        "esc  1  2  3  4  5  6  7  8  9  0  -  =",
        "tab  Q  W  E  R  T  Y  U  I  O  P  [  ]",
        "caps  A  S  D  F  G  H  J  K  L  ;  '  ↵",
        "shift  Z  X  C  V  B  N  M  ,  .  /  ↑  ↑",
      ];
      rows.forEach((row, y) =>
        row.split("  ").forEach((label, x) => {
          ctx.fillStyle = dark ? "#25262a" : "#f3f3f1";
          ctx.beginPath();
          ctx.roundRect(8 + x * 78, 8 + y * 75, 69, 64, 8);
          ctx.fill();
          ctx.fillStyle = dark ? "#d0d1d4" : "#64666b";
          ctx.font = "17px Arial";
          ctx.fillText(label, 20 + x * 78, 43 + y * 75);
        }),
      );
      [0, 1, 2, 9, 10, 11, 12].forEach((x) => {
        ctx.fillStyle = dark ? "#25262a" : "#f3f3f1";
        ctx.beginPath();
        ctx.roundRect(8 + x * 78, 308, 69, 65, 8);
        ctx.fill();
      });
      ctx.beginPath();
      ctx.roundRect(242, 308, 454, 65, 8);
      ctx.fill();
    },
    1024,
    384,
  );
}

// The same rounded box drei's RoundedBox builds: an extruded rounded outline
// with bevelled edges and creased normals. Creasing groups vertices in cells of
// 0.01 units and compares every pair in a cell, so a millimetre-sized part, all
// in one cell, costs far more than the desk top. drei also builds one per
// instance, again on every Suspense retry: together that froze phones for
// seconds right before the intro. Here each distinct box is built once and
// shared for the life of the page, and parts too small to show their rounding
// (a corner under 0.004 units, less than a pixel) get fewer segments.
const EPS = 0.00001;
const CREASE_ANGLE = 0.4;
const TINY_CORNER = 0.004;
const boxes = new Map<string, THREE.BufferGeometry>();

function sharedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
) {
  const key = [width, height, depth, radius].join();
  let geometry = boxes.get(key);
  if (!geometry) {
    geometry = roundedBoxGeometry(width, height, depth, radius);
    boxes.set(key, geometry);
  }
  return geometry;
}

function roundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
) {
  const shape = new THREE.Shape();
  const r = radius - EPS;
  const tiny = radius < TINY_CORNER;
  const right = width - r * 2;
  const top = height - r * 2;
  shape.absarc(EPS, EPS, EPS, -Math.PI / 2, -Math.PI, true);
  shape.absarc(EPS, top, EPS, Math.PI, Math.PI / 2, true);
  shape.absarc(right, top, EPS, Math.PI / 2, 0, true);
  shape.absarc(right, EPS, EPS, 0, -Math.PI / 2, true);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - radius * 2,
    bevelEnabled: true,
    bevelSegments: tiny ? 2 : 8,
    steps: 1,
    bevelSize: r,
    bevelThickness: radius,
    curveSegments: tiny ? 1 : 3,
  });
  geometry.center();
  return toCreasedNormals(geometry, CREASE_ANGLE);
}

export function Box({
  size,
  position,
  color = white,
  radius = 0.02,
  rotation,
  metalness = 0,
  roughness = 0.55,
  map,
}: {
  size: Vec3;
  position: Vec3;
  color?: string;
  radius?: number;
  rotation?: Vec3;
  metalness?: number;
  roughness?: number;
  map?: THREE.Texture;
}) {
  const corner = Math.min(radius, Math.min(...size) / 2);
  const geometry = sharedBoxGeometry(...size, corner);
  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        map={map}
      />
    </mesh>
  );
}
