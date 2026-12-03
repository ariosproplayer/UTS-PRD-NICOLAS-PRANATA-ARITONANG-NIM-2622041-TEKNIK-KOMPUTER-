import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  Bell,
  Bot,
  Box,
  Camera,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileText,
  Gauge,
  Globe,
  LayoutGrid,
  Lock,
  LogOut,
  Map as MapIcon,
  Menu,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  Sun,
  TrendingUp,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import {
  computeTelemetrySnapshot,
  SCENARIO_OPTIONS,
  type BatteryMode,
  type EnergySubMenu,
  type GridFrequency,
  type ScenarioId,
} from './lib/energyEngine';
import {
  buildInitialCctvCameras,
  buildInitialWallContacts,
  computeCoastalTelemetry,
  DEFAULT_THRESHOLDS,
  diagnosePowerSupplyNodes,
  evaluateWallPerimeter,
  INITIAL_INCIDENTS,
  INITIAL_NOTIFICATION_RULES,
  INITIAL_SECURITY_LOGS,
  INITIAL_TASKS,
  type BarrierOperationalStatus,
  type CoastalThresholds,
  type HumanProximityContact,
  type IncidentRecord,
  type IncidentStatus,
  type MainModuleId,
  type NotificationRule,
  type PowerFaultScenario,
  type PowerStationId,
  type SecurityLogEntry,
  type TaskRecord,
} from './lib/coastalDefenseEngine';
import { I18nProvider, LANGUAGE_OPTIONS, useI18n } from './lib/i18n';
import { alertAudio } from './lib/alertAudio';
import { LoginPage, type AuthenticatedOperator } from './components/LoginPage';
import { HydraLogo } from './components/HydraLogo';
import { MainDashboardView } from './components/coastal/MainDashboardView';
import { MonitoringView, type MonitoringSubSection } from './components/coastal/MonitoringView';
import { BarrierControlView } from './components/coastal/BarrierControlView';
import { AiPredictionView } from './components/coastal/AiPredictionView';
import { ThreeDigitalTwinView } from './components/coastal/ThreeDigitalTwinView';
import { CctvCenterView } from './components/coastal/CctvCenterView';
import { GisIntelligenceView } from './components/coastal/GisIntelligenceView';
import { IncidentsView } from './components/coastal/IncidentsView';
import { TasksView } from './components/coastal/TasksView';
import { ReportsView } from './components/coastal/ReportsView';
import { NotificationsView } from './components/coastal/NotificationsView';
import { HumanProximityPanel } from './components/coastal/HumanProximityPanel';
import {
  SecurityCenterView,
  SettingsView,
} from './components/coastal/SecurityAndSettingsView';
import { OverviewView } from './components/views/OverviewView';
import { WaveEnergyView } from './components/views/WaveEnergyView';
import { SolarEnergyView } from './components/views/SolarEnergyView';
import { BatteryStorageView } from './components/views/BatteryStorageView';
import { PowerGridView } from './components/views/PowerGridView';
import { EnergyAnalyticsView } from './components/views/EnergyAnalyticsView';
import { EnergyForecastView } from './components/views/EnergyForecastView';
import { EquipmentHealthView } from './components/views/EquipmentHealthView';
import { ThreePowerSupplyView } from './components/views/ThreePowerSupplyView';
import { AiEnergyCopilot } from './components/AiEnergyCopilot';

const MONITORING_SUB_MENUS: Array<{
  id: MainModuleId;
  section: MonitoringSubSection;
  labelKey: 'navWater' | 'navWaves' | 'navWeather' | 'navStructure';
}> = [
  { id: 'monitoring_water', section: 'water', labelKey: 'navWater' },
  { id: 'monitoring_waves', section: 'waves', labelKey: 'navWaves' },
  { id: 'monitoring_weather', section: 'weather', labelKey: 'navWeather' },
  { id: 'monitoring_structure', section: 'structure', labelKey: 'navStructure' },
];

const ENERGY_SUB_MENUS: Array<{
  id: EnergySubMenu;
  labelKey:
    | 'navOverview'
    | 'navWaveEnergy'
    | 'navSolarEnergy'
    | 'navBatteryStorage'
    | 'navPowerGrid'
    | 'navEnergyAnalytics'
    | 'navEnergyForecast'
    | 'navEquipmentHealth'
    | 'navPower3d';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', labelKey: 'navOverview', icon: LayoutGrid },
  { id: 'power_3d', labelKey: 'navPower3d', icon: Box },
  { id: 'wave', labelKey: 'navWaveEnergy', icon: Waves },
  { id: 'solar', labelKey: 'navSolarEnergy', icon: Sun },
  { id: 'battery', labelKey: 'navBatteryStorage', icon: BatteryCharging },
  { id: 'grid', labelKey: 'navPowerGrid', icon: Zap },
  { id: 'analytics', labelKey: 'navEnergyAnalytics', icon: Activity },
  { id: 'forecast', labelKey: 'navEnergyForecast', icon: TrendingUp },
  { id: 'health', labelKey: 'navEquipmentHealth', icon: Cpu },
];

function StormXNexusShell() {
  const { lang, setLang, t } = useI18n();

  const [operator, setOperator] = useState<AuthenticatedOperator | null>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return { token: '', username: 'duty.commander', operatorId: 'NX-OP-402' };
    }
    return null;
  });

  const [activeModule, setActiveModule] = useState<MainModuleId>('dashboard');
  const [energySubMenu, setEnergySubMenu] = useState<EnergySubMenu>('overview');
  const [monitoringExpanded, setMonitoringExpanded] = useState(true);
  const [energyExpanded, setEnergyExpanded] = useState(true);

  const [scenario, setScenario] = useState<ScenarioId>('nominal');
  const [frequencyHz, setFrequencyHz] = useState<GridFrequency>(50);
  const [manualBarrierStatus, setManualBarrierStatus] = useState<BarrierOperationalStatus>('Ready');
  const [barrierLocked, setBarrierLocked] = useState(false);
  const [emergencyStopped, setEmergencyStopped] = useState(false);
  const [batteryModeOverride, setBatteryModeOverride] = useState<'auto' | BatteryMode>('auto');
  const [wecFaultSimulated, setWecFaultSimulated] = useState(false);
  const [liveStreaming, setLiveStreaming] = useState(true);
  const [tickIndex, setTickIndex] = useState(0);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [quickJumpQuery, setQuickJumpQuery] = useState('');

  // Danger Warning Sound & Human Wall Proximity + 3D Power Supply Diagnostics
  const [audioMuted, setAudioMuted] = useState(false);
  const [lastSoundLabel, setLastSoundLabel] = useState<string | null>(null);
  const [wallThresholdM, setWallThresholdM] = useState(5.0);
  const [wallContacts, setWallContacts] = useState<HumanProximityContact[]>(() =>
    buildInitialWallContacts('nominal'),
  );
  const [powerFaultScenario, setPowerFaultScenario] = useState<PowerFaultScenario>('none');
  const [isolatedStations, setIsolatedStations] = useState<PowerStationId[]>([]);

  const [thresholds, setThresholds] = useState<CoastalThresholds>(DEFAULT_THRESHOLDS);
  const [incidents, setIncidents] = useState<IncidentRecord[]>(INITIAL_INCIDENTS);
  const [tasks, setTasks] = useState<TaskRecord[]>(INITIAL_TASKS);
  const [notificationRules, setNotificationRules] = useState<NotificationRule[]>(
    INITIAL_NOTIFICATION_RULES,
  );
  const [securityLogs, setSecurityLogs] = useState<SecurityLogEntry[]>(INITIAL_SECURITY_LOGS);

  useEffect(() => {
    if (!operator || !liveStreaming) return;
    const timer = window.setInterval(() => {
      setTickIndex((tIdx) => tIdx + 1);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [operator, liveStreaming]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setQuickJumpOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync baseline wall contacts when switching operating scenario unless user manually simulated breach
  useEffect(() => {
    setWallContacts((prev) => {
      const hasManual = prev.some((c) => c.id.startsWith('HUM-SIM'));
      if (hasManual) return prev;
      return buildInitialWallContacts(scenario);
    });
  }, [scenario]);

  const barrierEngagedForEnergy =
    manualBarrierStatus === 'Raised' ||
    manualBarrierStatus === 'Raising' ||
    scenario === 'storm_surge';

  const energyTelemetry = useMemo(
    () =>
      computeTelemetrySnapshot(
        {
          scenario,
          frequencyHz,
          barrierOverrideClosed: barrierEngagedForEnergy,
          batteryModeOverride,
          wecFaultSimulated,
        },
        tickIndex,
      ),
    [
      scenario,
      frequencyHz,
      barrierEngagedForEnergy,
      batteryModeOverride,
      wecFaultSimulated,
      tickIndex,
    ],
  );

  const coastalTelemetry = useMemo(
    () =>
      computeCoastalTelemetry({
        scenario,
        energyTelemetry,
        thresholds,
        manualBarrierStatus,
        barrierLocked,
        emergencyStopped,
        tickIndex,
      }),
    [
      scenario,
      energyTelemetry,
      thresholds,
      manualBarrierStatus,
      barrierLocked,
      emergencyStopped,
      tickIndex,
    ],
  );

  const wallPerimeter = useMemo(
    () => evaluateWallPerimeter(wallContacts, wallThresholdM),
    [wallContacts, wallThresholdM],
  );

  const powerDiag = useMemo(
    () =>
      diagnosePowerSupplyNodes({
        energy: energyTelemetry,
        faultScenario: powerFaultScenario,
        isolatedStations,
      }),
    [energyTelemetry, powerFaultScenario, isolatedStations],
  );

  const isDangerActive =
    coastalTelemetry.threatLevel === 'DANGER' ||
    coastalTelemetry.threatLevel === 'CRITICAL' ||
    wallPerimeter.alarmTriggered ||
    powerDiag.faultCount > 0;

  // Procedural Warning Audio Trigger on Danger Alert, Wall Breach, or Power Fault
  useEffect(() => {
    if (!operator || audioMuted || !isDangerActive) return;

    const triggerTone = () => {
      if (coastalTelemetry.threatLevel === 'DANGER' || coastalTelemetry.threatLevel === 'CRITICAL') {
        alertAudio.playAlert('danger', false);
        setLastSoundLabel('Danger Siren');
      } else if (wallPerimeter.alarmTriggered) {
        alertAudio.playAlert('proximity', false);
        setLastSoundLabel('Wall Proximity Radar');
      } else if (powerDiag.faultCount > 0) {
        alertAudio.playAlert('fault', false);
        setLastSoundLabel('Power Fault Chime');
      }
    };

    triggerTone();
    const interval = window.setInterval(triggerTone, 8000);
    return () => window.clearInterval(interval);
  }, [
    operator,
    audioMuted,
    isDangerActive,
    coastalTelemetry.threatLevel,
    wallPerimeter.alarmTriggered,
    powerDiag.faultCount,
  ]);

  const cameras = useMemo(() => buildInitialCctvCameras(scenario), [scenario]);

  const appendAuditLog = (action: string, category: SecurityLogEntry['category'] = 'Audit') => {
    setSecurityLogs((prev) => [
      {
        id: `SEC-${906 + prev.length}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actor: operator ? `${operator.username} (${operator.operatorId})` : 'duty.commander',
        action,
        category,
        sourceIp: '10.42.8.14',
        status: 'Success',
      },
      ...prev,
    ]);
  };

  const handleAuthenticated = (op: AuthenticatedOperator) => {
    setOperator(op);
    setSecurityLogs((prev) => [
      {
        id: `SEC-${906 + prev.length}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        actor: `${op.username} (${op.operatorId})`,
        action: `Operator session authenticated via Nexus Gate (${op.operatorId})`,
        category: 'Login',
        sourceIp: '10.42.8.14',
        status: 'Success',
      },
      ...prev,
    ]);
  };

  const handleSignOut = async () => {
    if (operator?.token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${operator.token}` },
      }).catch(() => {});
    }
    appendAuditLog(`Operator ${operator?.username ?? 'unknown'} signed out`, 'Login');
    setOperator(null);
  };

  const handleSetBarrierStatus = (next: BarrierOperationalStatus) => {
    if (barrierLocked) return;
    setManualBarrierStatus(next);
    appendAuditLog(`Manual barrier command issued: ${next}`);
  };

  const handleToggleBarrierOverride = () => {
    if (barrierLocked) return;
    const next: BarrierOperationalStatus =
      coastalTelemetry.barrierStatus === 'Raised' ? 'Ready' : 'Raised';
    setManualBarrierStatus(next);
    appendAuditLog(`Quick barrier defense toggle: ${next}`);
  };

  const handleCreateIncident = (inc: Omit<IncidentRecord, 'id' | 'createdAt'>) => {
    const nextNum = String(incidents.length + 1).padStart(3, '0');
    setIncidents((prev) => [
      {
        ...inc,
        id: `INC-2026-${nextNum}`,
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
      },
      ...prev,
    ]);
    appendAuditLog(`Incident INC-2026-${nextNum} logged: ${inc.title}`);
  };

  const handleAutoGenerateIncident = () => {
    handleCreateIncident({
      title: `Automated Surge Anomaly — Risk ${coastalTelemetry.operationalRiskScore}/100`,
      description: `Water level ${coastalTelemetry.waterLevelM.toFixed(2)}m & wind ${coastalTelemetry.windSpeedMs.toFixed(1)} m/s triggered autonomous sentinel alert.`,
      category: 'Flood Surge',
      location: 'Central Hydraulic Lock',
      severity: coastalTelemetry.operationalRiskScore >= 70 ? 'Critical' : 'High',
      status: 'Open',
      createdBy: 'StormX AI Sentinel',
      assignedTo: operator?.username ?? 'Eng. N. Pranata',
    });
  };

  const handleSimulateNearWallHuman = () => {
    alertAudio.unlock();
    const newId = `HUM-SIM-${Math.floor(10 + Math.random() * 89)}`;
    setWallContacts((prev) => [
      {
        id: newId,
        sensorZone: 'North Seawall Gate 2',
        distanceToWallM: 2.1,
        speedMs: 1.9,
        bearingDeg: 64,
        sensorType: 'LiDAR + Thermal',
        acknowledged: false,
        timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
      },
      ...prev.filter((c) => !c.id.startsWith('HUM-SIM')),
    ]);
    if (!audioMuted) {
      alertAudio.playAlert('proximity', true);
      setLastSoundLabel('Wall Proximity Radar');
    }
    appendAuditLog('Human proximity sensor triggered near North Seawall Gate 2 (2.1m)');
  };

  const handleAcknowledgeWallAlerts = () => {
    setWallContacts((prev) =>
      prev
        .filter((c) => !c.id.startsWith('HUM-SIM'))
        .map((c) => ({ ...c, acknowledged: true })),
    );
    appendAuditLog('Acknowledged seawall human proximity alerts');
  };

  const handleTestSiren = () => {
    alertAudio.unlock();
    if (audioMuted) setAudioMuted(false);
    alertAudio.playAlert('danger', true);
    setLastSoundLabel('Manual Siren Test');
  };

  const selectModule = (mod: MainModuleId) => {
    setActiveModule(mod);
    setMobileNavOpen(false);
    setQuickJumpOpen(false);
  };

  const selectEnergySub = (sub: EnergySubMenu) => {
    setEnergySubMenu(sub);
    setActiveModule('energy');
    setMobileNavOpen(false);
    setQuickJumpOpen(false);
  };

  if (!operator) {
    return <LoginPage onAuthenticated={handleAuthenticated} />;
  }

  const activeBreadcrumb = (() => {
    if (activeModule === 'dashboard') return t.navDashboard;
    if (activeModule.startsWith('monitoring_')) {
      const m = MONITORING_SUB_MENUS.find((s) => s.id === activeModule);
      return `${t.navMonitoring} · ${m ? t[m.labelKey] : t.navWater}`;
    }
    if (activeModule === 'energy') {
      const e = ENERGY_SUB_MENUS.find((s) => s.id === energySubMenu);
      return `${t.navEnergyCenter} · ${e ? t[e.labelKey] : t.navOverview}`;
    }
    const labels: Partial<Record<MainModuleId, string>> = {
      barrier: `${t.navCommandCenter} · ${t.navBarrierControl}`,
      ai_prediction: `${t.navCommandCenter} · ${t.navAiPrediction}`,
      digital_twin: `${t.navCommandCenter} · ${t.navDigitalTwin}`,
      cctv: `${t.navCommandCenter} · ${t.navCctvCenter}`,
      gis: `${t.navCommandCenter} · ${t.navGisMap}`,
      incidents: `${t.navOperations} · ${t.navIncidents}`,
      tasks: `${t.navOperations} · ${t.navTasks}`,
      reports: `${t.navOperations} · ${t.navReports}`,
      notifications: `${t.navOperations} · ${t.navNotifications}`,
      security: `${t.navOperations} · ${t.navSecurityCenter}`,
      settings: `${t.navOperations} · ${t.navSettings}`,
    };
    return labels[activeModule] ?? t.navDashboard;
  })();

  const monitoringSection: MonitoringSubSection =
    activeModule === 'monitoring_waves'
      ? 'waves'
      : activeModule === 'monitoring_weather'
        ? 'weather'
        : activeModule === 'monitoring_structure'
          ? 'structure'
          : 'water';

  const navItemClass = (isActive: boolean) =>
    `w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors text-left whitespace-nowrap shrink-0 ${
      isActive
        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
    }`;

  const quickJumpTargets: Array<{ label: string; group: string; run: () => void }> = [
    { label: t.navDashboard, group: 'Core', run: () => selectModule('dashboard') },
    { label: t.navPower3d, group: t.navEnergyCenter, run: () => selectEnergySub('power_3d') },
    { label: t.navOverview, group: t.navEnergyCenter, run: () => selectEnergySub('overview') },
    { label: t.navWaveEnergy, group: t.navEnergyCenter, run: () => selectEnergySub('wave') },
    { label: t.navSolarEnergy, group: t.navEnergyCenter, run: () => selectEnergySub('solar') },
    { label: t.navBatteryStorage, group: t.navEnergyCenter, run: () => selectEnergySub('battery') },
    { label: t.navPowerGrid, group: t.navEnergyCenter, run: () => selectEnergySub('grid') },
    { label: t.navBarrierControl, group: t.navCommandCenter, run: () => selectModule('barrier') },
    { label: t.navAiPrediction, group: t.navCommandCenter, run: () => selectModule('ai_prediction') },
    { label: t.navDigitalTwin, group: t.navCommandCenter, run: () => selectModule('digital_twin') },
    { label: t.navCctvCenter, group: t.navCommandCenter, run: () => selectModule('cctv') },
    { label: t.navGisMap, group: t.navCommandCenter, run: () => selectModule('gis') },
    { label: t.navIncidents, group: t.navOperations, run: () => selectModule('incidents') },
    { label: t.navReports, group: t.navOperations, run: () => selectModule('reports') },
    { label: t.navSecurityCenter, group: t.navOperations, run: () => selectModule('security') },
  ];

  const filteredJumpTargets = quickJumpTargets.filter((item) =>
    item.label.toLowerCase().includes(quickJumpQuery.trim().toLowerCase()),
  );

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full justify-between p-3.5 bg-[#080C15] border-r border-slate-800/90 overflow-y-auto">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between px-2 pt-1 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <HydraLogo size={26} className="shrink-0" />
            <span className="text-sm font-bold tracking-tight text-slate-100 whitespace-nowrap truncate">
              Storm X Nexus
            </span>
          </div>
          {mobileNavOpen && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Command Search */}
        <button
          type="button"
          onClick={() => setQuickJumpOpen(true)}
          className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-md bg-[#0B111C] border border-slate-800 text-xs text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-cyan-400" />
            <span>{t.quickJump}</span>
          </span>
          <span className="text-[10px] font-mono text-slate-500">Ctrl+K</span>
        </button>

        <nav aria-label="Main Navigation" className="flex flex-col gap-1">
          {/* Dashboard */}
          <button
            type="button"
            aria-current={activeModule === 'dashboard' ? 'page' : undefined}
            onClick={() => selectModule('dashboard')}
            className={navItemClass(activeModule === 'dashboard')}
          >
            <Gauge className="w-4 h-4 shrink-0" />
            <span>{t.navDashboard}</span>
          </button>

          {/* Monitoring Group */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setMonitoringExpanded((v) => !v)}
              aria-expanded={monitoringExpanded}
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-500 hover:text-slate-300"
            >
              <span>{t.navMonitoring}</span>
              {monitoringExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {monitoringExpanded && (
              <div className="flex flex-col gap-0.5 pl-2">
                {MONITORING_SUB_MENUS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={activeModule === item.id ? 'page' : undefined}
                    onClick={() => selectModule(item.id)}
                    className={navItemClass(activeModule === item.id)}
                  >
                    <Activity className="w-3.5 h-3.5 shrink-0" />
                    <span>{t[item.labelKey]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Energy Center Group */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setEnergyExpanded((v) => !v)}
              aria-expanded={energyExpanded}
              className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-500/80 hover:text-cyan-300"
            >
              <span>{t.navEnergyCenter}</span>
              {energyExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {energyExpanded && (
              <div className="flex flex-col gap-0.5 pl-2">
                {ENERGY_SUB_MENUS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === 'energy' && energySubMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => selectEnergySub(item.id)}
                      className={navItemClass(isActive)}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{t[item.labelKey]}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Command Center */}
          <div className="pt-2 flex flex-col gap-0.5">
            <span className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider text-slate-500">
              {t.navCommandCenter}
            </span>
            <button
              type="button"
              aria-current={activeModule === 'barrier' ? 'page' : undefined}
              onClick={() => selectModule('barrier')}
              className={navItemClass(activeModule === 'barrier')}
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>{t.navBarrierControl}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'ai_prediction' ? 'page' : undefined}
              onClick={() => selectModule('ai_prediction')}
              className={navItemClass(activeModule === 'ai_prediction')}
            >
              <TrendingUp className="w-4 h-4 shrink-0" />
              <span>{t.navAiPrediction}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'digital_twin' ? 'page' : undefined}
              onClick={() => selectModule('digital_twin')}
              className={navItemClass(activeModule === 'digital_twin')}
            >
              <Box className="w-4 h-4 shrink-0" />
              <span>{t.navDigitalTwin}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'cctv' ? 'page' : undefined}
              onClick={() => selectModule('cctv')}
              className={navItemClass(activeModule === 'cctv')}
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>{t.navCctvCenter}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'gis' ? 'page' : undefined}
              onClick={() => selectModule('gis')}
              className={navItemClass(activeModule === 'gis')}
            >
              <MapIcon className="w-4 h-4 shrink-0" />
              <span>{t.navGisMap}</span>
            </button>
          </div>

          {/* Operations & Governance */}
          <div className="pt-2 flex flex-col gap-0.5">
            <span className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider text-slate-500">
              {t.navOperations}
            </span>
            <button
              type="button"
              aria-current={activeModule === 'incidents' ? 'page' : undefined}
              onClick={() => selectModule('incidents')}
              className={navItemClass(activeModule === 'incidents')}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{t.navIncidents}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'tasks' ? 'page' : undefined}
              onClick={() => selectModule('tasks')}
              className={navItemClass(activeModule === 'tasks')}
            >
              <CheckSquare className="w-4 h-4 shrink-0" />
              <span>{t.navTasks}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'reports' ? 'page' : undefined}
              onClick={() => selectModule('reports')}
              className={navItemClass(activeModule === 'reports')}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>{t.navReports}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'notifications' ? 'page' : undefined}
              onClick={() => selectModule('notifications')}
              className={navItemClass(activeModule === 'notifications')}
            >
              <Bell className="w-4 h-4 shrink-0" />
              <span>{t.navNotifications}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'security' ? 'page' : undefined}
              onClick={() => selectModule('security')}
              className={navItemClass(activeModule === 'security')}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>{t.navSecurityCenter}</span>
            </button>
            <button
              type="button"
              aria-current={activeModule === 'settings' ? 'page' : undefined}
              onClick={() => selectModule('settings')}
              className={navItemClass(activeModule === 'settings')}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>{t.navSettings}</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Sidebar Operational Controls, Language (EN / 中文 / ID), Operator & Sign Out */}
      <div className="flex flex-col gap-2.5 pt-4 mt-4 border-t border-slate-800/80">
        {/* Exclusive 3-Language Switcher */}
        <div className="flex items-center justify-between gap-1 p-1 bg-[#0B111C] border border-slate-800 rounded-md">
          <Globe className="w-3.5 h-3.5 text-cyan-400 ml-1.5 shrink-0" />
          <div className="flex items-center gap-0.5">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLang(opt.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  lang === opt.id
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.nativeLabel}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleBarrierOverride}
          className="flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium border border-slate-700 bg-[#0B111C] text-slate-200 hover:border-cyan-500/60 transition-colors whitespace-nowrap"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{coastalTelemetry.barrierStatus === 'Raised' ? t.lowerBarrier : t.raiseBarrier}</span>
        </button>

        <button
          type="button"
          onClick={() => setLiveStreaming((v) => !v)}
          className="px-3 py-1.5 rounded-md text-xs font-mono border border-slate-800 bg-[#0B111C] text-slate-300 hover:border-slate-600 transition-colors whitespace-nowrap"
        >
          {liveStreaming ? t.pauseTelemetry : t.resumeTelemetry}
        </button>

        {/* Active Operator Session & Sign Out */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
          <div className="min-w-0 font-mono">
            <span className="text-slate-200 font-semibold block truncate">{operator.username}</span>
            <span className="text-[10px] text-slate-500 block">{operator.operatorId}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            title={t.signOut}
            className="px-2.5 py-1.5 rounded-md border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-500/40 flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarNav()}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="w-64 h-full">{renderSidebarNav()}</div>
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-black/60"
          />
        </div>
      )}

      {/* Main Command Center Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-30 h-14 px-4 lg:px-6 bg-[#060911]/95 border-b border-slate-800/90 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-md border border-slate-800 text-slate-300 hover:text-white"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-slate-100 whitespace-nowrap truncate">
              {activeBreadcrumb}
            </h1>
          </div>

          <nav
            aria-label="Operating Scenario Selector"
            className="hidden xl:flex items-center gap-1 p-1 bg-[#0B111C] border border-slate-800 rounded-lg"
          >
            {SCENARIO_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScenario(opt.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  scenario === opt.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setCopilotOpen(true)}
            className="px-3.5 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>{t.aiCopilot}</span>
          </button>
        </header>

        {/* Compact Scenario Selector for <xl viewports */}
        <div className="xl:hidden px-4 py-2.5 border-b border-slate-800/80 bg-[#080C15] flex items-center gap-1.5 overflow-x-auto">
          {SCENARIO_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setScenario(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                scenario === opt.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 bg-[#0B111C] border border-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Acoustic Alarm Status & Danger Alert Bar */}
        <div
          className={`px-4 lg:px-6 py-1.5 border-b flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 text-[11px] sm:text-xs ${
            isDangerActive
              ? 'bg-rose-500/12 border-rose-500/40 text-rose-200'
              : 'bg-[#080C15] border-slate-800/80 text-slate-300'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0 font-mono">
            {isDangerActive ? (
              <span className="font-bold text-rose-400 flex items-center gap-1.5 whitespace-nowrap">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.dangerAlertActive}</span>
              </span>
            ) : (
              <span className="text-emerald-400 font-semibold whitespace-nowrap">Perimeter &amp; Grid Nominal</span>
            )}
            <span className="text-slate-600">·</span>
            <span className="whitespace-nowrap">
              Threat: <strong className={isDangerActive ? 'text-rose-300' : 'text-cyan-300'}>{coastalTelemetry.threatLevel}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span className="whitespace-nowrap">
              Wall: <strong className={wallPerimeter.breachCount > 0 ? 'text-rose-400' : 'text-emerald-400'}>{wallPerimeter.closestDistanceM.toFixed(1)} m</strong>
            </span>
            {lastSoundLabel && !audioMuted && (
              <>
                <span className="text-slate-600 hidden sm:inline">·</span>
                <span className="text-amber-300 whitespace-nowrap">Audio: {lastSoundLabel}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 max-w-full">
            <button
              type="button"
              onClick={() => selectEnergySub('power_3d')}
              className="px-2.5 py-1 rounded border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 font-medium whitespace-nowrap"
            >
              {t.inspectPower3d}
            </button>
            <button
              type="button"
              onClick={handleTestSiren}
              className="px-2.5 py-1 rounded border border-slate-700 bg-[#0B111C] text-slate-200 hover:border-amber-500/60 font-mono whitespace-nowrap"
            >
              {t.testAlarm}
            </button>
            <button
              type="button"
              onClick={() => {
                alertAudio.unlock();
                setAudioMuted((m) => !m);
              }}
              aria-label={audioMuted ? t.audioMuted : t.audioArmed}
              className={`px-2.5 py-1 rounded border font-mono flex items-center gap-1.5 whitespace-nowrap ${
                audioMuted
                  ? 'border-slate-700 bg-[#0B111C] text-slate-400'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              }`}
            >
              {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{audioMuted ? t.audioMuted : t.audioArmed}</span>
            </button>
          </div>
        </div>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto min-w-0">
          {activeModule === 'dashboard' && (
            <MainDashboardView
              coastal={coastalTelemetry}
              energy={energyTelemetry}
              thresholds={thresholds}
              incidents={incidents}
              wallPerimeter={wallPerimeter}
              wallThresholdM={wallThresholdM}
              onChangeWallThresholdM={setWallThresholdM}
              onSimulateNearWall={handleSimulateNearWallHuman}
              onAcknowledgeWallAlerts={handleAcknowledgeWallAlerts}
              onNavigate={selectModule}
              onOpenPower3d={() => selectEnergySub('power_3d')}
              onRaiseBarrier={() => handleSetBarrierStatus('Raised')}
            />
          )}

          {activeModule.startsWith('monitoring_') && (
            <div className="flex flex-col gap-6">
              <MonitoringView
                coastal={coastalTelemetry}
                thresholds={thresholds}
                activeSection={monitoringSection}
                onChangeSection={(sec) => {
                  const map: Record<MonitoringSubSection, MainModuleId> = {
                    water: 'monitoring_water',
                    waves: 'monitoring_waves',
                    weather: 'monitoring_weather',
                    structure: 'monitoring_structure',
                  };
                  setActiveModule(map[sec]);
                }}
              />
              <HumanProximityPanel
                perimeter={wallPerimeter}
                wallThresholdM={wallThresholdM}
                onChangeThresholdM={setWallThresholdM}
                onSimulateNearWall={handleSimulateNearWallHuman}
                onAcknowledgeAll={handleAcknowledgeWallAlerts}
              />
            </div>
          )}

          {activeModule === 'energy' && (
            <>
              {energySubMenu === 'overview' && (
                <OverviewView
                  telemetry={energyTelemetry}
                  onNavigateSubMenu={selectEnergySub}
                  barrierOverrideClosed={barrierEngagedForEnergy}
                  onToggleBarrierOverride={handleToggleBarrierOverride}
                />
              )}
              {energySubMenu === 'power_3d' && (
                <ThreePowerSupplyView
                  energy={energyTelemetry}
                  faultScenario={powerFaultScenario}
                  onChangeFaultScenario={(f) => {
                    alertAudio.unlock();
                    setPowerFaultScenario(f);
                    setIsolatedStations([]);
                    if (f !== 'none' && !audioMuted) {
                      alertAudio.playAlert('fault', true);
                      setLastSoundLabel('Power Fault Chime');
                    }
                  }}
                  isolatedStations={isolatedStations}
                  onToggleIsolateStation={(id) => {
                    setIsolatedStations((prev) =>
                      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                    );
                    appendAuditLog(`Toggled power breaker isolation on ${id}`);
                  }}
                  onClearAllFaults={() => {
                    setPowerFaultScenario('none');
                    setIsolatedStations([]);
                    setWecFaultSimulated(false);
                    appendAuditLog('Reset all 3D power supply faults & breakers');
                  }}
                />
              )}
              {energySubMenu === 'wave' && (
                <WaveEnergyView
                  telemetry={energyTelemetry}
                  wecFaultSimulated={wecFaultSimulated}
                  onToggleWecFault={() => setWecFaultSimulated((v) => !v)}
                />
              )}
              {energySubMenu === 'solar' && <SolarEnergyView telemetry={energyTelemetry} />}
              {energySubMenu === 'battery' && (
                <BatteryStorageView
                  telemetry={energyTelemetry}
                  batteryModeOverride={batteryModeOverride}
                  onChangeBatteryMode={setBatteryModeOverride}
                />
              )}
              {energySubMenu === 'grid' && (
                <PowerGridView
                  telemetry={energyTelemetry}
                  frequencyHz={frequencyHz}
                  onChangeFrequency={setFrequencyHz}
                />
              )}
              {energySubMenu === 'analytics' && (
                <EnergyAnalyticsView telemetry={energyTelemetry} />
              )}
              {energySubMenu === 'forecast' && (
                <EnergyForecastView telemetry={energyTelemetry} />
              )}
              {energySubMenu === 'health' && (
                <EquipmentHealthView
                  telemetry={energyTelemetry}
                  wecFaultSimulated={wecFaultSimulated}
                  onToggleWecFault={() => setWecFaultSimulated((v) => !v)}
                />
              )}
            </>
          )}

          {activeModule === 'barrier' && (
            <BarrierControlView
              coastal={coastalTelemetry}
              thresholds={thresholds}
              onSetBarrierStatus={handleSetBarrierStatus}
              onToggleLock={(locked) => {
                setBarrierLocked(locked);
                appendAuditLog(locked ? 'Barrier position mechanically locked' : 'Barrier position unlocked');
              }}
              onTriggerEmergencyStop={() => {
                setEmergencyStopped(true);
                setBarrierLocked(true);
                appendAuditLog('EMERGENCY STOP triggered — Barrier locked', 'Access Control');
              }}
              onClearEmergencyStop={() => {
                setEmergencyStopped(false);
                setBarrierLocked(false);
                appendAuditLog('Emergency Stop reset by duty commander');
              }}
            />
          )}

          {activeModule === 'ai_prediction' && (
            <AiPredictionView coastal={coastalTelemetry} />
          )}

          {activeModule === 'digital_twin' && (
            <ThreeDigitalTwinView
              coastal={coastalTelemetry}
              energy={energyTelemetry}
              wallPerimeter={wallPerimeter}
            />
          )}

          {activeModule === 'cctv' && <CctvCenterView cameras={cameras} />}

          {activeModule === 'gis' && (
            <GisIntelligenceView
              coastal={coastalTelemetry}
              energy={energyTelemetry}
              cameras={cameras}
            />
          )}

          {activeModule === 'incidents' && (
            <IncidentsView
              incidents={incidents}
              onCreateIncident={handleCreateIncident}
              onUpdateStatus={(id, status: IncidentStatus) => {
                setIncidents((prev) =>
                  prev.map((item) => (item.id === id ? { ...item, status } : item)),
                );
                appendAuditLog(`Incident ${id} status changed to ${status}`);
              }}
              onAutoGenerate={handleAutoGenerateIncident}
            />
          )}

          {activeModule === 'tasks' && (
            <TasksView
              tasks={tasks}
              onAddTask={(tItem) => {
                const nextId = `TSK-${104 + tasks.length}`;
                setTasks((prev) => [
                  { ...tItem, id: nextId, status: 'Pending', comments: [] },
                  ...prev,
                ]);
                appendAuditLog(`Task ${nextId} assigned to ${tItem.assignee}`);
              }}
              onAddComment={(taskId, comment) =>
                setTasks((prev) =>
                  prev.map((item) =>
                    item.id === taskId
                      ? { ...item, comments: [...item.comments, comment] }
                      : item,
                  ),
                )
              }
              onToggleComplete={(taskId) =>
                setTasks((prev) =>
                  prev.map((item) =>
                    item.id === taskId
                      ? {
                          ...item,
                          status: item.status === 'Completed' ? 'In Progress' : 'Completed',
                        }
                      : item,
                  ),
                )
              }
            />
          )}

          {activeModule === 'reports' && (
            <ReportsView
              coastal={coastalTelemetry}
              energy={energyTelemetry}
              incidents={incidents}
            />
          )}

          {activeModule === 'notifications' && (
            <NotificationsView
              rules={notificationRules}
              onToggleChannel={(ruleId, channel) =>
                setNotificationRules((prev) =>
                  prev.map((r) =>
                    r.id === ruleId
                      ? {
                          ...r,
                          channels: { ...r.channels, [channel]: !r.channels[channel] },
                        }
                      : r,
                  ),
                )
              }
              onTriggerTestDispatch={(ruleId) => {
                setNotificationRules((prev) =>
                  prev.map((r) =>
                    r.id === ruleId
                      ? {
                          ...r,
                          deliveredCount: r.deliveredCount + 1,
                          lastTriggered: new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
                        }
                      : r,
                  ),
                );
                appendAuditLog(`Notification test dispatch triggered for ${ruleId}`);
              }}
            />
          )}

          {activeModule === 'security' && <SecurityCenterView logs={securityLogs} />}

          {activeModule === 'settings' && (
            <SettingsView
              thresholds={thresholds}
              onUpdateThresholds={(next) => {
                setThresholds(next);
                appendAuditLog('Updated automated coastal defense thresholds');
              }}
              onResetDefaults={() => {
                setThresholds(DEFAULT_THRESHOLDS);
                appendAuditLog('Reset coastal defense thresholds to defaults');
              }}
            />
          )}
        </main>
      </div>

      {/* Quick Command Jump Palette (Ctrl+K) */}
      {quickJumpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Command Navigation"
          className="fixed inset-0 z-50 bg-black/65 flex items-start justify-center pt-20 px-4"
        >
          <div className="w-full max-w-lg bg-[#0B111C] border border-slate-800 rounded-xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800">
              <Search className="w-4 h-4 text-cyan-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={quickJumpQuery}
                onChange={(e) => setQuickJumpQuery(e.target.value)}
                placeholder="Jump to module, 3D Power Supply, Radar, CCTV..."
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setQuickJumpOpen(false)}
                className="text-xs font-mono text-slate-400 hover:text-white px-2 py-0.5 border border-slate-800 rounded"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
              {filteredJumpTargets.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    item.run();
                    setQuickJumpQuery('');
                  }}
                  className="w-full px-4 py-2.5 text-left flex items-center justify-between text-xs hover:bg-slate-800/50 transition-colors"
                >
                  <span className="font-medium text-slate-100">{item.label}</span>
                  <span className="font-mono text-slate-400">{item.group}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Energy Copilot Drawer */}
      <AiEnergyCopilot
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        telemetry={energyTelemetry}
        authToken={operator.token}
      />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <StormXNexusShell />
    </I18nProvider>
  );
}
