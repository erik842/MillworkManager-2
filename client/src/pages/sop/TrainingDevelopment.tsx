import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, BookOpen, CheckCircle, AlertCircle, Users, Clock } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/hooks/use-language";

export default function TrainingDevelopment() {
  const { t } = useLanguage();

  const procedures = [
    {
      id: "employee-orientation",
      title: "New Employee Orientation",
      status: "draft",
      duration: "2 days",
      description: "Complete onboarding process for new team members",
      steps: [
        "Company introduction and culture overview",
        "Safety training and PPE requirements",
        "Tool and equipment familiarization", 
        "Quality standards and expectations",
        "Mentorship assignment and first project"
      ]
    },
    {
      id: "safety-training",
      title: "Safety Training Requirements",
      status: "draft",
      duration: "4 hours",
      description: "Mandatory safety training for all employees",
      steps: [
        "Personal protective equipment training",
        "Tool safety and proper usage",
        "Emergency procedures and evacuation",
        "Hazard identification and reporting",
        "Safety quiz and certification"
      ]
    },
    {
      id: "skill-assessment",
      title: "Skill Assessment Guidelines", 
      status: "draft",
      duration: "1 hour",
      description: "Regular evaluation of employee skills and progress",
      steps: [
        "Technical skill evaluation checklist",
        "Quality of work assessment",
        "Efficiency and productivity review",
        "Communication and teamwork evaluation",
        "Development plan creation"
      ]
    },
    {
      id: "continuing-education",
      title: "Continuing Education Programs",
      status: "draft",
      duration: "Ongoing",
      description: "Professional development and skill enhancement",
      steps: [
        "Industry training workshop attendance",
        "New technique and technology learning",
        "Certification program participation",
        "Cross-training opportunities",
        "Progress tracking and documentation"
      ]
    },
    {
      id: "certification-requirements",
      title: "Certification Requirements",
      status: "draft", 
      duration: "As needed",
      description: "Required certifications and renewal procedures",
      steps: [
        "Industry certification identification",
        "Training schedule and enrollment",
        "Exam preparation and testing",
        "Certification maintenance tracking",
        "Renewal and update procedures"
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
            <div className="p-2 bg-indigo-600 rounded-lg">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                Training & Development
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Training materials and skill development programs
              </p>
            </div>
          </div>
        </div>

        {/* Procedure Count */}
        <div className="mb-6">
          <Badge variant="outline" className="text-sm px-3 py-1">
            <BookOpen className="h-3 w-3 mr-1" />
            {procedures.length} Training Programs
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
                        <Clock className="h-3 w-3" />
                        <span>{procedure.duration}</span>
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
                    Training Components:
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
                  <BookOpen className="h-4 w-4 mr-2" />
                  {procedure.status === 'draft' ? 'Add Training Materials' : 'Edit Training Program'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Instructions */}
        <div className="mt-8">
          <Card className="border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-950">
            <CardContent className="py-6">
              <div className="flex items-start space-x-3">
                <Users className="h-5 w-5 text-indigo-600 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-indigo-900 dark:text-indigo-100 mb-1">
                    Customizing Training Programs
                  </h3>
                  <p className="text-sm text-indigo-800 dark:text-indigo-200">
                    Click "Add Training Materials" to customize each program with your company's specific 
                    training content, videos, documents, checklists, and certification requirements.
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