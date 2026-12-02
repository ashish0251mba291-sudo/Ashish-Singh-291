import React, { useEffect, useState } from 'react';
import { Check, Eye, Plus, Search } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { MaterialDocument } from '../types/sap';
import { formatInr, formatQty } from '../utils/formatters';
import { FioriButton, FioriModal, FioriObjectHeader, StatusLabel, statusTone } from './SapPrimitives';

export const InventoryWarehouseView: React.FC = () => {
  const {
    db,
    activeSubView,
    activeTCode,
    activePlantId,
    activeSlocId,
    navigateToModule,
    postInventoryMovement,
    createPhysInvDoc,
    enterPhysInvCount,
    postPhysInvDiff,
    createStorageBin,
    createTransferOrder,
    confirmTransferOrder,
  } = useSap();

  const [stockSearch, setStockSearch] = useState('');
  const [selectedMatDoc, setSelectedMatDoc] = useState<MaterialDocument | null>(null);

  // Goods movement form (MIGO / MB1B / MB1A)
  const [mvtForm, setMvtForm] = useState<{
    movementType: '201' | '261' | '301' | '311' | '551';
    materialId: string;
    plantId: string;
    slocId: string;
    destPlantId: string;
    destSlocId: string;
    qty: number;
    batch: string;
    referenceDocId: string;
    reasonCode: string;
  }>({
    movementType: '311',
    materialId: db.materials[0]?.id ?? 'MAT-1001',
    plantId: 'IN10',
    slocId: '0001',
    destPlantId: 'IN30',
    destSlocId: '0002',
    qty: 5,
    batch: 'B261101',
    referenceDocId: 'CC-PNQ-401',
    reasonCode: 'Production Replenishment',
  });

  useEffect(() => {
    if (activeTCode === 'MB1B') setMvtForm((f) => ({ ...f, movementType: '311' }));
    if (activeTCode === 'MB1A') setMvtForm((f) => ({ ...f, movementType: '201' }));
  }, [activeTCode]);

  // Physical Inventory state
  const [piPlant, setPiPlant] = useState('IN10');
  const [piSloc, setPiSloc] = useState('0001');
  const [countingDocId, setCountingDocId] = useState<string | null>(null);
  const [countValues, setCountValues] = useState<Record<string, number>>({});

  // WM Bin & Transfer Order modals
  const [binModal, setBinModal] = useState(false);
  const [binForm, setBinForm] = useState({
    id: 'D-01-02',
    warehouseNo: 'WH1',
    plantId: 'IN10',
    slocId: '0002',
    storageType: 'High-Bay Pallet',
    capacityKg: 25000,
    uom: 'EA' as const,
  });

  const [toModal, setToModal] = useState(false);
  const [toForm, setToForm] = useState({
    warehouseNo: 'WH1',
    plantId: 'IN10',
    materialId: 'MAT-1002',
    qty: 50,
    sourceBin: 'A-02-04',
    destBin: 'C-03-01',
    movementClass: 'Bin-to-Bin' as const,
  });

  const matchesScope = (plantId: string, slocId: string) =>
    (activePlantId === 'ALL' || plantId === activePlantId) &&
    (activeSlocId === 'ALL' || slocId === activeSlocId);

  const filteredStock = db.stockBalances.filter((s) => {
    if (!matchesScope(s.plantId, s.slocId)) return false;
    const mat = db.materials.find((m) => m.id === s.materialId);
    const q = stockSearch.trim().toLowerCase();
    return !q || s.materialId.toLowerCase().includes(q) || (mat?.description.toLowerCase().includes(q) ?? false);
  });

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode={activeTCode}
        title="Inventory & Warehouse Management (IM / WM / EWM)"
        subtitle="Real-time Stock Overview (MMBE/MB52/MB5T), Goods Movements (MIGO/MB1B/MB1A), Material Documents (MB51/MB03), Cycle Counting (MI01-MI07) & Bin Ops (LS01N/LT01/LX02)"
        tabs={[
          { id: 'stock', label: 'Stock Overview', tcode: 'MMBE', count: filteredStock.length },
          { id: 'movements', label: 'Goods Movements', tcode: 'MB1B' },
          { id: 'matdocs', label: 'Material Docs', tcode: 'MB51', count: db.materialDocuments.length },
          { id: 'physinv', label: 'Physical Inv.', tcode: 'MI01', count: db.physicalInventoryDocs.length },
          { id: 'wm', label: 'Warehouse & Bins', tcode: 'LX02', count: db.storageBins.length },
        ]}
        activeTab={activeSubView}
        onTabChange={(id, code) => navigateToModule('inventory', id, code, 'list')}
      />

      <div className="p-6 max-w-[1600px] mx-auto space-y-4">
        {/* 1. STOCK OVERVIEW */}
        {activeSubView === 'stock' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stockSearch}
                  onChange={(e) => setStockSearch(e.target.value)}
                  placeholder="Filter stock by Material ID or description..."
                  className="w-full pl-9 pr-3 py-1.5 text-[13px] bg-white border border-[#C6CFD8] rounded outline-none focus:border-[#0070F2]"
                />
              </div>
              <div className="text-[12px] text-[#556B82] font-mono">
                T-Codes: MMBE · MB52 · MB5T (In-Transit) · MB5B (Posting Date)
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Material</th>
                    <th className="py-2.5 px-4">Plant / SLoc</th>
                    <th className="py-2.5 px-4">Batch</th>
                    <th className="py-2.5 px-4 text-right">Unrestricted</th>
                    <th className="py-2.5 px-4 text-right">Quality Insp.</th>
                    <th className="py-2.5 px-4 text-right">Blocked</th>
                    <th className="py-2.5 px-4 text-right">In-Transit</th>
                    <th className="py-2.5 px-4 text-right">Valuation (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {filteredStock.map((s) => {
                    const mat = db.materials.find((m) => m.id === s.materialId);
                    const totalQty = s.unrestricted + s.qualityInspection + s.blocked + s.inTransit;
                    const val = totalQty * (mat?.standardPrice ?? 0);
                    return (
                      <tr key={s.id} className="hover:bg-[#F5F8FB]">
                        <td className="py-2.5 px-4">
                          <div className="font-mono font-semibold text-[#0070F2]">{s.materialId}</div>
                          <div className="text-[12px] text-[#354A5F]">{mat?.description}</div>
                        </td>
                        <td className="py-2.5 px-4 font-mono">
                          {s.plantId} / {s.slocId}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[12px]">{s.batch}</td>
                        <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#107E3E] tabular-nums">
                          {formatQty(s.unrestricted, mat?.uom)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-[#B35900] tabular-nums">
                          {formatQty(s.qualityInspection, mat?.uom)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-[#BB0000] tabular-nums">
                          {formatQty(s.blocked, mat?.uom)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-[#0070F2] tabular-nums">
                          {formatQty(s.inTransit, mat?.uom)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatInr(val)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. GOODS MOVEMENTS (201/261/301/311/551) */}
        {activeSubView === 'movements' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md p-5 max-w-2xl">
            <h2 className="text-[15px] font-semibold pb-2.5 border-b border-[#EEF1F4]">
              Post Inventory Movement (MIGO / MB1B / MB1A)
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                postInventoryMovement(mvtForm);
              }}
              className="space-y-3 mt-4 text-[13px]"
            >
              <label className="block">
                <span className="text-[12px] text-[#556B82]">Movement Type</span>
                <select
                  value={mvtForm.movementType}
                  onChange={(e) =>
                    setMvtForm({
                      ...mvtForm,
                      movementType: e.target.value as typeof mvtForm.movementType,
                    })
                  }
                  className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                >
                  <option value="201">201 — Goods Issue for Cost Center (MB1A)</option>
                  <option value="261">261 — Goods Issue for Production Order (MB1A)</option>
                  <option value="301">301 — Transfer Posting Plant-to-Plant (MB1B)</option>
                  <option value="311">311 — Transfer Posting Storage Loc to Loc (MB1B)</option>
                  <option value="551">551 — Goods Issue for Scrapping</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[12px] text-[#556B82]">Material</span>
                <select
                  value={mvtForm.materialId}
                  onChange={(e) => setMvtForm({ ...mvtForm, materialId: e.target.value })}
                  className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
                >
                  {db.materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id} — {m.description} ({m.uom})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-[12px] text-[#556B82]">Source Plant</span>
                  <select
                    value={mvtForm.plantId}
                    onChange={(e) => setMvtForm({ ...mvtForm, plantId: e.target.value })}
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                  >
                    {db.plants.map((p) => (
                      <option key={p.id} value={p.id}>{p.id}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[12px] text-[#556B82]">Source SLoc</span>
                  <input
                    value={mvtForm.slocId}
                    onChange={(e) => setMvtForm({ ...mvtForm, slocId: e.target.value })}
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] text-[#556B82]">Quantity</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={mvtForm.qty}
                    onChange={(e) => setMvtForm({ ...mvtForm, qty: Number(e.target.value) })}
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                  />
                </label>
              </div>

              {(mvtForm.movementType === '301' || mvtForm.movementType === '311') && (
                <div className="grid grid-cols-2 gap-3">
                  {mvtForm.movementType === '301' && (
                    <label className="block">
                      <span className="text-[12px] text-[#556B82]">Receiving Plant</span>
                      <select
                        value={mvtForm.destPlantId}
                        onChange={(e) => setMvtForm({ ...mvtForm, destPlantId: e.target.value })}
                        className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                      >
                        {db.plants.map((p) => (
                          <option key={p.id} value={p.id}>{p.id}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label className="block">
                    <span className="text-[12px] text-[#556B82]">Receiving SLoc</span>
                    <input
                      value={mvtForm.destSlocId}
                      onChange={(e) => setMvtForm({ ...mvtForm, destSlocId: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                    />
                  </label>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[12px] text-[#556B82]">Batch / Lot</span>
                  <input
                    value={mvtForm.batch}
                    onChange={(e) => setMvtForm({ ...mvtForm, batch: e.target.value })}
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] text-[#556B82]">Cost Center / Reason Code</span>
                  <input
                    value={mvtForm.reasonCode}
                    onChange={(e) => setMvtForm({ ...mvtForm, reasonCode: e.target.value })}
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
                  />
                </label>
              </div>

              <div className="pt-2">
                <FioriButton type="submit" variant="primary">
                  Post Movement Document
                </FioriButton>
              </div>
            </form>
          </div>
        )}

        {/* 3. MATERIAL DOCUMENTS AUDIT LOG (MB51 / MB03) */}
        {activeSubView === 'matdocs' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] text-[13.5px] font-semibold">
              Material Document Audit Log (MB51 / MB03)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Mat. Doc</th>
                    <th className="py-2.5 px-4">Posting Date</th>
                    <th className="py-2.5 px-4">Mvt</th>
                    <th className="py-2.5 px-4">Material & Plant</th>
                    <th className="py-2.5 px-4 text-right">Qty</th>
                    <th className="py-2.5 px-4 text-right">Value (INR)</th>
                    <th className="py-2.5 px-4">Reference</th>
                    <th className="py-2.5 px-4 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {db.materialDocuments.map((d) => (
                    <tr key={d.id} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{d.id}</td>
                      <td className="py-2.5 px-4 font-mono">{d.postingDate}</td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone="neutral">{d.movementType}</StatusLabel>{' '}
                        <span className="text-[12px] text-[#556B82]">{d.movementLabel}</span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12.5px]">
                        {d.materialId} · {d.plantId}/{d.slocId}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatQty(d.qty, d.uom)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatInr(d.valueInr)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px]">{d.referenceDocId}</td>
                      <td className="py-2.5 px-4 text-right">
                        <FioriButton size="sm" variant="ghost" onClick={() => setSelectedMatDoc(d)}>
                          <Eye className="w-3.5 h-3.5" /> MB03
                        </FioriButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. PHYSICAL INVENTORY & CYCLE COUNTING (MI01 / MI04 / MI07) */}
        {activeSubView === 'physinv' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#D9DFE6] rounded-md p-4 flex flex-wrap items-end gap-3">
              <label className="block">
                <span className="text-[12px] text-[#556B82]">Plant</span>
                <select
                  value={piPlant}
                  onChange={(e) => setPiPlant(e.target.value)}
                  className="mt-1 px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono text-[13px]"
                >
                  {db.plants.map((p) => (
                    <option key={p.id} value={p.id}>{p.id}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[12px] text-[#556B82]">Storage Location</span>
                <input
                  value={piSloc}
                  onChange={(e) => setPiSloc(e.target.value)}
                  className="mt-1 px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono text-[13px] w-24"
                />
              </label>
              <FioriButton variant="primary" onClick={() => createPhysInvDoc(piPlant, piSloc)}>
                <Plus className="w-3.5 h-3.5" /> Create Cycle Count Doc (MI01)
              </FioriButton>
            </div>

            {db.physicalInventoryDocs.map((doc) => (
              <div key={doc.id} className="bg-white border border-[#D9DFE6] rounded-md p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#EEF1F4]">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-semibold text-[#0070F2]">PI Doc {doc.id}</span>
                    <span className="text-[12.5px] font-mono text-[#556B82]">
                      {doc.plantId}/{doc.slocId} · Count Date {doc.countDate}
                    </span>
                    <StatusLabel tone={statusTone(doc.status)}>{doc.status}</StatusLabel>
                  </div>
                  <div className="flex items-center gap-2">
                    {doc.status !== 'Posted' && (
                      <FioriButton
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setCountingDocId(doc.id);
                          const init: Record<string, number> = {};
                          doc.items.forEach((it) => {
                            init[it.materialId] = it.countedQty ?? it.bookQty;
                          });
                          setCountValues(init);
                        }}
                      >
                        Enter Count (MI04)
                      </FioriButton>
                    )}
                    {doc.status === 'Counted' && (
                      <FioriButton size="sm" variant="primary" onClick={() => postPhysInvDiff(doc.id)}>
                        Post Differences (MI07)
                      </FioriButton>
                    )}
                  </div>
                </div>

                <table className="w-full text-left border-collapse mt-2 text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[#D9DFE6] text-[#556B82]">
                      <th className="py-1.5">Material</th>
                      <th className="py-1.5 text-right">Book Qty</th>
                      <th className="py-1.5 text-right">Counted Qty</th>
                      <th className="py-1.5 text-right">Variance Qty</th>
                      <th className="py-1.5 text-right">Variance Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F4]">
                    {doc.items.map((it) => (
                      <tr key={it.materialId}>
                        <td className="py-2 font-mono font-medium">{it.materialId}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{it.bookQty} {it.uom}</td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {countingDocId === doc.id ? (
                            <input
                              type="number"
                              step="0.1"
                              value={countValues[it.materialId] ?? it.bookQty}
                              onChange={(e) =>
                                setCountValues({ ...countValues, [it.materialId]: Number(e.target.value) })
                              }
                              className="w-24 px-2 py-0.5 border border-[#0070F2] rounded text-right font-mono"
                            />
                          ) : it.countedQty !== null ? (
                            `${it.countedQty} ${it.uom}`
                          ) : (
                            'Pending'
                          )}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {it.varianceQty} {it.uom}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {formatInr(it.varianceValueInr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {countingDocId === doc.id && (
                  <div className="mt-3 flex justify-end gap-2">
                    <FioriButton size="sm" variant="secondary" onClick={() => setCountingDocId(null)}>
                      Cancel
                    </FioriButton>
                    <FioriButton
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        enterPhysInvCount(doc.id, countValues);
                        setCountingDocId(null);
                      }}
                    >
                      Save Physical Count
                    </FioriButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* 5. WAREHOUSE & BIN OPERATIONS (LS01N / LS24 / LT01 / LT10 / LX02) */}
        {activeSubView === 'wm' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
                <span className="text-[13.5px] font-semibold">WM Storage Bins & Quants (LS24 / LX02)</span>
                <FioriButton size="sm" variant="primary" onClick={() => setBinModal(true)}>
                  <Plus className="w-3.5 h-3.5" /> Create Bin (LS01N)
                </FioriButton>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[#556B82]">
                      <th className="py-2 px-3">Bin</th>
                      <th className="py-2 px-3">WH / Plant</th>
                      <th className="py-2 px-3">Material & Qty</th>
                      <th className="py-2 px-3 text-right">Utilization</th>
                      <th className="py-2 px-3">Dock/Slot Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F4]">
                    {db.storageBins.map((b) => {
                      const utilPct = Math.round((b.occupiedKg / Math.max(b.capacityKg, 1)) * 100);
                      return (
                        <tr key={b.id} className="hover:bg-[#F5F8FB]">
                          <td className="py-2 px-3 font-mono font-semibold text-[#0070F2]">{b.id}</td>
                          <td className="py-2 px-3 font-mono">
                            {b.warehouseNo} · {b.plantId}/{b.slocId}
                          </td>
                          <td className="py-2 px-3 font-mono">
                            {b.materialId ? `${b.materialId} (${b.qty} ${b.uom})` : 'Empty Bin'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{utilPct}%</td>
                          <td className="py-2 px-3">
                            <StatusLabel tone={statusTone(b.dockSlotStatus)}>{b.dockSlotStatus}</StatusLabel>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
                <span className="text-[13.5px] font-semibold">Transfer Orders (LT01 / LT10)</span>
                <FioriButton size="sm" variant="secondary" onClick={() => setToModal(true)}>
                  <Plus className="w-3.5 h-3.5" /> New TO (LT01)
                </FioriButton>
              </div>
              <div className="divide-y divide-[#EEF1F4] p-3 space-y-2">
                {db.transferOrders.map((to) => (
                  <div key={to.id} className="pt-2 first:pt-0 flex items-center justify-between gap-2 text-[12.5px]">
                    <div>
                      <div className="font-mono font-semibold text-[#1D2D3E]">
                        {to.id} · {to.movementClass}
                      </div>
                      <div className="text-[#556B82] font-mono">
                        {to.materialId} ({to.qty} {to.uom}): {to.sourceBin} → {to.destBin}
                      </div>
                    </div>
                    {to.status === 'Open' ? (
                      <FioriButton size="sm" variant="primary" onClick={() => confirmTransferOrder(to.id)}>
                        <Check className="w-3.5 h-3.5" /> Confirm (LT10)
                      </FioriButton>
                    ) : (
                      <StatusLabel tone="positive">Confirmed</StatusLabel>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MB03 Material Document Detail Modal */}
      <FioriModal
        open={Boolean(selectedMatDoc)}
        onClose={() => setSelectedMatDoc(null)}
        tcode="MB03"
        title={`Material Document ${selectedMatDoc?.id ?? ''}`}
      >
        {selectedMatDoc && (
          <div className="space-y-2.5 text-[13px] font-mono">
            <div className="flex justify-between py-1 border-b border-[#EEF1F4]">
              <span className="text-[#556B82]">Movement Type:</span>
              <span>{selectedMatDoc.movementType} — {selectedMatDoc.movementLabel}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EEF1F4]">
              <span className="text-[#556B82]">Material:</span>
              <span>{selectedMatDoc.materialId}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EEF1F4]">
              <span className="text-[#556B82]">Plant / SLoc:</span>
              <span>{selectedMatDoc.plantId} / {selectedMatDoc.slocId}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EEF1F4]">
              <span className="text-[#556B82]">Quantity:</span>
              <span>{formatQty(selectedMatDoc.qty, selectedMatDoc.uom)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EEF1F4]">
              <span className="text-[#556B82]">Accounting Value:</span>
              <span>{formatInr(selectedMatDoc.valueInr)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EEF1F4]">
              <span className="text-[#556B82]">Reference Doc:</span>
              <span>{selectedMatDoc.referenceDocId} ({selectedMatDoc.referenceType})</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#556B82]">Posted By:</span>
              <span>{selectedMatDoc.postedBy} on {selectedMatDoc.postingDate}</span>
            </div>
          </div>
        )}
      </FioriModal>

      {/* LS01N Create Storage Bin Modal */}
      <FioriModal open={binModal} onClose={() => setBinModal(false)} tcode="LS01N" title="Create Storage Bin">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createStorageBin(binForm);
            setBinModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Bin ID</span>
              <input
                value={binForm.id}
                onChange={(e) => setBinForm({ ...binForm, id: e.target.value.toUpperCase() })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                required
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Max Weight (kg)</span>
              <input
                type="number"
                value={binForm.capacityKg}
                onChange={(e) => setBinForm({ ...binForm, capacityKg: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setBinModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Save Bin (LS01N)</FioriButton>
          </div>
        </form>
      </FioriModal>

      {/* LT01 Create Transfer Order Modal */}
      <FioriModal open={toModal} onClose={() => setToModal(false)} tcode="LT01" title="Create Warehouse Transfer Order">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = db.materials.find((m) => m.id === toForm.materialId);
            createTransferOrder({ ...toForm, uom: mat?.uom ?? 'EA' });
            setToModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material</span>
            <select
              value={toForm.materialId}
              onChange={(e) => setToForm({ ...toForm, materialId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.materials.map((m) => <option key={m.id} value={m.id}>{m.id} — {m.description}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Source Bin</span>
              <select
                value={toForm.sourceBin}
                onChange={(e) => setToForm({ ...toForm, sourceBin: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                {db.storageBins.map((b) => <option key={b.id} value={b.id}>{b.id}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Dest Bin</span>
              <select
                value={toForm.destBin}
                onChange={(e) => setToForm({ ...toForm, destBin: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                {db.storageBins.map((b) => <option key={b.id} value={b.id}>{b.id}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Quantity</span>
              <input
                type="number"
                value={toForm.qty}
                onChange={(e) => setToForm({ ...toForm, qty: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setToModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Create Transfer Order</FioriButton>
          </div>
        </form>
      </FioriModal>
    </div>
  );
};
