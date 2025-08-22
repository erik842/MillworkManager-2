import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User, Phone, Mail, Users, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useLanguage } from "@/hooks/use-language";
import type { Employee } from "@shared/schema";

export default function CompanyComms() {
  const { t } = useLanguage();
  
  const { data: employees = [], isLoading, error } = useQuery<Employee[]>({
    queryKey: ["/api/company-directory"],
  });

  // Filter active employees and sort alphabetically
  const activeEmployees = employees
    .filter(emp => emp.isActive)
    .sort((a, b) => a.name.localeCompare(b.name));

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatPhoneNumber = (phone: string) => {
    // Simple formatting for display
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="px-3 sm:px-4 py-4 sm:py-8">
          <div className="mb-6">
            <Link href="/">
              <Button variant="ghost" className="mb-4" data-testid="button-back-home">
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t('back')}
              </Button>
            </Link>
          </div>
          <Card>
            <CardContent className="p-6">
              <div className="text-center space-y-4">
                <p className="text-red-600">Unable to load team directory</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Please login first to access the company directory.
                </p>
                <Button asChild>
                  <a href="/api/login" data-testid="button-login">
                    Login to View Directory
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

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
              <Users className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                {t('company_directory')}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {t('team_contact_information')}
              </p>
            </div>
          </div>
        </div>

        {/* Employee Count */}
        <div className="mb-6">
          <Badge variant="outline" className="text-sm px-3 py-1">
            <Users className="h-3 w-3 mr-1" />
            {activeEmployees.length} {t('active_employees')}
          </Badge>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-4">
                    <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Employee Directory */}
        {!isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeEmployees.map((employee) => (
              <Card key={employee.id} className="hover:shadow-md transition-shadow" data-testid={`card-employee-${employee.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    {/* Avatar */}
                    <Avatar className="h-12 w-12 flex-shrink-0">
                      <AvatarImage src={undefined} />
                      <AvatarFallback className="bg-blue-600 text-white font-semibold">
                        {getInitials(employee.name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      {/* Name and Username */}
                      <h3 className="font-semibold text-gray-900 dark:text-white text-base truncate" data-testid={`text-employee-name-${employee.id}`}>
                        {employee.name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                        @{employee.username}
                      </p>

                      {/* Position/Role */}
                      <div className="mt-2">
                        <Badge variant="secondary" className="text-xs">
                          <User className="h-3 w-3 mr-1" />
                          {t('employee')}
                        </Badge>
                      </div>

                      {/* Contact Information */}
                      <div className="mt-3 space-y-2">
                        {/* Phone Number */}
                        {employee.phoneNumber && (
                          <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                            <Phone className="h-3 w-3 mr-2 flex-shrink-0" />
                            <a 
                              href={`tel:${employee.phoneNumber}`}
                              className="hover:text-blue-600 dark:hover:text-blue-400 truncate"
                              data-testid={`link-phone-${employee.id}`}
                            >
                              {formatPhoneNumber(employee.phoneNumber)}
                            </a>
                          </div>
                        )}

                        {/* Username as identifier */}
                        <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                          <Mail className="h-3 w-3 mr-2 flex-shrink-0" />
                          <span className="truncate" data-testid={`text-username-${employee.id}`}>
                            {employee.username}
                          </span>
                        </div>
                      </div>

                      {/* Hire Date if available */}
                      {employee.createdAt && (
                        <div className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                          {t('joined')} {new Date(employee.createdAt).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && activeEmployees.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                {t('no_employees_found')}
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                {t('employees_will_appear_here')}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}