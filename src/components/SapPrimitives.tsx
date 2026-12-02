import React from 'react';
import { X } from 'lucide-react';

export const StatusLabel: React.FC<{
  tone: 'positive' | 'warning' | 'negative' | 'info' | 'neutral';
  children: React.ReactNode;
}> = ({ tone, children }) => {
  const styles: Record<typeof tone, string> = {
    positive: 'text-[#107E3E] bg-[#F1FDF6] border-[#BCE3CB]',
    warning: 'text-[#B35900] bg-[#FFF8ED] border-[#F6D5A9]',
    negative: 'text-[#BB0000] bg-[#FFF0F0] border-[#F5BDBD]',
    info: 'text-[#0064D9] bg-[#EBF5FF] border-[#B8D9FC]',
    neutral: 'text-[#475E75] bg-[#F4F6F8] border-[#D9DFE6]',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium border rounded whitespace-nowrap ${styles[tone]}`}
    >
      {children}
    </span>
  );
};

export const TCodeBadge: React.FC<{
  code: string;
  onClick?: () => void;
}> = ({ code, onClick }) => {
  const cls =
    'font-mono text-[11px] font-semibold tracking-tight px-1.5 py-0.5 rounded border border-[#D0D8E2] bg-[#F4F6F8] text-[#1D2D3E] whitespace-nowrap';
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${cls} hover:border-[#0070F2] hover:text-[#0070F2] hover:bg-[#EBF5FF] transition-colors cursor-pointer`}
      >
        {code}
      </button>
    );
  }
  return <span className={cls}>{code}</span>;
};

export const FioriObjectHeader: React.FC<{
  tcode: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  tabs?: Array<{ id: string; label: string; tcode: string; count?: number }>;
  activeTab?: string;
  onTabChange?: (id: string, tcode: string) => void;
}> = ({ tcode, title, subtitle, actions, tabs, activeTab, onTabChange }) => {
  return (
    <div className="bg-white border-b border-[#D9DFE6] px-6 pt-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <TCodeBadge code={tcode} />
            <h1 className="text-[19px] font-semibold text-[#1D2D3E] tracking-tight truncate">
              {title}
            </h1>
          </div>
          <p className="text-[12.5px] text-[#556B82] mt-1">{subtitle}</p>
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
      </div>

      {tabs && tabs.length > 0 && onTabChange && (
        <div className="flex items-center gap-1 overflow-x-auto -mb-px">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id, tab.tcode)}
                className={`px-3.5 py-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'border-[#0070F2] text-[#0070F2]'
                    : 'border-transparent text-[#556B82] hover:text-[#1D2D3E] hover:border-[#BCC5CF]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] text-[#556B82]">({tab.tcode})</span>
                {typeof tab.count === 'number' && (
                  <span className="font-mono text-[11px] text-[#1D2D3E] bg-[#EEF1F4] px-1.5 py-0.2 rounded">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const FioriModal: React.FC<{
  open: boolean;
  title: string;
  tcode?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}> = ({ open, title, tcode, onClose, children, wide }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D2D3E]/45 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`bg-white border border-[#D9DFE6] rounded-md shadow-xl w-full ${
          wide ? 'max-w-3xl' : 'max-w-xl'
        } max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D9DFE6] bg-[#FAFBFD] rounded-t-md">
          <div className="flex items-center gap-2.5">
            {tcode && <TCodeBadge code={tcode} />}
            <h2 className="text-[15px] font-semibold text-[#1D2D3E]">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#556B82] hover:text-[#1D2D3E] hover:bg-[#EAEFF4] rounded cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const FioriButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'secondary', size = 'md', className = '', children, ...rest }) => {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed';
  const sizing = size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3.5 py-1.5 text-[13px]';
  const variants = {
    primary: 'bg-[#0070F2] text-white hover:bg-[#0057C2] border border-[#0070F2]',
    secondary: 'bg-white text-[#0070F2] border border-[#BCC5CF] hover:bg-[#F5F8FB] hover:border-[#0070F2]',
    ghost: 'bg-transparent text-[#354A5F] hover:bg-[#EAEFF4] border border-transparent',
    danger: 'bg-[#BB0000] text-white hover:bg-[#990000] border border-[#BB0000]',
  };
  return (
    <button type="button" className={`${base} ${sizing} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
};

export function statusTone(status: string): 'positive' | 'warning' | 'negative' | 'info' | 'neutral' {
  const s = status.toLowerCase();
  if (
    s.includes('released') ||
    s.includes('confirmed') ||
    s.includes('delivered') ||
    s.includes('posted') ||
    s.includes('verified') ||
    s.includes('active') ||
    s.includes('sufficient') ||
    s.includes('awarded') ||
    s.includes('billed') ||
    s.includes('accept')
  ) {
    return 'positive';
  }
  if (
    s.includes('blocked') ||
    s.includes('delayed') ||
    s.includes('critical') ||
    s.includes('rejected') ||
    s.includes('reject') ||
    s.includes('detention') ||
    s.includes('high -')
  ) {
    return 'negative';
  }
  if (
    s.includes('pending') ||
    s.includes('partially') ||
    s.includes('below') ||
    s.includes('watch') ||
    s.includes('audit') ||
    s.includes('counted') ||
    s.includes('quoted') ||
    s.includes('results')
  ) {
    return 'warning';
  }
  if (s.includes('open') || s.includes('created') || s.includes('planned') || s.includes('transit')) {
    return 'info';
  }
  return 'neutral';
}
