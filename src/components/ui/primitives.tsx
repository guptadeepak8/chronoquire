"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { getDaysOverdue } from "@/lib/invoice-helpers";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "darkPrimary" | "darkSecondary";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#18181B] text-[#FAFAFA] border border-[#18181B] hover:bg-[#27272A] hover:border-[#27272A] disabled:opacity-50",
  secondary:
    "bg-[#FFFFFF] text-[#18181B] border border-[#D4D4D8] hover:bg-[#F4F4F5] hover:border-[#A1A1AA] disabled:opacity-50",
  ghost:
    "bg-transparent text-[#3F3F46] border border-transparent hover:bg-[#E4E4E7]/70 hover:text-[#18181B] disabled:opacity-50",
  danger:
    "bg-[#FFFFFF] text-[#18181B] border border-[#D4D4D8] hover:bg-[#18181B] hover:text-[#FAFAFA] hover:border-[#18181B] disabled:opacity-50",
  darkPrimary:
    "bg-[#FAFAFA] text-[#18181B] border border-[#FAFAFA] hover:bg-[#E4E4E7] disabled:opacity-50",
  darkSecondary:
    "bg-[#27272A] text-[#FAFAFA] border border-[#3F3F46] hover:bg-[#3F3F46] disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm font-medium",
  md: "h-10 px-4 text-sm font-medium",
  lg: "h-11 px-6 text-[15px] font-medium",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#18181B] ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}

export function Input({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-10 w-full rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#18181B] focus:outline-none disabled:bg-[#FAFAFA] disabled:text-[#71717A] ${className}`}
      {...props}
    />
  );
}

export function Select({
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`h-10 w-full rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none disabled:bg-[#FAFAFA] disabled:text-[#71717A] ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#18181B] focus:outline-none disabled:bg-[#FAFAFA] disabled:text-[#71717A] ${className}`}
      {...props}
    />
  );
}

export function Label({
  children,
  htmlFor,
  className = "",
}: {
  children: React.ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={`block text-xs font-medium text-[#3F3F46] mb-1.5 ${className}`}
    >
      {children}
    </label>
  );
}

export function InvoiceStatusIndicator({
  status,
  dueDate,
}: {
  status: "DRAFT" | "SENT" | "PAID";
  dueDate?: Date | string | null;
}) {
  if (status === "PAID") {
    return (
      <span className="inline-block border-b-2 border-[#18181B] pb-0.5 font-mono text-xs font-semibold tracking-wide text-[#18181B] uppercase">
        Paid
      </span>
    );
  }
  if (status === "SENT") {
    const overdueDays = dueDate ? getDaysOverdue(dueDate) : 0;
    if (overdueDays > 0) {
      return (
        <span className="inline-block border-b-2 border-[#18181B] bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-xs font-semibold tracking-wide text-[#18181B] uppercase tabular-nums">
          Overdue · {overdueDays}d
        </span>
      );
    }
    return (
      <span className="inline-block border-b border-[#71717A] pb-0.5 font-mono text-xs font-medium tracking-wide text-[#3F3F46] uppercase">
        Sent
      </span>
    );
  }
  return (
    <span className="inline-block font-mono text-xs font-medium tracking-wide text-[#71717A] uppercase">
      Draft
    </span>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="hidden sm:inline-flex items-center justify-center rounded border border-[#3F3F46] bg-[#27272A] px-1.5 py-0.5 font-mono text-[11px] leading-none text-[#A1A1AA]">
      {children}
    </kbd>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-md border border-[#D4D4D8] bg-[#FFFFFF]`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-[#18181B]">{title}</h2>
            {description && <p className="mt-1 text-sm text-[#52525B]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
