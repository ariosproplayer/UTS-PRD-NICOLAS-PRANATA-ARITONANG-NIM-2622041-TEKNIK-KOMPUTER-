export type ScenarioId = 'nominal' | 'high_wave' | 'cloud_drop' | 'storm_surge' | 'battery_full';

export type EnergySubMenu =
  | 'overview'
  | 'wave'
  | 'solar'
  | 'battery'
  | 'grid'
  | 'analytics'
  | 'forecast'
  | 'health'
  | 'power_3d';

export type ForecastHorizon = 'daily' | 'weekly' | 'monthly';

export type TurbineStatus = 'Active' | 'Standby' | 'Fault';
export type GeneratorStatus = 'Online' | 'Offline';
export type GridFrequency = 50 | 60;
export type BatteryMode = 'Charging' | 'Discharging' | 'Standby';

export interface EnergyFlowNode {
  id: 'wave_gen' | 'solar_gen' | 'converter' | 'battery' | 'control_center' | 'barrier';
  label: string;
  voltageV: number;
  currentA: number;
  powerKw: number;
  tempC: number;
  status: 'Nominal' | 'High Load' | 'Advisory' | 'Fault';
}

export interface WecUnit {
  id: string;
  name: string;
  buoyHeaveM: number;
  powerKw: number;
  turbineStatus: TurbineStatus;
  generatorStatus: GeneratorStatus;
  rpm: number;
}

export interface SolarString {
  id: string;
  name: string;
  voltageV: number;
  currentA: number;
  powerKw: number;
  tempC: number;
  efficiencyPct: number;
}

export interface BarrierSubsystemLoad {
  id: string;
  name: string;
  activeLoadKw: number;
  perHourKwh: number;
  dailyKwh: number;
  monthlyMwh: number;
  priority: 'Critical' | 'Essential' | 'Standard';
}

export interface EquipmentHealthItem {
  id: string;
  name: string;
  scorePct: number;
  metricDetail: string;
  status: 'Optimal' | 'Advisory' | 'Critical';
  nextServiceHours: number;
}

export interface OptimizerDecision {
  id: string;
  ruleCondition: string;
  action: string;
  targetNode: string;
  allocatedKw: number;
  active: boolean;
  priority: 'Critical' | 'Optimization' | 'Grid Export';
}

export interface ForecastPoint {
  label: string;
  waveEnergyKwh: number;
  solarEnergyKwh: number;
  systemConsumptionKwh: number;
  reserveEnergyKwh: number;
}

export interface PowerQualityEvent {
  id: string;
  timestamp: string;
  type: 'Voltage Sag' | 'Voltage Swell' | 'Transient Detection' | 'Harmonic Filter';
  magnitude: string;
  durationMs: number;
  resolved: boolean;
}

export interface SimulationControls {
  scenario: ScenarioId;
  frequencyHz: GridFrequency;
  barrierOverrideClosed: boolean;
  batteryModeOverride: 'auto' | BatteryMode;
  wecFaultSimulated: boolean;
}

export interface TelemetrySnapshot {
  timestamp: string;
  scenario: ScenarioId;
  scenarioLabel: string;
  barrierGateStatus: 'Open — Normal Tide' | 'Elevated — Surge Ready' | 'Locked — Storm Defense';
  barrierHeightPct: number;

  overview: {
    totalPowerGeneratedKw: number;
    totalPowerGeneratedMw: number;
    incomingVoltageV: number;
    outgoingVoltageV: number;
    currentA: number;
    powerFactorPct: number;
    systemEfficiencyPct: number;
    dailyProductionKwh: number;
    monthlyProductionMwh: number;
  };

  executive: {
    totalGeneratedEnergyKwh: number;
    totalConsumedEnergyKwh: number;
    batteryRemainingKwh: number;
    energyCostSavingsUsd: number;
    renewableContributionPct: number;
    carbonReductionTon: number;
    networkHealthPct: number;
    systemUptimePct: number;
  };

  wave: {
    waveHeightM: number;
    wavePeriodS: number;
    waveDirectionDeg: number;
    waveEnergyPotentialKw: number;
    energyHarvestedKwh: number;
    turbineStatus: TurbineStatus;
    generatorStatus: GeneratorStatus;
    activePowerKw: number;
    units: WecUnit[];
  };

  solar: {
    irradianceWm2: number;
    panelVoltageV: number;
    panelCurrentA: number;
    energyProductionKwh: number;
    solarEfficiencyPct: number;
    panelTempC: number;
    activePowerKw: number;
    strings: SolarString[];
  };

  battery: {
    capacityKwh: number;
    voltageV: number;
    currentA: number;
    chargeRateKw: number;
    dischargeRateKw: number;
    tempC: number;
    healthPct: number;
    socPct: number;
    sohPct: number;
    mode: BatteryMode;
    remainingKwh: number;
  };

  grid: {
    incomingPowerKw: number;
    outgoingPowerKw: number;
    gridStabilityPct: number;
    frequencyHz: GridFrequency;
    voltageSagCount: number;
    voltageSwellCount: number;
    transientDetected: boolean;
    thdPct: number;
    qualityEvents: PowerQualityEvent[];
  };

  flowNodes: EnergyFlowNode[];

  barrierAnalytics: {
    totalLoadKw: number;
    perHourKwh: number;
    dailyKwh: number;
    monthlyMwh: number;
    subsystems: BarrierSubsystemLoad[];
  };

  equipmentHealth: EquipmentHealthItem[];

  carbon: {
    co2SavedKg: number;
    co2SavedTon: number;
    renewableContributionPct: number;
    carbonOffsetPct: number;
    greenEnergyScore: number;
  };

  optimizerDecisions: OptimizerDecision[];

  forecastSummary: {
    waveTomorrowKwh: number;
    solarTomorrowKwh: number;
    consumptionTomorrowKwh: number;
    remainingReserveKwh: number;
  };
}

interface ScenarioBaseline {
  label: string;
  waveHeightM: number;
  wavePeriodS: number;
  waveDirectionDeg: number;
  irradianceWm2: number;
  panelTempC: number;
  inverterEfficiencyPct: number;
  socPct: number;
  sohPct: number;
  batteryTempC: number;
  barrierEngaged: boolean;
  barrierHeightPct: number;
  voltageSagCount: number;
  voltageSwellCount: number;
  transientDetected: boolean;
  cableTempC: number;
}

const SCENARIO_BASELINES: Record<ScenarioId, ScenarioBaseline> = {
  nominal: {
    label: 'Nominal Coastal Sea',
    waveHeightM: 2.3,
    wavePeriodS: 8.4,
    waveDirectionDeg: 214,
    irradianceWm2: 820,
    panelTempC: 39.4,
    inverterEfficiencyPct: 96.4,
    socPct: 74.0,
    sohPct: 97.2,
    batteryTempC: 29.5,
    barrierEngaged: false,
    barrierHeightPct: 18,
    voltageSagCount: 0,
    voltageSwellCount: 0,
    transientDetected: false,
    cableTempC: 37.8,
  },
  high_wave: {
    label: 'High Wave Harvest',
    waveHeightM: 3.9,
    wavePeriodS: 10.2,
    waveDirectionDeg: 226,
    irradianceWm2: 760,
    panelTempC: 37.1,
    inverterEfficiencyPct: 96.8,
    socPct: 68.5,
    sohPct: 97.2,
    batteryTempC: 31.4,
    barrierEngaged: false,
    barrierHeightPct: 35,
    voltageSagCount: 0,
    voltageSwellCount: 1,
    transientDetected: false,
    cableTempC: 42.6,
  },
  cloud_drop: {
    label: 'Cloud Cover & Inverter Derate',
    waveHeightM: 1.2,
    wavePeriodS: 6.5,
    waveDirectionDeg: 198,
    irradianceWm2: 185,
    panelTempC: 28.2,
    inverterEfficiencyPct: 86.2,
    socPct: 52.0,
    sohPct: 96.8,
    batteryTempC: 28.1,
    barrierEngaged: false,
    barrierHeightPct: 18,
    voltageSagCount: 2,
    voltageSwellCount: 0,
    transientDetected: true,
    cableTempC: 36.2,
  },
  storm_surge: {
    label: 'Storm Surge Defense Alert',
    waveHeightM: 5.1,
    wavePeriodS: 11.8,
    waveDirectionDeg: 242,
    irradianceWm2: 240,
    panelTempC: 26.8,
    inverterEfficiencyPct: 94.1,
    socPct: 81.0,
    sohPct: 97.0,
    batteryTempC: 33.8,
    barrierEngaged: true,
    barrierHeightPct: 100,
    voltageSagCount: 1,
    voltageSwellCount: 1,
    transientDetected: true,
    cableTempC: 46.5,
  },
  battery_full: {
    label: 'Peak Surplus & Grid Export',
    waveHeightM: 3.1,
    wavePeriodS: 9.1,
    waveDirectionDeg: 218,
    irradianceWm2: 945,
    panelTempC: 43.2,
    inverterEfficiencyPct: 97.1,
    socPct: 98.2,
    sohPct: 97.2,
    batteryTempC: 30.2,
    barrierEngaged: false,
    barrierHeightPct: 18,
    voltageSagCount: 0,
    voltageSwellCount: 0,
    transientDetected: false,
    cableTempC: 40.9,
  },
};

export const SCENARIO_OPTIONS: Array<{ id: ScenarioId; label: string; description: string }> = [
  { id: 'nominal', label: 'Nominal Sea', description: 'Balanced wave + solar harvest' },
  { id: 'high_wave', label: 'High Wave', description: '3.9m swells charging storage' },
  { id: 'cloud_drop', label: 'Low Output', description: 'Cloud cover & inverter dip' },
  { id: 'storm_surge', label: 'Storm Alert', description: 'Barrier gates fully engaged' },
  { id: 'battery_full', label: 'Grid Surplus', description: 'Battery 98% exporting to grid' },
];

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Computes Smart Energy Optimizer decisions from live plant state.
 */
export function evaluateOptimizerDecisions(params: {
  wavePowerKw: number;
  solarPowerKw: number;
  socPct: number;
  barrierEngaged: boolean;
  barrierLoadKw: number;
  totalGeneratedKw: number;
  inverterEfficiencyPct: number;
}): OptimizerDecision[] {
  const decisions: OptimizerDecision[] = [];

  if (params.barrierEngaged) {
    decisions.push({
      id: 'opt-storm-barrier',
      ruleCondition: 'Storm Surge Detected -> Prioritize Barrier Defense',
      action: 'Lock primary bus to Hydraulic Gates & Barrier Motors',
      targetNode: 'Barrier System',
      allocatedKw: roundTo(params.barrierLoadKw, 1),
      active: true,
      priority: 'Critical',
    });
  }

  if (params.wavePowerKw >= 650 && params.socPct < 95) {
    const chargeTarget = roundTo(Math.min(params.wavePowerKw * 0.45, 520), 1);
    decisions.push({
      id: 'opt-wave-charge',
      ruleCondition: 'Wave Energy High (>= 650 kW) -> Charge Battery',
      action: 'Route surplus WEC output into BESS Bank',
      targetNode: 'Battery Storage',
      allocatedKw: chargeTarget,
      active: true,
      priority: 'Optimization',
    });
  }

  if (params.socPct >= 95) {
    const exportPower = roundTo(Math.max(0, params.totalGeneratedKw - params.barrierLoadKw), 1);
    decisions.push({
      id: 'opt-battery-full',
      ruleCondition: 'Battery SOC >= 95% -> Feed Main Grid',
      action: 'Dispatch excess renewable generation to Coastal Grid',
      targetNode: 'Power Grid',
      allocatedKw: exportPower,
      active: true,
      priority: 'Grid Export',
    });
  }

  if (params.inverterEfficiencyPct < 90 || (params.wavePowerKw < 400 && params.solarPowerKw < 200)) {
    decisions.push({
      id: 'opt-derate-mitigation',
      ruleCondition: 'Low Generation / Inverter Derate -> Balance Reserve',
      action: 'Engage Battery discharge support & limit auxiliary HVAC',
      targetNode: 'Control Center',
      allocatedKw: roundTo(Math.max(120, params.barrierLoadKw * 0.65), 1),
      active: true,
      priority: 'Optimization',
    });
  }

  if (decisions.length === 0) {
    decisions.push({
      id: 'opt-nominal-balance',
      ruleCondition: 'Nominal Operating Envelope -> Balanced Dispatch',
      action: 'Split generation across Coastal Defense load & trickle charge',
      targetNode: 'Battery Storage',
      allocatedKw: roundTo(Math.max(85, params.totalGeneratedKw * 0.28), 1),
      active: true,
      priority: 'Optimization',
    });
  }

  return decisions;
}

/**
 * Generates deterministic telemetry snapshot given controls and simulation tick.
 */
export function computeTelemetrySnapshot(
  controls: SimulationControls,
  tickIndex = 0,
): TelemetrySnapshot {
  const base = SCENARIO_BASELINES[controls.scenario];
  const waveOsc = Math.sin(tickIndex * 0.45) * 0.14;
  const solarOsc = Math.cos(tickIndex * 0.3) * 14;
  const tempOsc = Math.sin(tickIndex * 0.2) * 0.4;

  const waveHeightM = roundTo(Math.max(0.5, base.waveHeightM + waveOsc), 2);
  const wavePeriodS = roundTo(Math.max(4.5, base.wavePeriodS + waveOsc * 0.7), 1);
  const waveDirectionDeg = Math.round(base.waveDirectionDeg + Math.sin(tickIndex * 0.25) * 3);

  // Wave energy potential scales roughly with H^2 * T for our 4-unit WEC array
  const rawPotentialKw = waveHeightM * waveHeightM * wavePeriodS * 12.4;
  const waveEnergyPotentialKw = roundTo(rawPotentialKw, 1);

  const activeUnitRatio = controls.wecFaultSimulated ? 0.72 : 1.0;
  const turbineStatus: TurbineStatus = controls.wecFaultSimulated
    ? 'Fault'
    : waveHeightM < 1.0
      ? 'Standby'
      : 'Active';
  const generatorStatus: GeneratorStatus = waveHeightM >= 0.7 ? 'Online' : 'Offline';

  const waveActivePowerKw = roundTo(
    Math.min(1850, waveEnergyPotentialKw * 0.64 * activeUnitRatio),
    1,
  );

  const units: WecUnit[] = [0, 1, 2, 3].map((idx) => {
    const isFaultedUnit = controls.wecFaultSimulated && idx === 2;
    const unitFactor = [1.04, 0.98, 1.01, 0.97][idx];
    const unitPower = isFaultedUnit
      ? 0
      : roundTo((waveActivePowerKw / (controls.wecFaultSimulated ? 3 : 4)) * unitFactor, 1);
    return {
      id: `WEC-0${idx + 1}`,
      name: `Wave Buoy Alpha-${idx + 1}`,
      buoyHeaveM: roundTo(waveHeightM * (0.85 + idx * 0.04), 2),
      powerKw: unitPower,
      turbineStatus: isFaultedUnit ? 'Fault' : turbineStatus,
      generatorStatus: isFaultedUnit ? 'Offline' : generatorStatus,
      rpm: isFaultedUnit ? 0 : Math.round(420 + waveHeightM * 145 + idx * 14),
    };
  });

  // Solar calculations (600 kWp coastal microgrid array)
  const irradianceWm2 = Math.max(40, Math.round(base.irradianceWm2 + solarOsc));
  const panelTempC = roundTo(base.panelTempC + tempOsc, 1);
  const solarEfficiencyPct = roundTo(
    Math.max(12.4, Math.min(23.8, 22.4 - Math.max(0, panelTempC - 25) * 0.14 - (irradianceWm2 < 250 ? 2.6 : 0))),
    1,
  );
  const solarActivePowerKw = roundTo((irradianceWm2 / 1000) * 620 * (solarEfficiencyPct / 21.5), 1);
  const panelVoltageV = roundTo(640 + (irradianceWm2 / 1000) * 92, 1);
  const panelCurrentA = roundTo((solarActivePowerKw * 1000) / panelVoltageV, 1);

  const strings: SolarString[] = ['Array Alpha', 'Array Beta', 'Array Gamma'].map((name, idx) => {
    const ratio = [0.35, 0.34, 0.31][idx];
    const powerKw = roundTo(solarActivePowerKw * ratio, 1);
    const v = roundTo(panelVoltageV + (idx - 1) * 4.2, 1);
    return {
      id: `SOL-0${idx + 1}`,
      name,
      voltageV: v,
      currentA: roundTo((powerKw * 1000) / v, 1),
      powerKw,
      tempC: roundTo(panelTempC + (idx - 1) * 1.1, 1),
      efficiencyPct: roundTo(solarEfficiencyPct - idx * 0.3, 1),
    };
  });

  const barrierEngaged = base.barrierEngaged || controls.barrierOverrideClosed;
  const barrierHeightPct = controls.barrierOverrideClosed ? 100 : base.barrierHeightPct;
  const barrierGateStatus: TelemetrySnapshot['barrierGateStatus'] = barrierEngaged
    ? 'Locked — Storm Defense'
    : waveHeightM >= 3.4
      ? 'Elevated — Surge Ready'
      : 'Open — Normal Tide';

  // Barrier & Coastal Defense subsystem loads
  const subsystems: BarrierSubsystemLoad[] = [
    {
      id: 'sub-hydraulic',
      name: 'Hydraulic System',
      activeLoadKw: barrierEngaged ? 245.0 : 42.5,
      perHourKwh: barrierEngaged ? 245.0 : 42.5,
      dailyKwh: roundTo((barrierEngaged ? 245.0 : 42.5) * 18.5, 1),
      monthlyMwh: roundTo(((barrierEngaged ? 245.0 : 42.5) * 18.5 * 30) / 1000, 2),
      priority: 'Critical',
    },
    {
      id: 'sub-motors',
      name: 'Barrier Motors',
      activeLoadKw: barrierEngaged ? 310.0 : 58.0,
      perHourKwh: barrierEngaged ? 310.0 : 58.0,
      dailyKwh: roundTo((barrierEngaged ? 310.0 : 58.0) * 16.0, 1),
      monthlyMwh: roundTo(((barrierEngaged ? 310.0 : 58.0) * 16.0 * 30) / 1000, 2),
      priority: 'Critical',
    },
    {
      id: 'sub-control',
      name: 'Control Center',
      activeLoadKw: 38.4,
      perHourKwh: 38.4,
      dailyKwh: roundTo(38.4 * 24, 1),
      monthlyMwh: roundTo((38.4 * 24 * 30) / 1000, 2),
      priority: 'Essential',
    },
    {
      id: 'sub-cctv',
      name: 'CCTV Perimeter',
      activeLoadKw: 14.2,
      perHourKwh: 14.2,
      dailyKwh: roundTo(14.2 * 24, 1),
      monthlyMwh: roundTo((14.2 * 24 * 30) / 1000, 2),
      priority: 'Essential',
    },
    {
      id: 'sub-servers',
      name: 'SCADA Servers',
      activeLoadKw: 46.8,
      perHourKwh: 46.8,
      dailyKwh: roundTo(46.8 * 24, 1),
      monthlyMwh: roundTo((46.8 * 24 * 30) / 1000, 2),
      priority: 'Essential',
    },
    {
      id: 'sub-ai',
      name: 'AI Systems',
      activeLoadKw: barrierEngaged ? 36.5 : 28.4,
      perHourKwh: barrierEngaged ? 36.5 : 28.4,
      dailyKwh: roundTo((barrierEngaged ? 36.5 : 28.4) * 24, 1),
      monthlyMwh: roundTo(((barrierEngaged ? 36.5 : 28.4) * 24 * 30) / 1000, 2),
      priority: 'Standard',
    },
  ];

  const barrierTotalLoadKw = roundTo(
    subsystems.reduce((sum, item) => sum + item.activeLoadKw, 0),
    1,
  );
  const barrierPerHourKwh = barrierTotalLoadKw;
  const barrierDailyKwh = roundTo(
    subsystems.reduce((sum, item) => sum + item.dailyKwh, 0),
    1,
  );
  const barrierMonthlyMwh = roundTo(
    subsystems.reduce((sum, item) => sum + item.monthlyMwh, 0),
    2,
  );

  // Total generation & efficiency
  const grossGeneratedKw = roundTo(waveActivePowerKw + solarActivePowerKw, 1);
  const systemEfficiencyPct = roundTo(
    Math.min(98.5, base.inverterEfficiencyPct - (controls.wecFaultSimulated ? 3.2 : 0)),
    1,
  );
  const netGeneratedKw = roundTo(grossGeneratedKw * (systemEfficiencyPct / 100), 1);

  // Battery calculations (2,400 kWh LFP Coastal Storage Bank)
  const capacityKwh = 2400;
  const socPct = roundTo(Math.max(12, Math.min(99.5, base.socPct + Math.sin(tickIndex * 0.15) * 0.4)), 1);
  const remainingKwh = roundTo((socPct / 100) * capacityKwh, 1);
  const netSurplusKw = netGeneratedKw - barrierTotalLoadKw;

  let batteryMode: BatteryMode;
  if (controls.batteryModeOverride !== 'auto') {
    batteryMode = controls.batteryModeOverride;
  } else if (socPct >= 97 && netSurplusKw > 0) {
    batteryMode = 'Standby';
  } else if (netSurplusKw >= 20) {
    batteryMode = 'Charging';
  } else if (netSurplusKw < -10) {
    batteryMode = 'Discharging';
  } else {
    batteryMode = 'Standby';
  }

  const chargeRateKw =
    batteryMode === 'Charging' ? roundTo(Math.min(600, Math.max(45, netSurplusKw * 0.72)), 1) : 0;
  const dischargeRateKw =
    batteryMode === 'Discharging'
      ? roundTo(Math.min(600, Math.max(55, Math.abs(netSurplusKw) + 35)), 1)
      : 0;
  const batteryVoltageV = roundTo(760 + (socPct / 100) * 68, 1);
  const batteryPowerKw = batteryMode === 'Charging' ? chargeRateKw : dischargeRateKw;
  const batteryCurrentA = roundTo((batteryPowerKw * 1000) / batteryVoltageV, 1);

  // Grid power flow
  const gridOutgoingKw = roundTo(
    Math.max(0, netGeneratedKw - barrierTotalLoadKw - chargeRateKw + dischargeRateKw),
    1,
  );
  const gridIncomingKw = roundTo(
    Math.max(0, barrierTotalLoadKw - netGeneratedKw - dischargeRateKw),
    1,
  );

  const incomingVoltageV = roundTo(690 + (waveHeightM - 2) * 8.5, 1);
  const outgoingVoltageV = 400.0;
  const totalCurrentA = roundTo((netGeneratedKw * 1000) / (Math.sqrt(3) * outgoingVoltageV), 1);
  const powerFactorPct = roundTo(
    controls.scenario === 'cloud_drop' ? 93.8 : 98.4,
    1,
  );

  const dailyProductionKwh = roundTo(netGeneratedKw * 17.6, 1);
  const monthlyProductionMwh = roundTo((dailyProductionKwh * 30) / 1000, 2);

  // Carbon impact (grid emission factor 0.72 kg CO2 / kWh)
  const co2SavedKg = Math.round(dailyProductionKwh * 0.72);
  const co2SavedTon = roundTo((monthlyProductionMwh * 1000 * 0.72) / 1000, 2);
  const renewableContributionPct = roundTo(
    Math.min(100, (netGeneratedKw / Math.max(1, netGeneratedKw + gridIncomingKw)) * 100),
    1,
  );
  const carbonOffsetPct = roundTo(Math.min(100, renewableContributionPct * 0.94), 1);
  const greenEnergyScore = Math.round(
    Math.min(99, renewableContributionPct * 0.55 + systemEfficiencyPct * 0.42),
  );

  // Flow nodes
  const converterPowerKw = netGeneratedKw;
  const converterVoltageV = roundTo((incomingVoltageV + outgoingVoltageV) * 0.72, 1);
  const controlCenterKw = roundTo(
    subsystems
      .filter((s) => !['sub-hydraulic', 'sub-motors'].includes(s.id))
      .reduce((sum, s) => sum + s.activeLoadKw, 0),
    1,
  );
  const barrierMotorsAndHydraulicKw = roundTo(barrierTotalLoadKw - controlCenterKw, 1);

  const flowNodes: EnergyFlowNode[] = [
    {
      id: 'wave_gen',
      label: 'Wave Generator',
      voltageV: incomingVoltageV,
      currentA: roundTo((waveActivePowerKw * 1000) / (Math.sqrt(3) * incomingVoltageV), 1),
      powerKw: waveActivePowerKw,
      tempC: roundTo(44.2 + waveHeightM * 2.1, 1),
      status: controls.wecFaultSimulated ? 'Fault' : waveActivePowerKw > 1100 ? 'High Load' : 'Nominal',
    },
    {
      id: 'solar_gen',
      label: 'Solar Array',
      voltageV: panelVoltageV,
      currentA: panelCurrentA,
      powerKw: solarActivePowerKw,
      tempC: panelTempC,
      status: irradianceWm2 < 250 ? 'Advisory' : 'Nominal',
    },
    {
      id: 'converter',
      label: 'Power Converter',
      voltageV: converterVoltageV,
      currentA: roundTo((converterPowerKw * 1000) / (Math.sqrt(3) * converterVoltageV), 1),
      powerKw: converterPowerKw,
      tempC: roundTo(41.5 + (100 - systemEfficiencyPct) * 1.6, 1),
      status: systemEfficiencyPct < 90 ? 'Advisory' : 'Nominal',
    },
    {
      id: 'battery',
      label: 'Battery Storage',
      voltageV: batteryVoltageV,
      currentA: batteryCurrentA,
      powerKw: batteryMode === 'Charging' ? chargeRateKw : batteryMode === 'Discharging' ? -dischargeRateKw : 0,
      tempC: roundTo(base.batteryTempC + tempOsc * 0.5, 1),
      status: socPct < 30 ? 'Advisory' : 'Nominal',
    },
    {
      id: 'control_center',
      label: 'Control Center',
      voltageV: 400.0,
      currentA: roundTo((controlCenterKw * 1000) / (Math.sqrt(3) * 400), 1),
      powerKw: controlCenterKw,
      tempC: 24.8,
      status: 'Nominal',
    },
    {
      id: 'barrier',
      label: 'Barrier System',
      voltageV: 400.0,
      currentA: roundTo((barrierMotorsAndHydraulicKw * 1000) / (Math.sqrt(3) * 400), 1),
      powerKw: barrierMotorsAndHydraulicKw,
      tempC: roundTo(barrierEngaged ? 51.2 : 33.4, 1),
      status: barrierEngaged ? 'High Load' : 'Nominal',
    },
  ];

  // Equipment Health
  const equipmentHealth: EquipmentHealthItem[] = [
    {
      id: 'eq-gen',
      name: 'Generator Health',
      scorePct: controls.wecFaultSimulated ? 76 : 96,
      metricDetail: controls.wecFaultSimulated ? 'WEC-03 Bearing Vibration' : 'Stator 54.1 °C · Balanced',
      status: controls.wecFaultSimulated ? 'Advisory' : 'Optimal',
      nextServiceHours: controls.wecFaultSimulated ? 24 : 1420,
    },
    {
      id: 'eq-inv',
      name: 'Inverter Health',
      scorePct: Math.round(systemEfficiencyPct),
      metricDetail: `Eff ${systemEfficiencyPct}% · IGBT 44.8 °C`,
      status: systemEfficiencyPct < 90 ? 'Advisory' : 'Optimal',
      nextServiceHours: systemEfficiencyPct < 90 ? 72 : 980,
    },
    {
      id: 'eq-turb',
      name: 'Turbine Health',
      scorePct: controls.wecFaultSimulated ? 68 : barrierEngaged ? 91 : 95,
      metricDetail: controls.wecFaultSimulated ? 'Unit 3 PTO Pressure Drop' : 'Hydrostatic Seal Nominal',
      status: controls.wecFaultSimulated ? 'Critical' : 'Optimal',
      nextServiceHours: controls.wecFaultSimulated ? 8 : 1180,
    },
    {
      id: 'eq-batt',
      name: 'Battery Health',
      scorePct: Math.round(base.sohPct),
      metricDetail: `SOH ${base.sohPct}% · ${base.batteryTempC} °C`,
      status: 'Optimal',
      nextServiceHours: 2400,
    },
    {
      id: 'eq-solar',
      name: 'Solar Panel Health',
      scorePct: irradianceWm2 < 250 ? 92 : 96,
      metricDetail: `Strings Clean · ${panelTempC} °C`,
      status: 'Optimal',
      nextServiceHours: 860,
    },
    {
      id: 'eq-cable',
      name: 'Cable Temperature',
      scorePct: Math.round(Math.max(60, 100 - Math.max(0, base.cableTempC - 35) * 2.1)),
      metricDetail: `${base.cableTempC} °C Subsea Trunk`,
      status: base.cableTempC > 45 ? 'Advisory' : 'Optimal',
      nextServiceHours: 1650,
    },
    {
      id: 'eq-tx',
      name: 'Transformer Health',
      scorePct: 97,
      metricDetail: 'Oil 48.2 °C · Winding Normal',
      status: 'Optimal',
      nextServiceHours: 2100,
    },
  ];

  const qualityEvents: PowerQualityEvent[] = [
    ...(base.voltageSagCount > 0
      ? [
          {
            id: 'pq-1',
            timestamp: '00:08:14',
            type: 'Voltage Sag' as const,
            magnitude: '-6.8% (372.8 V)',
            durationMs: 140,
            resolved: true,
          },
        ]
      : []),
    ...(base.voltageSwellCount > 0
      ? [
          {
            id: 'pq-2',
            timestamp: '00:10:02',
            type: 'Voltage Swell' as const,
            magnitude: '+5.4% (421.6 V)',
            durationMs: 95,
            resolved: true,
          },
        ]
      : []),
    ...(base.transientDetected
      ? [
          {
            id: 'pq-3',
            timestamp: '00:11:48',
            type: 'Transient Detection' as const,
            magnitude: '1.18 kV Impulse Clamped',
            durationMs: 12,
            resolved: true,
          },
        ]
      : []),
    {
      id: 'pq-4',
      timestamp: '00:04:30',
      type: 'Harmonic Filter',
      magnitude: 'THD 1.8% Within IEEE-519',
      durationMs: 0,
      resolved: true,
    },
  ];

  const optimizerDecisions = evaluateOptimizerDecisions({
    wavePowerKw: waveActivePowerKw,
    solarPowerKw: solarActivePowerKw,
    socPct,
    barrierEngaged,
    barrierLoadKw: barrierTotalLoadKw,
    totalGeneratedKw: netGeneratedKw,
    inverterEfficiencyPct: systemEfficiencyPct,
  });

  const networkHealthPct = roundTo(
    equipmentHealth.reduce((sum, item) => sum + item.scorePct, 0) / equipmentHealth.length,
    1,
  );

  const forecastPoints = buildForecastSeries(controls.scenario, 'daily');
  const waveTomorrowKwh = forecastPoints.reduce((s, p) => s + p.waveEnergyKwh, 0);
  const solarTomorrowKwh = forecastPoints.reduce((s, p) => s + p.solarEnergyKwh, 0);
  const consumptionTomorrowKwh = forecastPoints.reduce((s, p) => s + p.systemConsumptionKwh, 0);
  const remainingReserveKwh = roundTo(
    Math.max(180, Math.min(capacityKwh, remainingKwh + waveTomorrowKwh + solarTomorrowKwh - consumptionTomorrowKwh)),
    1,
  );

  return {
    timestamp: new Date().toISOString(),
    scenario: controls.scenario,
    scenarioLabel: base.label,
    barrierGateStatus,
    barrierHeightPct,
    overview: {
      totalPowerGeneratedKw: netGeneratedKw,
      totalPowerGeneratedMw: roundTo(netGeneratedKw / 1000, 3),
      incomingVoltageV,
      outgoingVoltageV,
      currentA: totalCurrentA,
      powerFactorPct,
      systemEfficiencyPct,
      dailyProductionKwh,
      monthlyProductionMwh,
    },
    executive: {
      totalGeneratedEnergyKwh: dailyProductionKwh,
      totalConsumedEnergyKwh: barrierDailyKwh,
      batteryRemainingKwh: remainingKwh,
      energyCostSavingsUsd: Math.round(dailyProductionKwh * 0.19),
      renewableContributionPct,
      carbonReductionTon: co2SavedTon,
      networkHealthPct,
      systemUptimePct: controls.wecFaultSimulated ? 98.4 : 99.94,
    },
    wave: {
      waveHeightM,
      wavePeriodS,
      waveDirectionDeg,
      waveEnergyPotentialKw,
      energyHarvestedKwh: roundTo(waveActivePowerKw * 18.2, 1),
      turbineStatus,
      generatorStatus,
      activePowerKw: waveActivePowerKw,
      units,
    },
    solar: {
      irradianceWm2,
      panelVoltageV,
      panelCurrentA,
      energyProductionKwh: roundTo(solarActivePowerKw * 9.4, 1),
      solarEfficiencyPct,
      panelTempC,
      activePowerKw: solarActivePowerKw,
      strings,
    },
    battery: {
      capacityKwh,
      voltageV: batteryVoltageV,
      currentA: batteryCurrentA,
      chargeRateKw,
      dischargeRateKw,
      tempC: roundTo(base.batteryTempC + tempOsc * 0.5, 1),
      healthPct: Math.round(base.sohPct),
      socPct,
      sohPct: base.sohPct,
      mode: batteryMode,
      remainingKwh,
    },
    grid: {
      incomingPowerKw: gridIncomingKw,
      outgoingPowerKw: gridOutgoingKw,
      gridStabilityPct: base.transientDetected ? 96.8 : 99.7,
      frequencyHz: controls.frequencyHz,
      voltageSagCount: base.voltageSagCount,
      voltageSwellCount: base.voltageSwellCount,
      transientDetected: base.transientDetected,
      thdPct: base.transientDetected ? 3.1 : 1.8,
      qualityEvents,
    },
    flowNodes,
    barrierAnalytics: {
      totalLoadKw: barrierTotalLoadKw,
      perHourKwh: barrierPerHourKwh,
      dailyKwh: barrierDailyKwh,
      monthlyMwh: barrierMonthlyMwh,
      subsystems,
    },
    equipmentHealth,
    carbon: {
      co2SavedKg,
      co2SavedTon,
      renewableContributionPct,
      carbonOffsetPct,
      greenEnergyScore,
    },
    optimizerDecisions,
    forecastSummary: {
      waveTomorrowKwh: roundTo(waveTomorrowKwh, 1),
      solarTomorrowKwh: roundTo(solarTomorrowKwh, 1),
      consumptionTomorrowKwh: roundTo(consumptionTomorrowKwh, 1),
      remainingReserveKwh,
    },
  };
}

/**
 * Generates deterministic Daily (24h in 4h slots), Weekly (7d), or Monthly (4w) forecast series.
 */
export function buildForecastSeries(
  scenario: ScenarioId,
  horizon: ForecastHorizon,
): ForecastPoint[] {
  const base = SCENARIO_BASELINES[scenario];
  const waveBaseKw = Math.min(1850, base.waveHeightM * base.waveHeightM * base.wavePeriodS * 12.4 * 0.64);
  const solarBaseKw = (base.irradianceWm2 / 1000) * 560;
  const loadBaseKw = base.barrierEngaged ? 690 : 228;

  if (horizon === 'daily') {
    const slots = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'];
    const solarCurve = [0, 0.05, 0.58, 1.0, 0.64, 0.04];
    const waveCurve = [0.92, 1.04, 0.98, 0.95, 1.08, 1.12];
    const loadCurve = [0.85, 0.82, 1.05, 1.1, 1.15, 0.96];
    let reserve = (base.socPct / 100) * 2400;

    return slots.map((label, idx) => {
      const waveEnergyKwh = roundTo(waveBaseKw * waveCurve[idx] * 4, 1);
      const solarEnergyKwh = roundTo(solarBaseKw * solarCurve[idx] * 4, 1);
      const systemConsumptionKwh = roundTo(loadBaseKw * loadCurve[idx] * 4, 1);
      reserve = Math.max(
        200,
        Math.min(2400, reserve + (waveEnergyKwh + solarEnergyKwh - systemConsumptionKwh) * 0.35),
      );
      return {
        label,
        waveEnergyKwh,
        solarEnergyKwh,
        systemConsumptionKwh,
        reserveEnergyKwh: roundTo(reserve, 1),
      };
    });
  }

  if (horizon === 'weekly') {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const waveMul = [0.95, 1.08, 1.18, 1.04, 0.92, 0.88, 1.02];
    const solarMul = [1.0, 0.94, 0.72, 0.88, 1.05, 1.1, 0.98];
    let reserve = (base.socPct / 100) * 2400;

    return days.map((label, idx) => {
      const waveEnergyKwh = roundTo(waveBaseKw * 20 * waveMul[idx], 1);
      const solarEnergyKwh = roundTo(solarBaseKw * 8.5 * solarMul[idx], 1);
      const systemConsumptionKwh = roundTo(loadBaseKw * 22 * (idx === 2 && base.barrierEngaged ? 1.25 : 1), 1);
      reserve = Math.max(250, Math.min(2400, reserve + (waveEnergyKwh + solarEnergyKwh - systemConsumptionKwh) * 0.12));
      return {
        label,
        waveEnergyKwh,
        solarEnergyKwh,
        systemConsumptionKwh,
        reserveEnergyKwh: roundTo(reserve, 1),
      };
    });
  }

  // Monthly (4 Weeks)
  const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
  const waveMul = [1.0, 1.14, 0.96, 1.06];
  const solarMul = [1.02, 0.86, 1.08, 1.04];
  let reserve = (base.socPct / 100) * 2400;

  return weeks.map((label, idx) => {
    const waveEnergyKwh = roundTo(waveBaseKw * 140 * waveMul[idx], 1);
    const solarEnergyKwh = roundTo(solarBaseKw * 60 * solarMul[idx], 1);
    const systemConsumptionKwh = roundTo(loadBaseKw * 155, 1);
    reserve = Math.max(300, Math.min(2400, reserve + (waveEnergyKwh + solarEnergyKwh - systemConsumptionKwh) * 0.04));
    return {
      label,
      waveEnergyKwh,
      solarEnergyKwh,
      systemConsumptionKwh,
      reserveEnergyKwh: roundTo(reserve, 1),
    };
  });
}
