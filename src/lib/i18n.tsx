import React, { createContext, useContext, useState } from 'react';

export type SupportedLanguage = 'en' | 'zh' | 'id';

export const LANGUAGE_OPTIONS: Array<{ id: SupportedLanguage; label: string; nativeLabel: string }> = [
  { id: 'en', label: 'English', nativeLabel: 'English' },
  { id: 'zh', label: 'China', nativeLabel: '中文' },
  { id: 'id', label: 'Indonesia', nativeLabel: 'Indonesia' },
];

export interface TranslationDictionary {
  brandName: string;
  brandTagline: string;
  languageLabel: string;
  loginTitle: string;
  loginInitialTitle: string;
  loginSubtitle: string;
  loginInitialSubtitle: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  operatorIdLabel: string;
  operatorIdPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  signInButton: string;
  initializeSignInButton: string;
  signingIn: string;
  signOut: string;
  operatorBadge: string;
  navDashboard: string;
  navMonitoring: string;
  navWater: string;
  navWaves: string;
  navWeather: string;
  navStructure: string;
  navEnergyCenter: string;
  navOverview: string;
  navWaveEnergy: string;
  navSolarEnergy: string;
  navBatteryStorage: string;
  navPowerGrid: string;
  navEnergyAnalytics: string;
  navEnergyForecast: string;
  navEquipmentHealth: string;
  navPower3d: string;
  navCommandCenter: string;
  navBarrierControl: string;
  navAiPrediction: string;
  navDigitalTwin: string;
  navCctvCenter: string;
  navGisMap: string;
  navOperations: string;
  navIncidents: string;
  navTasks: string;
  navReports: string;
  navNotifications: string;
  navSecurityCenter: string;
  navSettings: string;
  raiseBarrier: string;
  lowerBarrier: string;
  pauseTelemetry: string;
  resumeTelemetry: string;
  aiCopilot: string;
  audioArmed: string;
  audioMuted: string;
  testAlarm: string;
  quickJump: string;
  dangerAlertActive: string;
  inspectPower3d: string;
  inspectWallSensor: string;
  humanSensorTitle: string;
  humanSensorSubtitle: string;
  wallThresholdLabel: string;
  simulateNearWall: string;
  clearBreaches: string;
  broadcastPa: string;
  paSentToast: string;
  closestHuman: string;
  wallBreachCount: string;
  statusSafe: string;
  statusCaution: string;
  statusBreach: string;
  power3dTitle: string;
  power3dSubtitle: string;
  locateFault: string;
  isolateFix: string;
  resetCamera: string;
  faultNormal: string;
  faultConverter: string;
  faultWec: string;
  faultBusbar: string;
  faultBess: string;
  diagnosticDetail: string;
  rootCauseLabel: string;
  recommendedActionLabel: string;
}

const DICTIONARIES: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    brandName: 'Project Storm X Nexus',
    brandTagline: 'Smart Coastal Defense & Renewable Energy Command Center',
    languageLabel: 'Language',
    loginTitle: 'Command Operator Authentication',
    loginInitialTitle: 'Initialize Command Operator Access',
    loginSubtitle: 'Enter your assigned Username, Password, and Operator ID to unlock coastal defense controls.',
    loginInitialSubtitle: 'First-run setup: register your Username, Operator ID, and Password to activate encrypted access.',
    usernameLabel: 'Username',
    usernamePlaceholder: 'e.g. commander.pranata',
    operatorIdLabel: 'Operator ID',
    operatorIdPlaceholder: 'e.g. NX-OP-402',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter operator passcode',
    signInButton: 'Authenticate & Enter Nexus',
    initializeSignInButton: 'Activate Access & Enter Nexus',
    signingIn: 'Verifying Credentials...',
    signOut: 'Sign Out',
    operatorBadge: 'Operator',
    navDashboard: 'Dashboard',
    navMonitoring: 'Monitoring',
    navWater: 'Water',
    navWaves: 'Waves',
    navWeather: 'Weather',
    navStructure: 'Structure',
    navEnergyCenter: 'Energy Center',
    navOverview: 'Overview',
    navWaveEnergy: 'Wave Energy',
    navSolarEnergy: 'Solar Energy',
    navBatteryStorage: 'Battery Storage',
    navPowerGrid: 'Power Grid',
    navEnergyAnalytics: 'Energy Analytics',
    navEnergyForecast: 'Energy Forecast',
    navEquipmentHealth: 'Equipment Health',
    navPower3d: 'Power Supply 3D',
    navCommandCenter: 'Command Center',
    navBarrierControl: 'Barrier Control',
    navAiPrediction: 'AI Prediction',
    navDigitalTwin: 'Digital Twin',
    navCctvCenter: 'CCTV Center',
    navGisMap: 'GIS Map',
    navOperations: 'Operations',
    navIncidents: 'Incidents',
    navTasks: 'Tasks',
    navReports: 'Reports',
    navNotifications: 'Notifications',
    navSecurityCenter: 'Security Center',
    navSettings: 'Settings',
    raiseBarrier: 'Raise Barrier',
    lowerBarrier: 'Lower Barrier',
    pauseTelemetry: 'Pause Telemetry',
    resumeTelemetry: 'Resume Telemetry',
    aiCopilot: 'AI Energy Copilot',
    audioArmed: 'Alarm Audio Armed',
    audioMuted: 'Alarm Muted',
    testAlarm: 'Test Siren',
    quickJump: 'Quick Jump',
    dangerAlertActive: 'CRITICAL WARNING ACTIVE',
    inspectPower3d: 'Inspect 3D Power Supply',
    inspectWallSensor: 'Inspect Wall Radar',
    humanSensorTitle: 'Human Seawall Proximity Detector',
    humanSensorSubtitle: 'LiDAR, Millimeter-Wave Doppler & Thermal Detection Near Barrier Wall',
    wallThresholdLabel: 'Safe Wall Buffer',
    simulateNearWall: 'Simulate Human Near Wall',
    clearBreaches: 'Acknowledge Alerts',
    broadcastPa: 'Broadcast Wall PA',
    paSentToast: 'Acoustic PA perimeter warning dispatched to Seawall Speakers.',
    closestHuman: 'Closest Human to Wall',
    wallBreachCount: 'Zone Breaches',
    statusSafe: 'Safe Clearance',
    statusCaution: 'Caution Zone',
    statusBreach: 'Too Close to Wall',
    power3dTitle: '3D Power Supply Diagnostic Visualizer',
    power3dSubtitle: 'Inspect Live HV Busbars, Subsea WEC Feeders & Locate Power System Faults in 3D',
    locateFault: 'Locate Active Problem',
    isolateFix: 'Isolate & Reroute Fix',
    resetCamera: 'Reset View',
    faultNormal: 'Nominal Supply',
    faultConverter: 'Converter Overheat',
    faultWec: 'WEC Winding Fault',
    faultBusbar: 'Busbar Ground Fault',
    faultBess: 'BESS Cell Imbalance',
    diagnosticDetail: 'Selected Power Node Telemetry',
    rootCauseLabel: 'Diagnostic Assessment',
    recommendedActionLabel: 'Operator Action',
  },
  zh: {
    brandName: '风暴X枢纽系统 (Storm X Nexus)',
    brandTagline: '智能海岸防御与可再生能源指挥中心',
    languageLabel: '语言选择',
    loginTitle: '指挥官身份验证',
    loginInitialTitle: '初始化指挥官访问权限',
    loginSubtitle: '请输入您的用户名、密码和操作员ID以解锁海岸防御控制系统。',
    loginInitialSubtitle: '首次启动：注册您的用户名、操作员ID和密码以启用加密控制权限。',
    usernameLabel: '用户名',
    usernamePlaceholder: '例如 commander.pranata',
    operatorIdLabel: '操作员编号 (ID)',
    operatorIdPlaceholder: '例如 NX-OP-402',
    passwordLabel: '密码',
    passwordPlaceholder: '输入安全口令',
    signInButton: '验证并进入指挥中心',
    initializeSignInButton: '激活权限并进入系统',
    signingIn: '正在验证凭据...',
    signOut: '退出登录',
    operatorBadge: '值班员',
    navDashboard: '主控仪表盘',
    navMonitoring: '实时监测',
    navWater: '水位监测',
    navWaves: '波浪监测',
    navWeather: '气象监测',
    navStructure: '结构健康',
    navEnergyCenter: '能源智能中心',
    navOverview: '能源总览',
    navWaveEnergy: '波浪能发电',
    navSolarEnergy: '太阳能发电',
    navBatteryStorage: '电池储能 BMS',
    navPowerGrid: '电网调度',
    navEnergyAnalytics: '屏障能耗分析',
    navEnergyForecast: 'AI 能源预测',
    navEquipmentHealth: '设备健康度',
    navPower3d: '3D 供电故障诊断',
    navCommandCenter: '防线控制中心',
    navBarrierControl: '防浪墙控制',
    navAiPrediction: 'AI 威胁预测',
    navDigitalTwin: '3D 数字孪生',
    navCctvCenter: 'CCTV 监控中心',
    navGisMap: 'GIS 地理情报',
    navOperations: '运维与安全',
    navIncidents: '事件管理',
    navTasks: '任务调度',
    navReports: '报表导出',
    navNotifications: '警报通知',
    navSecurityCenter: '安全日志中心',
    navSettings: '系统设置',
    raiseBarrier: '升起防浪墙',
    lowerBarrier: '降下防浪墙',
    pauseTelemetry: '暂停遥测',
    resumeTelemetry: '恢复遥测',
    aiCopilot: 'AI 能源助手',
    audioArmed: '警报声音已启用',
    audioMuted: '警报已静音',
    testAlarm: '测试警报音',
    quickJump: '快速跳转',
    dangerAlertActive: '高危警报激活中',
    inspectPower3d: '查看 3D 供电诊断',
    inspectWallSensor: '查看防线人员雷达',
    humanSensorTitle: '防浪墙人员近距感应雷达',
    humanSensorSubtitle: '激光雷达与毫米波热成像实时监测靠近防浪墙的人员',
    wallThresholdLabel: '安全警戒距离',
    simulateNearWall: '模拟人员靠近墙体',
    clearBreaches: '确认并清除警报',
    broadcastPa: '启动墙体广播驱离',
    paSentToast: '已向防浪墙广播喇叭发送声光警告指令。',
    closestHuman: '最近人员距墙距离',
    wallBreachCount: '越界告警数',
    statusSafe: '安全距离',
    statusCaution: '警戒注意',
    statusBreach: '过近危险告警',
    power3dTitle: '3D 供电链路与故障定位系统',
    power3dSubtitle: '实时检测高压母线、波浪能馈线、整流器及防浪墙驱动故障位置',
    locateFault: '自动定位故障节点',
    isolateFix: '隔离并旁路恢复',
    resetCamera: '重置视角',
    faultNormal: '供电正常',
    faultConverter: '变流器过热故障',
    faultWec: '波浪发电机绕组故障',
    faultBusbar: '母线接地故障',
    faultBess: '电池簇不均衡告警',
    diagnosticDetail: '选中供电节点遥测',
    rootCauseLabel: '故障诊断评估',
    recommendedActionLabel: '建议处置动作',
  },
  id: {
    brandName: 'Project Storm X Nexus',
    brandTagline: 'Pusat Kendali Pertahanan Pesisir & Energi Terbarukan Cerdas',
    languageLabel: 'Bahasa',
    loginTitle: 'Otentikasi Operator Ruang Kendali',
    loginInitialTitle: 'Inisialisasi Akses Operator Nexus',
    loginSubtitle: 'Masukkan Username, Password, dan ID Operator Anda untuk membuka kendali pertahanan pesisir.',
    loginInitialSubtitle: 'Pengaturan awal: daftarkan Username, ID Operator, dan Password untuk mengaktifkan sesi terenkripsi.',
    usernameLabel: 'Username',
    usernamePlaceholder: 'contoh: commander.pranata',
    operatorIdLabel: 'ID Operator',
    operatorIdPlaceholder: 'contoh: NX-OP-402',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Masukkan kata sandi operator',
    signInButton: 'Masuk ke Command Center',
    initializeSignInButton: 'Aktifkan Akses & Masuk',
    signingIn: 'Memverifikasi Kredensial...',
    signOut: 'Keluar',
    operatorBadge: 'Operator',
    navDashboard: 'Dashboard Utama',
    navMonitoring: 'Monitoring',
    navWater: 'Ketinggian Air',
    navWaves: 'Gelombang Laut',
    navWeather: 'Cuaca Pesisir',
    navStructure: 'Struktur Tembok',
    navEnergyCenter: 'Pusat Energi',
    navOverview: 'Ringkasan Energi',
    navWaveEnergy: 'Energi Gelombang',
    navSolarEnergy: 'Energi Surya',
    navBatteryStorage: 'Baterai BMS',
    navPowerGrid: 'Jaringan Listrik',
    navEnergyAnalytics: 'Analitik Energi',
    navEnergyForecast: 'Prediksi Energi AI',
    navEquipmentHealth: 'Kesehatan Alat',
    navPower3d: 'Visualisasi Daya 3D',
    navCommandCenter: 'Pusat Komando',
    navBarrierControl: 'Kontrol Barrier',
    navAiPrediction: 'Prediksi Ancaman AI',
    navDigitalTwin: 'Digital Twin 3D',
    navCctvCenter: 'Pusat CCTV',
    navGisMap: 'Peta GIS',
    navOperations: 'Operasional',
    navIncidents: 'Insiden',
    navTasks: 'Tugas Operator',
    navReports: 'Laporan',
    navNotifications: 'Notifikasi',
    navSecurityCenter: 'Pusat Keamanan',
    navSettings: 'Pengaturan',
    raiseBarrier: 'Naikkan Barrier',
    lowerBarrier: 'Turunkan Barrier',
    pauseTelemetry: 'Jeda Telemetri',
    resumeTelemetry: 'Lanjut Telemetri',
    aiCopilot: 'AI Energy Copilot',
    audioArmed: 'Suara Alarm Aktif',
    audioMuted: 'Alarm Dibisukan',
    testAlarm: 'Tes Sirine',
    quickJump: 'Cari Cepat',
    dangerAlertActive: 'PERINGATAN BAHAYA AKTIF',
    inspectPower3d: 'Cek Masalah Daya 3D',
    inspectWallSensor: 'Cek Radar Tembok',
    humanSensorTitle: 'Sensor Deteksi Manusia Dekat Tembok',
    humanSensorSubtitle: 'Radar LiDAR, Doppler Gelombang Milimeter & Termal di Sepanjang Dinding Penahan',
    wallThresholdLabel: 'Batas Jarak Aman',
    simulateNearWall: 'Simulasi Manusia Dekat Tembok',
    clearBreaches: 'Konfirmasi Peringatan',
    broadcastPa: 'Bunyikan Peringatan PA',
    paSentToast: 'Peringatan suara PA telah dipancarkan ke speaker perimeter tembok laut.',
    closestHuman: 'Jarak Manusia Terdekat',
    wallBreachCount: 'Pelanggaran Batas',
    statusSafe: 'Jarak Aman',
    statusCaution: 'Zona Waspada',
    statusBreach: 'Terlalu Dekat Tembok',
    power3dTitle: 'Visualisasi Diagnostik Catu Daya 3D',
    power3dSubtitle: 'Periksa Busbar Tegangan Tinggi, Generator WEC & Lacak Sumber Masalah Daya secara 3D',
    locateFault: 'Lacak Lokasi Masalah',
    isolateFix: 'Isolasi & Pulihkan Jalur',
    resetCamera: 'Reset Kamera',
    faultNormal: 'Suplai Normal',
    faultConverter: 'Konverter Panas Berlebih',
    faultWec: 'Gangguan Gulungan WEC',
    faultBusbar: 'Gangguan Ground Busbar',
    faultBess: 'Sel Baterai Tidak Seimbang',
    diagnosticDetail: 'Telemetri Node Daya Terpilih',
    rootCauseLabel: 'Analisis Sumber Masalah',
    recommendedActionLabel: 'Tindakan Operator',
  },
};

interface I18nContextValue {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
  t: TranslationDictionary;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  t: DICTIONARIES.en,
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<SupportedLanguage>('en');
  return (
    <I18nContext.Provider value={{ lang, setLang, t: DICTIONARIES[lang] }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export function getDictionaries(): Record<SupportedLanguage, TranslationDictionary> {
  return DICTIONARIES;
}
