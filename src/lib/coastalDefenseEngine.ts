import type { ScenarioId, TelemetrySnapshot } from './energyEngine';

export type MainModuleId =
  | 'dashboard'
  | 'monitoring_water'
  | 'monitoring_waves'
  | 'monitoring_weather'
  | 'monitoring_structure'
  | 'energy'
  | 'barrier'
  | 'ai_prediction'
  | 'digital_twin'
  | 'cctv'
  | 'gis'
  | 'incidents'
  | 'tasks'
  | 'reports'
  | 'notifications'
  | 'security'
  | 'settings';

export type ThreatLevel = 'SAFE' | 'WATCH' | 'WARNING' | 'DANGER' | 'CRITICAL';
export type MonitoringRange = '1H' | '6H' | '24H' | '7D' | '30D';
export type SensorToneRule = 'Safe' | 'Warning' | 'Danger';

export type BarrierOperationalStatus =
  | 'Standby'
  | 'Ready'
  | 'Raising'
  | 'Raised'
  | 'Lowering'
  | 'Maintenance';

export type AiModelId = 'LSTM' | 'XGBoost' | 'Random Forest';
export type ForecastWindow = '1H' | '6H' | '12H' | '24H' | '7D';

export type IncidentStatus = 'Open' | 'Assigned' | 'Investigating' | 'Resolved' | 'Closed';
export type IncidentSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface CoastalThresholds {
  waterLevelWarningM: number;
  waterLevelDangerM: number;
  aiRiskAutoRaise: number;
  windWarningMs: number;
  windDangerMs: number;
}

export interface CoastalTelemetry {
  operationalRiskScore: number; // 0-100
  threatLevel: ThreatLevel;
  waterLevelM: number;
  waveHeightM: number;
  waveEnergyKw: number;
  windSpeedMs: number;
  pressureHpa: number;
  temperatureC: number;
  humidityPct: number;
  rainfallMmHr: number;
  systemHealthPct: number;
  structureHealthPct: number;
  structureStrainMpa: number;
  barrierStatus: BarrierOperationalStatus;
  barrierLocked: boolean;
  emergencyStopped: boolean;
  automationLog: string[];
}

export interface SensorSeriesPoint {
  label: string;
  waterLevelM: number;
  waveHeightM: number;
  waveEnergyKw: number;
  windSpeedMs: number;
  pressureHpa: number;
  temperatureC: number;
  humidityPct: number;
  rainfallMmHr: number;
  structureHealthPct: number;
}

export interface AiPredictionResult {
  model: AiModelId;
  horizon: ForecastWindow;
  floodRiskPct: number;
  stormRiskPct: number;
  waveRiskPct: number;
  threatScorePct: number;
  confidencePct: number;
  timeline: Array<{
    slot: string;
    floodPct: number;
    stormPct: number;
    wavePct: number;
  }>;
}

export type CctvDetectionType = 'Object' | 'Boat' | 'Human' | 'Debris' | 'Intrusion' | 'None';

export interface CctvCamera {
  id: string;
  name: string;
  zone: string;
  status: 'Online' | 'Alert' | 'Maintenance';
  recording: boolean;
  lastDetection: string;
  aiDetection: CctvDetectionType;
  confidencePct: number;
  alertIndicator: boolean;
}

export interface IncidentRecord {
  id: string;
  title: string;
  description: string;
  category: 'Flood Surge' | 'Barrier Hardware' | 'Sensor Anomaly' | 'CCTV Intrusion' | 'Grid Fault';
  location: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  createdBy: string;
  assignedTo: string;
  createdAt: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  assignee: string;
  deadline: string;
  priority: TaskPriority;
  status: 'Pending' | 'In Progress' | 'Completed';
  comments: string[];
  attachmentName?: string;
}

export interface NotificationRule {
  id: string;
  event: 'Flood Warning' | 'Storm Warning' | 'Sensor Failure' | 'Barrier Failure' | 'Critical Incident';
  channels: {
    Email: boolean;
    Telegram: boolean;
    WhatsApp: boolean;
    Push: boolean;
  };
  lastTriggered: string;
  deliveredCount: number;
}

export interface SecurityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  category: 'Login' | 'Audit' | 'User Activity' | 'Failed Login' | 'Access Control';
  sourceIp: string;
  status: 'Success' | 'Blocked' | 'Flagged';
}

export const DEFAULT_THRESHOLDS: CoastalThresholds = {
  waterLevelWarningM: 2.6,
  waterLevelDangerM: 3.4,
  aiRiskAutoRaise: 80,
  windWarningMs: 14,
  windDangerMs: 21,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function classifySensorRule(
  value: number,
  warningThreshold: number,
  dangerThreshold: number,
  invertLowerIsWorse = false,
): SensorToneRule {
  if (invertLowerIsWorse) {
    if (value <= dangerThreshold) return 'Danger';
    if (value <= warningThreshold) return 'Warning';
    return 'Safe';
  }
  if (value >= dangerThreshold) return 'Danger';
  if (value >= warningThreshold) return 'Warning';
  return 'Safe';
}

export function mapRiskToThreatLevel(score: number): ThreatLevel {
  if (score >= 85) return 'CRITICAL';
  if (score >= 68) return 'DANGER';
  if (score >= 48) return 'WARNING';
  if (score >= 28) return 'WATCH';
  return 'SAFE';
}

/**
 * Evaluates barrier status and automation triggers deterministically.
 */
export function evaluateBarrierAutomation(params: {
  waterLevelM: number;
  aiRiskScore: number;
  thresholds: CoastalThresholds;
  manualStatus: BarrierOperationalStatus;
  barrierLocked: boolean;
  emergencyTriggered: boolean;
}): {
  effectiveStatus: BarrierOperationalStatus;
  effectiveLocked: boolean;
  automationLog: string[];
} {
  const logs: string[] = [];

  if (params.emergencyTriggered) {
    logs.push('Rule: Emergency Triggered -> Lock Barrier Position');
    return {
      effectiveStatus: params.manualStatus === 'Lowering' ? 'Standby' : 'Raised',
      effectiveLocked: true,
      automationLog: logs,
    };
  }

  if (params.barrierLocked) {
    logs.push('Manual Lock Active -> Holding Barrier Position');
    return {
      effectiveStatus: params.manualStatus,
      effectiveLocked: true,
      automationLog: logs,
    };
  }

  let status = params.manualStatus;

  if (params.waterLevelM > params.thresholds.waterLevelDangerM) {
    logs.push(
      `Rule: Water Level (${params.waterLevelM.toFixed(2)}m) > Threshold (${params.thresholds.waterLevelDangerM.toFixed(2)}m) -> Raise Barrier`,
    );
    status = 'Raised';
  }

  if (params.aiRiskScore > params.thresholds.aiRiskAutoRaise) {
    logs.push(
      `Rule: AI Risk (${params.aiRiskScore}) > ${params.thresholds.aiRiskAutoRaise} -> Raise Barrier`,
    );
    status = 'Raised';
  }

  if (logs.length === 0) {
    logs.push('Automation Armed · All environmental thresholds within nominal envelope');
  }

  return {
    effectiveStatus: status,
    effectiveLocked: false,
    automationLog: logs,
  };
}

export function computeCoastalTelemetry(params: {
  scenario: ScenarioId;
  energyTelemetry: TelemetrySnapshot;
  thresholds: CoastalThresholds;
  manualBarrierStatus: BarrierOperationalStatus;
  barrierLocked: boolean;
  emergencyStopped: boolean;
  tickIndex: number;
}): CoastalTelemetry {
  const { scenario, energyTelemetry, thresholds, tickIndex } = params;
  const osc = Math.sin(tickIndex * 0.4) * 0.08;

  const scenarioEnv: Record<
    ScenarioId,
    { water: number; wind: number; pressure: number; temp: number; humidity: number; rain: number; strain: number }
  > = {
    nominal: { water: 1.85, wind: 8.4, pressure: 1013, temp: 27.6, humidity: 74, rain: 1.2, strain: 18.4 },
    high_wave: { water: 2.75, wind: 15.6, pressure: 1004, temp: 26.2, humidity: 82, rain: 8.5, strain: 34.2 },
    cloud_drop: { water: 2.15, wind: 11.2, pressure: 1009, temp: 24.8, humidity: 88, rain: 14.0, strain: 22.1 },
    storm_surge: { water: 4.18, wind: 26.4, pressure: 984, temp: 23.1, humidity: 94, rain: 46.5, strain: 62.8 },
    battery_full: { water: 1.92, wind: 9.8, pressure: 1015, temp: 28.9, humidity: 71, rain: 0.0, strain: 19.6 },
  };

  const env = scenarioEnv[scenario];
  const waterLevelM = round2(Math.max(0.4, env.water + osc));
  const waveHeightM = energyTelemetry.wave.waveHeightM;
  const windSpeedMs = round1(Math.max(1, env.wind + Math.cos(tickIndex * 0.35) * 0.7));
  const pressureHpa = Math.round(env.pressure + Math.sin(tickIndex * 0.2) * 1);
  const temperatureC = round1(env.temp + Math.sin(tickIndex * 0.15) * 0.3);
  const humidityPct = Math.round(clamp(env.humidity + Math.cos(tickIndex * 0.25) * 2, 30, 100));
  const rainfallMmHr = round1(Math.max(0, env.rain + Math.sin(tickIndex * 0.3) * 1.1));

  const systemHealthPct = energyTelemetry.executive.networkHealthPct;
  const structureHealthPct = round1(clamp(99.2 - env.strain * 0.16, 65, 99.8));

  const waterFactor = clamp((waterLevelM / 4.5) * 42, 0, 42);
  const waveFactor = clamp((waveHeightM / 5.5) * 26, 0, 26);
  const windFactor = clamp((windSpeedMs / 30) * 22, 0, 22);
  const faultPenalty = energyTelemetry.wave.turbineStatus === 'Fault' ? 8 : 0;
  const operationalRiskScore = Math.round(clamp(waterFactor + waveFactor + windFactor + faultPenalty, 4, 99));
  const threatLevel = mapRiskToThreatLevel(operationalRiskScore);

  const auto = evaluateBarrierAutomation({
    waterLevelM,
    aiRiskScore: operationalRiskScore,
    thresholds,
    manualStatus: params.manualBarrierStatus,
    barrierLocked: params.barrierLocked,
    emergencyTriggered: params.emergencyStopped,
  });

  return {
    operationalRiskScore,
    threatLevel,
    waterLevelM,
    waveHeightM,
    waveEnergyKw: energyTelemetry.wave.activePowerKw,
    windSpeedMs,
    pressureHpa,
    temperatureC,
    humidityPct,
    rainfallMmHr,
    systemHealthPct,
    structureHealthPct,
    structureStrainMpa: env.strain,
    barrierStatus: auto.effectiveStatus,
    barrierLocked: auto.effectiveLocked,
    emergencyStopped: params.emergencyStopped,
    automationLog: auto.automationLog,
  };
}

export function buildMonitoringSeries(
  coastal: CoastalTelemetry,
  range: MonitoringRange,
): SensorSeriesPoint[] {
  const labelsByRange: Record<MonitoringRange, string[]> = {
    '1H': ['-50m', '-40m', '-30m', '-20m', '-10m', 'Now'],
    '6H': ['-5h', '-4h', '-3h', '-2h', '-1h', 'Now'],
    '24H': ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
    '7D': ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'D-1', 'Today'],
    '30D': ['W-4', 'W-3', 'W-2', 'W-1', 'Curr'],
  };

  const labels = labelsByRange[range];
  return labels.map((label, idx) => {
    const progress = (idx + 1) / labels.length;
    const ripple = Math.sin(idx * 1.15) * 0.12;
    return {
      label,
      waterLevelM: round2(Math.max(0.5, coastal.waterLevelM * (0.78 + 0.22 * progress) + ripple)),
      waveHeightM: round2(Math.max(0.4, coastal.waveHeightM * (0.8 + 0.2 * progress) + ripple * 1.2)),
      waveEnergyKw: round1(Math.max(20, coastal.waveEnergyKw * (0.75 + 0.25 * progress + ripple * 0.4))),
      windSpeedMs: round1(Math.max(2, coastal.windSpeedMs * (0.82 + 0.18 * progress) + ripple * 4)),
      pressureHpa: Math.round(coastal.pressureHpa + (1 - progress) * 4),
      temperatureC: round1(coastal.temperatureC + Math.cos(idx) * 0.8),
      humidityPct: Math.round(clamp(coastal.humidityPct - (1 - progress) * 5, 35, 100)),
      rainfallMmHr: round1(Math.max(0, coastal.rainfallMmHr * (0.7 + 0.3 * progress))),
      structureHealthPct: round1(clamp(coastal.structureHealthPct + (1 - progress) * 0.6, 60, 100)),
    };
  });
}

export function computeAiPrediction(
  coastal: CoastalTelemetry,
  model: AiModelId,
  horizon: ForecastWindow,
): AiPredictionResult {
  const modelBias: Record<AiModelId, { flood: number; storm: number; wave: number; conf: number }> = {
    LSTM: { flood: 1.04, storm: 1.02, wave: 1.05, conf: 94.2 },
    XGBoost: { flood: 0.98, storm: 1.05, wave: 0.99, conf: 92.8 },
    'Random Forest': { flood: 0.95, storm: 0.97, wave: 1.01, conf: 90.5 },
  };

  const horizonMul: Record<ForecastWindow, number> = {
    '1H': 0.94,
    '6H': 1.02,
    '12H': 1.08,
    '24H': 1.12,
    '7D': 0.96,
  };

  const bias = modelBias[model];
  const hMul = horizonMul[horizon];

  const baseFlood = clamp((coastal.waterLevelM / 4.5) * 84 + coastal.rainfallMmHr * 0.35, 6, 98);
  const baseStorm = clamp((coastal.windSpeedMs / 28) * 78 + (1015 - coastal.pressureHpa) * 1.1, 8, 98);
  const baseWave = clamp((coastal.waveHeightM / 5.2) * 88, 10, 98);

  const floodRiskPct = round1(clamp(baseFlood * bias.flood * hMul, 4, 99));
  const stormRiskPct = round1(clamp(baseStorm * bias.storm * hMul, 5, 99));
  const waveRiskPct = round1(clamp(baseWave * bias.wave * hMul, 6, 99));
  const threatScorePct = round1(clamp(floodRiskPct * 0.42 + stormRiskPct * 0.33 + waveRiskPct * 0.25, 5, 99));

  const slotMap: Record<ForecastWindow, string[]> = {
    '1H': ['+10m', '+20m', '+30m', '+40m', '+50m', '+60m'],
    '6H': ['+1h', '+2h', '+3h', '+4h', '+5h', '+6h'],
    '12H': ['+2h', '+4h', '+6h', '+8h', '+10h', '+12h'],
    '24H': ['+4h', '+8h', '+12h', '+16h', '+20h', '+24h'],
    '7D': ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 7'],
  };

  const timeline = slotMap[horizon].map((slot, idx) => {
    const waveShape = 0.85 + Math.sin((idx / 5) * Math.PI) * 0.24;
    return {
      slot,
      floodPct: round1(clamp(floodRiskPct * waveShape, 4, 99)),
      stormPct: round1(clamp(stormRiskPct * (0.9 + idx * 0.03), 5, 99)),
      wavePct: round1(clamp(waveRiskPct * waveShape, 6, 99)),
    };
  });

  return {
    model,
    horizon,
    floodRiskPct,
    stormRiskPct,
    waveRiskPct,
    threatScorePct,
    confidencePct: bias.conf,
    timeline,
  };
}

export function buildInitialCctvCameras(scenario: ScenarioId): CctvCamera[] {
  const zones = [
    'North Seawall Gate 1',
    'North Seawall Gate 2',
    'Central Hydraulic Lock',
    'Offshore WEC Buoy Line A',
    'Offshore WEC Buoy Line B',
    'South Breakwater Spur',
    'BESS Perimeter East',
    'Substation Transformer Yard',
    'Control Tower Entrance',
    'Harbor Channel Approach',
    'Solar Array Sector Alpha',
    'Solar Array Sector Beta',
    'Drainage Sluice Valve 3',
    'Tidal Surge Basin West',
    'Emergency Helipad Apron',
    'Main Telemetry Pier',
  ];

  const detections: CctvDetectionType[] = [
    'None',
    'Boat',
    'Debris',
    'Human',
    'Object',
    'Intrusion',
  ];

  return zones.map((zone, idx) => {
    const isAlert =
      (scenario === 'storm_surge' && (idx === 2 || idx === 3 || idx === 9)) ||
      idx === 13;
    const aiDetection: CctvDetectionType =
      scenario === 'storm_surge' && idx === 2
        ? 'Debris'
        : scenario === 'storm_surge' && idx === 9
          ? 'Boat'
          : idx === 13
            ? 'Intrusion'
            : detections[idx % 5];

    return {
      id: `CAM-${String(idx + 1).padStart(2, '0')}`,
      name: `Optical-Thermal ${String(idx + 1).padStart(2, '0')}`,
      zone,
      status: isAlert ? 'Alert' : idx === 14 ? 'Maintenance' : 'Online',
      recording: idx !== 14,
      lastDetection: aiDetection === 'None' ? 'Clear' : `${aiDetection} @ 00:${String(10 + idx).padStart(2, '0')}`,
      aiDetection,
      confidencePct: aiDetection === 'None' ? 99 : 88 + (idx % 10),
      alertIndicator: isAlert,
    };
  });
}

export const INITIAL_INCIDENTS: IncidentRecord[] = [
  {
    id: 'INC-2026-001',
    title: 'Elevated Swell Impact on North Seawall Gate 2',
    description: 'Hydrostatic pressure spike observed during high tide transition; hydraulic dampers engaged.',
    category: 'Flood Surge',
    location: 'North Seawall Gate 2',
    severity: 'High',
    status: 'Investigating',
    createdBy: 'StormX Auto-Sentinel',
    assignedTo: 'Eng. N. Pranata',
    createdAt: '2026-12-03 00:04 UTC',
  },
  {
    id: 'INC-2026-002',
    title: 'Perimeter Motion Alert — Tidal Surge Basin West',
    description: 'CCTV CAM-14 flagged unauthorized vessel proximity near restricted sluice perimeter.',
    category: 'CCTV Intrusion',
    location: 'Tidal Surge Basin West',
    severity: 'Medium',
    status: 'Assigned',
    createdBy: 'Vision AI Node-14',
    assignedTo: 'SecOps Team Alpha',
    createdAt: '2026-12-02 23:41 UTC',
  },
  {
    id: 'INC-2026-003',
    title: 'Solar Combiner String B Transient Clamp',
    description: 'Substation harmonic filter clamped a 1.18 kV grid transient with zero downtime.',
    category: 'Grid Fault',
    location: 'Substation Transformer Yard',
    severity: 'Low',
    status: 'Resolved',
    createdBy: 'SCADA Grid Relay',
    assignedTo: 'Grid Ops Lead',
    createdAt: '2026-12-02 21:15 UTC',
  },
];

export const INITIAL_TASKS: TaskRecord[] = [
  {
    id: 'TSK-104',
    title: 'Inspect Hydraulic Actuator Seal on Gate 2',
    assignee: 'Eng. N. Pranata',
    deadline: '2026-12-03 06:00 UTC',
    priority: 'High',
    status: 'In Progress',
    comments: ['Pressure gauge verified at 210 bar', 'Replacement seal kit staged at pier'],
    attachmentName: 'gate2_hydraulic_checklist.pdf',
  },
  {
    id: 'TSK-105',
    title: 'Calibrate WEC-03 Wave Buoy Pitch Gyroscope',
    assignee: 'Marine Robotics Crew',
    deadline: '2026-12-03 10:00 UTC',
    priority: 'Medium',
    status: 'Pending',
    comments: ['Awaiting calm tide window < 2.0m'],
    attachmentName: 'wec03_telemetry_trace.csv',
  },
  {
    id: 'TSK-106',
    title: 'Verify Emergency Barrier Lock Interlock Test',
    assignee: 'Command Duty Officer',
    deadline: '2026-12-04 00:00 UTC',
    priority: 'Critical',
    status: 'Pending',
    comments: ['Mandatory pre-monsoon defense audit'],
  },
];

export const INITIAL_NOTIFICATION_RULES: NotificationRule[] = [
  {
    id: 'notif-flood',
    event: 'Flood Warning',
    channels: { Email: true, Telegram: true, WhatsApp: true, Push: true },
    lastTriggered: '2026-12-03 00:04 UTC',
    deliveredCount: 14,
  },
  {
    id: 'notif-storm',
    event: 'Storm Warning',
    channels: { Email: true, Telegram: true, WhatsApp: false, Push: true },
    lastTriggered: '2026-12-02 18:20 UTC',
    deliveredCount: 8,
  },
  {
    id: 'notif-sensor',
    event: 'Sensor Failure',
    channels: { Email: true, Telegram: true, WhatsApp: false, Push: false },
    lastTriggered: '2026-12-01 14:12 UTC',
    deliveredCount: 3,
  },
  {
    id: 'notif-barrier',
    event: 'Barrier Failure',
    channels: { Email: true, Telegram: true, WhatsApp: true, Push: true },
    lastTriggered: 'Never',
    deliveredCount: 0,
  },
  {
    id: 'notif-incident',
    event: 'Critical Incident',
    channels: { Email: true, Telegram: true, WhatsApp: true, Push: true },
    lastTriggered: '2026-12-02 23:41 UTC',
    deliveredCount: 5,
  },
];

export const INITIAL_SECURITY_LOGS: SecurityLogEntry[] = [
  {
    id: 'SEC-901',
    timestamp: '2026-12-03 00:11:08',
    actor: 'pranata.nicolas@stormx.io',
    action: 'Authenticated Command Session Started (MFA Verified)',
    category: 'Login',
    sourceIp: '10.42.8.14',
    status: 'Success',
  },
  {
    id: 'SEC-902',
    timestamp: '2026-12-03 00:06:44',
    actor: 'scada-barrier-svc',
    action: 'Evaluated Automated Raise-Barrier Policy Threshold',
    category: 'Audit',
    sourceIp: '10.42.0.5',
    status: 'Success',
  },
  {
    id: 'SEC-903',
    timestamp: '2026-12-02 23:54:19',
    actor: 'unknown@203.0.113.77',
    action: 'Failed SSH / API Token Brute-Force Attempt Blocked',
    category: 'Failed Login',
    sourceIp: '203.0.113.77',
    status: 'Blocked',
  },
  {
    id: 'SEC-904',
    timestamp: '2026-12-02 23:39:02',
    actor: 'ops.lead@stormx.io',
    action: 'Updated Incident INC-2026-002 Assignment',
    category: 'User Activity',
    sourceIp: '10.42.8.21',
    status: 'Success',
  },
  {
    id: 'SEC-905',
    timestamp: '2026-12-02 22:18:55',
    actor: 'external-probe',
    action: 'Anomalous Read Burst on GIS Telemetry Endpoint',
    category: 'Access Control',
    sourceIp: '198.51.100.42',
    status: 'Flagged',
  },
];

export function buildReportCsv(params: {
  period: 'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';
  coastal: CoastalTelemetry;
  energy: TelemetrySnapshot;
  incidents: IncidentRecord[];
}): string {
  const rows = [
    ['Section', 'Metric', 'Value', 'Unit / Status'],
    ['Report Period', 'Horizon', params.period, 'Generated by Storm X Nexus'],
    ['Sensor Summary', 'Water Level', params.coastal.waterLevelM.toFixed(2), 'm'],
    ['Sensor Summary', 'Wave Height', params.coastal.waveHeightM.toFixed(2), 'm'],
    ['Sensor Summary', 'Wind Speed', params.coastal.windSpeedMs.toFixed(1), 'm/s'],
    ['Risk Analysis', 'Operational Risk Score', String(params.coastal.operationalRiskScore), '0-100'],
    ['Risk Analysis', 'Threat Level', params.coastal.threatLevel, 'Classification'],
    ['Barrier Activity', 'Barrier Status', params.coastal.barrierStatus, params.coastal.barrierLocked ? 'Locked' : 'Unlocked'],
    ['Energy Summary', 'Daily Production', params.energy.overview.dailyProductionKwh.toFixed(1), 'kWh'],
    ['Energy Summary', 'Green Energy Score', String(params.energy.carbon.greenEnergyScore), '/100'],
    ['Incident Summary', 'Total Recorded Incidents', String(params.incidents.length), 'Count'],
    ...params.incidents.map((inc) => ['Incident Log', inc.id, `${inc.title} (${inc.severity})`, inc.status]),
  ];

  return rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
}

// ============================================================================
// HUMAN WALL PROXIMITY DETECTOR
// ============================================================================

export type HumanProximityStatus = 'Safe' | 'Caution' | 'Breach';

export interface HumanProximityContact {
  id: string;
  sensorZone: string;
  distanceToWallM: number;
  speedMs: number;
  bearingDeg: number;
  sensorType: 'LiDAR + Thermal' | 'mmWave Doppler' | 'Optical AI';
  acknowledged: boolean;
  timestamp: string;
}

export interface EvaluatedHumanContact extends HumanProximityContact {
  status: HumanProximityStatus;
}

export interface WallPerimeterSummary {
  contacts: EvaluatedHumanContact[];
  closestDistanceM: number;
  breachCount: number;
  cautionCount: number;
  alarmTriggered: boolean;
}

export function buildInitialWallContacts(scenario: ScenarioId): HumanProximityContact[] {
  const base: HumanProximityContact[] = [
    {
      id: 'HUM-101',
      sensorZone: 'North Seawall Gate 1',
      distanceToWallM: 14.6,
      speedMs: 0.9,
      bearingDeg: 42,
      sensorType: 'LiDAR + Thermal',
      acknowledged: true,
      timestamp: '00:14 UTC',
    },
    {
      id: 'HUM-102',
      sensorZone: 'Tidal Surge Basin West',
      distanceToWallM: scenario === 'storm_surge' ? 3.2 : 7.8,
      speedMs: scenario === 'storm_surge' ? 1.7 : 0.6,
      bearingDeg: 118,
      sensorType: 'mmWave Doppler',
      acknowledged: false,
      timestamp: '00:17 UTC',
    },
    {
      id: 'HUM-103',
      sensorZone: 'South Breakwater Toe',
      distanceToWallM: 18.4,
      speedMs: 0.4,
      bearingDeg: 215,
      sensorType: 'Optical AI',
      acknowledged: true,
      timestamp: '00:12 UTC',
    },
  ];
  return base;
}

export function evaluateWallPerimeter(
  contacts: HumanProximityContact[],
  wallThresholdM: number,
): WallPerimeterSummary {
  const safeLimit = Math.max(2, wallThresholdM);
  const cautionLimit = safeLimit + 4.5;

  const evaluated: EvaluatedHumanContact[] = contacts.map((c) => {
    const status: HumanProximityStatus =
      c.distanceToWallM <= safeLimit
        ? 'Breach'
        : c.distanceToWallM <= cautionLimit
          ? 'Caution'
          : 'Safe';
    return { ...c, status };
  });

  const closestDistanceM =
    evaluated.length > 0
      ? Math.min(...evaluated.map((c) => c.distanceToWallM))
      : 99.9;
  const unackBreaches = evaluated.filter((c) => c.status === 'Breach' && !c.acknowledged);
  const breachCount = evaluated.filter((c) => c.status === 'Breach').length;
  const cautionCount = evaluated.filter((c) => c.status === 'Caution').length;

  return {
    contacts: evaluated,
    closestDistanceM: round1(closestDistanceM),
    breachCount,
    cautionCount,
    alarmTriggered: unackBreaches.length > 0,
  };
}

// ============================================================================
// 3D POWER SUPPLY FAULT DIAGNOSTICS
// ============================================================================

export type PowerFaultScenario =
  | 'none'
  | 'converter_overheat'
  | 'wec_winding'
  | 'busbar_ground'
  | 'bess_imbalance';

export type PowerStationId =
  | 'wec_gen'
  | 'solar_array'
  | 'power_converter'
  | 'battery_bank'
  | 'control_switchgear'
  | 'barrier_drive';

export type PowerDiagStatus = 'Nominal' | 'Warning' | 'Fault' | 'Isolated';

export interface PowerStationDiag {
  id: PowerStationId;
  name: string;
  role: string;
  voltageV: number;
  currentA: number;
  powerKw: number;
  tempC: number;
  impedanceOhm: number;
  status: PowerDiagStatus;
  rootCause: string;
  recommendedAction: string;
  position: [number, number, number];
}

export interface PowerSupplyDiagSummary {
  stations: PowerStationDiag[];
  activeFaultStationId: PowerStationId | null;
  healthyCount: number;
  warningCount: number;
  faultCount: number;
  busIntegrityPct: number;
}

export function diagnosePowerSupplyNodes(params: {
  energy: TelemetrySnapshot;
  faultScenario: PowerFaultScenario;
  isolatedStations: PowerStationId[];
}): PowerSupplyDiagSummary {
  const { energy, faultScenario, isolatedStations } = params;
  const isIsolated = (id: PowerStationId) => isolatedStations.includes(id);

  const wecFlow = energy.flowNodes.find((n) => n.id === 'wave_gen');
  const solarFlow = energy.flowNodes.find((n) => n.id === 'solar_gen');
  const convFlow = energy.flowNodes.find((n) => n.id === 'converter');
  const battFlow = energy.flowNodes.find((n) => n.id === 'battery');
  const ctrlFlow = energy.flowNodes.find((n) => n.id === 'control_center');
  const barFlow = energy.flowNodes.find((n) => n.id === 'barrier');

  const effectiveFault: PowerFaultScenario =
    faultScenario !== 'none'
      ? faultScenario
      : energy.wave.turbineStatus === 'Fault'
        ? 'wec_winding'
        : 'none';

  const stations: PowerStationDiag[] = [
    {
      id: 'wec_gen',
      name: 'Wave Generator Array',
      role: 'Offshore Hydrokinetic PTO',
      voltageV: effectiveFault === 'wec_winding' && !isIsolated('wec_gen') ? 412 : wecFlow?.voltageV ?? 690,
      currentA: effectiveFault === 'wec_winding' && !isIsolated('wec_gen') ? 148 : wecFlow?.currentA ?? 510,
      powerKw: isIsolated('wec_gen') ? 0 : effectiveFault === 'wec_winding' ? 61 : wecFlow?.powerKw ?? 350,
      tempC: effectiveFault === 'wec_winding' && !isIsolated('wec_gen') ? 89.4 : wecFlow?.tempC ?? 41.2,
      impedanceOhm: effectiveFault === 'wec_winding' && !isIsolated('wec_gen') ? 0.42 : 1.35,
      status: isIsolated('wec_gen')
        ? 'Isolated'
        : effectiveFault === 'wec_winding'
          ? 'Fault'
          : 'Nominal',
      rootCause:
        effectiveFault === 'wec_winding' && !isIsolated('wec_gen')
          ? 'Phase B stator winding insulation dip detected (0.42 Ω) with thermal spike at 89.4 °C.'
          : isIsolated('wec_gen')
            ? 'WEC feeder isolated via subsea contactor; load carried by Solar + BESS.'
            : 'All offshore buoy PTO windings balanced within nominal thermal limits.',
      recommendedAction:
        effectiveFault === 'wec_winding' && !isIsolated('wec_gen')
          ? 'Isolate WEC-03 subsea breaker and reroute reserve power via Battery Storage.'
          : 'Continue standard hydrokinetic telemetry sweep.',
      position: [-9, 0, -4.5],
    },
    {
      id: 'solar_array',
      name: 'Solar PV Combiner Bank',
      role: 'DC Coastal Canopy Feed',
      voltageV: solarFlow?.voltageV ?? 640,
      currentA: isIsolated('solar_array') ? 0 : solarFlow?.currentA ?? 420,
      powerKw: isIsolated('solar_array') ? 0 : solarFlow?.powerKw ?? 268,
      tempC: solarFlow?.tempC ?? 45.8,
      impedanceOhm: 1.52,
      status: isIsolated('solar_array') ? 'Isolated' : 'Nominal',
      rootCause: isIsolated('solar_array')
        ? 'PV combiner disconnected for maintenance.'
        : 'MPPT strings tracking irradiance with zero arc-fault flags.',
      recommendedAction: 'MPPT inverter tracking optimal DC voltage.',
      position: [-9, 0, 4.5],
    },
    {
      id: 'power_converter',
      name: 'HV Power Converter',
      role: 'Bi-Directional Rectifier / Inverter',
      voltageV:
        effectiveFault === 'converter_overheat' && !isIsolated('power_converter')
          ? 592
          : effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear')
            ? 618
            : convFlow?.voltageV ?? 690,
      currentA: convFlow?.currentA ?? 940,
      powerKw: isIsolated('power_converter') ? 0 : convFlow?.powerKw ?? 648,
      tempC:
        effectiveFault === 'converter_overheat' && !isIsolated('power_converter')
          ? 96.8
          : convFlow?.tempC ?? 47.4,
      impedanceOhm: effectiveFault === 'converter_overheat' && !isIsolated('power_converter') ? 0.68 : 1.18,
      status: isIsolated('power_converter')
        ? 'Isolated'
        : effectiveFault === 'converter_overheat'
          ? 'Fault'
          : effectiveFault === 'busbar_ground'
            ? 'Warning'
            : 'Nominal',
      rootCause:
        effectiveFault === 'converter_overheat' && !isIsolated('power_converter')
          ? 'IGBT bridge heat-sink coolant flow restricted; junction temp reached 96.8 °C.'
          : effectiveFault === 'busbar_ground'
            ? 'Downstream ground fault inducing harmonic feedback on inverter output leg.'
            : isIsolated('power_converter')
              ? 'Primary converter bypassed via auxiliary DC tie-bus.'
              : 'IGBT switching efficiency at 96.4% with clean harmonic profile.',
      recommendedAction:
        effectiveFault === 'converter_overheat' && !isIsolated('power_converter')
          ? 'Engage redundant converter bay & isolate overheated IGBT stack.'
          : 'Maintain cooling pump pressure at 3.4 bar.',
      position: [-2.8, 0, 0],
    },
    {
      id: 'battery_bank',
      name: 'Battery Storage LFP Bank',
      role: '2,400 kWh Reserve Energy Buffer',
      voltageV: effectiveFault === 'bess_imbalance' && !isIsolated('battery_bank') ? 698 : battFlow?.voltageV ?? 768,
      currentA: battFlow?.currentA ?? 285,
      powerKw: isIsolated('battery_bank') ? 0 : battFlow?.powerKw ?? 218,
      tempC: effectiveFault === 'bess_imbalance' && !isIsolated('battery_bank') ? 54.6 : battFlow?.tempC ?? 31.4,
      impedanceOhm: effectiveFault === 'bess_imbalance' && !isIsolated('battery_bank') ? 0.55 : 1.24,
      status: isIsolated('battery_bank')
        ? 'Isolated'
        : effectiveFault === 'bess_imbalance'
          ? 'Fault'
          : 'Nominal',
      rootCause:
        effectiveFault === 'bess_imbalance' && !isIsolated('battery_bank')
          ? 'Rack-07 cell delta exceeded 180 mV during high-rate discharge; thermal rise to 54.6 °C.'
          : isIsolated('battery_bank')
            ? 'Faulty BESS rack isolated; remaining 11 LFP racks online.'
            : 'All 12 liquid-cooled LFP racks balanced within 12 mV cell tolerance.',
      recommendedAction:
        effectiveFault === 'bess_imbalance' && !isIsolated('battery_bank')
          ? 'Isolate unbalanced Rack-07 and enable active BMS cell balancing.'
          : 'LFP reserve bank ready for storm surge dispatch.',
      position: [2.8, 0, -4.0],
    },
    {
      id: 'control_switchgear',
      name: 'Control Relay Switchgear',
      role: 'Substation SCADA & Feeder Protection',
      voltageV: effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear') ? 310 : ctrlFlow?.voltageV ?? 400,
      currentA: effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear') ? 790 : ctrlFlow?.currentA ?? 295,
      powerKw: ctrlFlow?.powerKw ?? 118,
      tempC: effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear') ? 78.2 : ctrlFlow?.tempC ?? 34.5,
      impedanceOhm: effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear') ? 0.14 : 1.48,
      status: isIsolated('control_switchgear')
        ? 'Isolated'
        : effectiveFault === 'busbar_ground'
          ? 'Fault'
          : effectiveFault === 'converter_overheat'
            ? 'Warning'
            : 'Nominal',
      rootCause:
        effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear')
          ? 'Phase-to-ground insulation leakage (0.14 Ω) on Feeder Bus C causing 90V sag.'
          : isIsolated('control_switchgear')
            ? 'Bus C isolated on backup ring feeder; SCADA control power nominal.'
            : 'Ring-main switchgear breakers closed; zero ground-leakage current.',
      recommendedAction:
        effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear')
          ? 'Trip Bus C ground-fault breaker and shift load to Redundant Ring Bus B.'
          : 'Nominal substation bus tie-line telemetry.',
      position: [2.8, 0, 4.0],
    },
    {
      id: 'barrier_drive',
      name: 'Barrier Hydraulic Drive',
      role: 'Coastal Seawall Gate Actuators',
      voltageV:
        (effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear')) ||
        (effectiveFault === 'converter_overheat' && !isIsolated('power_converter'))
          ? 342
          : barFlow?.voltageV ?? 400,
      currentA: barFlow?.currentA ?? 440,
      powerKw: barFlow?.powerKw ?? 176,
      tempC: barFlow?.tempC ?? 38.2,
      impedanceOhm: 1.32,
      status:
        (effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear')) ||
        (effectiveFault === 'converter_overheat' && !isIsolated('power_converter'))
          ? 'Warning'
          : 'Nominal',
      rootCause:
        effectiveFault === 'busbar_ground' && !isIsolated('control_switchgear')
          ? 'Receiving undervoltage warning (342 V) due to upstream Bus C ground fault.'
          : effectiveFault === 'converter_overheat' && !isIsolated('power_converter')
            ? 'Operating on derated converter feed; recommend auxiliary BESS bypass.'
            : 'Dual HPU hydraulic drives pressurized and synchronized with full 400V feed.',
      recommendedAction:
        effectiveFault !== 'none' && isolatedStations.length === 0
          ? 'Resolve upstream power fault to restore full actuator torque reserve.'
          : 'Barrier drive ready for immediate storm closure.',
      position: [9, 0, 0],
    },
  ];

  const faultStation = stations.find((s) => s.status === 'Fault') ?? stations.find((s) => s.status === 'Warning') ?? null;
  const healthyCount = stations.filter((s) => s.status === 'Nominal' || s.status === 'Isolated').length;
  const warningCount = stations.filter((s) => s.status === 'Warning').length;
  const faultCount = stations.filter((s) => s.status === 'Fault').length;
  const busIntegrityPct = clamp(round1(100 - faultCount * 24 - warningCount * 9), 20, 100);

  return {
    stations,
    activeFaultStationId: faultStation?.id ?? null,
    healthyCount,
    warningCount,
    faultCount,
    busIntegrityPct,
  };
}

