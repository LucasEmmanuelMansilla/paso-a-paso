import { create } from 'zustand';
import type { PermissionStatus } from '../infrastructure/activity/types';

type PermissionPromptState = {
  status: PermissionStatus | null;
  show: (status: PermissionStatus) => void;
  hide: () => void;
};

export const usePermissionPromptStore = create<PermissionPromptState>(set => ({
  status: null,
  show: status => set({ status }),
  hide: () => set({ status: null }),
}));
