"use client";
import { useAccess } from "./access";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Mail, Pencil, ShieldCheck, UserCheck, UserRound, Users, UserX } from "lucide-react";
import { AccessEditor, type Grants } from "./permissions";
import { Modal } from "./modal";
import { RecordsHeader, RecordsToolbar } from "./records";
import { SectionBack } from "./section-back";
import { Button, TextField } from "./ui";
import styles from "./records.module.css";

const roles = ["Owner", "Salesman", "Accountant"] as const;
const businesses = ["Distribution", "Retail"] as const;
type Role = typeof roles[number];
type Business = typeof businesses[number];
type User = {
  id: number;
  name: string;
  email: string;
  roles: Role[];
  access: Business[];
  active: boolean;
  grants?:Grants;
};

const currentId = 1;
const samples: User[] = [
  { id: currentId, name: "Demo Owner", email: "owner@tradeos.test", roles: ["Owner"], access: [...businesses], active: true },
  { id: 2, grants:{"Distribution/Sales":["View","Create sales order"],"Distribution/Customers":["View"]}, name: "Amit Das", email: "amit@tradeos.test", roles: ["Salesman"], access: ["Distribution"], active: true },
  { id: 3, grants:{"Distribution/Reports":["View","Download PDF"],"Retail/Reports":["View","Print"],"Shared/Overview":["View"]}, name: "Priya Roy", email: "priya@tradeos.test", roles: ["Accountant"], access: [...businesses], active: true },
  { id: 4, name: "Ravi Sen", email: "ravi@tradeos.test", roles: ["Salesman", "Accountant"], access: ["Retail"], active: false },
];

const Context = createContext<{
  users: User[];
  save: (user: User) => void;
} | null>(null);

export function UsersProvider({ children }: { children: ReactNode }) {
  const [users,setUsers] = useState(samples);
  function save(user: User) {
    if (user.id === currentId) return;
    setUsers(rows => user.id ? rows.map(row => row.id === user.id ? user : row)
      : [{ ...user, id: rows.length + 1 }, ...rows]);
  }
  return <Context.Provider value={{ users,save }}>{children}</Context.Provider>;
}

function Choices<T extends string>({ label, options, selected, change }: {
  label: string; options: readonly T[]; selected: T[]; change: (values: T[]) => void;
}) {
  return <fieldset className="min-w-0">
    <legend className="mb-2 text-sm font-semibold">{label}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map(value => {
        const checked = selected.includes(value);
        return <label key={value} className={`flex min-h-11 flex-auto cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm
          ${checked ? "border-blue-300 bg-blue-50 text-blue-900" : "border-slate-200"}`}>
          <input className="size-4 accent-blue-700" type="checkbox" checked={checked}
            onChange={() => change(checked ? selected.filter(item=>item!==value) : [...selected,value])}/>
          {value}
        </label>;
      })}
    </div>
  </fieldset>;
}

function UserForm({ user, close, onSaved }: {
  user?: User; close: () => void; onSaved: (message: string) => void;
}) {
  const { users,save } = useContext(Context)!;
  const {can} = useAccess();
  const [assigned,setAssigned] = useState<Role[]>(user?.roles ?? (can("User Management","Change roles")?[]:["Salesman"]));
  const [access,setAccess] = useState<Business[]>(user?.access ?? []);
  const [error,setError] = useState("");
  const owner = assigned.includes("Owner");
  return <Modal title={user ? "Edit user" : "Add user"} onDismiss={close}>
    <form className="grid gap-4 [&>*]:min-w-0" onChange={()=>setError("")} onSubmit={event=>{
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const name = String(data.get("name")).trim();
      const email = String(data.get("email")).trim().toLowerCase();
      if (users.some(row => row.id !== user?.id && row.email === email)) return setError("This email is already in use.");
      if (!assigned.length) return setError("Select at least one role.");
      if (!owner && !access.length) return setError("Select at least one business.");
      const grants = Object.fromEntries(Object.entries(user?.grants ?? {}).filter(([key])=>
        !owner && (key.startsWith("Shared/") || access.some(scope=>key.startsWith(scope+"/")))));
      save({ grants, id:user?.id ?? 0, name, email, roles:assigned, access:owner ? [...businesses] : access, active:can("User Management","Activate or deactivate")?data.has("active"):user?.active ?? false });
      onSaved(`${name} ${user ? "updated" : "added"}.`);
    }}>
      <TextField id="name" name="name" label="Full name" icon={UserRound} required pattern=".*\S.*"
        maxLength={80} defaultValue={user?.name} placeholder="Enter full name"/>
      <TextField id="email" name="email" label="Email address" icon={Mail} type="email" required
        maxLength={150} defaultValue={user?.email} placeholder="name@example.com"/>
      {can("User Management","Change roles") ? <Choices label="Roles" options={roles} selected={assigned} change={setAssigned}/> : <p>Roles · {assigned.join(", ")}</p>}
      {owner ? <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">Owners have full access to both businesses.</p> :
        <Choices label="Business access" options={businesses} selected={access} change={setAccess}/>}
      <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
        <input name="active" disabled={!can("User Management","Activate or deactivate")} type="checkbox" className="size-4 accent-blue-700" defaultChecked={user?.active ?? true}/>
        Active account
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2 [&>button]:mt-0!">
        <Button variant="secondary" onClick={close}>Cancel</Button>
        <Button type="submit">{user ? "Save changes" : "Add user"}</Button>
      </div>
    </form>
  </Modal>;
}

export function UserManagement() {
  const { users,save } = useContext(Context)!;
  const {can,preview,start} = useAccess();
  const [permissions,setPermissions] = useState<User>();
  const [editor,setEditor] = useState<User | "new" | null>(null);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("all");
  const [message,setMessage] = useState("");
  const active = users.filter(user=>user.active).length;
  const search = query.trim().toLowerCase();
  const visible = users.filter(user =>
    (filter==="all" || filter===(user.active?"Active":"Inactive") || [...user.roles,...user.access].some(value=>value===filter)) &&
    [user.name,user.email,...user.roles,...user.access].some(value=>value.toLowerCase().includes(search)));
  function reset() { setQuery(""); setFilter("all"); }

  return <main className={`container-width ${styles.page}`}>
    <SectionBack />
    <RecordsHeader allowAdd={can("User Management","Add user")} title="User Management" addLabel="Add user" onAdd={()=>setEditor("new")} summary={[
      { label:"Total users", value:users.length, icon:Users },
      { label:"Active", value:active, icon:UserCheck },
      { label:"Inactive", value:users.length-active, icon:UserX },
    ]}/>
    <section className={styles.panel} aria-label="User accounts">
      <RecordsToolbar searchLabel="Search users" placeholder="Name, email or role" query={query} setQuery={setQuery}
        filterLabel="Filter users" filter={filter} setFilter={setFilter}
        options={{ all:"All users", ...Object.fromEntries(["Active","Inactive",...roles,...businesses].map(value=>[value,value])) }}/>
      <p role="status" className="px-5 text-sm text-emerald-800 not-empty:pb-3">{message}</p>
      {visible.length ? <table className={styles.table} aria-label="Users">
        <thead><tr>{["User","Roles","Business access","Status","Permissions","Edit"].map(label=>
          <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{visible.map(user=><tr key={user.id}>
          <th scope="row">{user.name}{user.id===currentId && <span className="text-xs text-blue-700"> (You)</span>}
            <small>{user.email}</small></th>
          <td data-label="Roles">{user.roles.join(", ")}</td>
          <td data-label="Business access">{user.access.length===2 ? "Both businesses" : user.access[0]}</td>
          <td data-label="Status"><span className={`rounded-full px-2 py-1 text-xs font-medium ${user.active
            ? "bg-teal-50 text-teal-800" : "bg-slate-100 text-slate-600"}`}>{user.active?"Active":"Inactive"}</span></td>
          <td data-label="Permissions">{user.roles.includes("Owner") ? "Full access" :
            <div className="flex flex-wrap justify-end gap-2">
            {can("User Management","Manage access") && <Button variant="secondary" aria-label={"Manage access for "+user.name} onClick={()=>setPermissions(user)}>Manage access</Button>}
            {!preview && user.active && <Button variant="secondary" aria-label={"Preview "+user.name} onClick={()=>start(user)}>Preview</Button>}
            </div>}
          </td>
          <td>{user.id===currentId ?
            <span className="inline-flex size-11 items-center justify-center text-blue-700" title="Current owner · Full access">
              <ShieldCheck size={18} aria-label="Current owner"/>
            </span> :
            can("User Management","Edit user") && <Button variant="icon" aria-label={`Edit ${user.name}`} onClick={()=>setEditor(user)}><Pencil size={16}/></Button>}
          </td>
        </tr>)}</tbody>
      </table> : <div className="grid justify-items-center gap-3 p-8 text-sm">
        No matching users.
        <Button variant="secondary" onClick={reset}>Clear filters</Button>
      </div>}
    </section>
    <p className="mt-4 text-sm text-slate-600">Demo only. Assign actions under Manage access. Preview applies the selected actions to this demo. Changes reset on refresh.</p>
    {permissions && <AccessEditor name={permissions.name} access={permissions.access} initial={permissions.grants ?? {}}
      close={()=>setPermissions(undefined)} save={grants=>{
        save({...permissions,grants});setMessage("Access saved for "+permissions.name+".");setPermissions(undefined);
      }}/>}
    {editor && <UserForm user={editor==="new"?undefined:editor} close={()=>setEditor(null)} onSaved={text=>{
      setMessage(text); reset(); setEditor(null);
    }}/>}
  </main>;
}
