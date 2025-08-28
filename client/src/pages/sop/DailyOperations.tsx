import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, CheckCircle, AlertCircle, Sun, Moon } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/hooks/use-language";

export default function DailyOperations() {
  const { t } = useLanguage();

  const procedures = [
    {
      id: "morning-setup",
      title: "Morning Setup Procedures",
      status: "draft",
      timeframe: "Start of day",
      description: "Daily startup procedures and preparation",
      steps: [
        "Tool and equipment inspection",
        "Material inventory check",
        "Work area preparation and safety review",
        "Schedule and priority review",
        "Team coordination and assignments"
      ]
    },
    {
      id: "time-tracking",
      title: "Time Tracking Guidelines",
      status: "draft",
      timeframe: "Throughout day",
      description: "Proper time tracking and documentation procedures",
      steps: [
        "Clock-in procedures and job assignment",
        "Break and lunch time documentation",
        "Job change and travel time recording",
        "End-of-day clock-out procedures",
        "Timesheet review and submission"
      ]
    },
    {
      id: "job-site-setup",
      title: "Job Site Setup Protocol",
      status: "draft",
      timeframe: "Job start",
      description: "Standard procedures for setting up at job sites",
      steps: [
        "Site assessment and safety evaluation",
        "Tool and material organization",
        "Work area preparation and protection",
        "Customer coordination and communication",
        "Quality and progress documentation"
      ]
    },
    {
      id: "cleanup-checklist",
      title: "End of Day Cleanup Checklist",
      status: "draft",
      timeframe: "End of day",
      description: "Daily cleanup and closing procedures",
      steps: [
        "Work area cleanup and organization",
        "Tool inventory and storage",
        "Material security and protection",
        "Progress documentation and photos",
        "Next day preparation and planning"
      ]
    },
    {
      id: "equipment-maintenance",
      title: "Equipment Maintenance Schedule",
      status: "draft",
      timeframe: "Weekly/Monthly",
      description: "Regular maintenance and care procedures",
      steps: [
        "Daily tool inspection and cleaning",
        "Weekly equipment maintenance checks",
        "Monthly deep cleaning and calibration",
        "Maintenance log documentation",
        "Repair and replacement scheduling"
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="px-3 sm:px-4 py-4 sm:py-8">
        {/* Header */}
        <div className="mb-6">
          <Link href="/sop">
            <Button variant="ghost" className="mb-4" data-testid="button-back-sop">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to SOPs
            </Button>
          </Link>
          
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                Daily Operations
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Standard work procedures and daily processes
              </p>
            </div>
          </div>
        </div>

        {/* Procedure Count */}
        <div className="mb-6">
          <Badge variant="outline" className="text-sm px-3 py-1">
            <Clock className="h-3 w-3 mr-1" />
            {procedures.length} Daily Procedures
          </Badge>
        </div>

        {/* Procedures List */}
        <div className="space-y-4">
          {procedures.map((procedure) => (
            <Card key={procedure.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white">
                        {procedure.title}
                      </CardTitle>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${
                          procedure.status === 'draft' 
                            ? 'border-yellow-400 text-yellow-600' 
                            : 'border-green-400 text-green-600'
                        }`}
                      >
                        {procedure.status === 'draft' ? (
                          <>
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Draft
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Complete
                          </>
                        )}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-4 mb-2">
                      <div className="flex items-center space-x-1 text-sm text-gray-500">
                        {procedure.timeframe.includes('Start') ? <Sun className="h-3 w-3" /> : 
                         procedure.timeframe.includes('End') ? <Moon className="h-3 w-3" /> : 
                         <Clock className="h-3 w-3" />}
                        <span>{procedure.timeframe}</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                      {procedure.description}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Procedure Steps:
                  </h4>
                  <div className="space-y-2">
                    {procedure.steps.map((step, index) => (
                      <div key={index} className="flex items-start space-x-3">
                        <span className="text-xs font-medium text-gray-500 bg-gray-100 dark:bg-gray-800 rounded-full w-5 h-5 flex items-center justify-center mt-0.5">
                          {index + 1}
                        </span>
                        <span className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <Button variant="outline" className="w-full" data-testid={`button-edit-${procedure.id}`}>
                  <Clock className="h-4 w-4 mr-2" />
                  {procedure.status === 'draft' ? 'Add Detailed Procedures' : 'Edit Procedures'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Instructions */}
        <div className="mt-8">
          <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
            <CardContent className="py-6">
              <div className="flex items-start space-x-3">
                <Clock className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-1">
                    Customizing Daily Operations
                  </h3>
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    Click "Add Detailed Procedures" to customize each workflow with your company's specific 
                    processes, timing requirements, quality checkpoints, and documentation standards.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}