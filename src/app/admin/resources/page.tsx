"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getResources, createResource, updateResource, deleteResource } from "@/app/actions/resource-actions";
import { getAllHalls } from "@/app/actions/hall-actions";
import { Monitor, Plus, Pencil, Trash2, Search, RefreshCw, Wifi, Lightbulb, Music } from "lucide-react";

const resourceTypes = ["projector", "led_screen", "audio_system", "furniture", "lighting", "other"];
const statusColors: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  AVAILABLE: "default", IN_USE: "secondary", MAINTENANCE: "outline", RETIRED: "destructive",
};
const typeIcons: Record<string, any> = {
  projector: Monitor, led_screen: Monitor, audio_system: Music, furniture: Lightbulb, lighting: Lightbulb, other: Wifi,
};

type Resource = { id: string; name: string; type: string; description: string | null; quantity: number; status: string; hallId: string | null; hall?: { id: string; name: string } | null };

export default function AdminResourcesPage() {
  const { toast } = useToast();
  const [resources, setResources] = useState<Resource[]>([]);
  const [halls, setHalls] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState(""); const [type, setType] = useState("projector"); const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1"); const [status, setStatus] = useState("AVAILABLE"); const [hallId, setHallId] = useState("");

  const fetchData = async () => {
    setLoading(true);
    const [res, hallsRes] = await Promise.all([getResources(), getAllHalls()]);
    if (res.success) setResources(res.resources as any);
    if (hallsRes.success) setHalls(hallsRes.halls.map((h: any) => ({ id: h.id, name: h.name })));
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditing(null); setName(""); setType("projector"); setDescription(""); setQuantity("1"); setStatus("AVAILABLE"); setHallId("");
    setDialogOpen(true);
  };

  const openEdit = (r: Resource) => {
    setEditing(r); setName(r.name); setType(r.type); setDescription(r.description || ""); setQuantity(r.quantity.toString()); setStatus(r.status); setHallId(r.hallId || "");
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const data = { name, type: type as any, description: description || undefined, quantity: Number(quantity), status: status as any, hallId: hallId || undefined };
    const res = editing ? await updateResource(editing.id, data) : await createResource(data);
    setSubmitting(false);
    if (res.success) { toast({ title: editing ? "Updated" : "Created" }); setDialogOpen(false); fetchData(); }
    else { toast({ variant: "destructive", title: "Error", description: res.error }); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteResource(deleteTarget);
    if (res.success) { toast({ title: "Deleted" }); setDeleteTarget(null); fetchData(); }
    else { toast({ variant: "destructive", title: "Error", description: res.error }); }
  };

  const filtered = resources.filter(r => {
    if (filterType !== "all" && r.type !== filterType) return false;
    if (filterStatus !== "all" && r.status !== filterStatus) return false;
    return r.name.toLowerCase().includes(search.toLowerCase());
  });

  const Icon = (type: string) => typeIcons[type] || Monitor;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div><h1 className="text-3xl font-bold">Resources</h1><p className="text-muted-foreground mt-1">{resources.length} total items</p></div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Add Resource</Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-9 h-9" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Select value={filterType} onValueChange={setFilterType}><SelectTrigger className="w-[160px] h-9"><SelectValue /></SelectTrigger><SelectContent>{["all", ...resourceTypes].map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}</SelectContent></Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}><SelectTrigger className="w-[140px] h-9"><SelectValue /></SelectTrigger><SelectContent>{["all", "AVAILABLE", "IN_USE", "MAINTENANCE", "RETIRED"].map(s => <SelectItem key={s} value={s}>{s.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}</SelectContent></Select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-24" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-16 text-center"><Monitor className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" /><p className="text-muted-foreground">No resources found</p></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(r => {
            const ResIcon = Icon(r.type);
            return (
              <Card key={r.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center"><ResIcon className="h-4.5 w-4.5 text-primary" /></div>
                      <div>
                        <p className="font-semibold text-sm">{r.name}</p>
                        <p className="text-xs text-muted-foreground">{r.type.replace(/_/g, " ")} · qty: {r.quantity}</p>
                      </div>
                    </div>
                    <Badge variant={statusColors[r.status] || "outline"} className="text-[10px]">{r.status.replace(/_/g, " ")}</Badge>
                  </div>
                  {r.description && <p className="text-xs text-muted-foreground line-clamp-1 mb-1">{r.description}</p>}
                  {r.hall && <p className="text-xs text-muted-foreground">📍 {r.hall.name}</p>}
                  <div className="flex gap-1.5 mt-2">
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => openEdit(r)}><Pencil className="h-3 w-3 mr-1" /> Edit</Button>
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => setDeleteTarget(r.id)}><Trash2 className="h-3 w-3" /></Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Resource" : "Add Resource"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Resource name *" />
            <div className="grid grid-cols-2 gap-3">
              <Select value={type} onValueChange={setType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{resourceTypes.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}</SelectContent></Select>
              <Input type="number" min={1} value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="Qty" />
            </div>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} placeholder="Description (optional)" />
            <div className="grid grid-cols-2 gap-3">
              <Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["AVAILABLE", "IN_USE", "MAINTENANCE", "RETIRED"].map(s => <SelectItem key={s} value={s}>{s.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}</SelectItem>)}</SelectContent></Select>
              <Select value={hallId} onValueChange={setHallId}><SelectTrigger><SelectValue placeholder="Assign to venue" /></SelectTrigger><SelectContent><SelectItem value="">None</SelectItem>{halls.map(h => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent></Select>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit} disabled={submitting || !name}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete Resource?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-destructive">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
