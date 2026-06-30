import React, { createContext, useState, useContext, ReactNode } from 'react';

export type Language = 'en' | 'es' | 'tl' | 'hi' | 'fr';

export interface Translations {
  welcome: string;
  voiceReport: string;
  imageAnalysis: string;
  liveDigitalTwin: string;
  myImpact: string;
  switchLanguage: string;
  tryTheseFeatures: string;
  communityHealth: string;
  nearbyIssues: string;
  emergencyAlerts: string;
  trendingIssues: string;
  quickActions: string;
  aiAssistant: string;
  noIssues: string;
  noIssuesSub: string;
  submitToAI: string;
  analyzingImage: string;
  detectingIssue: string;
  calculatingSeverity: string;
  assigningDepartment: string;
  updatingDigitalTwin: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    welcome: "Hello, Citizen",
    voiceReport: "Voice Report",
    imageAnalysis: "AI Image Analysis",
    liveDigitalTwin: "Explore Live Digital Twin",
    myImpact: "View My Impact",
    switchLanguage: "Switch Language",
    tryTheseFeatures: "🚀 Try These Features",
    communityHealth: "Community Health Index",
    nearbyIssues: "Nearby Unresolved Issues",
    emergencyAlerts: "⚡ Emergency Alerts",
    trendingIssues: "Trending Unresolved",
    quickActions: "Quick Actions",
    aiAssistant: "AI Citizen Copilot",
    noIssues: "🎉 Great news!",
    noIssuesSub: "Your area currently has no active reported issues.",
    submitToAI: "Submit to AI Dispatch",
    analyzingImage: "Analyzing Image",
    detectingIssue: "✓ Detecting Issue",
    calculatingSeverity: "✓ Calculating Severity",
    assigningDepartment: "✓ Assigning Department",
    updatingDigitalTwin: "✓ Updating Digital Twin"
  },
  es: {
    welcome: "Hola, Ciudadano",
    voiceReport: "Reporte de Voz",
    imageAnalysis: "Análisis de Imagen IA",
    liveDigitalTwin: "Explorar Gemelo Digital",
    myImpact: "Ver Mi Impacto",
    switchLanguage: "Cambiar Idioma",
    tryTheseFeatures: "🚀 Pruebe estas funciones",
    communityHealth: "Índice de Salud Comunitaria",
    nearbyIssues: "Problemas Cercanos No Resueltos",
    emergencyAlerts: "⚡ Alertas de Emergencia",
    trendingIssues: "Tendencias No Resueltas",
    quickActions: "Acciones Rápidas",
    aiAssistant: "Copiloto Ciudadano IA",
    noIssues: "🎉 ¡Excelentes noticias!",
    noIssuesSub: "Su área actualmente no tiene problemas reportados activos.",
    submitToAI: "Enviar a Despacho de IA",
    analyzingImage: "Analizando Imagen",
    detectingIssue: "✓ Detectando Problema",
    calculatingSeverity: "✓ Calculando Gravedad",
    assigningDepartment: "✓ Asignando Departamento",
    updatingDigitalTwin: "✓ Actualizando Gemelo Digital"
  },
  tl: {
    welcome: "Kamusta, Mamamayan",
    voiceReport: "Ulat ng Boses",
    imageAnalysis: "Pagsusuri ng Larawan gamit ang AI",
    liveDigitalTwin: "I-explore ang Live Digital Twin",
    myImpact: "Tingnan ang Aking Epekto",
    switchLanguage: "Palitan ang Wika",
    tryTheseFeatures: "🚀 Subukan ang mga Tampok na Ito",
    communityHealth: "Index ng Kalusugan ng Komunidad",
    nearbyIssues: "Mga Kalapit na Hindi Nalulutas na Problema",
    emergencyAlerts: "⚡ Mga Alerto sa Emergency",
    trendingIssues: "Umuusbong na Hindi Nalulutas",
    quickActions: "Mabilis na Aksyon",
    aiAssistant: "AI Copilot ng Mamamayan",
    noIssues: "🎉 Magandang balita!",
    noIssuesSub: "Kasalukuyang walang aktibong inulat na problema sa iyong lugar.",
    submitToAI: "Ipadala sa AI Dispatch",
    analyzingImage: "Sinusuri ang Larawan",
    detectingIssue: "✓ Natutukoy ang Problema",
    calculatingSeverity: "✓ Kinakalkula ang Kalubhaan",
    assigningDepartment: "✓ Itinatalaga ang Kagawaran",
    updatingDigitalTwin: "✓ Ina-update ang Digital Twin"
  },
  hi: {
    welcome: "नमस्ते, नागरिक",
    voiceReport: "आवाज रिपोर्ट",
    imageAnalysis: "एआई छवि विश्लेषण",
    liveDigitalTwin: "लाइव डिजिटल ट्विन देखें",
    myImpact: "मेरा प्रभाव देखें",
    switchLanguage: "भाषा बदलें",
    tryTheseFeatures: "🚀 इन सुविधाओं को आजमाएं",
    communityHealth: "सामुदायिक स्वास्थ्य सूचकांक",
    nearbyIssues: "आसपास के अनसुलझे मुद्दे",
    emergencyAlerts: "⚡ आपातकालीन अलर्ट",
    trendingIssues: "ट्रेंडिंग अनसुलझे",
    quickActions: "त्वरित कार्रवाई",
    aiAssistant: "एआई नागरिक कोपायलट",
    noIssues: "🎉 बड़ी खुशखबरी!",
    noIssuesSub: "आपके क्षेत्र में वर्तमान में कोई सक्रिय रिपोर्ट की गई समस्या नहीं है।",
    submitToAI: "एआई डिस्पैच को भेजें",
    analyzingImage: "छवि का विश्लेषण किया जा रहा है",
    detectingIssue: "✓ समस्या का पता लगाना",
    calculatingSeverity: "✓ गंभीरता की गणना",
    assigningDepartment: "✓ विभाग सौंपना",
    updatingDigitalTwin: "✓ डिजिटल ट्विन अपडेट करना"
  },
  fr: {
    welcome: "Bonjour, Citoyen",
    voiceReport: "Rapport Vocal",
    imageAnalysis: "Analyse d'Image par IA",
    liveDigitalTwin: "Explorer le Jumeau Numérique",
    myImpact: "Voir Mon Impact",
    switchLanguage: "Changer de Langue",
    tryTheseFeatures: "🚀 Essayer ces fonctionnalités",
    communityHealth: "Indice de Santé Communautaire",
    nearbyIssues: "Problèmes Non Résolus à Proximité",
    emergencyAlerts: "⚡ Alertes d'Urgence",
    trendingIssues: "Tendances Non Résolues",
    quickActions: "Actions Rapides",
    aiAssistant: "Copilote Citoyen IA",
    noIssues: "🎉 Excellente nouvelle !",
    noIssuesSub: "Votre région ne compte actuellement aucun problème actif signalé.",
    submitToAI: "Soumettre à la Répartition IA",
    analyzingImage: "Analyse de l'Image",
    detectingIssue: "✓ Détection du Problème",
    calculatingSeverity: "✓ Calcul de la Gravité",
    assigningDepartment: "✓ Affectation du Département",
    updatingDigitalTwin: "✓ Mise à jour du Jumeau Numérique"
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('en');

  const t = translations[language];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
};
