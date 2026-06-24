"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getVenueInquiries, updateVenueInquiry } from "@/app/actions/venue-actions";
import { format } from "date-fns";
import {
  Building2, Mail, Phone, Calendar, Users, IndianRupee,
  Search, RefreshCw, CheckCircle2, XCircle, Clock, MessageSquare,
  Eye, ArrowUpRight, Loader2, FileText, AlertCircle, ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";

type VenueInquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  organization: string | null;
  venueType: string;
  eventType: string;
  expectedAudience: number | null;
  preferredDate: string | null;
  budget: string | null;
  message: string;
  status: string;
  adminNotes: string | null;
  adminReply: string | null;
  quotedAmount: number | null;
  createdAt: string;
  updatedAt: string;
};

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive"; icon: any }> = {
  PENDING: { label: "Pending", variant: "outline", icon: Clock },
  UNDER_REVIEW: { label: "Under Review", variant: "secondary", icon: Eye },
  QUOTED: { label: "Quoted", variant: "default", icon: IndianRupee },
  APPROVED: { label: "Approved", variant: "default", icon: CheckCircle2 },
  REJECTED: { label: "Rejected", variant: "destructive", icon: XCircle },
  CANCELLED: { label: "Cancelled", variant: "outline", icon: XCircle },
};

const venueLabels: Record<string, string> = {
  "auditorium": "Main Auditorium",
  "convention-hall": "Convention Hall",
  "exhibition-hall": "Exhibition Hall",
  "conference-rooms": "Conference Rooms",
  "vip-lounges": "VIP Lounges",
  "other": "Other",
};

const eventTypeLabels: Record<string, string> = {
  "conference": "Conference",
  "exhibition": "Exhibition",
  "cultural": "Cultural",
  "corporate": "Corporate",
  "government": "Government",
  "wedding": "Wedding",
  "other": "Other",
};

export default function AdminVenueInquiriesPage() {
  const { toast } = useToast();
  const [inquiries, setInquiries] = useState<VenueInquiry[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInquiry, setSelectedInquiry] = useState<VenueInquiry | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [updating, setUpdating] = useState(false);

  // Update form state
  const [updateStatus, setUpdateStatus] = useState("PENDING");
  const [updateNotes, setUpdateNotes] = useState("");
  const [updateReply, setUpdateReply] = useState("");
  const [updateAmount, setUpdateAmount] = useState("");

  const fetchInquiries = async () => {
    setLoading(true);
    const res = await getVenueInquiries({ status: statusFilter !== "all" ? statusFilter : undefined });
    if (res.success) {
      setInquiries(res.inquiries as any);
      setStats(res.stats || {});
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchInquiries();
  }, [statusFilter]);

  const openInquiry = (inquiry: VenueInquiry) => {
    setSelectedInquiry(inquiry);
    setUpdateStatus(inquiry.status);
    setUpdateNotes(inquiry.adminNotes || "");
    setUpdateReply(inquiry.adminReply || "");
    setUpdateAmount(inquiry.quotedAmount?.toString() || "");
    setDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedInquiry) return;
    setUpdating(true);
    const res = await updateVenueInquiry({
      id: selectedInquiry.id,
      status: updateStatus as any,
      adminNotes: updateNotes || undefined,
      adminReply: updateReply || undefined,
      quotedAmount: updateAmount ? Number(updateAmount) : undefined,
    });
    setUpdating(false);

    if (res.success) {
      toast({ title: "Updated", description: "Inquiry status updated successfully." });
      setDialogOpen(false);
      fetchInquiries();
    } else {
      toast({ variant: "destructive", title: "Error", description: res.error || "Failed to update." });
    }
  };

  const filteredInquiries = inquiries.filter((inq) =>
    inq.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inq.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inq.organization?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status] || statusConfig.PENDING;
    return (
      <Badge variant={config.variant} className="gap-1.5 text-xs">
        <config.icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Venue Inquiries</h1>
          <p className="text-muted-foreground mt-1">
            Manage venue booking requests from external parties
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchInquiries} disabled={loading}>
          <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { label: "Total", value: stats.total || 0, color: "" },
          { label: "Pending", value: stats.pending || 0, color: "text-amber-600" },
          { label: "Under Review", value: stats.underReview || 0, color: "text-blue-600" },
          { label: "Quoted", value: stats.quoted || 0, color: "text-purple-600" },
          { label: "Approved", value: stats.approved || 0, color: "text-green-600" },
          { label: "Rejected", value: stats.rejected || 0, color: "text-red-600" },
        ].map((s, i) => (
          <Card key={i} className="text-center">
            <CardContent className="p-4">
              <p className={cn("text-2xl font-bold", s.color)}>{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, org..."
            className="pl-9 h-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {["all", "PENDING", "UNDER_REVIEW", "QUOTED", "APPROVED", "REJECTED"].map((s) => (
            <Button
              key={s}
              variant={statusFilter === s ? "default" : "outline"}
              size="sm"
              onClick={() => { setStatusFilter(s); setSearchTerm(""); }}
              className="text-xs"
            >
              {statusConfig[s]?.label || s}
            </Button>
          ))}
        </div>
      </div>

      {/* Inquiries List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
              ))}
            </div>
          ) : filteredInquiries.length === 0 ? (
            <div className="text-center py-16">
              <Building2 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-medium text-muted-foreground">No inquiries found</p>
              <p className="text-sm text-muted-foreground/60 mt-1">
                {statusFilter !== "all" ? "Try changing the status filter." : "No venue inquiries yet."}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredInquiries.map((inquiry) => (
                <button
                  key={inquiry.id}
                  onClick={() => openInquiry(inquiry)}
                  className="w-full text-left p-4 hover:bg-accent/50 transition-colors flex items-start gap-4 group"
                >
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">{inquiry.name}</span>
                      {inquiry.organization && (
                        <span className="text-xs text-muted-foreground">· {inquiry.organization}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" /> {inquiry.email}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> {venueLabels[inquiry.venueType] || inquiry.venueType}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-1">{inquiry.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {getStatusBadge(inquiry.status)}
                    <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-foreground/60 transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Inquiry Detail Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedInquiry && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <DialogTitle>{selectedInquiry.name}</DialogTitle>
                  {getStatusBadge(selectedInquiry.status)}
                </div>
                <DialogDescription>
                  {selectedInquiry.organization && <span>{selectedInquiry.organization} · </span>}
                  Submitted {format(new Date(selectedInquiry.createdAt), "MMM d, yyyy 'at' h:mm a")}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {/* Contact Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" /> {selectedInquiry.email}
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" /> {selectedInquiry.phone}
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Building2 className="h-4 w-4 text-muted-foreground" /> {venueLabels[selectedInquiry.venueType] || selectedInquiry.venueType}
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" /> {eventTypeLabels[selectedInquiry.eventType] || selectedInquiry.eventType}
                  </div>
                  {selectedInquiry.expectedAudience && (
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-muted-foreground" /> {selectedInquiry.expectedAudience.toLocaleString()} attendees
                    </div>
                  )}
                  {selectedInquiry.preferredDate && (
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" /> Preferred: {selectedInquiry.preferredDate}
                    </div>
                  )}
                  {selectedInquiry.budget && (
                    <div className="flex items-center gap-2 text-sm">
                      <IndianRupee className="h-4 w-4 text-muted-foreground" /> Budget: {selectedInquiry.budget}
                    </div>
                  )}
                </div>

                {/* Message */}
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                    <MessageSquare className="h-4 w-4" /> Requirements
                  </h4>
                  <p className="text-sm text-muted-foreground bg-muted/20 p-3 rounded-lg whitespace-pre-wrap">
                    {selectedInquiry.message}
                  </p>
                </div>

                {/* Update Form */}
                <div className="border-t pt-4 space-y-4">
                  <h4 className="text-sm font-semibold">Update Status</h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium mb-1 block">Status</label>
                      <Select value={updateStatus} onValueChange={setUpdateStatus}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(statusConfig).map(([key, config]) => (
                            <SelectItem key={key} value={key}>{config.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {updateStatus === "QUOTED" && (
                      <div>
                        <label className="text-xs font-medium mb-1 block">Quoted Amount (₹)</label>
                        <Input
                          type="number"
                          min={0}
                          value={updateAmount}
                          onChange={(e) => setUpdateAmount(e.target.value)}
                          placeholder="0"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium mb-1 block">Admin Notes (internal)</label>
                    <Textarea
                      rows={2}
                      value={updateNotes}
                      onChange={(e) => setUpdateNotes(e.target.value)}
                      placeholder="Internal notes..."
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium mb-1 block">Reply to Inquirer</label>
                    <Textarea
                      rows={3}
                      value={updateReply}
                      onChange={(e) => setUpdateReply(e.target.value)}
                      placeholder="Message to the person who submitted the inquiry..."
                    />
                  </div>

                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleUpdate} disabled={updating}>
                      {updating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating...</> : "Save Changes"}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
