/**
 * Pure TypeScript photography & solar optics maths powering Depth of Field Calculator,
 * Exposure Triangle Simulator, Golden Hour Calculator, Print Size Chooser and Focal Length Equivalent.
 */

export type SensorSpec = {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  cropFactor: number;
  cocMm: number;
};

export const SENSORS: SensorSpec[] = [
  { id: "ff", label: "Full Frame (35mm)", widthMm: 36, heightMm: 24, cropFactor: 1.0, cocMm: 0.03 },
  { id: "apsc-15", label: "APS-C 1.5x (Sony/Nikon/Fuji)", widthMm: 23.5, heightMm: 15.6, cropFactor: 1.53, cocMm: 0.02 },
  { id: "apsc-16", label: "APS-C 1.6x (Canon)", widthMm: 22.3, heightMm: 14.9, cropFactor: 1.61, cocMm: 0.019 },
  { id: "mft", label: "Micro Four Thirds (2.0x)", widthMm: 17.3, heightMm: 13.0, cropFactor: 2.0, cocMm: 0.015 },
  { id: "inch1", label: "1-inch Compact / Sony ZV", widthMm: 13.2, heightMm: 8.8, cropFactor: 2.72, cocMm: 0.011 },
  { id: "phone-main", label: "Smartphone Main (1/1.28\")", widthMm: 9.8, heightMm: 7.3, cropFactor: 3.55, cocMm: 0.008 },
  { id: "medium", label: "Medium Format (44x33mm)", widthMm: 43.8, heightMm: 32.9, cropFactor: 0.79, cocMm: 0.038 },
];

export type DofResult = {
  hyperfocalM: number;
  nearLimitM: number;
  farLimitM: number;
  totalDofM: number;
  inFrontPct: number;
  behindPct: number;
  cocMm: number;
};

export function calcDepthOfField(input: {
  sensorId: string;
  focalLengthMm: number;
  aperture: number;
  distanceM: number;
}): DofResult {
  const sensor = SENSORS.find((s) => s.id === input.sensorId) ?? SENSORS[0];
  const f = Math.max(1, input.focalLengthMm);
  const N = Math.max(0.7, input.aperture);
  const c = sensor.cocMm;
  const distMm = Math.max(100, input.distanceM * 1000);

  const hyperfocalMm = (f * f) / (N * c) + f;
  const nearMm = (distMm * (hyperfocalMm - f)) / (hyperfocalMm + distMm - 2 * f);
  const denomFar = hyperfocalMm - distMm;
  const farMm = denomFar <= 0 ? Infinity : (distMm * (hyperfocalMm - f)) / denomFar;

  const totalMm = farMm === Infinity ? Infinity : Math.max(0, farMm - nearMm);
  const inFront = distMm - nearMm;
  const inFrontPct = totalMm === Infinity || totalMm === 0 ? 0 : Math.round((inFront / totalMm) * 100);
  const behindPct = totalMm === Infinity || totalMm === 0 ? 100 : 100 - inFrontPct;

  return {
    hyperfocalM: Number((hyperfocalMm / 1000).toFixed(2)),
    nearLimitM: Number((nearMm / 1000).toFixed(2)),
    farLimitM: farMm === Infinity ? Infinity : Number((farMm / 1000).toFixed(2)),
    totalDofM: totalMm === Infinity ? Infinity : Number((totalMm / 1000).toFixed(2)),
    inFrontPct,
    behindPct,
    cocMm: c,
  };
}

export type ExposureResult = {
  ev100: number;
  sceneDeltaStops: number;
  meterLabel: string;
  motionBlurPx: number;
  bokehRadiusPx: number;
  noiseGrainSigma: number;
};

export function calcExposureTriangle(input: {
  aperture: number;
  shutterSec: number;
  iso: number;
  ambientEv: number;
}): ExposureResult {
  const N = Math.max(0.7, input.aperture);
  const t = Math.max(1 / 8000, input.shutterSec);
  const iso = Math.max(50, input.iso);

  const cameraEv100 = Math.log2((N * N) / t);
  const evAtIso = cameraEv100 - Math.log2(iso / 100);
  const delta = input.ambientEv - evAtIso; // positive = overexposed, negative = underexposed

  let meterLabel = "Balanced exposure";
  if (delta > 0.6) meterLabel = `Overexposed by +${delta.toFixed(1)} EV`;
  else if (delta < -0.6) meterLabel = `Underexposed by ${delta.toFixed(1)} EV`;

  const motionBlurPx = Math.min(28, Math.max(0, t * 42));
  const bokehRadiusPx = Math.min(18, Math.max(0.5, 22 / N));
  const noiseGrainSigma = Math.min(48, Math.max(0, Math.log2(iso / 100) * 7.5));

  return {
    ev100: Number(evAtIso.toFixed(2)),
    sceneDeltaStops: Number(delta.toFixed(2)),
    meterLabel,
    motionBlurPx: Number(motionBlurPx.toFixed(1)),
    bokehRadiusPx: Number(bokehRadiusPx.toFixed(1)),
    noiseGrainSigma: Number(noiseGrainSigma.toFixed(1)),
  };
}

export type FocalEqResult = {
  sourceCrop: number;
  targetCrop: number;
  eq35FocalMm: number;
  targetFocalMm: number;
  targetAperture: number;
  diagAovDeg: number;
  horizAovDeg: number;
  vertAovDeg: number;
};

export function calcFocalEquivalent(input: {
  sourceSensorId: string;
  targetSensorId: string;
  focalMm: number;
  aperture: number;
}): FocalEqResult {
  const src = SENSORS.find((s) => s.id === input.sourceSensorId) ?? SENSORS[1];
  const dst = SENSORS.find((s) => s.id === input.targetSensorId) ?? SENSORS[0];
  const eq35FocalMm = input.focalMm * src.cropFactor;
  const targetFocalMm = eq35FocalMm / dst.cropFactor;
  const targetAperture = (input.aperture * src.cropFactor) / dst.cropFactor;
  const diag = Math.hypot(src.widthMm, src.heightMm);
  const aov = (dim: number) => (2 * Math.atan(dim / (2 * Math.max(1, input.focalMm))) * 180) / Math.PI;

  return {
    sourceCrop: src.cropFactor,
    targetCrop: dst.cropFactor,
    eq35FocalMm: Number(eq35FocalMm.toFixed(1)),
    targetFocalMm: Number(targetFocalMm.toFixed(1)),
    targetAperture: Number(targetAperture.toFixed(1)),
    diagAovDeg: Number(aov(diag).toFixed(1)),
    horizAovDeg: Number(aov(src.widthMm).toFixed(1)),
    vertAovDeg: Number(aov(src.heightMm).toFixed(1)),
  };
}

export type PrintSizeRating = {
  label: string;
  widthIn: number;
  heightIn: number;
  widthCm: number;
  heightCm: number;
  effectiveDpi: number;
  tier: "Crisp (300+ DPI)" | "Sharp (240+ DPI)" | "Good at viewing distance (150+ DPI)" | "Soft (<150 DPI)";
  aspectMatch: boolean;
};

export const PRINT_PRESETS: { label: string; wIn: number; hIn: number; wCm: number; hCm: number }[] = [
  { label: "4 x 6 in (10 x 15 cm)", wIn: 4, hIn: 6, wCm: 10.2, hCm: 15.2 },
  { label: "5 x 7 in (13 x 18 cm)", wIn: 5, hIn: 7, wCm: 12.7, hCm: 17.8 },
  { label: "8 x 10 in (20 x 25 cm)", wIn: 8, hIn: 10, wCm: 20.3, hCm: 25.4 },
  { label: "A4 (21 x 29.7 cm)", wIn: 8.27, hIn: 11.69, wCm: 21.0, hCm: 29.7 },
  { label: "12 x 18 in (30 x 45 cm)", wIn: 12, hIn: 18, wCm: 30.5, hCm: 45.7 },
  { label: "A3 (29.7 x 42 cm)", wIn: 11.69, hIn: 16.54, wCm: 29.7, hCm: 42.0 },
  { label: "16 x 20 in (40 x 50 cm)", wIn: 16, hIn: 20, wCm: 40.6, hCm: 50.8 },
  { label: "A2 (42 x 59.4 cm)", wIn: 16.54, hIn: 23.39, wCm: 42.0, hCm: 59.4 },
  { label: "24 x 36 in Poster (60 x 90 cm)", wIn: 24, hIn: 36, wCm: 61.0, hCm: 91.4 },
];

export function calcPrintSizeRatings(widthPx: number, heightPx: number): PrintSizeRating[] {
  const shortPx = Math.min(widthPx, heightPx);
  const longPx = Math.max(widthPx, heightPx);
  const photoRatio = shortPx > 0 ? longPx / shortPx : 1;

  return PRINT_PRESETS.map((p) => {
    const dpiShort = shortPx / p.wIn;
    const dpiLong = longPx / p.hIn;
    const effectiveDpi = Math.round(Math.min(dpiShort, dpiLong));
    let tier: PrintSizeRating["tier"] = "Soft (<150 DPI)";
    if (effectiveDpi >= 300) tier = "Crisp (300+ DPI)";
    else if (effectiveDpi >= 240) tier = "Sharp (240+ DPI)";
    else if (effectiveDpi >= 150) tier = "Good at viewing distance (150+ DPI)";

    const printRatio = p.hIn / p.wIn;
    const aspectMatch = Math.abs(photoRatio - printRatio) <= 0.12;
    return {
      label: p.label,
      widthIn: p.wIn,
      heightIn: p.hIn,
      widthCm: p.wCm,
      heightCm: p.hCm,
      effectiveDpi,
      tier,
      aspectMatch,
    };
  });
}

export type SolarTimesResult = {
  solarNoonUtcMin: number;
  sunriseUtcMin: number | null;
  sunsetUtcMin: number | null;
  goldenMorningEndUtcMin: number | null;
  goldenEveningStartUtcMin: number | null;
  blueMorningStartUtcMin: number | null;
  blueEveningEndUtcMin: number | null;
  dayLengthMin: number;
  maxElevationDeg: number;
};

function rad(d: number) {
  return (d * Math.PI) / 180;
}
function deg(r: number) {
  return (r * 180) / Math.PI;
}

/** NOAA solar position algorithm (pure astronomical math, zero network calls). */
export function calcSolarTimes(input: { lat: number; lon: number; year: number; month: number; day: number }): SolarTimesResult {
  const lat = Math.max(-89.8, Math.min(89.8, input.lat));
  const lon = Math.max(-180, Math.min(180, input.lon));
  const dateUtc = Date.UTC(input.year, input.month - 1, input.day, 12, 0, 0);
  const jd = dateUtc / 86400000 + 2440587.5;
  const t = (jd - 2451545.0) / 36525.0;

  const geomMeanLongSun = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const geomMeanAnomSun = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const eccentEarthOrbit = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const sunEqOfCtr =
    Math.sin(rad(geomMeanAnomSun)) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(rad(2 * geomMeanAnomSun)) * (0.019993 - 0.000101 * t) +
    Math.sin(rad(3 * geomMeanAnomSun)) * 0.000289;
  const sunTrueLong = geomMeanLongSun + sunEqOfCtr;
  const sunAppLong = sunTrueLong - 0.00569 - 0.00478 * Math.sin(rad(125.04 - 1934.136 * t));
  const meanObliqEcliptic = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const obliqCorr = meanObliqEcliptic + 0.00256 * Math.cos(rad(125.04 - 1934.136 * t));
  const declin = deg(Math.asin(Math.sin(rad(obliqCorr)) * Math.sin(rad(sunAppLong))));

  const varY = Math.tan(rad(obliqCorr / 2)) ** 2;
  const eqOfTime =
    4 *
    deg(
      varY * Math.sin(2 * rad(geomMeanLongSun)) -
        2 * eccentEarthOrbit * Math.sin(rad(geomMeanAnomSun)) +
        4 * eccentEarthOrbit * varY * Math.sin(rad(geomMeanAnomSun)) * Math.cos(2 * rad(geomMeanLongSun)) -
        0.5 * varY * varY * Math.sin(4 * rad(geomMeanLongSun)) -
        1.25 * eccentEarthOrbit * eccentEarthOrbit * Math.sin(2 * rad(geomMeanAnomSun)),
    );

  const solarNoonUtcMin = 720 - 4 * lon - eqOfTime;

  const hourAngleForZenith = (zenithDeg: number): number | null => {
    const cosH =
      Math.cos(rad(zenithDeg)) / (Math.cos(rad(lat)) * Math.cos(rad(declin))) -
      Math.tan(rad(lat)) * Math.tan(rad(declin));
    if (cosH > 1 || cosH < -1) return null;
    return deg(Math.acos(cosH));
  };

  const haRise = hourAngleForZenith(90.833);
  const haGolden = hourAngleForZenith(84.0); // Sun at +6 deg elevation
  const haBlue = hourAngleForZenith(96.0); // Civil twilight (-6 deg)

  const sunriseUtcMin = haRise !== null ? solarNoonUtcMin - haRise * 4 : null;
  const sunsetUtcMin = haRise !== null ? solarNoonUtcMin + haRise * 4 : null;
  const goldenMorningEndUtcMin = haGolden !== null ? solarNoonUtcMin - haGolden * 4 : null;
  const goldenEveningStartUtcMin = haGolden !== null ? solarNoonUtcMin + haGolden * 4 : null;
  const blueMorningStartUtcMin = haBlue !== null ? solarNoonUtcMin - haBlue * 4 : null;
  const blueEveningEndUtcMin = haBlue !== null ? solarNoonUtcMin + haBlue * 4 : null;

  const maxElevationDeg = 90 - Math.abs(lat - declin);
  const dayLengthMin = haRise !== null ? haRise * 8 : maxElevationDeg > 0 ? 1440 : 0;

  return {
    solarNoonUtcMin,
    sunriseUtcMin,
    sunsetUtcMin,
    goldenMorningEndUtcMin,
    goldenEveningStartUtcMin,
    blueMorningStartUtcMin,
    blueEveningEndUtcMin,
    dayLengthMin: Math.round(dayLengthMin),
    maxElevationDeg: Number(maxElevationDeg.toFixed(1)),
  };
}
