import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Language } from '@/lib/translations';
import { translations } from '@/lib/translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  isAdmin: boolean;
  setIsAdmin: (admin: boolean) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('millwork-language');
    return (saved as Language) || 'en';
  });
  
  const [isAdmin, setIsAdmin] = useState(() => {
    const saved = localStorage.getItem('millwork-admin-mode');
    return saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('millwork-language', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('millwork-admin-mode', isAdmin.toString());
  }, [isAdmin]);

  const t = (key: string) => {
    const translation = translations[language];
    return translation[key as keyof typeof translation] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, isAdmin, setIsAdmin, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}