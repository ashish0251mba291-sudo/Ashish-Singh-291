import React, { useEffect, useMemo, useState } from 'react';
import { Edit2, Eye, Plus, Search } from 'lucide-react';
import { useSap } from '../context/SapContext';
import {
  CustomerMaster,
  Incoterm,
  MaterialMaster,
  MaterialType,
  MrpType,
  UnitOfMeasure,
  VendorMaster,
} from '../types/sap';
import { formatInr } from '../utils/formatters';
import { FioriButton, FioriModal, FioriObjectHeader, StatusLabel, TCodeBadge, statusTone } from './SapPrimitives';

export const MasterDataView: React.FC = () => {
  const {
    db,
    activeSubView,
    activeTCode,
    activeMode,
    selectedDocId,
    navigateToTCode,
    navigateToModule,
    saveMaterial,
    saveVendor,
    saveCustomer,
  } = useSap();

  const [query, setQuery] = useState('');
  const [matTypeFilter, setMatTypeFilter] = useState<string>('ALL');

  // Material modal state
  const [matModalOpen, setMatModalOpen] = useState(false);
  const [matReadOnly, setMatReadOnly] = useState(false);
  const [matIsNew, setMatIsNew] = useState(true);
  const [matForm, setMatForm] = useState<MaterialMaster>({
    id: '',
    description: '',
    type: 'RAW',
    uom: 'KG',
    valuationClass: '3000 - Raw Material',
    standardPrice: 1000,
    priceControl: 'V',
    mrpType: 'PD',
    safetyStock: 50,
    reorderPoint: 100,
    lotSize: 100,
    plantIds: ['IN10'],
    qmRequired: false,
    weightPerUnitKg: 1,
  });

  // Vendor modal state
  const [venModalOpen, setVenModalOpen] = useState(false);
  const [venReadOnly, setVenReadOnly] = useState(false);
  const [venIsNew, setVenIsNew] = useState(true);
  const [venForm, setVenForm] = useState<VendorMaster>({
    id: '',
    name: '',
    city: '',
    gstNumber: '',
    complianceStatus: 'Verified',
    paymentTerms: 'Net 30 Days',
    incoterms: 'DDP',
    plannedDeliveryDays: 5,
    rating: 4.5,
  });

  // Customer modal state
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [custReadOnly, setCustReadOnly] = useState(false);
  const [custIsNew, setCustIsNew] = useState(true);
  const [custForm, setCustForm] = useState<CustomerMaster>({
    id: '',
    name: '',
    city: '',
    shippingPoint: 'SP10',
    creditLimitInr: 25000000,
    route: 'PNQ-DEL Corridor',
    deliveryPriority: '01 High',
  });

  // Respond to T-Code mode triggers (MM01, MM02, MM03, XK01, MK03, XD01, VD03)
  useEffect(() => {
    if (activeSubView === 'materials') {
      if (activeMode === 'create') {
        setMatIsNew(true);
        setMatReadOnly(false);
        setMatForm({
          id: `MAT-${Math.floor(1010 + Math.random() * 890)}`,
          description: '',
          type: 'RAW',
          uom: 'EA',
          valuationClass: '3000 - Raw Material',
          standardPrice: 2500,
          priceControl: 'V',
          mrpType: 'PD',
          safetyStock: 100,
          reorderPoint: 150,
          lotSize: 200,
          plantIds: ['IN10'],
          qmRequired: false,
          weightPerUnitKg: 5,
        });
        setMatModalOpen(true);
      } else if ((activeMode === 'change' || activeMode === 'display') && selectedDocId) {
        const found = db.materials.find((m) => m.id === selectedDocId);
        if (found) {
          setMatForm(found);
          setMatIsNew(false);
          setMatReadOnly(activeMode === 'display');
          setMatModalOpen(true);
        }
      }
    } else if (activeSubView === 'vendors') {
      if (activeMode === 'create') {
        setVenIsNew(true);
        setVenReadOnly(false);
        setVenForm({
          id: `V-${Math.floor(10010 + Math.random() * 890)}`,
          name: '',
          city: '',
          gstNumber: '27AAACT0000A1Z5',
          complianceStatus: 'Verified',
          paymentTerms: 'Net 30 Days',
          incoterms: 'DDP',
          plannedDeliveryDays: 5,
          rating: 4.5,
        });
        setVenModalOpen(true);
      } else if ((activeMode === 'change' || activeMode === 'display') && selectedDocId) {
        const found = db.vendors.find((v) => v.id === selectedDocId);
        if (found) {
          setVenForm(found);
          setVenIsNew(false);
          setVenReadOnly(activeMode === 'display');
          setVenModalOpen(true);
        }
      }
    } else if (activeSubView === 'customers') {
      if (activeMode === 'create') {
        setCustIsNew(true);
        setCustReadOnly(false);
        setCustForm({
          id: `C-${Math.floor(20010 + Math.random() * 890)}`,
          name: '',
          city: '',
          shippingPoint: 'SP10',
          creditLimitInr: 30000000,
          route: 'PNQ-NSK Express',
          deliveryPriority: '01 High',
        });
        setCustModalOpen(true);
      } else if (activeMode === 'display' && selectedDocId) {
        const found = db.customers.find((c) => c.id === selectedDocId);
        if (found) {
          setCustForm(found);
          setCustIsNew(false);
          setCustReadOnly(true);
          setCustModalOpen(true);
        }
      }
    }
  }, [activeSubView, activeMode, selectedDocId, activeTCode, db.materials, db.vendors, db.customers]);

  const filteredMaterials = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.materials.filter(
      (m) =>
        (matTypeFilter === 'ALL' || m.type === matTypeFilter) &&
        (!q || m.id.toLowerCase().includes(q) || m.description.toLowerCase().includes(q))
    );
  }, [db.materials, query, matTypeFilter]);

  const filteredVendors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.vendors.filter(
      (v) =>
        !q ||
        v.id.toLowerCase().includes(q) ||
        v.name.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q)
    );
  }, [db.vendors, query]);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.customers.filter(
      (c) =>
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [db.customers, query]);

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode={activeTCode}
        title="Master Data Management"
        subtitle="Centralized SAP S/4HANA Material, Business Partner (Vendor & Customer), and Enterprise Organizational Network"
        tabs={[
          { id: 'materials', label: 'Materials', tcode: 'MM60', count: db.materials.length },
          { id: 'vendors', label: 'Vendors / BP', tcode: 'MKVZ', count: db.vendors.length },
          { id: 'customers', label: 'Customers', tcode: 'XD01', count: db.customers.length },
          { id: 'org', label: 'Org & Network', tcode: 'OX10', count: db.plants.length },
        ]}
        activeTab={activeSubView}
        onTabChange={(id, code) => navigateToModule('master-data', id, code, 'list')}
        actions={
          activeSubView === 'materials' ? (
            <FioriButton variant="primary" onClick={() => navigateToTCode('MM01')}>
              <Plus className="w-3.5 h-3.5" /> Create Material (MM01)
            </FioriButton>
          ) : activeSubView === 'vendors' ? (
            <FioriButton variant="primary" onClick={() => navigateToTCode('XK01')}>
              <Plus className="w-3.5 h-3.5" /> Create Vendor (XK01)
            </FioriButton>
          ) : activeSubView === 'customers' ? (
            <FioriButton variant="primary" onClick={() => navigateToTCode('XD01')}>
              <Plus className="w-3.5 h-3.5" /> Create Customer (XD01)
            </FioriButton>
          ) : undefined
        }
      />

      <div className="p-6 max-w-[1600px] mx-auto space-y-4">
        {activeSubView !== 'org' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search master records by ID, name, or city..."
                className="w-full pl-9 pr-3 py-1.5 text-[13px] border border-[#C6CFD8] rounded outline-none focus:border-[#0070F2]"
              />
            </div>

            {activeSubView === 'materials' && (
              <div className="flex items-center gap-1 bg-[#F1F4F8] p-1 rounded">
                {['ALL', 'RAW', 'SEMI', 'FIN', 'PKG'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMatTypeFilter(t)}
                    className={`px-2.5 py-1 text-[12px] font-medium rounded cursor-pointer ${
                      matTypeFilter === t ? 'bg-white text-[#1D2D3E] shadow-xs' : 'text-[#556B82]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MATERIALS LIST */}
        {activeSubView === 'materials' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Material ID</th>
                    <th className="py-2.5 px-4">Description</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">UoM</th>
                    <th className="py-2.5 px-4 text-right">Std / MAP Price</th>
                    <th className="py-2.5 px-4">MRP / Safety</th>
                    <th className="py-2.5 px-4">Plants</th>
                    <th className="py-2.5 px-4 text-right">Transactions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {filteredMaterials.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{m.id}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#1D2D3E]">{m.description}</div>
                        <div className="text-[11.5px] text-[#556B82]">{m.valuationClass}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone="neutral">{m.type}</StatusLabel>
                      </td>
                      <td className="py-2.5 px-4 font-mono">{m.uom}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatInr(m.standardPrice)}
                        <span className="text-[11px] text-[#556B82] ml-1">({m.priceControl})</span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px] tabular-nums">
                        {m.mrpType} · SS {m.safetyStock} / ROP {m.reorderPoint}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px]">{m.plantIds.join(', ')}</td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <FioriButton
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setMatForm(m);
                              setMatIsNew(false);
                              setMatReadOnly(true);
                              setMatModalOpen(true);
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" /> MM03
                          </FioriButton>
                          <FioriButton
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setMatForm(m);
                              setMatIsNew(false);
                              setMatReadOnly(false);
                              setMatModalOpen(true);
                            }}
                          >
                            <Edit2 className="w-3.5 h-3.5" /> MM02
                          </FioriButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VENDORS / BUSINESS PARTNERS */}
        {activeSubView === 'vendors' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Vendor / BP</th>
                    <th className="py-2.5 px-4">Supplier Name & City</th>
                    <th className="py-2.5 px-4">GST / Tax ID</th>
                    <th className="py-2.5 px-4">Incoterms / Terms</th>
                    <th className="py-2.5 px-4 text-right">Lead Time</th>
                    <th className="py-2.5 px-4">Rating</th>
                    <th className="py-2.5 px-4">Compliance</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {filteredVendors.map((v) => (
                    <tr key={v.id} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{v.id}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#1D2D3E]">{v.name}</div>
                        <div className="text-[11.5px] text-[#556B82]">{v.city}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px]">{v.gstNumber}</td>
                      <td className="py-2.5 px-4 text-[12.5px]">
                        <span className="font-mono font-semibold">{v.incoterms}</span> · {v.paymentTerms}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">{v.plannedDeliveryDays} d</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums">{v.rating.toFixed(1)} / 5.0</td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone={statusTone(v.complianceStatus)}>{v.complianceStatus}</StatusLabel>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <FioriButton
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setVenForm(v);
                              setVenIsNew(false);
                              setVenReadOnly(true);
                              setVenModalOpen(true);
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" /> MK03
                          </FioriButton>
                          <FioriButton
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setVenForm(v);
                              setVenIsNew(false);
                              setVenReadOnly(false);
                              setVenModalOpen(true);
                            }}
                          >
                            <Edit2 className="w-3.5 h-3.5" /> BP
                          </FioriButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CUSTOMERS */}
        {activeSubView === 'customers' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Customer ID</th>
                    <th className="py-2.5 px-4">Name & Location</th>
                    <th className="py-2.5 px-4">Shipping Point</th>
                    <th className="py-2.5 px-4">Route</th>
                    <th className="py-2.5 px-4">Delivery Priority</th>
                    <th className="py-2.5 px-4 text-right">Credit Limit</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {filteredCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{c.id}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#1D2D3E]">{c.name}</div>
                        <div className="text-[11.5px] text-[#556B82]">{c.city}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono">{c.shippingPoint}</td>
                      <td className="py-2.5 px-4">{c.route}</td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone={c.deliveryPriority.startsWith('01') ? 'info' : 'neutral'}>
                          {c.deliveryPriority}
                        </StatusLabel>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatInr(c.creditLimitInr)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <FioriButton
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setCustForm(c);
                              setCustIsNew(false);
                              setCustReadOnly(true);
                              setCustModalOpen(true);
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" /> VD03
                          </FioriButton>
                          <FioriButton
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setCustForm(c);
                              setCustIsNew(false);
                              setCustReadOnly(false);
                              setCustModalOpen(true);
                            }}
                          >
                            <Edit2 className="w-3.5 h-3.5" /> BP
                          </FioriButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORGANIZATIONAL & NETWORK MASTER */}
        {activeSubView === 'org' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#D9DFE6] rounded-md p-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#EEF1F4]">
                <h2 className="text-[14.5px] font-semibold">Company Codes & Plants</h2>
                <TCodeBadge code="OX10" />
              </div>
              <div className="mt-3 space-y-2.5">
                {db.companyCodes.map((cc) => (
                  <div key={cc.id} className="p-2.5 rounded border border-[#E3E8EE] bg-[#FAFBFD] text-[12.5px]">
                    <span className="font-mono font-semibold text-[#0070F2]">{cc.id}</span> — {cc.name} ({cc.country}, {cc.currency})
                  </div>
                ))}
                <table className="w-full text-left border-collapse mt-2">
                  <thead>
                    <tr className="border-b border-[#D9DFE6] text-[11.5px] text-[#556B82]">
                      <th className="py-1.5">Plant</th>
                      <th className="py-1.5">Name</th>
                      <th className="py-1.5">CoCd</th>
                      <th className="py-1.5">Ship Pt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F4] text-[12.5px]">
                    {db.plants.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 font-mono font-semibold text-[#1D2D3E]">{p.id}</td>
                        <td className="py-2">{p.name}</td>
                        <td className="py-2 font-mono">{p.companyCode}</td>
                        <td className="py-2 font-mono">{p.shippingPoint}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-[#D9DFE6] rounded-md p-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#EEF1F4]">
                <h2 className="text-[14.5px] font-semibold">Transport Lanes & Carriers</h2>
                <TCodeBadge code="VT11" onClick={() => navigateToTCode('VT11')} />
              </div>
              <table className="w-full text-left border-collapse mt-2">
                <thead>
                  <tr className="border-b border-[#D9DFE6] text-[11.5px] text-[#556B82]">
                    <th className="py-1.5">Lane</th>
                    <th className="py-1.5">Origin → Dest</th>
                    <th className="py-1.5">Carrier & Mode</th>
                    <th className="py-1.5 text-right">Dist (km)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[12.5px]">
                  {db.transportLanes.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 font-mono font-semibold text-[#0070F2]">{l.id}</td>
                      <td className="py-2">
                        <span className="font-mono">{l.originPlant}</span> → {l.destination}
                      </td>
                      <td className="py-2">
                        {l.carrierName} <span className="text-[#556B82]">({l.mode})</span>
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums">{l.distanceKm} km</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-2 bg-white border border-[#D9DFE6] rounded-md p-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#EEF1F4]">
                <h2 className="text-[14.5px] font-semibold">Storage Locations & Warehouse Structure</h2>
                <TCodeBadge code="LX02" onClick={() => navigateToTCode('LX02')} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mt-3">
                {db.storageLocations.map((s) => (
                  <div key={`${s.plantId}-${s.id}`} className="p-2.5 rounded border border-[#E3E8EE] flex items-center justify-between text-[12.5px]">
                    <div>
                      <div className="font-medium text-[#1D2D3E]">
                        <span className="font-mono text-[#0070F2]">{s.plantId}/{s.id}</span> {s.name}
                      </div>
                    </div>
                    <StatusLabel tone="neutral">{s.type}</StatusLabel>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Material Master Modal (MM01 / MM02 / MM03) */}
      <FioriModal
        open={matModalOpen}
        onClose={() => setMatModalOpen(false)}
        tcode={matReadOnly ? 'MM03' : matIsNew ? 'MM01' : 'MM02'}
        title={matReadOnly ? `Display Material ${matForm.id}` : matIsNew ? 'Create Material Master' : `Change Material ${matForm.id}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!matReadOnly && matForm.description.trim()) {
              saveMaterial(matForm, matIsNew);
              setMatModalOpen(false);
            }
          }}
          className="space-y-3 text-[13px]"
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Material ID</span>
              <input
                disabled={matReadOnly || !matIsNew}
                value={matForm.id}
                onChange={(e) => setMatForm({ ...matForm, id: e.target.value.toUpperCase() })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
                required
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Material Type</span>
              <select
                disabled={matReadOnly}
                value={matForm.type}
                onChange={(e) => setMatForm({ ...matForm, type: e.target.value as MaterialType })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              >
                <option value="RAW">RAW - Raw Material</option>
                <option value="SEMI">SEMI - Semifinished</option>
                <option value="FIN">FIN - Finished Product</option>
                <option value="PKG">PKG - Packaging</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material Description</span>
            <input
              disabled={matReadOnly}
              value={matForm.description}
              onChange={(e) => setMatForm({ ...matForm, description: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              required
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Base UoM</span>
              <select
                disabled={matReadOnly}
                value={matForm.uom}
                onChange={(e) => setMatForm({ ...matForm, uom: e.target.value as UnitOfMeasure })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              >
                <option value="EA">EA</option>
                <option value="KG">KG</option>
                <option value="MT">MT</option>
                <option value="L">L</option>
                <option value="PAL">PAL</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Price (INR)</span>
              <input
                type="number"
                disabled={matReadOnly}
                value={matForm.standardPrice}
                onChange={(e) => setMatForm({ ...matForm, standardPrice: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">MRP Type</span>
              <select
                disabled={matReadOnly}
                value={matForm.mrpType}
                onChange={(e) => setMatForm({ ...matForm, mrpType: e.target.value as MrpType })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              >
                <option value="PD">PD - MRP Deterministic</option>
                <option value="VB">VB - Manual Reorder Pt</option>
                <option value="ND">ND - No Planning</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Safety Stock</span>
              <input
                type="number"
                disabled={matReadOnly}
                value={matForm.safetyStock}
                onChange={(e) => setMatForm({ ...matForm, safetyStock: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Reorder Point</span>
              <input
                type="number"
                disabled={matReadOnly}
                value={matForm.reorderPoint}
                onChange={(e) => setMatForm({ ...matForm, reorderPoint: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Lot Size</span>
              <input
                type="number"
                disabled={matReadOnly}
                value={matForm.lotSize}
                onChange={(e) => setMatForm({ ...matForm, lotSize: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              disabled={matReadOnly}
              checked={matForm.qmRequired}
              onChange={(e) => setMatForm({ ...matForm, qmRequired: e.target.checked })}
            />
            <span className="text-[12.5px]">Route Goods Receipts to Quality Inspection (QM 01)</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setMatModalOpen(false)}>
              Close
            </FioriButton>
            {!matReadOnly && (
              <FioriButton type="submit" variant="primary">
                Save Material Master
              </FioriButton>
            )}
          </div>
        </form>
      </FioriModal>

      {/* Vendor Modal (XK01 / BP / MK03) */}
      <FioriModal
        open={venModalOpen}
        onClose={() => setVenModalOpen(false)}
        tcode={venReadOnly ? 'MK03' : venIsNew ? 'XK01' : 'BP'}
        title={venReadOnly ? `Display Vendor ${venForm.id}` : venIsNew ? 'Create Vendor Master' : `Maintain Business Partner ${venForm.id}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!venReadOnly && venForm.name.trim()) {
              saveVendor(venForm, venIsNew);
              setVenModalOpen(false);
            }
          }}
          className="space-y-3 text-[13px]"
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Vendor ID</span>
              <input
                disabled={venReadOnly || !venIsNew}
                value={venForm.id}
                onChange={(e) => setVenForm({ ...venForm, id: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
                required
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Incoterms</span>
              <select
                disabled={venReadOnly}
                value={venForm.incoterms}
                onChange={(e) => setVenForm({ ...venForm, incoterms: e.target.value as Incoterm })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              >
                <option value="EXW">EXW</option>
                <option value="FOB">FOB</option>
                <option value="CIF">CIF</option>
                <option value="DDP">DDP</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Vendor Legal Name</span>
            <input
              disabled={venReadOnly}
              value={venForm.name}
              onChange={(e) => setVenForm({ ...venForm, name: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">City / State</span>
              <input
                disabled={venReadOnly}
                value={venForm.city}
                onChange={(e) => setVenForm({ ...venForm, city: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
                required
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">GSTIN / Tax Number</span>
              <input
                disabled={venReadOnly}
                value={venForm.gstNumber}
                onChange={(e) => setVenForm({ ...venForm, gstNumber: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Lead Time (Days)</span>
              <input
                type="number"
                disabled={venReadOnly}
                value={venForm.plannedDeliveryDays}
                onChange={(e) => setVenForm({ ...venForm, plannedDeliveryDays: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Payment Terms</span>
              <input
                disabled={venReadOnly}
                value={venForm.paymentTerms}
                onChange={(e) => setVenForm({ ...venForm, paymentTerms: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Compliance</span>
              <select
                disabled={venReadOnly}
                value={venForm.complianceStatus}
                onChange={(e) =>
                  setVenForm({
                    ...venForm,
                    complianceStatus: e.target.value as VendorMaster['complianceStatus'],
                  })
                }
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              >
                <option value="Verified">Verified</option>
                <option value="Pending Audit">Pending Audit</option>
                <option value="On Hold">On Hold</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setVenModalOpen(false)}>
              Close
            </FioriButton>
            {!venReadOnly && (
              <FioriButton type="submit" variant="primary">
                Save Vendor
              </FioriButton>
            )}
          </div>
        </form>
      </FioriModal>

      {/* Customer Modal (XD01 / VD03) */}
      <FioriModal
        open={custModalOpen}
        onClose={() => setCustModalOpen(false)}
        tcode={custReadOnly ? 'VD03' : 'XD01'}
        title={custReadOnly ? `Display Customer ${custForm.id}` : custIsNew ? 'Create Customer Master' : `Edit Customer ${custForm.id}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!custReadOnly && custForm.name.trim()) {
              saveCustomer(custForm, custIsNew);
              setCustModalOpen(false);
            }
          }}
          className="space-y-3 text-[13px]"
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Customer ID</span>
              <input
                disabled={custReadOnly || !custIsNew}
                value={custForm.id}
                onChange={(e) => setCustForm({ ...custForm, id: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Shipping Point</span>
              <select
                disabled={custReadOnly}
                value={custForm.shippingPoint}
                onChange={(e) => setCustForm({ ...custForm, shippingPoint: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              >
                <option value="SP10">SP10 (Pune)</option>
                <option value="SP20">SP20 (Chennai)</option>
                <option value="SP30">SP30 (Mundra)</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Customer Name</span>
            <input
              disabled={custReadOnly}
              value={custForm.name}
              onChange={(e) => setCustForm({ ...custForm, name: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">City</span>
              <input
                disabled={custReadOnly}
                value={custForm.city}
                onChange={(e) => setCustForm({ ...custForm, city: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Credit Limit (INR)</span>
              <input
                type="number"
                disabled={custReadOnly}
                value={custForm.creditLimitInr}
                onChange={(e) => setCustForm({ ...custForm, creditLimitInr: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono disabled:bg-[#F4F6F8]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Route</span>
              <input
                disabled={custReadOnly}
                value={custForm.route}
                onChange={(e) => setCustForm({ ...custForm, route: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Delivery Priority</span>
              <select
                disabled={custReadOnly}
                value={custForm.deliveryPriority}
                onChange={(e) =>
                  setCustForm({
                    ...custForm,
                    deliveryPriority: e.target.value as CustomerMaster['deliveryPriority'],
                  })
                }
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded disabled:bg-[#F4F6F8]"
              >
                <option value="01 High">01 High</option>
                <option value="02 Standard">02 Standard</option>
                <option value="03 Scheduled">03 Scheduled</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setCustModalOpen(false)}>
              Close
            </FioriButton>
            {!custReadOnly && (
              <FioriButton type="submit" variant="primary">
                Save Customer
              </FioriButton>
            )}
          </div>
        </form>
      </FioriModal>
    </div>
  );
};
