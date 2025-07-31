import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/hooks/use-language";
import { Languages, Shield, User } from "lucide-react";
import type { Language } from "@/lib/translations";

export function LanguageSwitcher() {
  const { language, setLanguage, isAdmin, setIsAdmin } = useLanguage();

  const languages: { value: Language; label: string; flag: string }[] = [
    { value: 'en', label: 'English', flag: '🇺🇸' },
    { value: 'pt', label: 'Português', flag: '🇧🇷' }
  ];

  return (
    <div className="flex items-center gap-3">
      {/* Admin Mode Toggle */}
      <Button
        variant={isAdmin ? "default" : "outline"}
        size="sm"
        onClick={() => setIsAdmin(!isAdmin)}
        className={isAdmin ? "bg-blue-600 hover:bg-blue-700" : ""}
      >
        {isAdmin ? <Shield className="h-4 w-4 mr-1" /> : <User className="h-4 w-4 mr-1" />}
        {isAdmin ? "Admin" : "Employee"}
      </Button>

      {/* Language Selector */}
      <div className="flex items-center gap-2">
        <Languages className="h-4 w-4 text-gray-600" />
        <Select value={language} onValueChange={(value: Language) => setLanguage(value)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue>
              <div className="flex items-center gap-2">
                <span>{languages.find(l => l.value === language)?.flag}</span>
                <span>{languages.find(l => l.value === language)?.label}</span>
              </div>
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {languages.map((lang) => (
              <SelectItem key={lang.value} value={lang.value}>
                <div className="flex items-center gap-2">
                  <span>{lang.flag}</span>
                  <span>{lang.label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* View Mode Indicator */}
      {isAdmin && language === 'pt' && (
        <Badge variant="secondary" className="text-xs">
          Admin View (EN)
        </Badge>
      )}
    </div>
  );
}