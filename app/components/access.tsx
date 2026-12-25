"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { businessLinks, isBusiness } from "../business";
import { sections } from "../mock";
import type { Grants } from "./permissions";
import { SectionBack } from "./section-back";
import { Button } from "./ui";

type Preview = { name:string; access:string[]; grants?:Grants };
const Context = createContext<{preview?:Preview; start:(user:Preview)=>void} | null>(null);

export function AccessProvider({children}:{children:ReactNode}) {
  const [preview,setPreview] = useState<Preview>();
  const router = useRouter();
  function start(user:Preview) {
    setPreview(user);
    router.push("/launcher");
  }
  return <Context.Provider value={{preview,start}}>
    {preview && <div className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 bg-amber-100 p-2 text-sm">
      Preview · {preview.name}
      <Button variant="secondary" onClick={()=>{setPreview(undefined);router.push("/users");}}>Exit preview</Button>
    </div>}
    <RouteAccess>{children}</RouteAccess>
  </Context.Provider>;
}

export function useAccess() {
  const {preview,start} = useContext(Context)!;
  const [,section,slug=""] = usePathname().split("/");
  function can(module:string,action="View",scope=section) {
    if (!preview) return true;
    const business = scope==="distribution"?"Distribution":scope==="retail"?"Retail":"Shared";
    if (business!=="Shared" && !preview.access.includes(business)) return false;
    return !!preview.grants?.[business+"/"+module]?.includes(action);
  }
  function destination(id:string) {
    if (!preview) return "/"+id;
    if (!isBusiness(id)) return can(sections.find(s=>s.id===id)?.name ?? "","View","shared") ? "/"+id : "";
    const first = businessLinks(id).find(link=>can(link.label,"View",id));
    return first ? "/"+id+(first.slug?"/"+first.slug:"") : "";
  }
  return {preview,can,section,slug,destination,start};
}

function RouteAccess({children}:{children:ReactNode}) {
  const {preview,can,section,slug,destination} = useAccess();
  if (!preview) return children;
  if (section==="launcher" && !sections.some(s=>destination(s.id))) return <main className="container-width py-10">No modules assigned.</main>;
  if (!sections.some(s=>s.id===section)) return children;
  const allowed = isBusiness(section) ? can(businessLinks(section).find(l=>l.slug===slug)?.label ?? "") : destination(section);
  return allowed ? children : <main className="container-width py-10"><SectionBack/><p>This module is unavailable in this preview.</p></main>;
}
