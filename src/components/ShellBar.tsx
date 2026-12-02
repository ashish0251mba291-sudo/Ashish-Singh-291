import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  Menu,
  RotateCcw,
  Search,
  Terminal,
  UserCheck,
} from 'lucide-react';
import { useSap } from '../context/SapContext';
import { TCODE_REGISTRY } from '../data/tcodeRegistry';
import { UserRole } from '../types/sap';

const ROLES: UserRole[] = [
  'SCM Director',
  'MM Procurement Buyer',
  'Warehouse & IM Lead',
  'SD Logistics Planner',
  'TM Dispatch Coordinator',
  'QM Inspector',
];

export const ShellBar: React.FC<{
  onToggleSidebar: () => void;
}> = ({ onToggleSidebar }) => {
  const {
    db,
    activeTCode,
    activePlantId,
    activeSlocId,
    activeRole,
    notifications,
    setActivePlantId,
    setActiveSlocId,
    setActiveRole,
    setTCodeDirectoryOpen,
    navigateToTCode,
    navigateToModule,
    resetDemoData,
  } = useSap();

  const [tcodeInput, setTcodeInput] = useState('');
  const [tcodeFocused, setTcodeFocused] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const tcodeSuggestions = useMemo(() => {
    const q = tcodeInput.trim().toUpperCase().replace(/^\/[NO]/, '');
    if (!q) return TCODE_REGISTRY.slice(0, 8);
    return TCODE_REGISTRY.filter(
      (t) =>
        t.code.includes(q) ||
        t.title.toUpperCase().includes(q) ||
        t.description.toUpperCase().includes(q)
    ).slice(0, 8);
  }, [tcodeInput]);

  const globalResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: Array<{ label: string; meta: string; tcode: string; docId?: string }> = [];

    db.materials.forEach((m) => {
      if (m.id.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) {
        hits.push({ label: `${m.id} — ${m.description}`, meta: `Material · ${m.type} · ${m.uom}`, tcode: 'MM03', docId: m.id });
      }
    });
    db.vendors.forEach((v) => {
      if (v.id.toLowerCase().includes(q) || v.name.toLowerCase().includes(q)) {
        hits.push({ label: `${v.id} — ${v.name}`, meta: `Vendor · ${v.city}`, tcode: 'MK03', docId: v.id });
      }
    });
    db.customers.forEach((c) => {
      if (c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) {
        hits.push({ label: `${c.id} — ${c.name}`, meta: `Customer · ${c.city}`, tcode: 'VD03', docId: c.id });
      }
    });
    db.purchaseOrders.forEach((p) => {
      if (p.id.toLowerCase().includes(q)) {
        hits.push({ label: `PO ${p.id}`, meta: `Purchase Order · ${p.status}`, tcode: 'ME23N', docId: p.id });
      }
    });
    db.salesOrders.forEach((s) => {
      if (s.id.toLowerCase().includes(q)) {
        hits.push({ label: `SO ${s.id}`, meta: `Sales Order · ${s.status}`, tcode: 'VA03', docId: s.id });
      }
    });
    db.shipments.forEach((sh) => {
      if (sh.id.toLowerCase().includes(q) || sh.vehicleNumber.toLowerCase().includes(q)) {
        hits.push({ label: `${sh.id} (${sh.vehicleNumber})`, meta: `Shipment · ${sh.milestone}`, tcode: 'VT03N', docId: sh.id });
      }
    });
    return hits.slice(0, 10);
  }, [globalQuery, db]);

  const availableSlocs = useMemo(() => {
    if (activePlantId === 'ALL') return [];
    return db.storageLocations.filter((s) => s.plantId === activePlantId);
  }, [db.storageLocations, activePlantId]);

  const handleTCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tcodeInput.trim()) return;
    const ok = navigateToTCode(tcodeInput);
    if (ok) {
      setTcodeInput('');
      setTcodeFocused(false);
    }
  };

  return (
    <header className="h-12 bg-[#1D2D3E] text-white border-b border-[#111C28] px-3 flex items-center justify-between gap-3 shrink-0 z-40 relative">
      {/* Left: Sidebar toggle + SAP S/4HANA Emblem */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-1.5 rounded hover:bg-[#293E54] text-[#D1DBE6] hover:text-white cursor-pointer"
          aria-label="Toggle navigation rail"
        >
          <Menu className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => navigateToModule('control-tower', 'overview', 'SCM01')}
          className="flex items-center gap-2 cursor-pointer text-left"
        >
          {/* Authentic SAP-inspired trapezoid geometric mark */}
          <svg width="36" height="18" viewBox="0 0 36 18" aria-hidden="true" className="shrink-0">
            <polygon points="0,0 36,0 28,18 0,18" fill="#0070F2" />
            <text
              x="4"
              y="13"
              fill="#FFFFFF"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="700"
              fontSize="11"
              letterSpacing="0.5"
            >
              SAP
            </text>
          </svg>
          <span className="font-semibold text-[13.5px] tracking-tight text-white whitespace-nowrap hidden sm:inline">
            S/4HANA SCM
          </span>
        </button>
      </div>

      {/* Center-Left: SAP Command / T-Code Input + Global Search */}
      <div className="flex items-center gap-2 flex-1 max-w-2xl">
        {/* T-Code Command Box */}
        <form onSubmit={handleTCodeSubmit} className="relative w-44 sm:w-52 shrink-0">
          <Terminal className="w-3.5 h-3.5 text-[#8EA4BA] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={tcodeInput}
            onFocus={() => setTcodeFocused(true)}
            onBlur={() => setTimeout(() => setTcodeFocused(false), 180)}
            onChange={(e) => setTcodeInput(e.target.value)}
            placeholder={`T-Code (/n${activeTCode})`}
            aria-label="SAP Transaction Code Command Box"
            className="w-full h-8 pl-8 pr-2.5 bg-[#121F2D] border border-[#3B5168] focus:border-[#4DA1FF] rounded text-[12px] font-mono text-white placeholder-[#8EA4BA] outline-none"
          />
          {tcodeFocused && tcodeSuggestions.length > 0 && (
            <div className="absolute left-0 top-9 w-80 bg-white text-[#1D2D3E] border border-[#C6CFD8] rounded-md shadow-xl z-50 overflow-hidden">
              <div className="px-3 py-1.5 bg-[#F4F6F8] border-b border-[#E3E8EE] text-[11px] font-medium text-[#556B82]">
                Transaction Suggestions (Enter or click)
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-[#EEF1F4]">
                {tcodeSuggestions.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    onMouseDown={() => {
                      navigateToTCode(t.code);
                      setTcodeInput('');
                      setTcodeFocused(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-[#EBF5FF] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-[#1D2D3E] truncate">{t.title}</div>
                      <div className="text-[11px] text-[#556B82] truncate">{t.description}</div>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#0070F2] bg-[#EBF5FF] px-1.5 py-0.5 rounded shrink-0">
                      {t.code}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* T-Code Directory Button */}
        <button
          type="button"
          onClick={() => setTCodeDirectoryOpen(true)}
          className="h-8 px-2.5 bg-[#293E54] hover:bg-[#344E68] border border-[#3B5168] rounded text-[12px] font-medium text-[#E5ECF3] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          title="Open Complete SAP T-Code Directory"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden md:inline">T-Code Directory</span>
        </button>

        {/* Global Search */}
        <div className="relative flex-1 hidden lg:block">
          <Search className="w-3.5 h-3.5 text-[#8EA4BA] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="Search Materials, POs, SOs, Vendors, Shipments..."
            aria-label="Global ERP Search"
            className="w-full h-8 pl-8 pr-3 bg-[#121F2D] border border-[#3B5168] focus:border-[#4DA1FF] rounded text-[12.5px] text-white placeholder-[#8EA4BA] outline-none"
          />
          {searchFocused && globalResults.length > 0 && (
            <div className="absolute left-0 top-9 w-full bg-white text-[#1D2D3E] border border-[#C6CFD8] rounded-md shadow-xl z-50 max-h-72 overflow-y-auto divide-y divide-[#EEF1F4]">
              {globalResults.map((r, i) => (
                <button
                  key={`${r.tcode}-${r.docId}-${i}`}
                  type="button"
                  onMouseDown={() => {
                    navigateToTCode(r.tcode, r.docId ?? null);
                    setGlobalQuery('');
                    setSearchFocused(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#EBF5FF] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#1D2D3E] truncate">{r.label}</div>
                    <div className="text-[11px] text-[#556B82]">{r.meta}</div>
                  </div>
                  <span className="font-mono text-[11px] text-[#0070F2] shrink-0">{r.tcode}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Plant/SLoc Switcher, Notifications, Role, Reset */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Plant Selector */}
        <div className="hidden xl:flex items-center gap-1.5 bg-[#121F2D] border border-[#3B5168] rounded px-2 h-8">
          <Building2 className="w-3.5 h-3.5 text-[#8EA4BA]" />
          <select
            value={activePlantId}
            onChange={(e) => {
              setActivePlantId(e.target.value);
              setActiveSlocId('ALL');
            }}
            aria-label="Active Plant"
            className="bg-transparent text-[12px] font-mono text-white outline-none cursor-pointer"
          >
            <option value="ALL" className="text-[#1D2D3E]">Plant: ALL</option>
            {db.plants.map((p) => (
              <option key={p.id} value={p.id} className="text-[#1D2D3E]">
                {p.id} · {p.city.split(',')[0]}
              </option>
            ))}
          </select>
          {activePlantId !== 'ALL' && (
            <select
              value={activeSlocId}
              onChange={(e) => setActiveSlocId(e.target.value)}
              aria-label="Active Storage Location"
              className="bg-transparent text-[12px] font-mono text-[#A6C8FF] border-l border-[#3B5168] pl-1.5 outline-none cursor-pointer"
            >
              <option value="ALL" className="text-[#1D2D3E]">SLoc: ALL</option>
              {availableSlocs.map((s) => (
                <option key={s.id} value={s.id} className="text-[#1D2D3E]">
                  {s.id} · {s.type}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Exception Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative h-8 px-2 bg-[#293E54] hover:bg-[#344E68] border border-[#3B5168] rounded flex items-center gap-1.5 text-[12px] cursor-pointer"
            aria-label="Exception Notifications"
          >
            <Bell className="w-3.5 h-3.5 text-[#E5ECF3]" />
            <span className="font-mono text-[11px] font-semibold text-white">
              {notifications.length}
            </span>
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-9 w-96 bg-white text-[#1D2D3E] border border-[#C6CFD8] rounded-md shadow-xl z-50 overflow-hidden">
              <div className="px-3.5 py-2.5 bg-[#FAFBFD] border-b border-[#D9DFE6] flex items-center justify-between">
                <span className="text-[13px] font-semibold">Supply Chain Exceptions ({notifications.length})</span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] text-[#0070F2] hover:underline cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF1F4]">
                {notifications.length === 0 ? (
                  <div className="p-4 text-[12.5px] text-[#556B82]">No active exceptions across plants.</div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        navigateToTCode(n.tcode, n.docId ?? null);
                        setNotifOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-[#F5F8FB] flex items-start justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-[#1D2D3E]">{n.title}</div>
                        <div className="text-[11.5px] text-[#556B82] mt-0.5">{n.detail}</div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#0070F2] bg-[#EBF5FF] px-1.5 py-0.5 rounded shrink-0">
                        {n.tcode}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Role Selector */}
        <div className="hidden md:flex items-center gap-1.5 bg-[#121F2D] border border-[#3B5168] rounded px-2 h-8">
          <UserCheck className="w-3.5 h-3.5 text-[#8EA4BA]" />
          <select
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value as UserRole)}
            aria-label="SAP User Role"
            className="bg-transparent text-[12px] text-white outline-none cursor-pointer"
          >
            {ROLES.map((r) => (
              <option key={r} value={r} className="text-[#1D2D3E]">
                {r}
              </option>
            ))}
          </select>
        </div>

        {/* Reset Demo Data */}
        <button
          type="button"
          onClick={resetDemoData}
          title="Reset Demo Data to Initial Factory Seed"
          className="h-8 px-2.5 bg-[#293E54] hover:bg-[#344E68] border border-[#3B5168] rounded text-[12px] text-[#E5ECF3] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset Demo Data</span>
        </button>
      </div>
    </header>
  );
};
