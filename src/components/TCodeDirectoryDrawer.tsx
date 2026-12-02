import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { TCODE_REGISTRY } from '../data/tcodeRegistry';
import { SapModuleId } from '../types/sap';

const MODULE_LABELS: Record<SapModuleId, string> = {
  'control-tower': '1. Executive SCM Control Tower',
  'master-data': '2. Master Data Management',
  procurement: '3. Materials Management (MM / P2P)',
  inventory: '4. Inventory & Warehouse (IM / WM)',
  sales: '5. Sales & Distribution (SD / O2C)',
  transportation: '6. Transportation Management (TM)',
  mrp: '7. Demand Planning & MRP',
  quality: '8. Quality Management (QM)',
  'document-flow': '9. Visual Document Flow (VBFA)',
};

export const TCodeDirectoryDrawer: React.FC = () => {
  const { tcodeDirectoryOpen, setTCodeDirectoryOpen, navigateToTCode } = useSap();
  const [filter, setFilter] = useState('');

  const grouped = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const filtered = TCODE_REGISTRY.filter(
      (t) =>
        !q ||
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
    const map = new Map<SapModuleId, typeof filtered>();
    for (const item of filtered) {
      const arr = map.get(item.module) ?? [];
      arr.push(item);
      map.set(item.module, arr);
    }
    return Array.from(map.entries());
  }, [filter]);

  if (!tcodeDirectoryOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1D2D3E]/40">
      <div className="w-full max-w-lg bg-white h-full border-l border-[#D9DFE6] shadow-2xl flex flex-col">
        <div className="px-5 py-4 bg-[#1D2D3E] text-white flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold">SAP S/4HANA T-Code Directory</h2>
            <p className="text-[12px] text-[#A8BACB]">
              Click any transaction code to launch or type <span className="font-mono">/nCODE</span> in the command bar
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTCodeDirectoryOpen(false)}
            className="p-1.5 rounded hover:bg-[#293E54] cursor-pointer"
            aria-label="Close T-Code Directory"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 border-b border-[#D9DFE6] bg-[#FAFBFD]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#556B82] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter T-Codes (e.g. ME21N, MIGO, VA01, MD04)..."
              className="w-full pl-9 pr-3 py-1.5 text-[13px] bg-white border border-[#C6CFD8] rounded outline-none focus:border-[#0070F2]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {grouped.map(([modId, items]) => (
            <div key={modId}>
              <h3 className="text-[12.5px] font-semibold text-[#1D2D3E] pb-1.5 border-b border-[#E3E8EE] mb-2">
                {MODULE_LABELS[modId]}
              </h3>
              <div className="space-y-1">
                {items.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    onClick={() => {
                      navigateToTCode(t.code);
                      setTCodeDirectoryOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded border border-transparent hover:border-[#B8D9FC] hover:bg-[#EBF5FF] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-semibold text-[#0070F2] w-14 shrink-0">
                          {t.code}
                        </span>
                        <span className="text-[13px] font-medium text-[#1D2D3E] truncate">
                          {t.title}
                        </span>
                      </div>
                      <div className="text-[11.5px] text-[#556B82] pl-16 truncate">
                        {t.description}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#556B82] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
