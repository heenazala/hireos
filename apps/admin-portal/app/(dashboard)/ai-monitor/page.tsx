'use client';

import { useState, useEffect } from 'react';
import { useAIAnalytics } from '@hireos/utils';

/**
 * AI Monitor page — maps to stitch/ai_agent_status_page.
 * Shows per-operation metrics: calls, latency, success rate, token cost.
 * Auto-refreshes every 30s.
 * Connects to GET /api/v1/admin/analytics/ai
 */
export default function AIMonitorPage() {
  const [hours, setHours] = useState(24);
  const [tick, setTick] = useState(0);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  // Mock data — replace with: const { data } = useAIAnalytics(hours)
  const operations = [
    { operation: 'resume_parse',  calls: 12847, avg_latency_ms: 1240, success_rate: 99.2, total_input_tokens: 28400000, total_output_tokens: 5200000, estimated_cost_usd: 163.80 },
    { operation: 'jd_match',      calls: 8291,  avg_latency_ms: 890,  success_rate: 99.7, total_input_tokens: 18100000, total_output_tokens: 3100000, estimated_cost_usd: 100.80 },
    { operation: 'jd_generate',   calls: 1204,  avg_latency_ms: 2100, success_rate: 98.8, total_input_tokens: 4200000,  total_output_tokens: 2800000, estimated_cost_usd: 54.60 },
    { operation: 'test_evaluate', calls: 847,   avg_latency_ms: 3200, success_rate: 97.4, total_input_tokens: 3800000,  total_output_tokens: 1900000, estimated_cost_usd: 40.35 },
    { operation: 'email_generate',calls: 4102,  avg_latency_ms: 650,  success_rate: 99.9, total_input_tokens: 6100000,  total_output_tokens: 1800000, estimated_cost_usd: 45.30 },
  ];

  const totalCalls = operations.reduce((s, o) => s + o.calls, 0);
  const totalCost  = operations.reduce((s, o) => s + o.estimated_cost_usd, 0);
  const avgSuccess = operations.reduce((s, o) => s + o.success_rate, 0) / operations.length;

  // Simulated live log lines
  const [logs, setLogs] = useState([
    { ts: '12:16:33', level: 'INFO', op: 'resume_parse',  ms: 1182, tokens: 2840 },
    { ts: '12:16:30', level: 'WARN', op: 'jd_match',      ms: 4210, tokens: 1950 },
    { ts: '12:16:28', level: 'INFO', op: 'email_generate',ms: 612,  tokens: 890  },
    { ts: '12:16:25', level: 'INFO', op: 'jd_generate',   ms: 2140, tokens: 3200 },
    { ts: '12:16:22', level: 'INFO', op: 'resume_parse',  ms: 988,  tokens: 2210 },
    { ts: '12:16:18', level: 'ERR',  op: 'test_evaluate', ms: 8100, tokens: 0    },
  ]);

  return (
    <div className="p-8 max-w-7xl">

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">AI Model Monitor</h1>
            <span className="flex items-center gap-1.5 text-[10px] font-mono text-[#4ade80] px-2 py-0.5 bg-[#1a3a2a] rounded border border-[#4ade80]/20">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-xs font-mono text-outline">
            Model: claude-sonnet-4-20250514 · Auto-refreshes every 30s
          </p>
        </div>

        {/* Time range */}
        <div className="flex gap-1 bg-surface-container-low p-1 rounded-lg">
          {[6, 24, 72, 168].map(h => (
            <button key={h}
              onClick={() => setHours(h)}
              className={`px-3 py-1.5 text-xs font-mono rounded transition-colors ${
                hours === h
                  ? 'bg-surface-container text-on-surface'
                  : 'text-outline hover:text-on-surface-variant'
              }`}
            >
              {h < 24 ? `${h}h` : `${h/24}d`}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {[
          { label: 'Total Calls',    value: totalCalls.toLocaleString(), icon: 'auto_awesome', color: 'text-primary' },
          { label: 'Total Cost',     value: `$${totalCost.toFixed(2)}`,  icon: 'payments',     color: 'text-tertiary' },
          { label: 'Avg Success',    value: `${avgSuccess.toFixed(1)}%`, icon: 'check_circle', color: 'text-[#4ade80]' },
          { label: 'Active Ops',     value: `${operations.length}`,     icon: 'hub',          color: 'text-[#60a5fa]' },
        ].map(kpi => (
          <div key={kpi.label} className="bg-surface-container rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-mono uppercase tracking-widest text-outline">{kpi.label}</span>
              <span className={`material-symbols-outlined text-base ${kpi.color}`}>{kpi.icon}</span>
            </div>
            <div className={`text-2xl font-bold font-mono mb-1 ${kpi.color}`}>{kpi.value}</div>
            <div className="text-[10px] text-outline">Last {hours < 24 ? `${hours}h` : `${hours/24}d`}</div>
          </div>
        ))}
      </div>

      {/* Operations table */}
      <div className="bg-surface-container rounded-lg overflow-hidden mb-6">
        <div className="px-5 py-3 border-b border-outline-variant/10 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-tertiary text-base">auto_awesome</span>
            Operations Breakdown
          </h2>
          <span className="text-[10px] font-mono text-outline">Sorted by call volume</span>
        </div>

        {/* Table header */}
        <div className="px-5 py-2.5 grid grid-cols-[1fr_80px_90px_80px_120px_100px] gap-4 border-b border-outline-variant/10">
          {['Operation', 'Calls', 'Avg Latency', 'Success', 'Input Tokens', 'Est. Cost'].map(h => (
            <span key={h} className="text-[10px] font-mono uppercase tracking-widest text-outline">{h}</span>
          ))}
        </div>

        {operations.map((op, i) => (
          <div
            key={op.operation}
            className={`px-5 py-3.5 grid grid-cols-[1fr_80px_90px_80px_120px_100px] gap-4 items-center
              border-l-2 border-transparent hover:bg-surface-container-high hover:border-primary
              transition-all group ${i % 2 === 1 ? 'bg-surface-container-low/40' : ''}`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-primary text-sm">auto_awesome</span>
              </div>
              <span className="text-sm font-mono text-on-surface">{op.operation}</span>
            </div>
            <span className="text-sm font-mono text-on-surface">{op.calls.toLocaleString()}</span>
            <span className={`text-sm font-mono ${op.avg_latency_ms > 2000 ? 'text-yellow' : 'text-on-surface'}`}>
              {op.avg_latency_ms.toLocaleString()}ms
            </span>
            <span className={`text-sm font-mono font-semibold ${
              op.success_rate >= 99 ? 'text-[#4ade80]' : op.success_rate >= 97 ? 'text-tertiary' : 'text-error'
            }`}>
              {op.success_rate}%
            </span>
            <div>
              <div className="text-sm font-mono text-on-surface">
                {(op.total_input_tokens / 1_000_000).toFixed(1)}M
              </div>
              <div className="w-full h-1 bg-surface-container-highest rounded-full mt-1 overflow-hidden">
                <div
                  className="h-full bg-primary/40 rounded-full"
                  style={{ width: `${(op.total_input_tokens / operations[0].total_input_tokens) * 100}%` }}
                />
              </div>
            </div>
            <span className="text-sm font-mono text-tertiary font-semibold">
              ${op.estimated_cost_usd.toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      {/* Live log stream */}
      <div className="bg-surface-container rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-outline-variant/10 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-on-surface">Live Request Stream</h2>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-[10px] font-mono text-[#4ade80]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] animate-pulse" />
              Real-time
            </span>
          </div>
        </div>
        <div className="p-4 font-mono text-xs space-y-1.5 max-h-60 overflow-y-auto no-scrollbar">
          {logs.map((log, i) => (
            <div key={i} className="flex items-center gap-3 py-0.5">
              <span className="text-outline w-14 flex-shrink-0">[{log.ts}]</span>
              <span className={`w-8 font-semibold flex-shrink-0 ${
                log.level === 'ERR'  ? 'text-error' :
                log.level === 'WARN' ? 'text-tertiary' : 'text-[#4ade80]'
              }`}>{log.level}</span>
              <span className="text-primary w-32 flex-shrink-0">{log.operation}</span>
              <span className={`w-16 flex-shrink-0 ${log.ms > 3000 ? 'text-tertiary' : 'text-outline'}`}>
                {log.ms}ms
              </span>
              {log.tokens > 0 && (
                <span className="text-outline">{log.tokens.toLocaleString()} tokens</span>
              )}
              {log.tokens === 0 && (
                <span className="text-error">API_TIMEOUT_ERR</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
