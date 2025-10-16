// This file is deprecated - functionality moved to client-providers.tsx and static-shell.tsx
// Keep for backward compatibility during migration

"use client";

import { ClientProviders } from "@/components/client-providers";

interface ClientAppProps {
  children: React.ReactNode;
}

export function ClientApp({ children }: ClientAppProps) {
  return <ClientProviders>{children}</ClientProviders>;
}
