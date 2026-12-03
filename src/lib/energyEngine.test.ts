import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildForecastSeries,
  computeTelemetrySnapshot,
  evaluateOptimizerDecisions,
  type SimulationControls,
} from './energyEngine';

const defaultControls: SimulationControls = {
  scenario: 'nominal',
  frequencyHz: 50,
  barrierOverrideClosed: false,
  batteryModeOverride: 'auto',
  wecFaultSimulated: false,
};

test('nominal telemetry snapshot computes coherent KPIs and subsystem structures', () => {
  const snap = computeTelemetrySnapshot(defaultControls, 0);

  assert.equal(snap.flowNodes.length, 6);
  assert.equal(snap.equipmentHealth.length, 7);
  assert.equal(snap.barrierAnalytics.subsystems.length, 6);
  assert.equal(snap.wave.units.length, 4);
  assert.equal(snap.solar.strings.length, 3);

  assert.ok(snap.overview.totalPowerGeneratedKw > 0);
  assert.ok(
    Math.abs(snap.overview.totalPowerGeneratedMw - snap.overview.totalPowerGeneratedKw / 1000) < 0.002,
  );
  assert.ok(snap.carbon.greenEnergyScore >= 0 && snap.carbon.greenEnergyScore <= 100);
  for (const item of snap.equipmentHealth) {
    assert.ok(item.scorePct >= 0 && item.scorePct <= 100);
  }
});

test('storm surge prioritizes barrier system and locks coastal gates', () => {
  const snap = computeTelemetrySnapshot({ ...defaultControls, scenario: 'storm_surge' }, 0);

  assert.equal(snap.barrierGateStatus, 'Locked — Storm Defense');
  assert.equal(snap.barrierHeightPct, 100);
  const barrierDecision = snap.optimizerDecisions.find((d) => d.id === 'opt-storm-barrier');
  assert.ok(barrierDecision, 'Expected Smart Energy Optimizer to prioritize Barrier System');
  assert.equal(barrierDecision?.priority, 'Critical');
});

test('high wave harvest triggers battery charge rule when SOC < 95%', () => {
  const snap = computeTelemetrySnapshot({ ...defaultControls, scenario: 'high_wave' }, 0);

  assert.ok(snap.wave.activePowerKw > 650);
  assert.equal(snap.battery.mode, 'Charging');
  assert.ok(snap.battery.chargeRateKw > 0);
  const chargeDecision = snap.optimizerDecisions.find((d) => d.id === 'opt-wave-charge');
  assert.ok(chargeDecision, 'Expected high wave energy to trigger battery charge rule');
});

test('battery full scenario routes surplus power to main grid', () => {
  const snap = computeTelemetrySnapshot({ ...defaultControls, scenario: 'battery_full' }, 0);

  assert.ok(snap.battery.socPct >= 95);
  assert.ok(snap.grid.outgoingPowerKw > 0);
  const exportDecision = snap.optimizerDecisions.find((d) => d.id === 'opt-battery-full');
  assert.ok(exportDecision, 'Expected full battery to trigger main grid export rule');
});

test('WEC fault simulation degrades turbine health and reduces power', () => {
  const healthy = computeTelemetrySnapshot(defaultControls, 0);
  const faulted = computeTelemetrySnapshot({ ...defaultControls, wecFaultSimulated: true }, 0);

  assert.equal(faulted.wave.turbineStatus, 'Fault');
  assert.ok(faulted.wave.activePowerKw < healthy.wave.activePowerKw);
  const faultUnit = faulted.wave.units.find((u) => u.id === 'WEC-03');
  assert.equal(faultUnit?.turbineStatus, 'Fault');
  assert.equal(faultUnit?.powerKw, 0);
});

test('forecast series produces expected slot counts for daily, weekly, and monthly horizons', () => {
  assert.equal(buildForecastSeries('nominal', 'daily').length, 6);
  assert.equal(buildForecastSeries('nominal', 'weekly').length, 7);
  assert.equal(buildForecastSeries('nominal', 'monthly').length, 4);
});

test('evaluateOptimizerDecisions covers low generation derate mitigation', () => {
  const decisions = evaluateOptimizerDecisions({
    wavePowerKw: 180,
    solarPowerKw: 90,
    socPct: 50,
    barrierEngaged: false,
    barrierLoadKw: 220,
    totalGeneratedKw: 240,
    inverterEfficiencyPct: 85,
  });

  assert.ok(decisions.some((d) => d.id === 'opt-derate-mitigation'));
});
