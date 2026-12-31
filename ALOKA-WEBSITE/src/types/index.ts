export interface AICapability {
  id: string;
  title: string;
  category: string;
  description: string;
  iconName: string;
  accentColor: string;
  accentBg: string;
  badge: string;
  details: string[];
  metrics?: {
    value: string;
    label: string;
  };
}

export interface WorkflowStep {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  accentColor: string;
  iconName: string;
  featureBullets: string[];
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: "General" | "Technology" | "Security" | "Integrations";
}
