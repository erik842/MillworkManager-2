import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export default function Cutlists() {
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
              Cutlist Management
            </h1>
          </div>
        </div>

        {/* Content */}
        <Card>
          <CardHeader>
            <CardTitle>Intelligent Cutlist Generation</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Advanced cutlist generation system focusing on interior trim work with 
              algorithmic capabilities for common millwork projects.
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-500">
              Features include: Comprehensive coffered ceiling generator with room dimensions, 
              configurable coffer layouts, visual previews, material breakdowns, crown molding, 
              baseboards, paneling, closets, and doors. Export functionality with dual format support.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}