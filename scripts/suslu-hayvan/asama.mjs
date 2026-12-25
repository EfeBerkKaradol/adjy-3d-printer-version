// Aşamaların alanları: taslak (gövde), govde (taban + ayrıntı ayrı ızgaralarda), oya (oyulmuş kabuk)
const duz = (f) => (x, y, z) => Math.max(f(x, y, z), -z);
export async function alanlar(W, ek) {
  const H = await import(`./yontma/${W.hayvan}.mjs`);
  if (ek.asama === "oya") return (await import("./oya.mjs")).oyaAlani(W, ek, H);
  if (ek.asama === "ek") return [{ f: duz(H.ekParca()) }];
  const { taban, tam } = H.kur(); return ek.asama === "taslak" ? [{ f: duz(tam) }] : [{ f: taban }, { f: tam }];
}
