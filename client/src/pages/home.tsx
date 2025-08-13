import { useState } from "react";
import { Hammer, Clock, Folder, ListChecks, Wrench, Bell, User, MessageCircle, Lightbulb, Trophy } from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/hooks/use-language";
import { t } from "@/lib/translations";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import EmployeeHours from "@/components/employee-hours";
import JobFolders from "@/components/job-folders";
import Cutlists from "@/components/cutlists";
import Shop from "@/components/shop";
import ClientCommunication from "@/components/client-communication";
import GamificationSystem from "@/components/gamification";

export default function Home() {
  const [activeTab, setActiveTab] = useState("hours");
  const { language, isAdmin } = useLanguage();
  
  // Admin mode always shows English, employee mode shows selected language
  const displayLang = isAdmin ? 'en' : language;

  const tabs = [
    { id: "hours", label: t("timeTracking", displayLang), icon: Clock, component: EmployeeHours },
    { id: "jobs", label: t("jobFolders", displayLang), icon: Folder, component: JobFolders },
    { id: "shop", label: t("shop", displayLang), icon: Wrench, component: Shop },
    { id: "cutlists", label: t("cutlists", displayLang), icon: ListChecks, component: Cutlists },
    { id: "communication", label: t("clientCommunication", displayLang), icon: MessageCircle, component: ClientCommunication },
    { id: "rewards", label: "Milestone Rewards", icon: Trophy, component: GamificationSystem },
  ];

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component || EmployeeHours;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                  <Hammer className="text-white" size={20} />
                </div>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">MillworkPro</h1>
                <p className="text-sm text-gray-600">Interior Millwork Management</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <LanguageSwitcher />
              <Link href="/workflow">
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4" />
                  Workflow AI
                </Button>
              </Link>
              <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
                <Bell size={20} />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">JD</span>
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-gray-900">John Davis</p>
                  <p className="text-xs text-gray-600">{isAdmin ? "Administrator" : "Funcionário"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Tab Navigation */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8" aria-label="Tabs">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm transition-colors flex items-center space-x-2 ${
                      activeTab === tab.id
                        ? "border-primary text-primary"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <Icon size={16} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <ActiveComponent />
      </div>
    </div>
  );
}
