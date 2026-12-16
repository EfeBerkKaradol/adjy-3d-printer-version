"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cartStore";
import { useSession } from "next-auth/react";
import { CheckoutSteps } from "@/components/checkout/CheckoutSteps";
import { CartSummaryStep } from "@/components/checkout/CartSummaryStep";
import { AddressStep } from "@/components/checkout/AddressStep";
import { BuyerDetailsStep } from "@/components/checkout/BuyerDetailsStep";
import type { SavedAddress } from "@/components/checkout/AddressStep";
import { ShippingStep } from "@/components/checkout/ShippingStep";
import { PaymentStep } from "@/components/checkout/PaymentStep";
import { OrderSummaryPanel } from "@/components/checkout/OrderSummaryPanel";
import { CouponInput } from "@/components/checkout/CouponInput";
import {
  getShippingOptions,
  getShippingPrice,
  getDefaultShipping,
  applyShippingCoupon,
} from "@/lib/shipping";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, ShoppingBag } from "lucide-react";
import Link from "next/link";
import type {
  ShippingAddressInput,
  BillingAddressInput,
} from "@/lib/validations/order";
import { CheckoutSkeleton } from "@/components/ui/page-skeletons";
import { useKampanya } from "@/hooks/useKampanya";
import { KampanyaNotu } from "@/components/kampanya/KampanyaNotu";

// ==========================================
// CHECKOUT SAYFASI
// 4 adımlı ödeme akışı:
// 1. Sepet Özeti
// 2. Adres Bilgileri (kayıtlı adres seçimi + yeni adres)
// 3. Kargo Seçimi
// 4. Ödeme (iyzico)
// ==========================================

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { items, totalPrice } = useCartStore();

  const [step, setStep] = useState(1);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [guestToken, setGuestToken] = useState<string | null>(null);

  // Hesap açmadan sipariş verenin iletişim bilgileri
  const [guest, setGuest] = useState({ fullName: "", email: "", phone: "" });

  // Fatura bilgileri — bireysel/kurumsal
  const [invoice, setInvoice] = useState<{
    type: "BIREYSEL" | "KURUMSAL";
    identityNumber: string;
    title: string;
    taxOffice: string;
    taxNumber: string;
  }>({ type: "BIREYSEL", identityNumber: "", title: "", taxOffice: "", taxNumber: "" });

  // Giriş zorunlu değil: oturum yoksa iletişim bilgileriyle
  // devam edilir, arkada şifresiz bir kayıt açılır.
  const isGuestCheckout = !session?.user;

  // Kayıtlı adresler
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressesLoaded, setAddressesLoaded] = useState(false);

  // Adres state
  const [shippingAddress, setShippingAddress] = useState<ShippingAddressInput>({
    fullName: session?.user?.name || "",
    addressLine: "",
    city: "",
    state: "",
    postalCode: "",
    country: "TR",
    phone: "",
  });
  const [billingAddress, setBillingAddress] = useState<BillingAddressInput>({
    fullName: "",
    addressLine: "",
    city: "",
    state: "",
    postalCode: "",
    country: "TR",
  });
  const [useSameAddress, setUseSameAddress] = useState(true);

  // Adres kaydetme checkbox state
  const [saveShippingAddress, setSaveShippingAddress] = useState(false);
  const [saveBillingAddress, setSaveBillingAddress] = useState(false);

  // Adres isimleri (kullanıcının vereceği benzersiz isim)
  const [shippingAddressTitle, setShippingAddressTitle] = useState("");
  const [billingAddressTitle, setBillingAddressTitle] = useState("");

  // Kupon state
  const [appliedCoupon, setAppliedCoupon] = useState<{
    couponId: string;
    code: string;
    type: string;
    value: number;
    calculatedDiscount: number;
  } | null>(null);

  // Kargo state
  const total = totalPrice();
  // Yılbaşı 1 alana 1 bedava: kargo sınırı ödenecek ürün tutarına bakar
  const kampanya = useKampanya(items);
  const odenecekUrunTutari = Math.max(0, total - kampanya.indirim);
  const defaultShipping = getDefaultShipping(odenecekUrunTutari);
  const [selectedShipping, setSelectedShipping] = useState(defaultShipping.id);
  const shippingOptions = getShippingOptions(odenecekUrunTutari);
  // Kargo kuponu ürün toplamına değil kargoya uygulanır
  const shippingCost =
    appliedCoupon?.type === "FREE_SHIPPING"
      ? applyShippingCoupon(
          getShippingPrice(selectedShipping, odenecekUrunTutari),
          appliedCoupon.value
        )
      : getShippingPrice(selectedShipping, odenecekUrunTutari);
  // Yüzde/tutar kuponu kampanyayla birleşmez (sunucu da uygulamaz)
  const kuponIndirimi =
    appliedCoupon && (appliedCoupon.type === "FREE_SHIPPING" || kampanya.indirim <= 0)
      ? appliedCoupon.calculatedDiscount
      : 0;

  // Ücretsiz kargo seçiliyken sepet sınırın altına düştüyse standarda dön
  useEffect(() => {
    if (!shippingOptions.some((o) => o.id === selectedShipping)) {
      setSelectedShipping(defaultShipping.id);
    }
  }, [shippingOptions, selectedShipping, defaultShipping.id]);

  // Kayıtlı adresleri yükle
  useEffect(() => {
    if (!session?.user) return;

    async function fetchAddresses() {
      try {
        const res = await fetch("/api/addresses");
        if (res.ok) {
          const data = await res.json();
          setSavedAddresses(data.addresses || []);

          // Varsayılan adresi otomatik doldur
          const defaultAddr = (data.addresses || []).find(
            (a: SavedAddress) => a.isDefault
          );
          if (defaultAddr) {
            setShippingAddress({
              fullName: defaultAddr.fullName || session?.user?.name || "",
              addressLine: defaultAddr.addressLine,
              city: defaultAddr.city,
              state: defaultAddr.state || "",
              postalCode: defaultAddr.postalCode || "",
              country: defaultAddr.country,
              phone: defaultAddr.phone || "",
            });
          }
        }
      } catch {
        // Adresler yüklenemedi — kullanıcı yine de elle girebilir
      } finally {
        setAddressesLoaded(true);
      }
    }

    fetchAddresses();
  }, [session?.user]);

  // Adres kaydetme fonksiyonu
  const saveAddressToProfile = async (
    address: {
      fullName: string;
      addressLine: string;
      city: string;
      state?: string;
      postalCode?: string;
      country: string;
      phone?: string;
    },
    type: "SHIPPING" | "BILLING",
    title: string
  ) => {
    try {
      await fetch("/api/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          fullName: address.fullName,
          phone: address.phone || null,
          addressLine: address.addressLine,
          city: address.city,
          state: address.state || null,
          postalCode: address.postalCode || null,
          country: address.country,
          type,
          isDefault: savedAddresses.length === 0, // İlk adres varsayılan olsun
        }),
      });
    } catch {
      // Adres kaydedilemedi — sipariş yine de devam eder
    }
  };

  // Sipariş oluştur ve ödeme adımına geç
  const handleProceedToPayment = useCallback(async () => {
    setCreatingOrder(true);
    try {
      // Checkbox işaretliyse adresleri kaydet
      if (saveShippingAddress && shippingAddressTitle.trim()) {
        await saveAddressToProfile(
          { ...shippingAddress, phone: shippingAddress.phone },
          "SHIPPING",
          shippingAddressTitle
        );
      }
      if (!useSameAddress && saveBillingAddress && billingAddressTitle.trim()) {
        await saveAddressToProfile(billingAddress, "BILLING", billingAddressTitle);
      }

      // Sepet ürünlerini API'ye gönder
      const orderItems = items.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        calculatedPrice: item.calculatedPrice ?? item.product.basePrice,
        customizationId: item.customization?.id || null,
        customParams: item.customization?.parameters || null,
      }));

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guest: isGuestCheckout ? guest : undefined,
          invoice,
          shippingAddress,
          billingAddress: useSameAddress ? undefined : billingAddress,
          useSameAddress,
          shippingMethod: selectedShipping,
          items: orderItems,
          couponCode: appliedCoupon?.code || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Siparis olusturulamadi");
        return;
      }

      setOrderId(data.order.id);
      setOrderNumber(data.order.orderNumber ?? null);
      setGuestToken(data.order.guestToken ?? null);
      setStep(4);
    } catch {
      toast.error("Siparis olusturulurken bir hata olustu");
    } finally {
      setCreatingOrder(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    items,
    shippingAddress,
    billingAddress,
    useSameAddress,
    selectedShipping,
    saveShippingAddress,
    saveBillingAddress,
    shippingAddressTitle,
    billingAddressTitle,
    savedAddresses.length,
    isGuestCheckout,
    guest,
    invoice,
  ]);

  // Auth yükleniyor
  if (status === "loading" || (!addressesLoaded && session?.user)) {
    return (
      <CheckoutSkeleton />
    );
  }

  // Sepet boş (ve sipariş henüz oluşturulmadı)
  if (items.length === 0 && !orderId) {
    return (
      <div className="container mx-auto max-w-7xl px-4 py-16 text-center">
        <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Sepetiniz Boş</h1>
        <p className="text-muted-foreground mb-6">
          Ödeme yapabilmek için sepetinize ürün ekleyin.
        </p>
        <Button asChild>
          <Link href="/products">Ürünlere Göz At</Link>
        </Button>
      </div>
    );
  }

  // Kargo seçim adımında "Devam" → sipariş oluştur
  const handleShippingNext = () => {
    handleProceedToPayment();
  };

  // Seçili kargo adı
  const selectedShippingOption = shippingOptions.find(
    (o) => o.id === selectedShipping
  );

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Ödeme</h1>

      {/* Adım göstergesi */}
      <CheckoutSteps currentStep={step} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sol: Aktif adım */}
        <div className="lg:col-span-2">
          {step === 1 && (
            <CartSummaryStep
              items={items}
              totalPrice={total}
              kampanya={kampanya}
              onNext={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <div className="space-y-6">
              <BuyerDetailsStep
                isGuest={isGuestCheckout}
                guest={guest}
                invoice={invoice}
                onGuestChange={setGuest}
                onInvoiceChange={setInvoice}
              />
            <AddressStep
              shippingAddress={shippingAddress}
              billingAddress={billingAddress}
              useSameAddress={useSameAddress}
              savedAddresses={savedAddresses}
              saveShippingAddress={saveShippingAddress}
              saveBillingAddress={saveBillingAddress}
              shippingAddressTitle={shippingAddressTitle}
              billingAddressTitle={billingAddressTitle}
              onShippingChange={setShippingAddress}
              onBillingChange={setBillingAddress}
              onUseSameAddressChange={setUseSameAddress}
              onSaveShippingChange={setSaveShippingAddress}
              onSaveBillingChange={setSaveBillingAddress}
              onShippingTitleChange={setShippingAddressTitle}
              onBillingTitleChange={setBillingAddressTitle}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
            </div>
          )}

          {step === 3 && (
            <>
              {creatingOrder ? (
                <div className="text-center py-12">
                  <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Siparişiniz oluşturuluyor...
                  </p>
                </div>
              ) : (
                <ShippingStep
                  shippingOptions={shippingOptions}
                  selectedShipping={selectedShipping}
                  onShippingChange={setSelectedShipping}
                  onNext={handleShippingNext}
                  onBack={() => setStep(2)}
                />
              )}
            </>
          )}

          {step === 4 && (
            <PaymentStep
              orderId={orderId}
              orderNumber={orderNumber}
              guestToken={guestToken}
              onBack={() => router.push("/cart")}
            />
          )}
        </div>

        {/* Sağ: Sipariş özeti paneli */}
        {step < 4 && (
          <div className="lg:col-span-1">
            <OrderSummaryPanel
              items={items}
              totalPrice={total}
              shippingCost={step >= 3 ? shippingCost : -1}
              shippingMethod={
                step >= 3 ? selectedShippingOption?.name || null : null
              }
              discountAmount={kuponIndirimi}
              couponCode={appliedCoupon?.code || null}
              kampanya={kampanya}
            />
            <KampanyaNotu kampanya={kampanya} className="mt-4" />
            {/* Kupon Girisi */}
            <div className="mt-4">
              <CouponInput
                orderTotal={odenecekUrunTutari}
                kampanyaIndirimi={kampanya.indirim}
                appliedCoupon={appliedCoupon}
                onCouponApplied={(coupon) => setAppliedCoupon(coupon)}
                onCouponRemoved={() => setAppliedCoupon(null)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
