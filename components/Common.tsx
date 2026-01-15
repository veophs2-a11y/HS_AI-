
import React from 'react';

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-6 ${className}`}>
    {children}
  </div>
);

export const Button: React.FC<{ 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'; 
  children: React.ReactNode; 
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
}> = ({ onClick, variant = 'primary', children, className = "", disabled, type = 'button' }) => {
  const baseStyles = "px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center space-x-2 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200",
    secondary: "bg-slate-900 text-white hover:bg-slate-800",
    outline: "border-2 border-slate-200 text-slate-700 hover:bg-slate-50",
    ghost: "text-slate-600 hover:bg-slate-100"
  };

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${baseStyles} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

export const Input: React.FC<{ 
  label: string; 
  placeholder?: string; 
  value: string; 
  onChange: (val: string) => void;
  type?: string;
}> = ({ label, placeholder, value, onChange, type = "text" }) => (
  <div className="space-y-1.5">
    <label className="text-sm font-semibold text-slate-700">{label}</label>
    <input 
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-slate-50/50"
    />
  </div>
);

export const TextArea: React.FC<{ 
  label: string; 
  placeholder?: string; 
  value: string; 
  onChange: (val: string) => void;
}> = ({ label, placeholder, value, onChange }) => (
  <div className="space-y-1.5">
    <label className="text-sm font-semibold text-slate-700">{label}</label>
    <textarea 
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={3}
      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-slate-50/50 resize-none"
    />
  </div>
);

export const StepIndicator: React.FC<{ currentStep: number; steps: string[] }> = ({ currentStep, steps }) => (
  <div className="flex items-center justify-center space-x-4 mb-8">
    {steps.map((step, idx) => (
      <React.Fragment key={idx}>
        <div className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
            idx + 1 <= currentStep ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
          }`}>
            {idx + 1}
          </div>
          <span className={`text-[10px] mt-1 font-medium ${idx + 1 <= currentStep ? 'text-blue-600' : 'text-slate-400'}`}>
            {step}
          </span>
        </div>
        {idx < steps.length - 1 && (
          <div className={`w-12 h-0.5 ${idx + 1 < currentStep ? 'bg-blue-600' : 'bg-slate-200'}`} />
        )}
      </React.Fragment>
    ))}
  </div>
);
