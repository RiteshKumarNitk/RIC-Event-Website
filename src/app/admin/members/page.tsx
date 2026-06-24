"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ExternalLink, Shield, Settings } from "lucide-react";
import Link from "next/link";

export default function AdminMembersPage() {

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">RIC Members</h1>
          <p className="text-muted-foreground mt-1">
            Members are managed externally via the Membership API
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin/membership-api-config">
            <Settings className="mr-2 h-4 w-4" />
            API Configuration
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3 text-center">
            <div className="mx-auto flex flex-col items-center py-8">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <ExternalLink className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">External Member Management</h3>
              <p className="text-sm text-muted-foreground max-w-md mb-6">
                RIC members are now authenticated and managed through the external Membership API.
                No member data is stored locally in this application.
              </p>
              <div className="grid gap-3 text-left text-sm max-w-lg">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Member Authentication</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Members log in using their RIC Member ID via the external API. No passwords are stored locally.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <Shield className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Booking Entitlement</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Each active member can book up to 3 free seats (self + 1 family + 1 guest). Bookings are CONFIRMED immediately with QR generation.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <Shield className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">API Configuration</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Configure the Membership API endpoint, key, and authentication method in the settings page.
                    </p>
                  </div>
                </div>
              </div>
              <Button asChild className="mt-6">
                <Link href="/admin/membership-api-config">
                  <Settings className="mr-2 h-4 w-4" />
                  Configure Membership API
                </Link>
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
