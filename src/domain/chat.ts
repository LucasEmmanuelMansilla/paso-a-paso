export type ChatRole = 'user' | 'agent';

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
  createdAtMs: number;
};

export type AgentActivityContext = {
  steps: number;
  dailyGoal: number;
  distanceMeters: number;
  activeMinutes: number;
  calories: number;
  streakDays: number;
  weeklySteps: number[];
  generatedTodayMs: number;
  consumedTodayMs: number;
  balanceMs: number;
};

export const MAX_CHAT_TEXT_LENGTH = 500;

export function normalizeChatText(text: string): string {
  return text.trim().slice(0, MAX_CHAT_TEXT_LENGTH);
}

export function isSendableChatText(text: string): boolean {
  return normalizeChatText(text).length > 0;
}

export function createChatMessage(params: {
  role: ChatRole;
  text: string;
  createdAtMs: number;
  nonce: string;
}): ChatMessage {
  return {
    id: `${params.role}-${params.createdAtMs}-${params.nonce}`,
    role: params.role,
    text: params.role === 'user' ? normalizeChatText(params.text) : params.text,
    createdAtMs: params.createdAtMs,
  };
}
