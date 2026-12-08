// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus.

import { PROJECT_BRANDING } from '@shared/branding';
import '../../styles/project-branding.css';

/** Mounted outside routed error/suspense content so every app surface retains its credit. */
export function ProjectAttribution() {
  return (
    <>
      <div className="project-watermark" aria-hidden="true">
        {PROJECT_BRANDING.watermark}
      </div>
      <div className="project-attribution" role="note" aria-label="Design and development attribution">
        <span>{PROJECT_BRANDING.credit}</span>
        <a
          className="project-attribution-provider"
          href={PROJECT_BRANDING.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${PROJECT_BRANDING.url} — ${PROJECT_BRANDING.watermark} (opens in a new tab)`}
        >
          {PROJECT_BRANDING.url}
        </a>
        <a
          className="project-attribution-contact"
          href={PROJECT_BRANDING.contactUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${PROJECT_BRANDING.contactLabel}: ${PROJECT_BRANDING.contactPhone} (opens in a new tab)`}
        >
          {PROJECT_BRANDING.contactLabel}: {PROJECT_BRANDING.contactPhone}
        </a>
      </div>
    </>
  );
}
