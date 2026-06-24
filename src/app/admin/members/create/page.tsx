import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";

export default function CreateMemberPage() {
    return (
        <div className="space-y-6 max-w-2xl mx-auto text-center py-12">
            <Button asChild variant="outline" className="mb-8">
                <Link href="/admin/members">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Members
                </Link>
            </Button>
            <Card>
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                            <ExternalLink className="h-8 w-8 text-muted-foreground" />
                        </div>
                    </div>
                    <CardTitle className="text-xl">Members Managed Externally</CardTitle>
                    <CardDescription className="text-base mt-2">
                        Members are managed through the external Membership API/system.
                        You cannot create members directly within this application.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                        To add or modify members, please use the official Membership management portal.
                        Changes made there will be synced to this application automatically.
                    </p>
                    <Button asChild variant="outline">
                        <Link href="/admin/members">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Return to Members List
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
