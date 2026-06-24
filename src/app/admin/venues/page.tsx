"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getAllHalls, createHall, updateHall, deleteHall } from "@/app/actions/hall-actions";
import { format } from "date-fns";
import { Building2, Plus, Search, Pencil, Trash2, CheckCircle2, XCircle, RefreshCw } from "lucide-react";

type Hall = {
  id: string;
  name: string;
  description: string;
  totalSeats: number;
  capacity: number | null;
  image: string | null;
  supportsSeatSelection: boolean;
};

export default function AdminVenuesPage() {
  const { toast } = useToast();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHall, setEditingHall] = useState<Hall | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [totalSeats, setTotalSeats] = useState("0");
  const [capacity, setCapacity] = useState("");
  const [image, setImage] = useState("");
  const [supportsSeats, setSupportsSeats] = useState(true);
  const [amenities, setAmenities] = useState("");

  const fetchHalls = async () => {
    setLoading(true);
    const res = await getAllHalls();
    if (res.success) setHalls(res.halls as any);
    setLoading(false);
  };

  useEffect(() => { fetchHalls(); }, []);

  const openCreate = () => {
    setEditingHall(null);
    setName(""); setDescription(""); setTotalSeats("0"); setCapacity(""); setImage(""); setSupportsSeats(true); setAmenities("");
    setDialogOpen(true);
  };

  const openEdit = (hall: Hall) => {
    setEditingHall(hall);
    setName(hall.name); setDescription(hall.description); setTotalSeats(hall.totalSeats.toString());
    setCapacity(hall.capacity?.toString() || ""); setImage(hall.image || ""); setSupportsSeats(hall.supportsSeatSelection); setAmenities("");
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const data = { name, description, totalSeats: Number(totalSeats), supportsSeatSelection: supportsSeats, image: image || undefined, capacity: capacity ? Number(capacity) : undefined, amenities: amenities || undefined };
    const res = editingHall ? await updateHall(editingHall.id, data) : await createHall(data);
    setSubmitting(false);

    if (res.success) {
      toast({ title: editingHall ? "Updated" : "Created", description: `Venue ${editingHall ? "updated" : "created"} successfully.` });
      setDialogOpen(false);
      fetchHalls();
    } else {
      toast({ variant: "destructive", title: "Error", description: res.error || "Failed to save." });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteHall(deleteTarget);
    if (res.success) { toast({ title: "Deleted", description: "Venue deleted." }); setDeleteTarget(null); fetchHalls(); }
    else { toast({ variant: "destructive", title: "Error", description: res.error }); }
  };

  const filteredHalls = halls.filter(h => h.name.toLowerCase().includes(search.toLowerCase()) || h.description.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Venue Management</h1>
          <p className="text-muted-foreground mt-1">{halls.length} venues configured</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchHalls}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Add Venue</Button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search venues..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : filteredHalls.length === 0 ? (
        <Card><CardContent className="py-16 text-center"><Building2 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" /><p className="font-medium text-muted-foreground">No venues found</p><Button onClick={openCreate} className="mt-4"><Plus className="mr-2 h-4 w-4" /> Add Venue</Button></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredHalls.map(hall => (
            <Card key={hall.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><Building2 className="h-5 w-5 text-primary" /></div>
                    <div>
                      <h3 className="font-semibold">{hall.name}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-1">{hall.description}</p>
                    </div>
                  </div>
                  <Badge variant={hall.supportsSeatSelection ? "default" : "secondary"} className="text-xs">{hall.supportsSeatSelection ? "Seated" : "Open"}</Badge>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                  <span>{hall.totalSeats.toLocaleString()} seats</span>
                  {hall.capacity && <span>· {hall.capacity.toLocaleString()} capacity</span>}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(hall)}><Pencil className="mr-1.5 h-3 w-3" /> Edit</Button>
                  <Button variant="outline" size="sm" className="text-destructive" onClick={() => setDeleteTarget(hall.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingHall ? "Edit Venue" : "Add Venue"}</DialogTitle>
            <DialogDescription>Configure venue details and capacity</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1 block">Venue Name *</label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Main Auditorium" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1 block">Description *</label>
                <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} placeholder="Describe the venue..." />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Total Seats *</label>
                <Input type="number" value={totalSeats} onChange={e => setTotalSeats(e.target.value)} min={0} />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Event Capacity</label>
                <Input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} min={0} placeholder="Optional" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1 block">Image URL</label>
                <Input value={image} onChange={e => setImage(e.target.value)} placeholder="https://..." />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1 block">Amenities (comma-separated)</label>
                <Input value={amenities} onChange={e => setAmenities(e.target.value)} placeholder="Stage, AC, WiFi, Projector" />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="supportsSeats" checked={supportsSeats} onCheckedChange={v => setSupportsSeats(v === true)} />
                <label htmlFor="supportsSeats" className="text-sm">Supports seat selection</label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={submitting || !name || !description}>{submitting ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete Venue?</AlertDialogTitle><AlertDialogDescription>This will permanently delete this venue and unlink its resources. This cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-destructive">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
