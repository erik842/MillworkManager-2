import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut, User } from "lucide-react";
import { Link } from "wouter";
import type { User as UserType } from "@shared/schema";
import { Notifications } from "@/components/notifications";

export default function Home() {
  const { user } = useAuth() as { user: UserType | undefined };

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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="px-3 sm:px-4 py-4 sm:py-8">
        {/* Mobile-Optimized Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-3">
            <Avatar className="h-14 w-14 sm:h-12 sm:w-12">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback className="bg-blue-600 text-white text-lg sm:text-base">
                {getInitials(user?.firstName, user?.lastName, user?.email)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">
                Welcome back, {getDisplayName(user?.firstName, user?.lastName, user?.email)}!
              </h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 capitalize">
                {user?.role || 'employee'} • Ward Millwork Manager
              </p>
            </div>
          </div>
          
          <div className="flex items-center justify-end space-x-2">
            {user?.id && <Notifications employeeId={user.id} />}
            <Button variant="ghost" size="sm" className="hidden sm:flex">
              <User className="h-4 w-4 mr-2" />
              Profile
            </Button>
            <Button variant="ghost" size="sm" className="sm:hidden p-2">
              <User className="h-5 w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              className="hidden sm:flex"
              onClick={() => window.location.href = '/api/logout'}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              className="sm:hidden p-2"
              onClick={() => window.location.href = '/api/logout'}
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Mobile-Optimized Quick Access Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <Link href="/timesheet">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow active:scale-95 transition-transform">
              <CardHeader className="text-center pb-3 pt-6">
                <CardTitle className="text-lg sm:text-xl">Time Tracking</CardTitle>
              </CardHeader>
              <CardContent className="text-center pb-6">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Clock in/out and view your time records
                </p>
                <Button className="w-full py-3 text-base">Open Timesheet</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/jobs">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow active:scale-95 transition-transform">
              <CardHeader className="text-center pb-3 pt-6">
                <CardTitle className="text-lg sm:text-xl">Jobs</CardTitle>
              </CardHeader>
              <CardContent className="text-center pb-6">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  View and manage active projects
                </p>
                <Button className="w-full py-3 text-base">View Jobs</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/shop">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow active:scale-95 transition-transform">
              <CardHeader className="text-center pb-3 pt-6">
                <CardTitle className="text-lg sm:text-xl">Shop</CardTitle>
              </CardHeader>
              <CardContent className="text-center pb-6">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Manage materials and shop schedules
                </p>
                <Button className="w-full py-3 text-base">Open Shop</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/cutlists">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow active:scale-95 transition-transform">
              <CardHeader className="text-center pb-3 pt-6">
                <CardTitle className="text-lg sm:text-xl">Cutlists</CardTitle>
              </CardHeader>
              <CardContent className="text-center pb-6">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Generate and manage material cutlists
                </p>
                <Button className="w-full py-3 text-base">View Cutlists</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/company-comms">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow active:scale-95 transition-transform">
              <CardHeader className="text-center pb-3 pt-6">
                <CardTitle className="text-lg sm:text-xl">Team Directory</CardTitle>
              </CardHeader>
              <CardContent className="text-center pb-6">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Contact information for all team members
                </p>
                <Button className="w-full py-3 text-base">View Directory</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/sop">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow active:scale-95 transition-transform">
              <CardHeader className="text-center pb-3 pt-6">
                <CardTitle className="text-lg sm:text-xl">Standard Operating Procedures</CardTitle>
              </CardHeader>
              <CardContent className="text-center pb-6">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Company procedures and work guidelines
                </p>
                <Button className="w-full py-3 text-base">View SOPs</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/recent-rework">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow active:scale-95 transition-transform">
              <CardHeader className="text-center pb-3 pt-6">
                <CardTitle className="text-lg sm:text-xl">Recent Rework</CardTitle>
              </CardHeader>
              <CardContent className="text-center pb-6">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Track project issues and improvement solutions
                </p>
                <Button className="w-full py-3 text-base">View Rework Log</Button>
              </CardContent>
            </Card>
          </Link>

          {user?.role === 'admin' && (
            <Link href="/employees">
              <Card className="cursor-pointer hover:shadow-lg transition-shadow active:scale-95 transition-transform">
                <CardHeader className="text-center pb-3 pt-6">
                  <CardTitle className="text-lg sm:text-xl">Employees</CardTitle>
                </CardHeader>
                <CardContent className="text-center pb-6">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Add and manage team members (Admin Only)
                  </p>
                  <Button className="w-full py-3 text-base">Manage Team</Button>
                </CardContent>
              </Card>
            </Link>
          )}
        </div>

        {/* Recent Activity */}
        <div className="mt-12">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
            Recent Activity
          </h2>
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                Welcome to Ward Millwork Manager! Start by exploring your time tracking, job management, 
                shop operations, or cutlist generation tools.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}