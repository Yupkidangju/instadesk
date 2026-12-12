import { DialogLayer } from '../Panel';
import { useText } from '../../i18n';
// src/components/modals/BroadcastExecModal.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { instaboxClient } from '../../services/instaboxClient';
import { cryptoVault } from '../../services/cryptoVault';
import {
  Terminal,
  Play,
  CheckSquare,
  SquareDashed,
  X,
  Server,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { ExecResult } from '../../types/instabox';

interface NodeExecState {
  machineId: string;
  name: string;
  profileLabel: string;
  profileId: string;
  isRunning: boolean;
  output: string;
  result: ExecResult | null;
}

const targetKey = (profileId: string, machineId: string) => `${profileId}:${machineId}`;

export const BroadcastExecModal: React.FC = () => {
  const t = useText();
  const { isBroadcastModalOpen, closeBroadcastModal, machines } = useAppStore();

  const runningMachines = machines.filter((m) => m.state === 'running');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [cmd, setCmd] = useState('');
  const [nodeStates, setNodeStates] = useState<Record<string, NodeExecState>>({});
  const [isExecuting, setIsExecuting] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);

  const resetExecution = () => {
    runIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsExecuting(false);
    setNodeStates({});
    setCmd('');
    setSelectedIds(new Set());
  };

  useEffect(() => {
    const unsubscribe = cryptoVault.subscribe(() => {
      if (!cryptoVault.isUnlocked()) {
        resetExecution();
        useAppStore.getState().closeBroadcastModal();
      }
    });
    return () => { unsubscribe(); };
  }, []);

  useEffect(() => () => {
    runIdRef.current += 1;
    abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!isBroadcastModalOpen) resetExecution();
  }, [isBroadcastModalOpen]);

  useEffect(() => {
    if (Array.from(selectedIds).some(id => !machines.some(m => m.state === 'running' && targetKey(m.profileId, m.id) === id))) {
      setSelectedIds(new Set());
    }
  }, [machines, selectedIds]);

  const handleClose = () => {
    resetExecution();
    closeBroadcastModal();
  };

  if (!isBroadcastModalOpen) return null;

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => {
    setSelectedIds(new Set(runningMachines.map((m) => targetKey(m.profileId, m.id))));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleBroadcast = async () => {
    const targets = runningMachines.filter((machine) => selectedIds.has(targetKey(machine.profileId, machine.id)));
    if (!cmd.trim() || targets.length === 0 || targets.length !== selectedIds.size || isExecuting) return;

    setIsExecuting(true);
    const controller = new AbortController();
    abortRef.current = controller;
    const runId = ++runIdRef.current;
    const initialStates: Record<string, NodeExecState> = {};

    targets.forEach((machine) => {
      const key = targetKey(machine.profileId, machine.id);
      initialStates[key] = {
        machineId: machine.id,
        name: machine.name,
        profileLabel: machine.profileLabel,
        profileId: machine.profileId,
        isRunning: true,
        output: '',
        result: null,
      };
    });

    setNodeStates(initialStates);

    const promises = targets.map(async (machine) => {
      const key = targetKey(machine.profileId, machine.id);
      await instaboxClient.streamExec(
        machine.profileId,
        machine.id,
        { cmd: cmd.trim() },
        (stdout) => {
          setNodeStates((prev) => runIdRef.current === runId && !controller.signal.aborted
            ? { ...prev, [key]: { ...prev[key], output: (prev[key]?.output || '') + stdout } } : prev);
        },
        (stderr) => {
          setNodeStates((prev) => runIdRef.current === runId && !controller.signal.aborted
            ? { ...prev, [key]: { ...prev[key], output: (prev[key]?.output || '') + stderr } } : prev);
        },
        (result) => {
          setNodeStates((prev) => runIdRef.current === runId && !controller.signal.aborted
            ? { ...prev, [key]: { ...prev[key], isRunning: false, result } } : prev);
        },
        (err) => {
          setNodeStates((prev) => runIdRef.current === runId && !controller.signal.aborted
            ? { ...prev, [key]: { ...prev[key], isRunning: false, output: (prev[key]?.output || '') + `\n[Error: ${err.message}]` } }
            : prev);
        },
        controller.signal
      );
    });

    await Promise.allSettled(promises);
    if (runIdRef.current === runId) {
      abortRef.current = null;
      setIsExecuting(false);
    }
  };

  return (
    <DialogLayer form title={t('Server batch')} close={handleClose}>
      <div className="max-w-4xl w-full bg-zinc-950 border border-zinc-700 shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden">
        {/* 헤더 */}
        <div className="h-12 bg-zinc-900 border-b border-zinc-800 px-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-swiss-red" />
            <span className="font-extrabold text-sm text-zinc-100 tracking-tight">
              {t("Run on selected servers")}
            </span>
          </div>
          <button
            aria-label={t('Close')}
            onClick={handleClose}
            className="p-1 text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="px-4 py-2 text-[11px] text-zinc-400 border-b border-zinc-800">{t("Broadcast uses a separate SSE exec request for each running VM. It does not require an open PTY; each target reports its own result.")}</p>

        {/* 바디 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* 1. 대상 노드 선택 바 */}
          <div className="p-3 border border-zinc-800 bg-zinc-900/60 space-y-2">
            <div className="flex flex-wrap items-center justify-between">
              <span className="font-bold text-zinc-200">
                {t("Selected (")}{selectedIds.size} / {runningMachines.length} {t("running)")}
              </span>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-[10px] text-zinc-400 hover:text-white underline"
                >
                  {t("SELECT ALL")}
                </button>
                <button
                  type="button"
                  onClick={deselectAll}
                  className="text-[10px] text-zinc-400 hover:text-white underline"
                >
                  {t("DESELECT ALL")}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {runningMachines.length === 0 ? (
                <div className="col-span-full py-4 text-center text-zinc-500">
                  {t("No running machines available. Start or resume nodes first.")}
                </div>
              ) : (
                runningMachines.map((m) => {
                  const key = targetKey(m.profileId, m.id);
                  const isChecked = selectedIds.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={isChecked} disabled={isExecuting} onClick={() => toggleSelect(key)}
                      className={`p-2 border text-left flex items-center space-x-2 transition-colors ${
                        isChecked
                          ? 'border-swiss-red bg-swiss-red/10 text-zinc-100'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-500 hover:border-zinc-700'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-swiss-red flex-shrink-0" />
                      ) : (
                        <SquareDashed className="w-3.5 h-3.5 text-zinc-600 flex-shrink-0" />
                      )}
                      <span className="break-all text-xs font-bold">{m.name}<small className="block">{m.profileId.startsWith('demo-') ? t('Demo') : m.profileLabel} / {m.id}</small></span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* 2. 명령 입력 및 브로드캐스트 버튼 */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={cmd}
              onChange={(e) => setCmd(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && handleBroadcast()}
              placeholder={t("ENTER COMMAND TO BROADCAST...")}
              disabled={isExecuting}
              className="min-w-0 flex-1 bg-zinc-900 border border-zinc-800 p-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
            />
            <button
              onClick={handleBroadcast}
              disabled={isExecuting || selectedIds.size === 0 || !cmd.trim()}
              className="neo-btn-primary px-5 py-2 flex items-center space-x-1"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isExecuting ? t("BROADCASTING...") : t("Run selected")}</span>
            </button>
          </div>

          {/* 3. 노드별 병렬 스트림 결과 카드들 */}
          {Object.keys(nodeStates).length > 0 && (
            <div className="space-y-3">
              <span className="font-bold text-zinc-400 text-[11px] uppercase tracking-wider">
                {t("LIVE OUTPUT STREAMS (")}{Object.keys(nodeStates).length})
              </span>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.values(nodeStates).map((node) => (
                  <div
                    key={targetKey(node.profileId, node.machineId)}
                    className="border border-zinc-800 bg-zinc-950 p-3 space-y-2 flex flex-col h-56"
                  >
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-1.5 flex-shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <Server className="w-3.5 h-3.5 text-zinc-400" />
                        <div className="truncate" title={node.profileLabel + ' / ' + node.name + ' / ' + node.machineId}>
                          <span className="font-bold text-zinc-200">{node.name}</span>
                          <small className="block truncate">{node.profileLabel} / {node.machineId}</small>
                        </div>
                      </div>
                      <div>
                        {node.isRunning ? (
                          <span className="text-cyan-400 animate-pulse text-[10px] font-bold">
                            {t("RUNNING...")}
                          </span>
                        ) : node.result?.exitCode === 0 ? (
                          <span className="flex items-center text-emerald-400 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            {t("EXIT: 0")}
                          </span>
                        ) : (
                          <span className="flex items-center text-red-400 text-[10px] font-bold">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            {t("EXIT:")} {node.result?.exitCode ?? t("FAIL")}
                          </span>
                        )}
                      </div>
                    </div>

                    <pre className="flex-1 overflow-y-auto text-[11px] leading-relaxed text-zinc-300 font-mono whitespace-pre-wrap select-text bg-[#050507] p-2 border border-zinc-900">
                      {node.output || (node.isRunning ? t("Streaming output...") : t("No output"))}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 푸터 */}
        <div className="p-3 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between flex-shrink-0">
          <span className="text-zinc-500 text-[10px]">
            {t("Separate output per server")}
          </span>
          <button onClick={handleClose} className="neo-btn px-4 py-1">
            {t("CLOSE")}
          </button>
        </div>
      </div>
    </DialogLayer>
  );
};
