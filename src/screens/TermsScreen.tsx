import React from 'react';
import { LegalDocument } from '../components/LegalDocument';

const SECTIONS = ['service', 'lock', 'method', 'credits', 'control', 'emergency', 'plus', 'accept'];

export function TermsScreen() {
  return <LegalDocument scope="terms" sections={SECTIONS} />;
}
