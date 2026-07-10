"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiRequest, ApiError } from "@/lib/api-client";
import { useRequireAuth } from "@/lib/session";
import type { UserProfile } from "@/lib/api-types";
import { AppNav } from "@/components/layout/app-nav";
import { Container, Stack } from "@/components/layout/layout";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/feedback/states";

const CURRENCIES = ["ARS", "USD", "EUR"];
const SELECT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60";

export default function AccountPage() {
  const ready = useRequireAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currency, setCurrency] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const me = await apiRequest<UserProfile>("/users/me");
      setProfile(me);
      setCurrency(me.defaultCurrency);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar tu cuenta.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaveError(null);
    setSaving(true);
    try {
      const updated = await apiRequest<UserProfile>("/users/me/currency", {
        method: "PATCH",
        body: { defaultCurrency: currency },
      });
      setProfile(updated);
      setFeedback("Moneda actualizada.");
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "No se pudo actualizar la moneda.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!ready) return <LoadingState />;

  return (
    <>
      <AppNav />
      <Container>
        {loading ? (
          <LoadingState />
        ) : error ? (
          <Stack gap="sm">
            <ErrorBanner message={error} />
            <Button variant="outline" onClick={() => void load()}>
              Reintentar
            </Button>
          </Stack>
        ) : profile ? (
          <Card>
            <CardHeader>
              <CardTitle>Cuenta</CardTitle>
              <CardDescription>{profile.email}</CardDescription>
            </CardHeader>
            <form onSubmit={onSave}>
              <CardContent>
                <Stack gap="md">
                  {feedback ? (
                    <p className="text-sm text-success">{feedback}</p>
                  ) : null}
                  {saveError ? <ErrorBanner message={saveError} /> : null}
                  <div>
                    <Label htmlFor="currency">Moneda por defecto</Label>
                    <select
                      id="currency"
                      className={SELECT_CLASS}
                      value={currency}
                      disabled={!profile.canChangeCurrency}
                      onChange={(e) => setCurrency(e.target.value)}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    {!profile.canChangeCurrency ? (
                      <p className="mt-2 text-sm text-muted-foreground">
                        No podés cambiar la moneda: tu cuenta ya tiene movimientos o
                        membresías de grupo.
                      </p>
                    ) : null}
                  </div>
                  <Button
                    type="submit"
                    disabled={saving || !profile.canChangeCurrency || currency === profile.defaultCurrency}
                  >
                    {saving ? "Guardando…" : "Guardar moneda"}
                  </Button>
                </Stack>
              </CardContent>
            </form>
          </Card>
        ) : (
          <EmptyState title="Sin datos de cuenta" />
        )}
      </Container>
    </>
  );
}
