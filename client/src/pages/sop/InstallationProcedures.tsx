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
      id: "door-install",
      title: "Door Install",
      status: "ready",
      description: "Standard procedures for interior door installation",
      steps: [
        "Site measurement and preparation",
        "Frame alignment and leveling",
        "Door hanging and adjustment",
        "Hardware installation",
        "Final inspection and operation test"
      ]
    },
    {
      id: "pocket-doors",
      title: "Pocket Doors",
      status: "ready",
      description: "Installation procedures for pocket door systems",
      steps: [
        "Rough opening verification",
        "Frame assembly and installation",
        "Track and hardware mounting",
        "Door hanging and adjustment",
        "Smooth operation testing"
      ]
    },
    {
      id: "exterior-door-trim",
      title: "Exterior Door Trim",
      status: "ready", 
      description: "Weatherproof exterior door trim installation",
      steps: [
        "Weather protection setup",
        "Trim measurement and cutting",
        "Caulking and sealing procedures",
        "Trim installation and fastening",
        "Weather seal inspection"
      ]
    },
    {
      id: "cased-openings",
      title: "Cased Openings",
      status: "ready",
      description: "Professional cased opening installation procedures",
      steps: [
        "Opening measurement and squaring",
        "Jamb installation and shimming",
        "Casing layout and cutting",
        "Mitered corner assembly",
        "Final trim installation"
      ]
    },
    {
      id: "window-trim",
      title: "Window Trim",
      status: "ready",
      description: "Interior window trim and casing installation",
      steps: [
        "Window frame inspection",
        "Sill and apron installation",
        "Side and head casing cutting",
        "Corner joint assembly",
        "Caulking and finishing"
      ]
    },
    {
      id: "baseboard",
      title: "Baseboard",
      status: "ready",
      description: "Professional baseboard installation procedures",
      steps: [
        "Wall preparation and cleaning",
        "Inside and outside corner cutting",
        "Scribe fitting techniques",
        "Nailing and fastening methods",
        "Caulking and touch-up procedures"
      ]
    },
    {
      id: "crown-moulding",
      title: "Crown Moulding",
      status: "ready",
      description: "Crown moulding installation and finishing",
      steps: [
        "Ceiling and wall preparation",
        "Compound miter cutting techniques",
        "Backing block installation",
        "Crown installation sequence",
        "Joint filling and finishing"
      ]
    },
    {
      id: "wall-paneling",
      title: "Wall Paneling",
      status: "ready",
      description: "Decorative wall paneling installation",
      steps: [
        "Wall layout and design transfer",
        "Furring strip installation",
        "Panel cutting and fitting",
        "Installation sequence and fastening",
        "Trim and finishing details"
      ]
    },
    {
      id: "coffered-ceilings",
      title: "Coffered Ceilings",
      status: "ready",
      description: "Complex coffered ceiling construction procedures",
      steps: [
        "Ceiling layout and grid planning",
        "Beam installation and alignment",
        "Coffer box construction",
        "Trim and molding installation",
        "Final assembly and finishing"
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