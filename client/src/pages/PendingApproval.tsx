import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Clock, LogOut, Mail } from "lucide-react";
import type { User as UserType } from "@shared/schema";

interface PendingApprovalProps {
  user: UserType;
}

export default function PendingApproval({ user }: PendingApprovalProps) {
  const getInitials = (firstName?: string | null, lastName?: string | null, email?: string | null) => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    if (email) {
      return email.slice(0, 2).toUpperCase();
    }
    return "U";
  };

  const getDisplayName = (firstName?: string | null, lastName?: string | null, email?: string | null) => {
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    if (firstName) {
      return firstName;
    }
    if (email) {
      return email.split('@')[0];
    }
    return "User";
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-3 sm:p-4">
      <Card className="max-w-md w-full mx-2 sm:mx-0">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback className="bg-orange-500 text-white text-lg">
                {getInitials(user?.firstName, user?.lastName, user?.email)}
              </AvatarFallback>
            </Avatar>
          </div>
          <CardTitle className="text-xl">Account Pending Approval</CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <Clock className="h-5 w-5 text-orange-500 mr-2" />
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Waiting for team approval
              </span>
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              Hello <strong>{getDisplayName(user?.firstName, user?.lastName, user?.email)}</strong>,
              your account has been created but needs to be approved by a team administrator before you can access MillworkPro.
            </p>
          </div>

          <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg">
            <div className="flex items-start space-x-3">
              <Mail className="h-5 w-5 text-blue-500 mt-0.5" />
              <div>
                <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  What happens next?
                </h3>
                <p className="text-sm text-blue-700 dark:text-blue-200 mt-1">
                  A team administrator will review your request and activate your account. 
                  You'll be notified once you can access the system.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Button 
              variant="outline" 
              className="w-full py-3 text-base"
              onClick={() => window.location.reload()}
            >
              Check Status
            </Button>
            
            <Button 
              variant="ghost" 
              className="w-full py-3 text-base"
              onClick={() => window.location.href = '/api/logout'}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>

          <div className="text-center text-xs text-gray-500 dark:text-gray-400">
            Account Email: {user?.email}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}