import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/hooks/use-language";

export default function InstallationProcedures() {
  const { t } = useLanguage();

  const procedures = [
    {
      id: "cabinet-installation",
      title: "Cabinet Installation Process",
      status: "draft",
      description: "Complete step-by-step cabinet installation procedures",
      steps: [
        "Site preparation and measurement verification",
        "Layout marking and leveling", 
        "Base cabinet installation",
        "Wall cabinet installation",
        "Final adjustments and alignment"
      ]
    },
    {
      id: "trim-molding",
      title: "Trim and Molding Installation",
      status: "draft",
      description: "Standard procedures for trim and molding work",
      steps: [
        "Material preparation and cutting",
        "Corner joint preparation",
        "Installation sequence",
        "Finishing and touch-up",
        "Quality inspection checklist"
      ]
    },
    {
      id: "hardware-installation",
      title: "Hardware Installation Standards",
      status: "draft", 
      description: "Guidelines for installing cabinet hardware",
      steps: [
        "Hardware layout and marking",
        "Drilling templates and guides",
        "Installation techniques",
        "Adjustment procedures",
        "Final inspection requirements"
      ]
    },
    {
      id: "site-cleanup",
      title: "Site Cleanup Requirements",
      status: "draft",
      description: "Standard cleanup procedures for job sites",
      steps: [
        "Daily cleanup requirements",
        "Tool and material organization",
        "Debris removal procedures",
        "Customer area protection",
        "Final site inspection"
      ]
    },
    {
      id: "customer-walkthrough",
      title: "Customer Walkthrough Checklist",
      status: "draft",
      description: "Procedures for final customer inspection",
      steps: [
        "Pre-walkthrough preparation",
        "Demonstration of features",
        "Quality review process",
        "Documentation requirements",
        "Customer sign-off procedures"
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
            <div className="p-2 bg-orange-600 rounded-lg">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                Installation Procedures
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Step-by-step installation guides and standards
              </p>
            </div>
          </div>
        </div>

        {/* Procedure Count */}
        <div className="mb-6">
          <Badge variant="outline" className="text-sm px-3 py-1">
            <FileText className="h-3 w-3 mr-1" />
            {procedures.length} Installation Procedures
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
                  <FileText className="h-4 w-4 mr-2" />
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
                <FileText className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-1">
                    Adding Your Company Procedures
                  </h3>
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    Click "Add Detailed Procedures" on any card above to add your company's specific 
                    step-by-step instructions, photos, measurements, and quality standards for each procedure.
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