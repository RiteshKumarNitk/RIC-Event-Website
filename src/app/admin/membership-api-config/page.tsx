"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle, XCircle, ExternalLink, Shield, Key } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getMembershipApiConfig, saveMembershipApiConfig, testMembershipApiConnection } from "@/app/actions/membership-api-actions";
import { Separator } from "@/components/ui/separator";

export default function MembershipApiConfigPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [formData, setFormData] = useState({
    apiUrl: "",
    apiKey: "",
    authMethod: "API_KEY" as "API_KEY" | "BEARER_TOKEN" | "BASIC_AUTH",
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    const res = await getMembershipApiConfig();
    if (res.success && res.config) {
      setFormData({
        apiUrl: res.config.apiUrl || "",
        apiKey: res.config.apiKey || "",
        authMethod: (res.config.authMethod as any) || "API_KEY",
      });
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!formData.apiUrl || !formData.apiKey) {
      toast({ variant: "destructive", title: "Validation Error", description: "API URL and API Key are required." });
      return;
    }

    setSaving(true);
    const res = await saveMembershipApiConfig(formData);
    if (res.success) {
      toast({ title: "Saved", description: "Membership API configuration updated." });
      setConnectionStatus(null);
    } else {
      toast({ variant: "destructive", title: "Error", description: res.error || "Failed to save." });
    }
    setSaving(false);
  };

  const handleTest = async () => {
    setTesting(true);
    setConnectionStatus(null);
    const res = await testMembershipApiConnection();
    if (res.success) {
      setConnectionStatus({ success: true, message: res.message || "Connection successful!" });
    } else {
      setConnectionStatus({ success: false, message: res.error || "Connection failed." });
    }
    setTesting(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Shield className="h-7 w-7 text-primary" />
          Membership API Configuration
        </h1>
        <p className="text-muted-foreground mt-1">
          Configure the connection to the external RIC Membership API for member authentication.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ExternalLink className="h-5 w-5" />
            API Connection Settings
          </CardTitle>
          <CardDescription>
            Members are authenticated via an external Membership API. No member data is stored locally.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="apiUrl">API Base URL</Label>
            <Input
              id="apiUrl"
              placeholder="https://api.ric-membership.org/v1"
              value={formData.apiUrl}
              onChange={(e) => setFormData((prev) => ({ ...prev, apiUrl: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">
              The base URL of the Membership API (e.g., https://api.ric-membership.org/v1)
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key</Label>
            <div className="relative">
              <Input
                id="apiKey"
                type="password"
                placeholder="Enter your API key"
                value={formData.apiKey}
                onChange={(e) => setFormData((prev) => ({ ...prev, apiKey: e.target.value }))}
                className="pr-10"
              />
              <Key className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-xs text-muted-foreground">
              The API key or token for authenticating with the Membership API
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="authMethod">Authentication Method</Label>
            <Select
              value={formData.authMethod}
              onValueChange={(val: "API_KEY" | "BEARER_TOKEN" | "BASIC_AUTH") =>
                setFormData((prev) => ({ ...prev, authMethod: val }))
              }
            >
              <SelectTrigger id="authMethod">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="API_KEY">API Key (X-API-Key header)</SelectItem>
                <SelectItem value="BEARER_TOKEN">Bearer Token (Authorization: Bearer)</SelectItem>
                <SelectItem value="BASIC_AUTH">Basic Auth (Authorization: Basic)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              How the API key will be sent in requests to the Membership API
            </p>
          </div>

          <Separator />

          {/* Connection Status */}
          {connectionStatus && (
            <div
              className={`flex items-center gap-3 p-4 rounded-lg border ${
                connectionStatus.success
                  ? "bg-green-50 border-green-200"
                  : "bg-red-50 border-red-200"
              }`}
            >
              {connectionStatus.success ? (
                <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600 shrink-0" />
              )}
              <div className="flex-1">
                <p
                  className={`text-sm font-medium ${
                    connectionStatus.success ? "text-green-800" : "text-red-800"
                  }`}
                >
                  {connectionStatus.success ? "Connection Successful" : "Connection Failed"}
                </p>
                <p
                  className={`text-xs ${
                    connectionStatus.success ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {connectionStatus.message}
                </p>
              </div>
              <Badge
                variant="outline"
                className={
                  connectionStatus.success
                    ? "bg-green-100 text-green-700 border-green-300"
                    : "bg-red-100 text-red-700 border-red-300"
                }
              >
                {connectionStatus.success ? "Online" : "Offline"}
              </Badge>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={handleTest} disabled={testing || !formData.apiUrl}>
              {testing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Testing...
                </>
              ) : (
                "Test Connection"
              )}
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                "Save Configuration"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="bg-muted/30 border-dashed">
        <CardHeader>
          <CardTitle className="text-sm">How it works</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            <strong>1.</strong> Members enter their Member ID on the event page.
          </p>
          <p>
            <strong>2.</strong> The system calls the external Membership API to verify the member.
          </p>
          <p>
            <strong>3.</strong> If verified, the member can book up to 3 free seats (self + 1 family + 1 guest).
          </p>
          <p>
            <strong>4.</strong> Bookings are created with status CONFIRMED and payment FREE_MEMBER_BOOKING.
          </p>
          <p>
            <strong>5.</strong> A QR code is generated immediately for check-in.
          </p>
          <p className="text-xs mt-4 pt-2 border-t text-muted-foreground/60">
            Expected API response format: {`{ memberId, memberName, membershipType, email, phone, active }`}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
