import React, { useEffect, useState } from 'react';
import { CheckCircle, Plus, XCircle } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { InspectionLot } from '../types/sap';
import { formatQty } from '../utils/formatters';
import { FioriButton, FioriModal, FioriObjectHeader, StatusLabel, statusTone } from './SapPrimitives';

export const QualityManagementView: React.FC = () => {
  const {
    db,
    activeSubView,
    activeTCode,
    activeMode,
    navigateToModule,
    createInspectionLot,
    recordInspectionResults,
    postUsageDecision,
  } = useSap();

  const [lotModal, setLotModal] = useState(false);
  const [activeLot, setActiveLot] = useState<InspectionLot | null>(null);
  const [lotForm, setLotForm] = useState({
    materialId: 'MAT-1002',
    plantId: 'IN10',
    slocId: '0002',
    qty: 20,
    batch: 'B261202',
    origin: '10 Outbound Dispatch' as InspectionLot['origin'],
    referenceDocId: 'MANUAL-QM',
  });

  useEffect(() => {
    if (activeTCode === 'QA01' && activeMode === 'create') {
      setLotModal(true);
    }
  }, [activeTCode, activeMode]);

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode={activeTCode}
        title="Quality Management (QM) & Compliance Gates"
        subtitle="Manage Inspection Lots (QA01), record characteristic lab results (QE51N), and post Usage Decisions moving stock to Unrestricted or Blocked (QA32)"
        tabs={[
          { id: 'lots', label: 'Inspection Lots', tcode: 'QA32', count: db.inspectionLots.length },
          { id: 'results', label: 'Results & Compliance', tcode: 'QE51N' },
        ]}
        activeTab={activeSubView}
        onTabChange={(id, code) => navigateToModule('quality', id, code, 'process')}
        actions={
          <FioriButton variant="primary" onClick={() => setLotModal(true)}>
            <Plus className="w-3.5 h-3.5" /> Create Inspection Lot (QA01)
          </FioriButton>
        }
      />

      <div className="p-6 max-w-[1600px] mx-auto space-y-4">
        <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] text-[13.5px] font-semibold">
            Inspection Lots Worklist (QA32 / QE51N)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                  <th className="py-2.5 px-4">Lot ID</th>
                  <th className="py-2.5 px-4">Origin & Ref</th>
                  <th className="py-2.5 px-4">Material & Plant</th>
                  <th className="py-2.5 px-4 text-right">Lot Qty</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Usage Decision</th>
                  <th className="py-2.5 px-4 text-right">QA Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                {db.inspectionLots.map((lot) => {
                  const mat = db.materials.find((m) => m.id === lot.materialId);
                  return (
                    <tr key={lot.id} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{lot.id}</td>
                      <td className="py-2.5 px-4 text-[12.5px]">
                        <div>{lot.origin}</div>
                        <div className="font-mono text-[11.5px] text-[#556B82]">Ref: {lot.referenceDocId}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div>{mat?.description}</div>
                        <div className="font-mono text-[11.5px] text-[#556B82]">
                          {lot.materialId} · {lot.plantId}/{lot.slocId} (Batch {lot.batch})
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatQty(lot.qty, lot.uom)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone={statusTone(lot.status)}>{lot.status}</StatusLabel>
                      </td>
                      <td className="py-2.5 px-4">
                        {lot.usageDecision ? (
                          <StatusLabel tone={statusTone(lot.usageDecision)}>{lot.usageDecision}</StatusLabel>
                        ) : (
                          <span className="text-[12px] text-[#556B82]">Pending Decision</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {lot.status !== 'Usage Decision Made' && (
                            <>
                              <FioriButton
                                size="sm"
                                variant="secondary"
                                onClick={() => setActiveLot(lot)}
                              >
                                Results (QE51N)
                              </FioriButton>
                              <FioriButton
                                size="sm"
                                variant="primary"
                                onClick={() => postUsageDecision(lot.id, 'A1 Accept -> Unrestricted')}
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Accept
                              </FioriButton>
                              <FioriButton
                                size="sm"
                                variant="danger"
                                onClick={() => postUsageDecision(lot.id, 'R1 Reject -> Blocked')}
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </FioriButton>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Results Recording Modal (QE51N) */}
      <FioriModal
        open={Boolean(activeLot)}
        onClose={() => setActiveLot(null)}
        tcode="QE51N"
        title={`Record Inspection Results — Lot ${activeLot?.id ?? ''}`}
      >
        {activeLot && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              recordInspectionResults(activeLot.id, activeLot.characteristics);
              setActiveLot(null);
            }}
            className="space-y-3 text-[13px]"
          >
            {activeLot.characteristics.map((ch, idx) => (
              <div key={ch.name} className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD] space-y-2">
                <div className="flex justify-between font-medium">
                  <span>{ch.name}</span>
                  <span className="font-mono text-[12px] text-[#556B82]">Spec: {ch.specification}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={ch.measuredValue}
                    placeholder="Measured value..."
                    onChange={(e) => {
                      const next = activeLot.characteristics.map((c, i) =>
                        i === idx ? { ...c, measuredValue: e.target.value } : c
                      );
                      setActiveLot({ ...activeLot, characteristics: next });
                    }}
                    className="px-2.5 py-1 bg-white border border-[#C6CFD8] rounded font-mono text-[12.5px]"
                  />
                  <select
                    value={ch.result}
                    onChange={(e) => {
                      const next = activeLot.characteristics.map((c, i) =>
                        i === idx
                          ? { ...c, result: e.target.value as 'Pass' | 'Fail' | 'Pending' }
                          : c
                      );
                      setActiveLot({ ...activeLot, characteristics: next });
                    }}
                    className="px-2.5 py-1 bg-white border border-[#C6CFD8] rounded text-[12.5px]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Pass">Pass</option>
                    <option value="Fail">Fail</option>
                  </select>
                </div>
              </div>
            ))}
            <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
              <FioriButton variant="secondary" onClick={() => setActiveLot(null)}>Cancel</FioriButton>
              <FioriButton type="submit" variant="primary">Save Results (QE51N)</FioriButton>
            </div>
          </form>
        )}
      </FioriModal>

      {/* QA01 Create Inspection Lot Modal */}
      <FioriModal open={lotModal} onClose={() => setLotModal(false)} tcode="QA01" title="Create Inspection Lot">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = db.materials.find((m) => m.id === lotForm.materialId);
            createInspectionLot({
              materialId: lotForm.materialId,
              plantId: lotForm.plantId,
              slocId: lotForm.slocId,
              origin: lotForm.origin,
              referenceDocId: lotForm.referenceDocId,
              qty: lotForm.qty,
              uom: mat?.uom ?? 'EA',
              batch: lotForm.batch,
              characteristics: [
                { name: 'Physical Visual Inspection', specification: 'Defect-Free', measuredValue: '', result: 'Pending' },
                { name: 'Packaging & Label Compliance', specification: 'Barcoded & Sealed', measuredValue: '', result: 'Pending' },
              ],
            });
            setLotModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material</span>
            <select
              value={lotForm.materialId}
              onChange={(e) => setLotForm({ ...lotForm, materialId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.materials.map((m) => <option key={m.id} value={m.id}>{m.id} — {m.description}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Plant</span>
              <select
                value={lotForm.plantId}
                onChange={(e) => setLotForm({ ...lotForm, plantId: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                {db.plants.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">SLoc</span>
              <input
                value={lotForm.slocId}
                onChange={(e) => setLotForm({ ...lotForm, slocId: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Lot Qty</span>
              <input
                type="number"
                value={lotForm.qty}
                onChange={(e) => setLotForm({ ...lotForm, qty: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setLotModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Create Lot (QA01)</FioriButton>
          </div>
        </form>
      </FioriModal>
    </div>
  );
};
