import Image from "next/image";
import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function Brand() {
  return <Image src="/logo.png" className="brand" alt="TradeOS" width={180} height={60} unoptimized loading="eager" />;
}

type ButtonProps = ComponentProps<"button"> & { variant?: "primary" | "secondary" | "icon" };

export function Button({ variant = "primary", type = "button", ...props }: ButtonProps) {
  return <button className={`button ${variant}`} type={type} {...props} />;
}

type FieldProps = ComponentProps<"input"> & {
  label: string;
  id: string;
  icon: LucideIcon;
  trailing?: ReactNode;
};

export function TextField({ label, id, icon: Icon, trailing, ...input }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <Icon size={18} aria-hidden />
        <input id={id} {...input} />
        {trailing}
      </div>
    </div>
  );
}
