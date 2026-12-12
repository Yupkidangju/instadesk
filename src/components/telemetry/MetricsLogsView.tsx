import { useText } from '../../i18n';
import { useMachineMetrics, capacity, rate, valid } from './useMachineMetrics';
// src/components/telemetry/MetricsLogsView.tsx
import React, { useState, useEffect, useRef } from 'react';
import { instaboxClient } from '../../services/instaboxClient';
import { MachineLogsResponse } from '../../types/instabox';
import { RefreshCw, FileText, Activity } from 'lucide-react';

interface MetricsLogsViewProps {
  machineId: string;
  tile?: React.RefObject<HTMLElement>;
  enabled?: boolean;
  profileId: string;
}

export const MetricsLogsView: React.FC<MetricsLogsViewProps> = ({ machineId, profileId, tile, enabled }) => {
  const t = useText();
  const [logs, setLogs] = useState<MachineLogsResponse | null>(null);
  const metrics = useMachineMetrics(profileId, machineId, enabled, tile);
  const [activeSubTab, setActiveSubTab] = useState<'console' | 'metrics'>('console');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const inFlightRef = useRef(false);

  const loadData = async (fromInterval = false) => {
    if (fromInterval && inFlightRef.current) return;
    const requestId = ++requestIdRef.current;
    inFlightRef.current = true;
    setIsLoading(true);
    try {
      const result = await instaboxClient.getLogs(profileId, machineId, 150);
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setLogs(result);
      setErrorMessage(null);
    } catch (err) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setErrorMessage(err instanceof Error ? err.message : t("Logs unavailable"));
      }
    } finally {
      if (requestId === requestIdRef.current) {
        inFlightRef.current = false;
        if (mountedRef.current) setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    setLogs(null);
    setErrorMessage(null);
    void loadData(false);
    const timer = setInterval(() => void loadData(true), 15000);
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      inFlightRef.current = false;
      clearInterval(timer);
    };
  }, [machineId, profileId]);

  return (
    <div className="flex flex-col h-full bg-[#09090b] font-mono text-xs overflow-hidden select-text">
      {/* 서브 탭 바 */}
      <div className="min-h-9 bg-zinc-950 border-b border-zinc-800 px-2 flex items-center justify-between select-none flex-shrink-0">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setActiveSubTab('console')}
            className={`flex items-center space-x-1 px-2 py-0.5 border text-[10px] font-bold transition-colors ${
              activeSubTab === 'console'
                ? 'border-swiss-red bg-swiss-red/20 text-white'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileText className="w-3 h-3 mr-1" />
            {t("SERIAL CONSOLE LOGS")}
          </button>
          <button
            onClick={() => setActiveSubTab('metrics')}
            className={`flex items-center space-x-1 px-2 py-0.5 border text-[10px] font-bold transition-colors ${
              activeSubTab === 'metrics'
                ? 'border-swiss-red bg-swiss-red/20 text-white'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Activity className="w-3 h-3 mr-1" />
            {t("30S METRICS SAMPLES")}
          </button>
        </div>

        <button
          onClick={() => { void loadData(false); metrics.refresh(); }}
          title={t("Refresh Logs & Metrics")}
          className="p-1 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
        >
          <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {(errorMessage || metrics.error) && (
        <div role="alert" className="bg-red-950/60 border-b border-red-800 text-red-300 text-xs font-mono px-3 py-1">
          {errorMessage} {metrics.error && t('Metrics') + ': ' + metrics.error}
        </div>
      )}

      {/* 컨텐츠 영역 */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeSubTab === 'console' ? (
          <div>
            <div className="text-[10px] text-zinc-500 mb-2 font-bold uppercase tracking-wider">
              {t("KERNEL BOOT & SYSTEMD JOURNAL STREAM (TAIL 150 LINES)")}
            </div>
            <pre className="text-zinc-300 text-xs leading-relaxed whitespace-pre-wrap font-mono bg-zinc-950 p-2.5 border border-zinc-800">
              {logs?.console || t("No console log output available.")}
            </pre>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
              {t("CPU & MEMORY SAMPLES")}
            </div>

            {metrics.samples.length > 0 ? (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-2 text-[10px] font-bold text-zinc-400 border-b border-zinc-800 pb-1">
                  <span>{t("TIMESTAMP")}</span>
                  <span>{t("CPU USAGE %")}</span>
                  <span>{t("MEMORY USED")}</span>
                  <span>{t("NETWORK I/O")}</span>
                </div>
                {metrics.samples.map((s, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-4 gap-2 text-[11px] font-mono py-1 border-b border-zinc-900 text-zinc-300"
                  >
                    <span className="text-zinc-500">{new Date(s.timestamp).toLocaleTimeString()}</span>
                    <span className="flex items-center space-x-1">
                      <span className="font-bold text-emerald-400">{valid(s.cpuUsedPct) ? s.cpuUsedPct + '%' : '—'}</span>
                      <div className="flex-1 bg-zinc-900 h-1.5 ml-2 border border-zinc-800 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full"
                          style={{ width: `${valid(s.cpuUsedPct) ? Math.min(100, s.cpuUsedPct) : 0}%` }}
                        />
                      </div>
                    </span>
                    <span>
                      {capacity(s)}
                    </span>
                    <span className="text-zinc-400">
                      ↓{rate(s.netRxBytesSec)} ↑{rate(s.netTxBytesSec)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-zinc-600 py-6 text-center">
                {t("No metric samples recorded in the last window. Machine must be running.")}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
