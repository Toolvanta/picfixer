import assert from "node:assert/strict";
import test from "node:test";
import {
  calcDepthOfField,
  calcExposureTriangle,
  calcFocalEquivalent,
  calcPrintSizeRatings,
  calcSolarTimes,
} from "./cameraMath.ts";

test("calcDepthOfField matches classic 50mm f/1.8 on Full Frame at 2m", () => {
  const dof = calcDepthOfField({ sensorId: "ff", focalLengthMm: 50, aperture: 1.8, distanceM: 2 });
  assert.ok(dof.hyperfocalM > 44 && dof.hyperfocalM < 49);
  assert.ok(dof.nearLimitM > 1.85 && dof.nearLimitM < 1.95);
  assert.ok(dof.farLimitM > 2.05 && dof.farLimitM < 2.15);
  assert.ok(dof.totalDofM > 0.14 && dof.totalDofM < 0.24);
});

test("calcExposureTriangle evaluates Sunny 16 baseline at EV 15", () => {
  // f/16, 1/125s, ISO 100 -> EV ~15
  const ex = calcExposureTriangle({ aperture: 16, shutterSec: 1 / 125, iso: 100, ambientEv: 15 });
  assert.ok(Math.abs(ex.sceneDeltaStops) < 0.25);
});

test("calcFocalEquivalent converts 35mm APS-C 1.5x cleanly", () => {
  const res = calcFocalEquivalent({ sourceSensorId: "apsc-15", targetSensorId: "ff", focalMm: 35, aperture: 1.8 });
  assert.ok(Math.abs(res.eq35FocalMm - 53.6) < 0.5);
  assert.ok(res.targetAperture > 2.6 && res.targetAperture < 2.9);
});

test("calcPrintSizeRatings flags 2400x3600px as Crisp for 4x6 and Soft for Poster", () => {
  const ratings = calcPrintSizeRatings(2400, 3600);
  const fourSix = ratings.find((r) => r.label.startsWith("4 x 6"))!;
  const poster = ratings.find((r) => r.label.startsWith("24 x 36"))!;
  assert.equal(fourSix.tier, "Crisp (300+ DPI)");
  assert.equal(poster.tier, "Soft (<150 DPI)");
});

test("calcSolarTimes returns plausible equinox sunrise/sunset around 06:00/18:00 UTC near 0,0", () => {
  const sun = calcSolarTimes({ lat: 0, lon: 0, year: 2026, month: 3, day: 21 });
  assert.ok(sun.sunriseUtcMin !== null && sun.sunsetUtcMin !== null);
  assert.ok(Math.abs(sun.dayLengthMin - 727) < 20);
  assert.ok(sun.goldenMorningEndUtcMin! > sun.sunriseUtcMin!);
  assert.ok(sun.goldenEveningStartUtcMin! < sun.sunsetUtcMin!);
});
