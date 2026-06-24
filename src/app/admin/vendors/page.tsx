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
import { getVendors, createVendor, updateVendor, deleteVendor } from "@/app/actions/vendor-actions";
import { Star, Plus, Pencil, Trash2, Search, RefreshCw, Phone, Mail, MapPin, Building2 } from "lucide-react";

const vendorTypes = ["catering", "decorator", "event_partner", "security", "transport", "photography", "other"];
const typeLabels: Record<string, string> = { catering: "Catering", decorator: "Decorator", event_partner: "Event Partner", security: "Security", transport: "Transport", photography: "Photography", other: "Other" };
const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = { ACTIVE: "default", INACTIVE: "secondary", BLACKLISTED: "destructive" };

type Vendor = { id: string; name: string; type: string; contactName: string | null; email: string | null; phone: string | null; address: string | null; description: string | null; rating: number | null; status: string; notes: string | null };

export default function AdminVendorsPage() {
  const { toast } = useToast();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState(""); const [type, setType] = useState("catering"); const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState(""); const [phone, setPhone] = useState(""); const [address, setAddress] = useState("");
  const [description, setDescription] = useState(""); const [rating, setRating] = useState(""); const [status, setStatus] = useState("ACTIVE"); const [notes, setNotes] = useState("");

  const fetchData = async () => {
    setLoading(true);
    const res = await getVendors();
    if (res.success) setVendors(res.vendors as any);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditing(null); setName(""); setType("catering"); setContactName(""); setEmail(""); setPhone(""); setAddress("");
    setDescription(""); setRating(""); setStatus("ACTIVE"); setNotes("");
    setDialogOpen(true);
  };

  const openEdit = (v: Vendor) => {
    setEditing(v); setName(v.name); setType(v.type); setContactName(v.contactName || ""); setEmail(v.email || "");
    setPhone(v.phone || ""); setAddress(v.address || ""); setDescription(v.description || ""); setRating(v.rating?.toString() || "");
    setStatus(v.status); setNotes(v.notes || "");
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const data = { name, type: type as any, contactName: contactName || undefined, email: email || undefined, phone: phone || undefined, address: address || undefined, description: description || undefined, rating: rating ? Number(rating) : undefined, status: status as any, notes: notes || undefined };
    const res = editing ? await updateVendor(editing.id, data) : await createVendor(data);
    setSubmitting(false);
    if (res.success) { toast({ title: editing ? "Updated" : "Created" }); setDialogOpen(false); fetchData(); }
    else { toast({ variant: "destructive", title: "Error", description: res.error }); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteVendor(deleteTarget);
    if (res.success) { toast({ title: "Deleted" }); setDeleteTarget(null); fetchData(); }
    else { toast({ variant: "destructive", title: "Error", description: res.error }); }
  };

  const filtered = vendors.filter(v => {
    if (filterType !== "all" && v.type !== filterType) return false;
    return v.name.toLowerCase().includes(search.toLowerCase()) || (v.contactName || "").toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div><h1 className="text-3xl font-bold">Vendors</h1><p className="text-muted-foreground mt-1">{vendors.length} vendors registered</p></div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Add Vendor</Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-9 h-9" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} /></div>
        <Select value={filterType} onValueChange={v => { setFilterType(v); setSearch(""); }}><SelectTrigger className="w-[180px] h-9"><SelectValue /></SelectTrigger><SelectContent>{["all", ...vendorTypes].map(t => <SelectItem key={t} value={t}>{typeLabels[t] || t}</SelectItem>)}</SelectContent></Select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-32" />)}</div>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-16 text-center"><Building2 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" /><p className="text-muted-foreground">No vendors found</p></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(v => (
            <Card key={v.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{v.name}</p>
                      <Badge variant={statusColors[v.status] || "outline"} className="text-[10px]">{v.status}</Badge>
                    </div>
                    <Badge variant="secondary" className="text-[10px] mt-1">{typeLabels[v.type] || v.type}</Badge>
                  </div>
                  {v.rating && (
                    <div className="flex items-center gap-1 text-amber-500"><Star className="h-3.5 w-3.5 fill-current" /><span className="text-xs font-bold">{v.rating}</span></div>
                  )}
                </div>
                {v.contactName && <p className="text-xs text-muted-foreground">Contact: {v.contactName}</p>}
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {v.phone && <span className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" /> {v.phone}</span>}
                  {v.email && <span className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" /> {v.email}</span>}
                </div>
                {v.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{v.description}</p>}
                <div className="flex gap-1.5 mt-3">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => openEdit(v)}><Pencil className="h-3 w-3 mr-1" /> Edit</Button>
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => setDeleteTarget(v.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Vendor" : "Add Vendor"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Input value={name} onChange={e => setName(e.target.value)} placeholder="Vendor name *" /></div>
              <Select value={type} onValueChange={setType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{vendorTypes.map(t => <SelectItem key={t} value={t}>{typeLabels[t]}</SelectItem>)}</SelectContent></Select>
              <Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["ACTIVE", "INACTIVE", "BLACKLISTED"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
              <Input value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Contact person" />
              <Input value={rating} onChange={e => setRating(e.target.value)} type="number" min={0} max={5} step={0.5} placeholder="Rating (1-5)" />
              <Input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" />
              <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone" />
              <div className="col-span-2"><Input value={address} onChange={e => setAddress(e.target.value)} placeholder="Address" /></div>
              <div className="col-span-2"><Textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} placeholder="Description" /></div>
              <div className="col-span-2"><Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Internal notes" /></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit} disabled={submitting || !name}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete Vendor?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-destructive">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
