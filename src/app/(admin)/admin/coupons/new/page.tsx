"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { GlassSelect } from "@/components/ui/glass-select";

export default function NewCouponPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    code: "",
    description: "",
    type: "PERCENTAGE" as "PERCENTAGE" | "FIXED" | "FREE_SHIPPING",
    value: "",
    minOrderAmount: "",
    maxUses: "",
    validTo: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code,
          description: form.description || undefined,
          type: form.type,
          value: parseFloat(form.value),
          minOrderAmount: form.minOrderAmount ? parseFloat(form.minOrderAmount) : null,
          maxUses: form.maxUses ? parseInt(form.maxUses) : null,
          validTo: form.validTo || null,
          isActive: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Kupon oluşturulamadı");
        return;
      }

      toast.success("Kupon başarıyla oluşturuldu");
      router.push("/admin/coupons");
    } catch {
      toast.error("Bir hata oluştu");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/coupons">
          <ArrowLeft className="h-5 w-5 text-muted-foreground hover:text-foreground" />
        </Link>
        <h1 className="text-2xl font-bold">Yeni Kupon</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kupon Bilgileri</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">Kupon Kodu</Label>
                <Input
                  id="code"
                  placeholder="ADJY20"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  className="uppercase"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Indirim Tipi</Label>
                <GlassSelect
                  id="type"
                  value={form.type}
                  onValueChange={(v) => setForm({ ...form, type: v as "PERCENTAGE" | "FIXED" | "FREE_SHIPPING" })}
                  options={[
                    { value: "PERCENTAGE", label: "Yuzde (%)" },
                    { value: "FIXED", label: "Sabit Tutar (TL)" },
                    { value: "FREE_SHIPPING", label: "Kargo indirimi (%)" },
                  ]}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Aciklama (Opsiyonel)</Label>
              <Input
                id="description"
                placeholder="Yeni uye indirimi"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="value">
                  Deger {form.type === "FIXED" ? "(TL)" : "(%)"}
                </Label>
                <Input
                  id="value"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={form.type === "PERCENTAGE" ? "20" : "50.00"}
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minOrderAmount">Min. Siparis (TL)</Label>
                <Input
                  id="minOrderAmount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="100.00"
                  value={form.minOrderAmount}
                  onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxUses">Maks Kullanim</Label>
                <Input
                  id="maxUses"
                  type="number"
                  min="1"
                  placeholder="Sinirsiz"
                  value={form.maxUses}
                  onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="validTo">Bitis Tarihi (Opsiyonel)</Label>
              <Input
                id="validTo"
                type="datetime-local"
                value={form.validTo}
                onChange={(e) => setForm({ ...form, validTo: e.target.value })}
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Kupon Olustur
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Iptal
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
