
export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE'
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface ChatHistory {
  id: string;
  title: string;
  messages: Message[];
  timestamp: number;
}

export interface UserProfile {
  id: string;
  name: string;
  gender: Gender;
  history: ChatHistory[];
}

export interface Prayer {
  id: string;
  title: string;
  text: string;
  category: string;
}

export interface Saint {
  id: string;
  name: string;
  life: string;
  help: string;
  detailedLife?: string;
}

export type AppState = 'onboarding' | 'main_menu' | 'chat' | 'daily_quote' | 'prayers' | 'saints' | 'history' | 'history_detail' | 'profile_selection' | 'saint_detail';
