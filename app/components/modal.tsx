"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./ui";

export function Modal({ title, onDismiss, children, wide = false }: {
  wide?: boolean;
  title: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} onCancel={onDismiss} aria-label={title}
      className={`m-auto w-[92%] ${wide ? "max-w-2xl" : "max-w-md"} max-h-[92dvh] overflow-auto rounded-2xl p-5 sm:p-6 text-inherit backdrop:bg-slate-950/40`}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Button variant="icon" aria-label="Close" onClick={onDismiss}><X size={19} /></Button>
      </div>
      {children}
    </dialog>
  );
}
