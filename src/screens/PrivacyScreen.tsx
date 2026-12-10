import React from 'react';
import { LegalDocument } from '../components/LegalDocument';

const SECTIONS = ['data', 'agent', 'analytics', 'a11y', 'overlay', 'health', 'share', 'billing', 'retention'];

export function PrivacyScreen() {
  return <LegalDocument scope="privacy" sections={SECTIONS} />;
}
