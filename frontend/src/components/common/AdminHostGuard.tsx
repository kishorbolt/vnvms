import React, { useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';
import { SchoolEmblem } from './SchoolEmblem';
import { SCHOOL_INFO } from '../../constants/schoolInfo';

const PUBLIC_WEBSITE_HOSTS = new Set(['www.vnvms.website', 'vnvms.website']);
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const DEFAULT_ADMIN_CANONICAL_ORIGIN = 'https://admin.vnvms.website';

function parseAllowedHosts(rawValue: string | undefined): string[] {
  const value = (rawValue ?? 'admin.vnvms.website').trim();
  if (!value) return ['admin.vnvms.website'];
  return value
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

function isHostnameAuthorized(hostname: string): { allowed: boolean; isPublicWebsiteHost: boolean } {
  const normalized = hostname.toLowerCase();
  if (PUBLIC_WEBSITE_HOSTS.has(normalized)) {
    return { allowed: false, isPublicWebsiteHost: true };
  }
  if (LOOPBACK_HOSTS.has(normalized)) {
    return { allowed: true, isPublicWebsiteHost: false };
  }

  const allowedHosts = parseAllowedHosts(import.meta.env.VITE_ADMIN_ALLOWED_HOSTS);
  const matched = allowedHosts.some((rule) =>
    rule.startsWith('.')
      ? normalized.endsWith(rule) || normalized === rule.slice(1)
      : normalized === rule
  );
  return { allowed: matched, isPublicWebsiteHost: false };
}

/**
 * Restricts rendering of the administrator portal to approved admin hostnames
 * and blocks access through public school website domains.
 */
export const AdminHostGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const { allowed, isPublicWebsiteHost } = isHostnameAuthorized(hostname);
  const targetUrl =
    typeof window !== 'undefined'
      ? `${DEFAULT_ADMIN_CANONICAL_ORIGIN}${window.location.pathname}${window.location.search}${window.location.hash}`
      : DEFAULT_ADMIN_CANONICAL_ORIGIN;

  useEffect(() => {
    if (!allowed && isPublicWebsiteHost && typeof window !== 'undefined') {
      window.location.replace(targetUrl);
    }
  }, [allowed, isPublicWebsiteHost, targetUrl]);

  if (!allowed) {
    return (
      <div className="min-h-screen bg-ivory-50 flex items-center justify-center px-4 py-12 text-slate-800">
        <div className="max-w-md w-full bg-white rounded-2xl border border-amber-200/80 shadow-md p-8 text-center space-y-5">
          <div className="flex justify-center">
            <div className="bg-ivory-50 rounded-2xl p-2.5 border border-amber-200/80 inline-flex">
              <SchoolEmblem className="h-12 w-12" />
            </div>
          </div>
          <div className="inline-flex items-center justify-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            Restricted Domain
          </div>
          <h1 className="font-serif text-xl font-bold text-navy-950">
            Administrator Portal Access Restricted
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            The {SCHOOL_INFO.shortName} Administrator Portal is only available on its dedicated
            subdomain.
          </p>
          <a
            href={targetUrl}
            className="inline-flex items-center justify-center w-full px-4 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            Continue to {DEFAULT_ADMIN_CANONICAL_ORIGIN}
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
