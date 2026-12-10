"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/form";
import { Modal } from "./modal";
import { buttonClass, cn, Notice } from "./ui";

export function SubmitButton({
  children,
  pendingText = "Memproses…",
  variant = "primary",
  className,
  disabled,
  name,
  value,
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "soft" | "danger";
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const off = pending || disabled;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={off}
      aria-disabled={off}
      className={cn(
        buttonClass(off && variant === "primary" ? "disabled" : variant, className),
        off && variant !== "primary" && "cursor-not-allowed opacity-60",
      )}
    >
      {pending ? pendingText : children}
    </button>
  );
}

/**
 * Tombol kirim yang meminta konfirmasi lebih dahulu lewat dialog, untuk aksi yang tidak dapat dibatalkan.
 * Tombol kirim asli disembunyikan dan dijalankan setelah pengguna menekan konfirmasi, sehingga validasi
 * formulir (onSubmit) dan nama/nilai tombol tetap berlaku.
 */
export function ConfirmSubmitButton({
  children,
  confirmTitle,
  confirmText,
  confirmLabel = "Ya, lanjutkan",
  pendingText = "Memproses…",
  variant = "primary",
  className,
  disabled,
  name,
  value,
  ready = true,
  requireField,
  confirmTone,
}: {
  children: ReactNode;
  confirmTitle: string;
  confirmText: ReactNode;
  confirmLabel?: string;
  pendingText?: string;
  variant?: "primary" | "secondary" | "soft" | "danger";
  className?: string;
  disabled?: boolean;
  name?: string;
  value?: string;
  /** false: lewati dialog dan kirim langsung agar pesan validasi formulir tampil. */
  ready?: boolean;
  /** Nama isian yang harus terisi sebelum dialog tampil; bila kosong, kirim langsung agar pesan validasi tampil. */
  requireField?: string;
  /** Warna tombol konfirmasi di dialog; bawaan mengikuti variant. */
  confirmTone?: "primary" | "danger";
}) {
  const [open, setOpen] = useState(false);
  const real = useRef<HTMLButtonElement>(null);
  const { pending } = useFormStatus();
  const off = pending || disabled;

  const submit = () => real.current?.form?.requestSubmit(real.current);
  const onClick = () => {
    const form = real.current?.form;
    const field = requireField ? (form?.elements.namedItem(requireField) as HTMLInputElement | null) : null;
    if (!ready || (requireField && !field?.value.trim())) return submit();
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={off}
        aria-disabled={off}
        className={cn(
          buttonClass(off && variant === "primary" ? "disabled" : variant, className),
          off && variant !== "primary" && "cursor-not-allowed opacity-60",
        )}
      >
        {pending ? pendingText : children}
      </button>
      <button ref={real} type="submit" name={name} value={value} hidden tabIndex={-1} aria-hidden="true" />
      {open ? (
        <Modal
          title={confirmTitle}
          width="max-w-[34rem]"
          onClose={() => setOpen(false)}
          footer={
            <>
              <button type="button" onClick={() => setOpen(false)} className={buttonClass("secondary")}>
                Batal
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  setOpen(false);
                  submit();
                }}
                className={buttonClass(confirmTone ?? (variant === "secondary" ? "primary" : variant))}
              >
                {confirmLabel}
              </button>
            </>
          }
        >
          <p className="text-[1.2rem] leading-relaxed text-ink">{confirmText}</p>
        </Modal>
      ) : null}
    </>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.error || state.ok) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [state]);
  if (!state.error && !state.ok) return null;
  return (
    <div ref={ref}>
      <Notice tone={state.error ? "danger" : "ok"} className="py-3">
        {state.error ?? state.ok}
      </Notice>
    </div>
  );
}

/** Client wrapper that lets a Server Component render a form around a Server Action. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      <div className="mt-4 empty:hidden">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
