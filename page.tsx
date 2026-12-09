"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cog,
  Eye,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Thermometer,
  Waves,
  Wrench,
} from "lucide-react";
import PumpCanvas3D from "@/components/PumpCanvas3D";
import {
  CameraPreset,
  PUMP_DATA,
  PumpType,
} from "@/data/pumpData";

interface LiveTelemetry {
  pSuc: number;
  pDis: number;
  flow: number;
  temp: number;
  vib: number;
}

export default function IndustrialPumpSimulatorPage() {
  const [selectedPump, setSelectedPump] = useState<PumpType>("centrifugal");
  const [selectedModeId, setSelectedModeId] = useState<string>("normal");
  const [speed, setSpeed] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isFixing, setIsFixing] = useState<boolean>(false);
  const [fixBanner, setFixBanner] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("overview");
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);

  const pumpDef = PUMP_DATA[selectedPump];
  const currentMode = useMemo(
    () =>
      pumpDef.modes.find((m) => m.id === selectedModeId) || pumpDef.modes[0],
    [pumpDef, selectedModeId]
  );

  const [liveTelemetry, setLiveTelemetry] = useState<LiveTelemetry>({
    pSuc: currentMode.telemetry.pSuc,
    pDis: currentMode.telemetry.pDis,
    flow: currentMode.telemetry.flow,
    temp: currentMode.telemetry.temp,
    vib: currentMode.telemetry.vib,
  });

  useEffect(() => {
    const updateReadings = () => {
      const spec = currentMode.telemetry;
      const jitter = (amp: number) =>
        isPlaying ? (Math.random() - 0.5) * 2 * amp : 0;

      setLiveTelemetry({
        pSuc: Number((spec.pSuc + jitter(spec.pSucJitter)).toFixed(2)),
        pDis: Number(Math.max(0, spec.pDis + jitter(spec.pDisJitter)).toFixed(2)),
        flow: Number(Math.max(0, spec.flow + jitter(spec.flowJitter)).toFixed(1)),
        temp: Number((spec.temp + jitter(spec.tempJitter)).toFixed(1)),
        vib: Number(Math.max(0.2, spec.vib + jitter(spec.vibJitter)).toFixed(2)),
      });
    };

    updateReadings();
    const timer = setInterval(updateReadings, 350);
    return () => clearInterval(timer);
  }, [currentMode, isPlaying]);

  const handleSelectPump = (type: PumpType) => {
    setSelectedPump(type);
    setSelectedModeId("normal");
    setIsFixing(false);
    setFixBanner(null);
  };

  const handleSelectMode = (modeId: string) => {
    setSelectedModeId(modeId);
    setIsFixing(false);
    setFixBanner(null);
  };

  const handleApplyFix = () => {
    if (currentMode.severity === "normal" || isFixing) return;
    const summary = currentMode.fixResultText;
    setIsFixing(true);
    setFixBanner("Đang thực hiện quy trình khắc phục sự cố tại hiện trường...");

    setTimeout(() => {
      setSelectedModeId("normal");
      setIsFixing(false);
      setFixBanner(summary);
    }, 1600);
  };

  const triggerCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((prev) => prev + 1);
  };

  const isAlarmActive = currentMode.severity !== "normal" && !isFixing;

  return (
    <div className="flex flex-col min-h-screen lg:h-screen bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
            <Cog className="h-5 w-5 animate-spin [animation-duration:10s]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-white">
                Hệ Thống Mô Phỏng 3D & Chẩn Đoán Sự Cố Bơm Công Nghiệp
              </h1>
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                  isAlarmActive
                    ? "border-red-500/50 bg-red-500/15 text-red-300 animate-pulse"
                    : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isAlarmActive ? "bg-red-400" : "bg-emerald-400"
                  }`}
                />
                {isFixing
                  ? "ĐANG KHẮC PHỤC..."
                  : currentMode.alarmTag}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Interactive 3D Cutaway OTS • Giám sát DCS & Xử lý sự cố hiện trường
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsPlaying((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
              isPlaying
                ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                : "border-amber-500/50 bg-amber-500/20 text-amber-200"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Tạm dừng
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Tiếp tục
              </>
            )}
          </button>

          <div className="flex items-center rounded-md border border-slate-800 bg-slate-950 p-0.5">
            {[0.5, 1, 2].map((val) => (
              <button
                key={val}
                onClick={() => setSpeed(val)}
                className={`rounded px-2 py-1 text-xs font-semibold transition ${
                  speed === val
                    ? "bg-cyan-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {val}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 p-0.5">
            <span className="px-1.5 text-slate-500">
              <Eye className="h-3.5 w-3.5" />
            </span>
            {(
              [
                { id: "overview", label: "Toàn cảnh" },
                { id: "cutaway", label: "Mặt cắt buồng bơm" },
                { id: "seal_valve", label: "Cụm phớt & Van" },
              ] as { id: CameraPreset; label: string }[]
            ).map((cam) => (
              <button
                key={cam.id}
                onClick={() => triggerCamera(cam.id)}
                className={`rounded px-2 py-1 text-xs font-medium transition ${
                  cameraPreset === cam.id
                    ? "bg-slate-800 text-cyan-300 border border-cyan-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/60 p-3.5 overflow-y-auto space-y-4">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Sliders className="h-3.5 w-3.5 text-cyan-400" />
              <span>1. Chọn thiết bị bơm</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {(Object.keys(PUMP_DATA) as PumpType[]).map((typeKey) => {
                const item = PUMP_DATA[typeKey];
                const active = selectedPump === typeKey;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectPump(typeKey)}
                    className={`w-full text-left rounded-lg border p-2.5 transition ${
                      active
                        ? "border-cyan-500/70 bg-cyan-950/40 shadow-[0_0_15px_rgba(6,182,212,0.12)]"
                        : "border-slate-800 bg-slate-900/80 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">
                        {item.name}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-400">
                        {item.tag}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {item.englishName}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-500 line-clamp-1">
                      {item.designSpec}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
              <span>2. Mô phỏng chế độ & Sự cố</span>
            </div>
            <div className="space-y-2">
              {pumpDef.modes.map((mode) => {
                const isSelected = currentMode.id === mode.id;
                const badgeColor =
                  mode.severity === "normal"
                    ? "text-emerald-400 border-emerald-500/40 bg-emerald-500/10"
                    : mode.severity === "warning"
                    ? "text-amber-400 border-amber-500/40 bg-amber-500/10"
                    : "text-red-400 border-red-500/40 bg-red-500/10";

                return (
                  <button
                    key={mode.id}
                    onClick={() => handleSelectMode(mode.id)}
                    className={`w-full text-left rounded-lg border p-2.5 transition ${
                      isSelected
                        ? mode.severity === "normal"
                          ? "border-emerald-500/70 bg-emerald-950/30"
                          : mode.severity === "warning"
                          ? "border-amber-500/70 bg-amber-950/30"
                          : "border-red-500/70 bg-red-950/35"
                        : "border-slate-800 bg-slate-900/70 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-100">
                        {mode.name}
                      </span>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${badgeColor}`}
                      >
                        {mode.severity === "normal"
                          ? "OK"
                          : mode.severity === "warning"
                          ? "Cảnh báo"
                          : "Nguy cấp"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            <button
              onClick={handleApplyFix}
              disabled={currentMode.severity === "normal" || isFixing}
              className={`w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold transition ${
                currentMode.severity === "normal"
                  ? "cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500"
                  : "bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
              }`}
            >
              {isFixing ? (
                <>
                  <RotateCcw className="h-4 w-4 animate-spin" />
                  <span>Đang xử lý khắc phục...</span>
                </>
              ) : (
                <>
                  <Wrench className="h-4 w-4" />
                  <span>
                    {currentMode.severity === "normal"
                      ? "Đang vận hành bình thường"
                      : `Khắc phục sự cố: ${currentMode.fixActionLabel}`}
                  </span>
                </>
              )}
            </button>

            {fixBanner && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-2.5 text-[11px] text-emerald-200 leading-relaxed">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-400 mb-0.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Kết quả thao tác SOP</span>
                </div>
                {fixBanner}
              </div>
            )}
          </div>
        </aside>

        <main className="lg:col-span-5 relative min-h-[380px] lg:min-h-0 border-b lg:border-b-0 lg:border-r border-slate-800">
          <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/85 px-3 py-1.5 backdrop-blur-sm">
              <div className="text-xs font-bold text-white">
                {pumpDef.tag} — {pumpDef.name} ({pumpDef.englishName})
              </div>
              <div className="text-[11px] text-cyan-400">
                {pumpDef.principle}
              </div>
            </div>
          </div>

          <PumpCanvas3D
            pumpType={selectedPump}
            modeId={currentMode.id}
            speed={speed}
            isPlaying={isPlaying}
            isFixing={isFixing}
            cameraPreset={cameraPreset}
            cameraTrigger={cameraTrigger}
          />
        </main>

        <aside className="lg:col-span-4 bg-slate-900/40 p-3.5 overflow-y-auto space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Thông số giám sát DCS (Live Telemetry)
              </span>
              <span className="font-mono text-[10px] text-cyan-400">
                {pumpDef.fluidMedium}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Áp suất hút (P_suc)</span>
                  <Gauge className="h-3.5 w-3.5 text-sky-400" />
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-bold ${
                    liveTelemetry.pSuc < 0.25 && isAlarmActive
                      ? "text-red-400"
                      : "text-white"
                  }`}
                >
                  {liveTelemetry.pSuc}{" "}
                  <span className="text-xs font-normal text-slate-400">bar</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Áp suất đẩy (P_dis)</span>
                  <Gauge className="h-3.5 w-3.5 text-cyan-400" />
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-bold ${
                    isAlarmActive ? "text-amber-300" : "text-emerald-400"
                  }`}
                >
                  {liveTelemetry.pDis}{" "}
                  <span className="text-xs font-normal text-slate-400">bar</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Lưu lượng (Flow)</span>
                  <Waves className="h-3.5 w-3.5 text-blue-400" />
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-white">
                  {liveTelemetry.flow}{" "}
                  <span className="text-xs font-normal text-slate-400">m³/h</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Nhiệt độ phớt/ổ bi</span>
                  <Thermometer className="h-3.5 w-3.5 text-orange-400" />
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-bold ${
                    liveTelemetry.temp > 80 ? "text-red-400" : "text-white"
                  }`}
                >
                  {liveTelemetry.temp}{" "}
                  <span className="text-xs font-normal text-slate-400">°C</span>
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 lg:col-span-2 rounded-lg border border-slate-800 bg-slate-900/90 p-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Độ rung gối đỡ (Vibration)</span>
                  <Activity className="h-3.5 w-3.5 text-rose-400" />
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <div
                    className={`font-mono text-lg font-bold ${
                      liveTelemetry.vib > 4.5 ? "text-red-400" : "text-emerald-400"
                    }`}
                  >
                    {liveTelemetry.vib}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      mm/s
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500">
                    Ngưỡng cảnh báo: &gt; 4.5 mm/s
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                {currentMode.severity === "normal" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                )}
                <h2 className="text-xs font-bold uppercase tracking-wide text-white">
                  Hồ sơ chẩn đoán & Khắc phục
                </h2>
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {currentMode.shortLabel}
              </span>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-cyan-400 mb-1.5">
                <Eye className="h-3.5 w-3.5" />
                <span>Hiện tượng nhận biết (DCS & Hiện trường)</span>
              </h3>
              <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
                {currentMode.symptoms.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 mb-1.5">
                <Flame className="h-3.5 w-3.5" />
                <span>Nguyên nhân gốc rễ (Root Causes)</span>
              </h3>
              <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
                {currentMode.rootCauses.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1.5">
                <Wrench className="h-3.5 w-3.5" />
                <span>Thao tác khắc phục chuẩn SOP</span>
              </h3>
              <ol className="space-y-1 text-xs text-slate-200 list-decimal pl-4 leading-relaxed">
                {currentMode.remediationSteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
