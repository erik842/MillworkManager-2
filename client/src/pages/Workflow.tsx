import { WorkflowRecommendations } from "@/components/workflow-recommendations";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/hooks/use-language";
import { Hammer, Bell, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Workflow() {
  const { isAdmin } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile-Optimized Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-3 sm:py-0 sm:h-16 space-y-3 sm:space-y-0">
            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <Link href="/" className="flex-shrink-0">
                <Button variant="ghost" size="sm" className="py-2 px-3">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Back to Home</span>
                  <span className="sm:hidden">Home</span>
                </Button>
              </Link>
              <div className="flex-shrink-0">
                <div className="w-8 sm:w-10 h-8 sm:h-10 bg-primary rounded-lg flex items-center justify-center">
                  <Hammer className="text-white" size={16} />
                </div>
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-semibold text-gray-900">MillworkPro</h1>
                <p className="text-xs sm:text-sm text-gray-600">Workflow Recommendations</p>
              </div>
            </div>
            
            <div className="flex items-center justify-between w-full sm:w-auto sm:space-x-4">
              <LanguageSwitcher />
              <div className="flex items-center space-x-3">
                <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                  <Bell size={18} />
                </button>
                <div className="flex items-center space-x-2">
                  <div className="w-7 sm:w-8 h-7 sm:h-8 bg-primary rounded-full flex items-center justify-center">
                    <span className="text-white text-xs sm:text-sm font-medium">JD</span>
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-sm font-medium text-gray-900">John Davis</p>
                    <p className="text-xs text-gray-600">{isAdmin ? "Administrator" : "Funcionário"}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">
        <WorkflowRecommendations />
      </main>
    </div>
  );
}