export enum AppMode {
  HOME = 'HOME',
  THERAPY = 'THERAPY',
  MOOD = 'MOOD',
  PLAN = 'PLAN',
}

export interface Message {
  role: 'user' | 'model';
  text: string;
}

export interface PlanStep {
  title: string;
  description: string;
  duration: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface PersonalizedPlan {
  summary: string;
  emotionalState: string;
  steps: PlanStep[];
}

export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
}
