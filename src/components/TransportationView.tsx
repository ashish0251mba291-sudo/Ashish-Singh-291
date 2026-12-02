import React, { useEffect, useState } from 'react';
import { GitBranch, Plus, ShieldCheck } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { Shipment, ShipmentMilestone } from '../types/sap';
import { formatInr } from '../utils/formatters';
import { FioriButton, FioriModal, FioriObjectHeader, StatusLabel, statusTone } from './SapPrimitives';

const MILESTONES: ShipmentMilestone[] = [
  'Planned',
  'Gate-In',
  'Loaded',
  'In Transit',
  'At Destination',
  'Unloaded',
  'Delivered',
  'Delayed',
];

export const TransportationView: React.FC = () => {
  const {
    db,
    activeTCode,
    activeMode,
    selectedDocId,
    navigateToTCode,
    createShipment,
    updateShipmentMilestone,
  } = useSap();

  const [shpModal, setShpModal] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [form, setForm] = useState({
    laneId: db.transportLanes[0]?.id ?? 'LANE-PNQ-MAA',
    vehicleNumber: 'MH-12-TR-9042',
    fleetType: '32ft MXL Container' as Shipment['fleetType'],
    deliveryId: db.outboundDeliveries.find((d) => !d.linkedShipmentId)?.id ?? '',
    totalWeightMt: 4.5,
    eta: '2026-12-07 16:00',
    ewayBillNo: `EWB-${Math.floor(3310000000 + Math.random() * 6680000000)}`,
  });

  useEffect(() => {
    if (activeTCode === 'VT01N' && activeMode === 'create') {
      setShpModal(true);
      if (selectedDocId) setForm((f) => ({ ...f, deliveryId: selectedDocId }));
    } else if ((activeTCode === 'VT02N' || activeTCode === 'VT03N') && selectedDocId) {
      const found = db.shipments.find((s) => s.id === selectedDocId);
      if (found) setSelectedShipment(found);
    }
  }, [activeTCode, activeMode, selectedDocId, db.shipments]);

  const activeLane = db.transportLanes.find((l) => l.id === form.laneId) ?? db.transportLanes[0];

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode={activeTCode}
        title="Transportation Management (TM) & Dispatch Tracking"
        subtitle="Shipment consolidation (VT01N), transit milestones & safety gate compliance (VT02N), turnaround time (TAT), and detention/demurrage monitor (VT11)"
        actions={
          <FioriButton variant="primary" onClick={() => setShpModal(true)}>
            <Plus className="w-3.5 h-3.5" /> Plan Shipment (VT01N)
          </FioriButton>
        }
      />

      <div className="p-6 max-w-[1600px] mx-auto space-y-4">
        <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
            <span className="text-[13.5px] font-semibold">Active Shipments & Fleet Turnaround (VT11)</span>
            <span className="text-[12px] text-[#556B82] font-mono">
              {db.shipments.length} shipments · e-Way Bill & Safety Gate tracked
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                  <th className="py-2.5 px-4">Shipment / e-Way</th>
                  <th className="py-2.5 px-4">Carrier & Vehicle</th>
                  <th className="py-2.5 px-4">Origin → Destination</th>
                  <th className="py-2.5 px-4 text-right">Dist / Wt</th>
                  <th className="py-2.5 px-4 text-right">Freight Cost</th>
                  <th className="py-2.5 px-4">ETA / TAT</th>
                  <th className="py-2.5 px-4">Milestone</th>
                  <th className="py-2.5 px-4">Demurrage</th>
                  <th className="py-2.5 px-4 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                {db.shipments.map((sh) => (
                  <tr key={sh.id} className="hover:bg-[#F5F8FB]">
                    <td className="py-2.5 px-4">
                      <div className="font-mono font-semibold text-[#0070F2]">{sh.id}</div>
                      <div className="text-[11px] font-mono text-[#556B82]">{sh.ewayBillNo}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#1D2D3E]">{sh.carrierName}</div>
                      <div className="text-[11.5px] font-mono text-[#556B82]">
                        {sh.vehicleNumber} · {sh.fleetType}
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono">{sh.originPlantId}</span> → {sh.destination}
                      <div className="text-[11px] font-mono text-[#556B82]">
                        Deliveries: {sh.deliveryIds.join(', ') || 'None'}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {sh.distanceKm} km
                      <div className="text-[11.5px] text-[#556B82]">{sh.totalWeightMt} MT</div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatInr(sh.freightCostInr)}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[12px]">
                      <div>{sh.eta}</div>
                      <div className="text-[#556B82]">TAT: {sh.turnaroundHours}h</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusLabel tone={statusTone(sh.milestone)}>{sh.milestone}</StatusLabel>
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusLabel tone={sh.demurrageRisk === 'None' ? 'positive' : 'negative'}>
                        {sh.demurrageRisk}
                      </StatusLabel>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <FioriButton
                          size="sm"
                          variant="secondary"
                          onClick={() => setSelectedShipment(sh)}
                        >
                          Milestones (VT02N)
                        </FioriButton>
                        {sh.deliveryIds[0] && (
                          <FioriButton
                            size="sm"
                            variant="ghost"
                            onClick={() => navigateToTCode('VBFA', sh.deliveryIds[0])}
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                          </FioriButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Shipment Modal (VT01N) */}
      <FioriModal open={shpModal} onClose={() => setShpModal(false)} tcode="VT01N" title="Plan Shipment & Freight">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createShipment({
              laneId: activeLane.id,
              carrierName: activeLane.carrierName,
              vehicleNumber: form.vehicleNumber,
              fleetType: form.fleetType,
              originPlantId: activeLane.originPlant,
              destination: activeLane.destination,
              deliveryIds: form.deliveryId ? [form.deliveryId] : [],
              distanceKm: activeLane.distanceKm,
              totalWeightMt: form.totalWeightMt,
              freightCostInr: activeLane.distanceKm * activeLane.ratePerKmInr,
              eta: form.eta,
              safetyGateCleared: false,
              driverVerified: true,
              ewayBillNo: form.ewayBillNo,
            });
            setShpModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Transport Lane & Carrier</span>
            <select
              value={form.laneId}
              onChange={(e) => setForm({ ...form, laneId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.transportLanes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.originPlant} → {l.destination} ({l.carrierName}, {l.distanceKm} km)
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Vehicle Registration</span>
              <input
                value={form.vehicleNumber}
                onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Fleet Type</span>
              <select
                value={form.fleetType}
                onChange={(e) => setForm({ ...form, fleetType: e.target.value as Shipment['fleetType'] })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
              >
                <option value="32ft MXL Container">32ft MXL Container</option>
                <option value="20ft Truck">20ft Truck</option>
                <option value="40ft Flatbed">40ft Flatbed</option>
                <option value="Reefer Van">Reefer Van</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Link Outbound Delivery</span>
              <select
                value={form.deliveryId}
                onChange={(e) => setForm({ ...form, deliveryId: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                <option value="">-- Optional --</option>
                {db.outboundDeliveries.map((d) => (
                  <option key={d.id} value={d.id}>{d.id} (SO {d.salesOrderId})</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Payload Weight (MT)</span>
              <input
                type="number"
                step="0.1"
                value={form.totalWeightMt}
                onChange={(e) => setForm({ ...form, totalWeightMt: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="p-2.5 rounded border border-[#E3E8EE] bg-[#FAFBFD] text-[12px] font-mono flex justify-between">
            <span>Calculated Lane Freight Cost:</span>
            <span className="font-semibold">{formatInr(activeLane.distanceKm * activeLane.ratePerKmInr)}</span>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setShpModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Create Shipment (VT01N)</FioriButton>
          </div>
        </form>
      </FioriModal>

      {/* Update Milestone & Safety Gate Modal (VT02N) */}
      <FioriModal
        open={Boolean(selectedShipment)}
        onClose={() => setSelectedShipment(null)}
        tcode="VT02N"
        title={`Shipment Execution & Milestones — ${selectedShipment?.id ?? ''}`}
      >
        {selectedShipment && (
          <div className="space-y-4 text-[13px]">
            <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD] space-y-1.5">
              <div className="font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0070F2]" />
                Mandatory Vehicle & Safety Gate Compliance Checklist
              </div>
              <label className="flex items-center gap-2 text-[12.5px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedShipment.safetyGateCleared}
                  onChange={(e) =>
                    setSelectedShipment({ ...selectedShipment, safetyGateCleared: e.target.checked })
                  }
                />
                <span>PUC, Tire Tread, Fire Extinguisher, Tarpaulin Seal & Driver License Verified</span>
              </label>
            </div>

            <div>
              <div className="text-[12px] text-[#556B82] mb-2">Update Transit Milestone</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {MILESTONES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      updateShipmentMilestone(
                        selectedShipment.id,
                        m,
                        selectedShipment.safetyGateCleared
                      );
                      setSelectedShipment(null);
                    }}
                    className={`px-2.5 py-2 text-[12px] font-medium rounded border cursor-pointer ${
                      selectedShipment.milestone === m
                        ? 'bg-[#0070F2] text-white border-[#0070F2]'
                        : 'bg-white text-[#1D2D3E] border-[#C6CFD8] hover:border-[#0070F2]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </FioriModal>
    </div>
  );
};
