import { InputHTMLAttributes, SelectHTMLAttributes, forwardRef, ReactNode, HTMLAttributes } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }>(
  ({ label, error, className = "", id, ...props }, ref) => (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={`tap-target w-full rounded-lg border px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-500 ${
          error ? "border-emergency-500" : "border-gray-300"
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-emergency-600">{error}</p>}
    </div>
  )
);
Input.displayName = "Input";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { label?: string }>(
  ({ label, className = "", id, children, ...props }, ref) => (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <select ref={ref} id={id} className={`tap-target w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-brand-500 ${className}`} {...props}>
        {children}
      </select>
    </div>
  )
);
Select.displayName = "Select";

export function Card({ children, className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${className}`} {...props}>
      {children}
    </div>
  );
}

const badgeColors: Record<string, string> = {
  gray: "bg-gray-100 text-gray-700",
  green: "bg-brand-100 text-brand-800",
  blue: "bg-care-100 text-care-800",
  red: "bg-emergency-100 text-emergency-700",
  amber: "bg-amber-100 text-amber-800",
};

export function Badge({ children, color = "gray" }: { children: ReactNode; color?: keyof typeof badgeColors }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeColors[color]}`}>{children}</span>;
}

export function Alert({ variant = "info", children }: { variant?: "info" | "warning" | "error" | "success"; children: ReactNode }) {
  const styles: Record<string, string> = {
    info: "bg-care-50 text-care-800 border-care-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    error: "bg-emergency-50 text-emergency-700 border-emergency-200",
    success: "bg-brand-50 text-brand-800 border-brand-200",
  };
  return <div className={`rounded-lg border px-4 py-3 text-sm ${styles[variant]}`}>{children}</div>;
}
