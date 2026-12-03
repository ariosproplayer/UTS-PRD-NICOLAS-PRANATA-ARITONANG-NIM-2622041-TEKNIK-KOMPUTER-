import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTelemetrySnapshot } from './energyEngine';
import {
  buildInitialWallContacts,
  buildMonitoringSeries,
  buildReportCsv,
  classifySensorRule,
  computeAiPrediction,
  computeCoastalTelemetry,
  DEFAULT_THRESHOLDS,
  diagnosePowerSupplyNodes,
  evaluateBarrierAutomation,
  evaluateWallPerimeter,
  INITIAL_INCIDENTS,
} from './coastalDefenseEngine';

const baseEnergy = computeTelemetrySnapshot(
  {
    scenario: 'nominal',
    frequencyHz: 50,
    barrierOverrideClosed: false,
    batteryModeOverride: 'auto',
    wecFaultSimulated: false,
  },
  0,
);

test('classifySensorRule applies Green/Yellow/Red threshold logic accurately', () => {
  assert.equal(classifySensorRule(1.8, 2.6, 3.4), 'Safe');
  assert.equal(classifySensorRule(2.9, 2.6, 3.4), 'Warning');
  assert.equal(classifySensorRule(3.6, 2.6, 3.4), 'Danger');
  assert.equal(classifySensorRule(72, 85, 75, true), 'Danger');
});

test('evaluateBarrierAutomation raises barrier when Water Level > threshold or AI Risk > 80', () => {
  const byWater = evaluateBarrierAutomation({
    waterLevelM: 3.8,
    aiRiskScore: 55,
    thresholds: DEFAULT_THRESHOLDS,
    manualStatus: 'Ready',
    barrierLocked: false,
    emergencyTriggered: false,
  });
  assert.equal(byWater.effectiveStatus, 'Raised');

  const byRisk = evaluateBarrierAutomation({
    waterLevelM: 2.1,
    aiRiskScore: 86,
    thresholds: DEFAULT_THRESHOLDS,
    manualStatus: 'Standby',
    barrierLocked: false,
    emergencyTriggered: false,
  });
  assert.equal(byRisk.effectiveStatus, 'Raised');
});

test('evaluateBarrierAutomation locks barrier when Emergency Triggered', () => {
  const res = evaluateBarrierAutomation({
    waterLevelM: 2.0,
    aiRiskScore: 40,
    thresholds: DEFAULT_THRESHOLDS,
    manualStatus: 'Ready',
    barrierLocked: false,
    emergencyTriggered: true,
  });
  assert.equal(res.effectiveLocked, true);
  assert.equal(res.effectiveStatus, 'Raised');
});

test('computeCoastalTelemetry elevates threat level to CRITICAL or DANGER under storm_surge', () => {
  const stormEnergy = computeTelemetrySnapshot(
    {
      scenario: 'storm_surge',
      frequencyHz: 50,
      barrierOverrideClosed: false,
      batteryModeOverride: 'auto',
      wecFaultSimulated: false,
    },
    0,
  );
  const coastal = computeCoastalTelemetry({
    scenario: 'storm_surge',
    energyTelemetry: stormEnergy,
    thresholds: DEFAULT_THRESHOLDS,
    manualBarrierStatus: 'Ready',
    barrierLocked: false,
    emergencyStopped: false,
    tickIndex: 0,
  });
  assert.ok(coastal.operationalRiskScore >= 80);
  assert.ok(coastal.threatLevel === 'CRITICAL' || coastal.threatLevel === 'DANGER');
  assert.equal(coastal.barrierStatus, 'Raised');
});

test('buildMonitoringSeries and computeAiPrediction generate consistent series lengths', () => {
  const coastal = computeCoastalTelemetry({
    scenario: 'nominal',
    energyTelemetry: baseEnergy,
    thresholds: DEFAULT_THRESHOLDS,
    manualBarrierStatus: 'Ready',
    barrierLocked: false,
    emergencyStopped: false,
    tickIndex: 0,
  });

  assert.equal(buildMonitoringSeries(coastal, '1H').length, 6);
  assert.equal(buildMonitoringSeries(coastal, '7D').length, 7);
  assert.equal(buildMonitoringSeries(coastal, '30D').length, 5);

  const pred = computeAiPrediction(coastal, 'LSTM', '24H');
  assert.equal(pred.timeline.length, 6);
  assert.ok(pred.threatScorePct >= 0 && pred.threatScorePct <= 100);
});

test('buildReportCsv formats CSV output with coastal and incident rows', () => {
  const coastal = computeCoastalTelemetry({
    scenario: 'nominal',
    energyTelemetry: baseEnergy,
    thresholds: DEFAULT_THRESHOLDS,
    manualBarrierStatus: 'Ready',
    barrierLocked: false,
    emergencyStopped: false,
    tickIndex: 0,
  });

  const csv = buildReportCsv({
    period: 'Monthly',
    coastal,
    energy: baseEnergy,
    incidents: INITIAL_INCIDENTS,
  });

  assert.ok(csv.includes('INC-2026-001'));
  assert.ok(csv.includes('Monthly'));
  assert.ok(csv.includes('Operational Risk Score'));
});

test('evaluateWallPerimeter detects humans too close to the seawall and clears on acknowledgement', () => {
  const contacts = buildInitialWallContacts('storm_surge');
  const summary = evaluateWallPerimeter(contacts, 5.0);
  assert.equal(summary.breachCount, 1);
  assert.equal(summary.alarmTriggered, true);
  assert.equal(summary.closestDistanceM, 3.2);

  const acked = contacts.map((c) => ({ ...c, acknowledged: true }));
  const afterAck = evaluateWallPerimeter(acked, 5.0);
  assert.equal(afterAck.breachCount, 1);
  assert.equal(afterAck.alarmTriggered, false);
});

test('diagnosePowerSupplyNodes localizes active faults and supports isolation recovery', () => {
  const nominal = diagnosePowerSupplyNodes({
    energy: baseEnergy,
    faultScenario: 'none',
    isolatedStations: [],
  });
  assert.equal(nominal.faultCount, 0);
  assert.equal(nominal.activeFaultStationId, null);

  const convFault = diagnosePowerSupplyNodes({
    energy: baseEnergy,
    faultScenario: 'converter_overheat',
    isolatedStations: [],
  });
  assert.equal(convFault.faultCount, 1);
  assert.equal(convFault.activeFaultStationId, 'power_converter');
  assert.ok(convFault.busIntegrityPct < 80);

  const isolated = diagnosePowerSupplyNodes({
    energy: baseEnergy,
    faultScenario: 'converter_overheat',
    isolatedStations: ['power_converter'],
  });
  assert.equal(isolated.faultCount, 0);
});
