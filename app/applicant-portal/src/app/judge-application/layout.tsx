'use client';

import { useUser } from '@/hooks/auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Judges only need to be signed in; they don't create a hacker profile.
export default function JudgeApplicationLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isLoading } = useUser();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace(`/authenticate?returnTo=${encodeURIComponent('/judge-application')}`);
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) return null;
  return <main className="portal-page">{children}</main>;
}
