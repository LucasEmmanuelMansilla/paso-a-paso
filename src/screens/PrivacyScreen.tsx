import React from 'react';
import { LegalDocument } from '../components/LegalDocument';

const SECTIONS = ['data', 'agent', 'a11y', 'usage', 'overlay', 'health', 'share', 'billing', 'retention'];

export function PrivacyScreen() {
  return <LegalDocument scope="privacy" sections={SECTIONS} />;
}
