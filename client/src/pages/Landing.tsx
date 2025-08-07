import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Hammer, Clock, Users, FileText, ShoppingCart, Wrench } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-6">
            <Hammer className="h-12 w-12 text-blue-600 mr-3" />
            <h1 className="text-5xl font-bold text-gray-900 dark:text-white">
              MillworkPro
            </h1>
          </div>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            The complete interior millwork management solution for your team. 
            Track time, manage projects, optimize shop operations, and generate precise cutlists.
          </p>
          <div className="mt-8">
            <Button 
              size="lg" 
              className="px-8 py-3 text-lg"
              onClick={() => window.location.href = '/api/login'}
            >
              Sign In to Get Started
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="text-center">
            <CardHeader>
              <Clock className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <CardTitle>Time Tracking</CardTitle>
              <CardDescription>
                GPS-enabled time tracking with automatic payroll calculations and lunch deductions
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <FileText className="h-8 w-8 text-green-600 mx-auto mb-2" />
              <CardTitle>Project Management</CardTitle>
              <CardDescription>
                Complete job tracking with schedules, contacts, plans, costs, and team communication
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Wrench className="h-8 w-8 text-orange-600 mx-auto mb-2" />
              <CardTitle>Shop Management</CardTitle>
              <CardDescription>
                Material inventory, equipment scheduling, and production workflow optimization
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <ShoppingCart className="h-8 w-8 text-purple-600 mx-auto mb-2" />
              <CardTitle>Smart Cutlists</CardTitle>
              <CardDescription>
                Advanced millwork calculations including coffered ceilings, doors, crown molding, and trim
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Users className="h-8 w-8 text-red-600 mx-auto mb-2" />
              <CardTitle>Team Collaboration</CardTitle>
              <CardDescription>
                Slack-style communication, multilingual support, and role-based access control
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Hammer className="h-8 w-8 text-indigo-600 mx-auto mb-2" />
              <CardTitle>Payroll Integration</CardTitle>
              <CardDescription>
                Seamless export to BizChecks and other payroll systems with geofencing validation
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="pt-6">
              <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
                Ready to streamline your millwork operations?
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Join your team on MillworkPro and experience the power of integrated project management,
                intelligent cutlist generation, and seamless shop coordination.
              </p>
              <Button 
                size="lg" 
                onClick={() => window.location.href = '/api/login'}
              >
                Sign In Now
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}