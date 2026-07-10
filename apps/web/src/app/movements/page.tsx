"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api-client";
import { useRequireAuth } from "@/lib/session";
import { money, shortDate } from "@/lib/format";
import type { Balance, Category, Movement, MovementPage, MovementType } from "@/lib/api-types";
import { AppNav } from "@/components/layout/app-nav";
import { Container, Row, Stack } from "@/components/layout/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/feedback/states";
import { cn } from "@/lib/utils";

const SELECT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function MovementsPage() {
  const ready = useRequireAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);

  const [type, setType] = useState<MovementType>("EXPENSE");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bal, cats, page] = await Promise.all([
        apiRequest<Balance>("/movements/balance"),
        apiRequest<Category[]>("/categories"),
        apiRequest<MovementPage>("/movements?page=1&pageSize=50"),
      ]);
      setBalance(bal);
      setCategories(cats);
      setMovements(page.items);
      if (!categoryId && cats.length > 0) setCategoryId(cats[0]!.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudieron cargar tus datos.");
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    if (ready) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await apiRequest<Movement>("/movements", {
        method: "POST",
        body: { type, amount, date, categoryId, note: note || undefined },
      });
      // Reset only the value fields; keep type/category/date for fast entry.
      setAmount("");
      setNote("");
      await load();
    } catch (err) {
      // Preserve the form on failure (FR-034).
      setFormError(err instanceof ApiError ? err.message : "No se pudo guardar el movimiento.");
    } finally {
      setSubmitting(false);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm("¿Eliminar este movimiento? Esta acción no se puede deshacer.")) {
      return;
    }
    try {
      await apiRequest(`/movements/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo eliminar el movimiento.");
    }
  }

  if (!ready) return <LoadingState />;

  return (
    <>
      <AppNav />
      <Container>
        <Stack gap="lg">
          <Card>
            <CardHeader>
              <CardDescription>Saldo personal</CardDescription>
              <CardTitle className="text-3xl">
                {balance ? money(balance.balance, balance.currencyCode) : "—"}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Nuevo movimiento</CardTitle>
            </CardHeader>
            <form onSubmit={onCreate}>
              <CardContent>
                <Stack gap="md">
                  {formError ? <ErrorBanner message={formError} /> : null}
                  <Row gap="md" className="flex-wrap">
                    <div className="min-w-[8rem] flex-1">
                      <Label htmlFor="type">Tipo</Label>
                      <select
                        id="type"
                        className={SELECT_CLASS}
                        value={type}
                        onChange={(e) => setType(e.target.value as MovementType)}
                      >
                        <option value="EXPENSE">Egreso</option>
                        <option value="INCOME">Ingreso</option>
                      </select>
                    </div>
                    <div className="min-w-[8rem] flex-1">
                      <Label htmlFor="amount">Monto</Label>
                      <Input
                        id="amount"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                      />
                    </div>
                  </Row>
                  <Row gap="md" className="flex-wrap">
                    <div className="min-w-[8rem] flex-1">
                      <Label htmlFor="date">Fecha</Label>
                      <Input
                        id="date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        required
                      />
                    </div>
                    <div className="min-w-[8rem] flex-1">
                      <Label htmlFor="category">Categoría</Label>
                      <select
                        id="category"
                        className={SELECT_CLASS}
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        required
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Row>
                  <div>
                    <Label htmlFor="note">Nota (opcional)</Label>
                    <Input
                      id="note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={500}
                    />
                  </div>
                  <Button type="submit" disabled={submitting || categories.length === 0}>
                    {submitting ? "Guardando…" : "Agregar movimiento"}
                  </Button>
                </Stack>
              </CardContent>
            </form>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Movimientos</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <LoadingState />
              ) : error ? (
                <Stack gap="sm">
                  <ErrorBanner message={error} />
                  <Button variant="outline" onClick={() => void load()}>
                    Reintentar
                  </Button>
                </Stack>
              ) : movements.length === 0 ? (
                <EmptyState
                  title="Todavía no cargaste movimientos"
                  description="Agregá tu primer ingreso o egreso con el formulario de arriba."
                />
              ) : (
                <Stack gap="none">
                  {movements.map((m) => (
                    <Row
                      key={m.id}
                      justify="between"
                      className="border-b border-border py-3 last:border-b-0"
                    >
                      <Stack gap="none">
                        <span className="font-medium">
                          {categories.find((c) => c.id === m.categoryId)?.name ?? "—"}
                          {m.note ? (
                            <span className="text-muted-foreground"> · {m.note}</span>
                          ) : null}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {shortDate(m.date)}
                        </span>
                      </Stack>
                      <Row gap="sm">
                        <span
                          className={cn(
                            "font-semibold",
                            m.type === "INCOME" ? "text-success" : "text-destructive",
                          )}
                        >
                          {m.type === "INCOME" ? "+" : "−"}
                          {money(m.amount, m.currencyCode)}
                        </span>
                        {m.origin === "MANUAL" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Eliminar movimiento"
                            onClick={() => void onDelete(m.id)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">compartido</span>
                        )}
                      </Row>
                    </Row>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </>
  );
}
