import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export default function Shop() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Shop Management
            </h1>
          </div>
        </div>

        {/* Content */}
        <Card>
          <CardHeader>
            <CardTitle>Shop Operations & Materials</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Complete shop management system with materials inventory, requests, 
              scheduling, and dedicated cabinetry cutlists section.
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-500">
              Features include: Materials inventory with stock levels, priority-based material ordering,
              shop scheduling, employee assignments, and dedicated cabinetry cutlists (cabinet doors, face frames, cabinet boxes).
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}