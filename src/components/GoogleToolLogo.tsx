import React from 'react';
import geminiLogo from '../assets/tools/gemini.svg';
import aiStudioLogo from '../assets/tools/aistudio.svg';
import firebaseLogo from '../assets/tools/firebase.svg';
import antigravityLogo from '../assets/tools/antigravity.png';
import colabLogo from '../assets/tools/colab.svg';
import bigqueryLogo from '../assets/tools/bigquery.svg';
import cloudRunLogo from '../assets/tools/cloudrun.svg';
import androidLogo from '../assets/tools/android.svg';
import sheetsLogo from '../assets/tools/sheets.svg';
import docsLogo from '../assets/tools/docs.svg';
import formsLogo from '../assets/tools/forms.svg';
import lookerLogo from '../assets/tools/looker.svg';
import googleLogo from '../assets/tools/google.svg';

const TOOL_LOGOS: Record<string, string> = {
  Gemini: geminiLogo,
  'Google AI Studio': aiStudioLogo,
  Firebase: firebaseLogo,
  Antigravity: antigravityLogo,
  Colab: colabLogo,
  BigQuery: bigqueryLogo,
  'Cloud Run': cloudRunLogo,
  Android: androidLogo,
  Sheets: sheetsLogo,
  'Google Docs': docsLogo,
  Forms: formsLogo,
  'Looker Studio': lookerLogo,
  Other: googleLogo,
};

interface GoogleToolLogoProps {
  tool: string;
  className?: string;
}

export const GoogleToolLogo: React.FC<GoogleToolLogoProps> = ({
  tool,
  className = 'w-4 h-4',
}) => {
  const src = TOOL_LOGOS[tool] || googleLogo;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className={`${className} object-contain shrink-0`}
      loading="lazy"
      decoding="async"
    />
  );
};
