import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, Clock, Users, AlertTriangle, CheckCircle, BookOpen } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/hooks/use-language";

export default function StandardOperatingProcedures() {
  const { t } = useLanguage();

  const sopCategories = [
    {
      id: "safety",
      title: "Safety Procedures",
      icon: AlertTriangle,
      color: "bg-red-600",
      description: "Safety protocols and emergency procedures",
      procedures: [
        "Personal Protective Equipment (PPE) Requirements",
        "Machine Safety Protocols", 
        "Emergency Evacuation Procedures",
        "Accident Reporting Process",
        "Chemical Handling Guidelines"
      ]
    },
    {
      id: "quality",
      title: "Quality Control",
      icon: CheckCircle,
      color: "bg-green-600", 
      description: "Quality standards and inspection procedures",
      procedures: [
        "Material Inspection Checklist",
        "Finished Product Quality Standards",
        "Customer Approval Process",
        "Rework and Correction Procedures",
        "Final Delivery Inspection"
      ]
    },
    {
      id: "operations",
      title: "Daily Operations",
      icon: Clock,
      color: "bg-blue-600",
      description: "Standard work procedures and processes",
      procedures: [
        "Morning Setup Procedures",
        "Time Tracking Guidelines",
        "Job Site Setup Protocol",
        "End of Day Cleanup Checklist", 
        "Equipment Maintenance Schedule"
      ]
    },
    {
      id: "communication",
      title: "Communication Protocols",
      icon: Users,
      color: "bg-purple-600",
      description: "Team communication and reporting standards",
      procedures: [
        "Daily Check-in Requirements",
        "Customer Communication Guidelines",
        "Progress Reporting Format",
        "Issue Escalation Process",
        "Documentation Standards"
      ]
    },
    {
      id: "installation",
      title: "Installation Procedures",
      icon: FileText,
      color: "bg-orange-600",
      description: "Step-by-step installation guides",
      procedures: [
        "Cabinet Installation Process",
        "Trim and Molding Installation",
        "Hardware Installation Standards",
        "Site Cleanup Requirements",
        "Customer Walkthrough Checklist"
      ]
    },
    {
      id: "training",
      title: "Training & Development",
      icon: BookOpen,
      color: "bg-indigo-600",
      description: "Training materials and skill development",
      procedures: [
        "New Employee Orientation",
        "Safety Training Requirements",
        "Skill Assessment Guidelines",
        "Continuing Education Programs",
        "Certification Requirements"
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="px-3 sm:px-4 py-4 sm:py-8">
        {/* Header */}
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="mb-4" data-testid="button-back-home">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t('back')}
            </Button>
          </Link>
          
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-blue-600 rounded-lg">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                Standard Operating Procedures
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Company procedures and work guidelines
              </p>
            </div>
          </div>
        </div>

        {/* SOP Categories Count */}
        <div className="mb-6">
          <Badge variant="outline" className="text-sm px-3 py-1">
            <FileText className="h-3 w-3 mr-1" />
            {sopCategories.length} Procedure Categories
          </Badge>
        </div>

        {/* SOP Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {sopCategories.map((category) => {
            const IconComponent = category.icon;
            return (
              <Card key={category.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center space-x-3 mb-2">
                    <div className={`p-2 ${category.color} rounded-lg`}>
                      <IconComponent className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                        {category.title}
                      </CardTitle>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {category.description}
                  </p>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    {category.procedures.map((procedure, index) => (
                      <div key={index} className="flex items-start space-x-2">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                          {procedure}
                        </span>
                      </div>
                    ))}
                  </div>
                  <Button variant="outline" className="w-full" data-testid={`button-view-${category.id}`}>
                    <FileText className="h-4 w-4 mr-2" />
                    View Procedures
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Coming Soon Notice */}
        <div className="mt-8">
          <Card className="border-dashed border-2 border-gray-300 dark:border-gray-600">
            <CardContent className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Detailed Procedures Coming Soon
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Comprehensive step-by-step procedures will be added to each category.
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500">
                Contact your supervisor for specific procedure details until documentation is complete.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}