import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCalligraphicVelocity,
  computeGlideTransition,
  computeNibStrokeWidth,
  computeStrokeCurvatures,
  evaluateHermiteBridge,
  normalizePenModelId,
  smootherstep,
  stepPoisedPenTilt,
} from './penKinematics';
import { PEN_MODELS } from './types';

test('smootherstep has zero boundary clamping and symmetric midpoint', () => {
  assert.equal(smootherstep(-0.5), 0);
  assert.equal(smootherstep(0), 0);
  assert.equal(smootherstep(0.5), 0.5);
  assert.equal(smootherstep(1), 1);
  assert.equal(smootherstep(1.5), 1);
});

test('evaluateHermiteBridge starts and ends accurately with gentle arc lift', () => {
  const params = {
    fromX: 100,
    fromY: 200,
    fromDx: 1,
    fromDy: 0,
    toX: 140,
    toY: 190,
    toDx: 0,
    toDy: 1,
    arcLiftY: -2,
  };
  const start = evaluateHermiteBridge(params, 0);
  const mid = evaluateHermiteBridge(params, 0.5);
  const end = evaluateHermiteBridge(params, 1);

  assert.equal(start.x, 100);
  assert.equal(start.y, 200);
  assert.equal(start.liftEnvelope, 0);
  assert.equal(end.x, 140);
  assert.equal(end.y, 190);
  assert.equal(end.liftEnvelope, 0);
  assert.ok(mid.liftEnvelope > 0.99);
});

test('computeStrokeCurvatures returns near-zero for straight line and high for hairpin turn', () => {
  const straight = [
    { dx: 1, dy: 0 },
    { dx: 1, dy: 0 },
    { dx: 1, dy: 0 },
    { dx: 1, dy: 0 },
  ];
  const straightCurv = computeStrokeCurvatures(straight);
  assert.ok(straightCurv.every((c) => c < 0.01));

  const hairpin = [
    { dx: 0, dy: 1 },
    { dx: 0.7, dy: 0.7 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: -1 },
  ];
  const hairpinCurv = computeStrokeCurvatures(hairpin);
  assert.ok(Math.max(...hairpinCurv) > 0.5);
});

test('computeCalligraphicVelocity slows on tight curves and accelerates smoothly with live queue', () => {
  const straightSpeed = computeCalligraphicVelocity({
    motionSpeed: 1.0,
    penPaceFactor: 1.0,
    strokeProgress: 0.5,
    localCurvature: 0,
    queueDepth: 0,
    isLiveTyping: false,
    isReducedMotion: false,
  });
  const curveSpeed = computeCalligraphicVelocity({
    motionSpeed: 1.0,
    penPaceFactor: 1.0,
    strokeProgress: 0.5,
    localCurvature: 0.9,
    queueDepth: 0,
    isLiveTyping: false,
    isReducedMotion: false,
  });
  const queuedSpeed = computeCalligraphicVelocity({
    motionSpeed: 1.0,
    penPaceFactor: 1.0,
    strokeProgress: 0.5,
    localCurvature: 0,
    queueDepth: 4,
    isLiveTyping: true,
    isReducedMotion: false,
  });

  assert.ok(curveSpeed < straightSpeed, 'pen should decelerate gracefully in tight curves');
  assert.ok(queuedSpeed > straightSpeed, 'pen should smoothly keep pace when user types ahead');
  assert.ok(straightSpeed < 240, 'default calligraphic pace must feel unhurried');
});

test('computeGlideTransition keeps intra-char and inter-char lifts whisper-low (no bouncing)', () => {
  const intra = computeGlideTransition({
    distancePx: 14,
    kind: 'intra-char',
    motionSpeed: 1.0,
    queueDepth: 0,
    isReducedMotion: false,
  });
  const inter = computeGlideTransition({
    distancePx: 18,
    kind: 'inter-char',
    motionSpeed: 1.0,
    queueDepth: 0,
    isReducedMotion: false,
  });
  const newline = computeGlideTransition({
    distancePx: 500,
    kind: 'newline',
    motionSpeed: 1.0,
    queueDepth: 0,
    isReducedMotion: false,
  });

  assert.ok(intra.peakLift <= 0.14, 'intra-char lift must stay subtle');
  assert.ok(inter.peakLift <= 0.14, 'inter-char lift must stay subtle');
  assert.ok(newline.durationMs >= 210, 'carriage return should be calm and sweeping');
});

test('stepPoisedPenTilt stays tightly bounded without rapid angular jiggle', () => {
  let tilt = 0;
  // Simulate alternating rapid directional flips inside a tight letter loop
  for (let i = 0; i < 30; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    tilt = stepPoisedPenTilt({
      currentTilt: tilt,
      strokeDx: dir,
      strokeDy: dir,
      lift: 0,
      tiltEnergy: 1.0,
      isTouchingPaper: true,
      dtSec: 0.016,
    });
    assert.ok(Math.abs(tilt) <= 1.8, `tilt ${tilt} exceeded poised calligraphic bound`);
  }
});

test('computeNibStrokeWidth produces authentic Gothic chisel contrast and Architect uniformity', () => {
  const gothicPen = PEN_MODELS.find((p) => p.id === 'gothic')!;
  const architectPen = PEN_MODELS.find((p) => p.id === 'architect')!;
  const chiselAngle = gothicPen.chiselAngleRad!;

  // Stroke parallel to chisel edge -> thin hairline
  const gothicHairline = computeNibStrokeWidth({
    baseWidth: 2.25,
    pressureRange: 0.35,
    dx: Math.cos(chiselAngle),
    dy: Math.sin(chiselAngle),
    tMid: 0.5,
    taperDepth: 0.3,
    pen: gothicPen,
  });

  // Stroke perpendicular to chisel edge -> thick broad band
  const gothicBroad = computeNibStrokeWidth({
    baseWidth: 2.25,
    pressureRange: 0.35,
    dx: -Math.sin(chiselAngle),
    dy: Math.cos(chiselAngle),
    tMid: 0.5,
    taperDepth: 0.3,
    pen: gothicPen,
  });

  assert.ok(
    gothicBroad / gothicHairline > 2.4,
    `expected strong Gothic broad-edge contrast, got ${(gothicBroad / gothicHairline).toFixed(2)}`
  );

  // Architect needle pen should remain nearly uniform regardless of stroke direction
  const archDown = computeNibStrokeWidth({
    baseWidth: 2.25,
    pressureRange: 0.35,
    dx: 0,
    dy: 1,
    tMid: 0.5,
    taperDepth: 0.12,
    pen: architectPen,
  });
  const archUp = computeNibStrokeWidth({
    baseWidth: 2.25,
    pressureRange: 0.35,
    dx: 0,
    dy: -1,
    tMid: 0.5,
    taperDepth: 0.12,
    pen: architectPen,
  });
  assert.ok(Math.abs(archDown - archUp) < 0.35, 'architectural pen should produce uniform drafting width');
});

test('normalizePenModelId safely migrates legacy pen IDs', () => {
  assert.equal(normalizePenModelId('technical'), 'architect');
  assert.equal(normalizePenModelId('rollerball'), 'brass');
  assert.equal(normalizePenModelId('gothic'), 'gothic');
  assert.equal(normalizePenModelId('quill'), 'quill');
  assert.equal(normalizePenModelId('unknown-id'), 'meister');
});
