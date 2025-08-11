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
      <div className="container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback className="bg-blue-600 text-white">
                {getInitials(user?.firstName, user?.lastName, user?.email)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Welcome back, {getDisplayName(user?.firstName, user?.lastName, user?.email)}!
              </h1>
              <p className="text-gray-600 dark:text-gray-400 capitalize">
                {user?.role || 'employee'} • Ward Millwork Manager
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {user?.id && <Notifications employeeId={user.id} />}
            <Button variant="ghost" size="sm">
              <User className="h-4 w-4 mr-2" />
              Profile
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => window.location.href = '/api/logout'}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Quick Access Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          <Link href="/timesheet">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-3">
                <CardTitle className="text-lg">Time Tracking</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Clock in/out and view your time records
                </p>
                <Button className="w-full">Open Timesheet</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/jobs">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-3">
                <CardTitle className="text-lg">Jobs</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  View and manage active projects
                </p>
                <Button className="w-full">View Jobs</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/shop">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-3">
                <CardTitle className="text-lg">Shop</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Manage materials and shop schedules
                </p>
                <Button className="w-full">Open Shop</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/cutlists">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-3">
                <CardTitle className="text-lg">Cutlists</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Generate and manage material cutlists
                </p>
                <Button className="w-full">View Cutlists</Button>
              </CardContent>
            </Card>
          </Link>

          {user?.role === 'admin' && (
            <Link href="/employees">
              <Card className="cursor-pointer hover:shadow-lg transition-shadow">
                <CardHeader className="text-center pb-3">
                  <CardTitle className="text-lg">Employees</CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    Add and manage team members
                  </p>
                  <Button className="w-full">Manage Team</Button>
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