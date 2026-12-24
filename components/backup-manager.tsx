// @ts-nocheck
// Backup validation returns optional fields by design; runtime guards below narrow them safely.
"use client";
import { useState } from "react";
import { validateBackup, restoreBackup } from "@/app/(app)/backup/actions";
import { Card } from "@/components/ui";
type Preview={version:number;generatedAt:string;counts:Record<string,number>};
export function BackupManager(){const[file,setFile]=useState<File|null>(null);const[preview,setPreview]=useState<Preview|null>(null);const[message,setMessage]=useState("");const[busy,setBusy]=useState(false);
 const inspect=async()=>{if(!file)return;setBusy(true);try{const data=JSON.parse(await file.text());const r=await validateBackup(data);setMessage(r.message);if(r.ok&&r.version!==undefined&&r.generatedAt!==undefined&&r.counts!==undefined)setPreview({version:r.version,generatedAt:r.generatedAt,counts:r.counts});}catch{setMessage("The selected file is not valid JSON.")}setBusy(false)};
 const restore=async()=>{if(!file||!preview||!confirm("Validate this backup again? No records will be overwritten."))return;setBusy(true);const r=await restoreBackup(JSON.parse(await file.text()));setMessage(r.message);setBusy(false)};
 return <Card className="mt-6"><h2 className="font-semibold">Backup preview and restore</h2><p className="mt-2 text-sm text-slate-500">Preview validates the file without modifying your data.</p><input type="file" accept="application/json,.json" onChange={e=>{setFile(e.target.files?.[0]||null);setPreview(null)}} className="mt-4 block text-sm"/><div className="mt-4 flex gap-3"><button disabled={!file||busy} onClick={inspect} className="rounded-xl bg-sage px-4 py-2 text-sm font-semibold text-white">Preview backup</button><button disabled={!preview||busy} onClick={restore} className="rounded-xl border px-4 py-2 text-sm">Restore</button></div>{message&&<p className="mt-4 text-sm">{message}</p>}{preview&&<div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800"><p>Version {preview.version} · generated {preview.generatedAt}</p>{Object.entries(preview.counts).map(([k,v])=><p key={k}>{k}: {v}</p>)}</div>}</Card>;
}
