"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { logout } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Container, Row } from "@/components/layout/layout";

const LINKS = [
  { href: "/movements", label: "Movimientos" },
  { href: "/account", label: "Cuenta" },
];

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <header className="border-b border-border bg-card">
      <Container className="py-3">
        <Row justify="between">
          <Row gap="md" role="navigation" aria-label="Principal">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-foreground",
                  pathname === link.href ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {link.label}
              </Link>
            ))}
          </Row>
          <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Cerrar sesión">
            <LogOut className="h-4 w-4" aria-hidden />
            Salir
          </Button>
        </Row>
      </Container>
    </header>
  );
}
