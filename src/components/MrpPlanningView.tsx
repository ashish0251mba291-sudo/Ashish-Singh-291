import React, { useEffect, useState } from 'react';
import { Play, Plus } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { formatQty } from '../utils/formatters';
import { FioriButton, FioriModal, FioriObjectHeader, StatusLabel, statusTone } from './SapPrimitives';

export const MrpPlanningView: React.FC = () => {
  const {
    db,
    activeSubView,
    activeTCode,
    activeMode,
    selectedDocId,
    mrpResults,
    navigateToModule,
    navigateToTCode,
    savePir,
    runMrpAutoPr,
  } = useSap();

  const [selectedMatId, setSelectedMatId] = useState<string>(
    selectedDocId && db.materials.some((m) => m.id === selectedDocId)
      ? selectedDocId
      : db.materials[0]?.id ?? 'MAT-1001'
  );
  const [pirModal, setPirModal] = useState(false);
  const [pirForm, setPirForm] = useState({
    materialId: db.materials[0]?.id ?? 'MAT-1001',
    plantId: 'IN10',
    periodMonth: '2026-12',
    plannedQty: 60,
    version: '00 Active' as const,
  });

  useEffect(() => {
    if (selectedDocId && db.materials.some((m) => m.id === selectedDocId)) {
      setSelectedMatId(selectedDocId);
    }
    if (activeTCode === 'MD61' && activeMode === 'create') {
      setPirModal(true);
    }
  }, [selectedDocId, activeTCode, activeMode, db.materials]);

  const md04Row = mrpResults.find((r) => r.materialId === selectedMatId) ?? mrpResults[0];
  const md04Mat = db.materials.find((m) => m.id === md04Row?.materialId);

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode={activeTCode}
        title="Demand Planning & MRP Engine"
        subtitle="Manage Planned Independent Requirements (MD61/MD62), execute live MRP Net Requirements Calculation (MD01/MD02), and inspect Stock/Requirements List (MD04/MD07)"
        tabs={[
          { id: 'mrp-run', label: 'MRP Run & Overview', tcode: 'MD01', count: mrpResults.length },
          { id: 'md04', label: 'Stock / Req. List', tcode: 'MD04' },
          { id: 'pir', label: 'Demand PIRs', tcode: 'MD61', count: db.pirs.length },
        ]}
        activeTab={activeSubView}
        onTabChange={(id, code) => navigateToModule('mrp', id, code, 'list')}
        actions={
          <div className="flex items-center gap-2">
            <FioriButton variant="secondary" onClick={() => setPirModal(true)}>
              <Plus className="w-3.5 h-3.5" /> Add PIR Forecast (MD61)
            </FioriButton>
            <FioriButton variant="primary" onClick={() => runMrpAutoPr()}>
              <Play className="w-3.5 h-3.5" /> Execute Total MRP Run (MD01)
            </FioriButton>
          </div>
        }
      />

      <div className="p-6 max-w-[1600px] mx-auto space-y-4">
        {/* 1. MRP RUN OVERVIEW (MD01 / MD02 / MD07) */}
        {activeSubView === 'mrp-run' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">
                Net Requirements Calculation (MD01 / MD07) — Last Run: {db.lastMrpRunAt}
              </span>
              <span className="text-[12px] font-mono text-[#556B82]">
                Formula: Unrestricted + Open POs − Sales Orders − PIR Forecast − Safety Stock
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Material</th>
                    <th className="py-2.5 px-4">Plant</th>
                    <th className="py-2.5 px-4 text-right">On-Hand</th>
                    <th className="py-2.5 px-4 text-right">Open POs</th>
                    <th className="py-2.5 px-4 text-right">SO Demand</th>
                    <th className="py-2.5 px-4 text-right">PIR Forecast</th>
                    <th className="py-2.5 px-4 text-right">Safety Stock</th>
                    <th className="py-2.5 px-4 text-right">Shortage</th>
                    <th className="py-2.5 px-4">MRP Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {mrpResults.map((r) => {
                    const mat = db.materials.find((m) => m.id === r.materialId);
                    return (
                      <tr key={`${r.materialId}-${r.plantId}`} className="hover:bg-[#F5F8FB]">
                        <td className="py-2.5 px-4">
                          <span className="font-mono font-semibold text-[#0070F2]">{r.materialId}</span>{' '}
                          <span className="text-[#354A5F]">{mat?.description}</span>
                        </td>
                        <td className="py-2.5 px-4 font-mono">{r.plantId}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.onHandUnrestricted}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#0070F2]">{r.openPoQty}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.salesOrderDemand}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.pirDemand}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.safetyStock}</td>
                        <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-[#BB0000]">
                          {r.shortageQty > 0 ? formatQty(r.shortageQty, mat?.uom) : '0'}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusLabel tone={statusTone(r.status)}>{r.status}</StatusLabel>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {r.shortageQty > 0 && (
                              <FioriButton size="sm" variant="primary" onClick={() => runMrpAutoPr(r.materialId)}>
                                Auto-PR (ME51N)
                              </FioriButton>
                            )}
                            <FioriButton
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedMatId(r.materialId);
                                navigateToTCode('MD04', r.materialId);
                              }}
                            >
                              MD04
                            </FioriButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. STOCK / REQUIREMENTS LIST (MD04) */}
        {activeSubView === 'md04' && md04Row && (
          <div className="bg-white border border-[#D9DFE6] rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EEF1F4]">
              <div className="flex items-center gap-3">
                <label className="text-[12.5px] font-medium text-[#556B82]">Material:</label>
                <select
                  value={selectedMatId}
                  onChange={(e) => setSelectedMatId(e.target.value)}
                  className="px-3 py-1.5 border border-[#C6CFD8] rounded text-[13px] font-mono"
                >
                  {db.materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id} — {m.description}
                    </option>
                  ))}
                </select>
              </div>
              {md04Row.shortageQty > 0 && (
                <FioriButton variant="primary" onClick={() => runMrpAutoPr(md04Row.materialId)}>
                  Convert Shortage ({md04Row.shortageQty} {md04Mat?.uom}) to PR (ME51N)
                </FioriButton>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono">
              <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD]">
                <div className="text-[11px] text-[#556B82]">Plant Stock</div>
                <div className="text-[18px] font-semibold mt-1">{md04Row.onHandUnrestricted} {md04Mat?.uom}</div>
              </div>
              <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD]">
                <div className="text-[11px] text-[#556B82]">Open Purchase Orders</div>
                <div className="text-[18px] font-semibold text-[#0070F2] mt-1">+{md04Row.openPoQty} {md04Mat?.uom}</div>
              </div>
              <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD]">
                <div className="text-[11px] text-[#556B82]">Sales Order Demand</div>
                <div className="text-[18px] font-semibold mt-1">-{md04Row.salesOrderDemand} {md04Mat?.uom}</div>
              </div>
              <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD]">
                <div className="text-[11px] text-[#556B82]">PIR Forecast + Safety</div>
                <div className="text-[18px] font-semibold mt-1">-{md04Row.pirDemand + md04Row.safetyStock} {md04Mat?.uom}</div>
              </div>
              <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD]">
                <div className="text-[11px] text-[#556B82]">Net Shortage</div>
                <div className={`text-[18px] font-semibold mt-1 ${md04Row.shortageQty > 0 ? 'text-[#BB0000]' : 'text-[#107E3E]'}`}>
                  {md04Row.shortageQty} {md04Mat?.uom}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. DEMAND FORECAST PIRS (MD61 / MD62) */}
        {activeSubView === 'pir' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Planned Independent Requirements (MD61 / MD62)</span>
              <FioriButton size="sm" variant="primary" onClick={() => setPirModal(true)}>
                <Plus className="w-3.5 h-3.5" /> Create PIR
              </FioriButton>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                  <th className="py-2.5 px-4">PIR ID</th>
                  <th className="py-2.5 px-4">Material</th>
                  <th className="py-2.5 px-4">Plant</th>
                  <th className="py-2.5 px-4">Period</th>
                  <th className="py-2.5 px-4 text-right">Planned Demand Qty</th>
                  <th className="py-2.5 px-4">Version</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                {db.pirs.map((p) => {
                  const mat = db.materials.find((m) => m.id === p.materialId);
                  return (
                    <tr key={p.id} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{p.id}</td>
                      <td className="py-2.5 px-4">
                        <span className="font-mono">{p.materialId}</span> · {mat?.description}
                      </td>
                      <td className="py-2.5 px-4 font-mono">{p.plantId}</td>
                      <td className="py-2.5 px-4 font-mono">{p.periodMonth}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatQty(p.plannedQty, p.uom)}</td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone="positive">{p.version}</StatusLabel>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create PIR Modal (MD61) */}
      <FioriModal open={pirModal} onClose={() => setPirModal(false)} tcode="MD61" title="Create Planned Independent Requirement">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = db.materials.find((m) => m.id === pirForm.materialId);
            savePir({
              materialId: pirForm.materialId,
              plantId: pirForm.plantId,
              periodMonth: pirForm.periodMonth,
              plannedQty: pirForm.plannedQty,
              uom: mat?.uom ?? 'EA',
              version: pirForm.version,
            });
            setPirModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material</span>
            <select
              value={pirForm.materialId}
              onChange={(e) => setPirForm({ ...pirForm, materialId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.materials.map((m) => <option key={m.id} value={m.id}>{m.id} — {m.description}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Plant</span>
              <select
                value={pirForm.plantId}
                onChange={(e) => setPirForm({ ...pirForm, plantId: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                {db.plants.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Month</span>
              <input
                type="month"
                value={pirForm.periodMonth}
                onChange={(e) => setPirForm({ ...pirForm, periodMonth: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Forecast Qty</span>
              <input
                type="number"
                min="1"
                value={pirForm.plannedQty}
                onChange={(e) => setPirForm({ ...pirForm, plannedQty: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setPirModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Save PIR Forecast (MD61)</FioriButton>
          </div>
        </form>
      </FioriModal>
    </div>
  );
};
