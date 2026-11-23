export default function Privacy() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-bold">KVKK Aydınlatma Metni</h1>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">1. Toplanan Veriler</h2>
        <p>
          Kan bağışı eşleştirme platformunda ad, soyad, e-posta adresi, telefon numarası, konum ve
          kan grubu gibi kişisel veriler işlenebilir. Bağışçılardan ayrıca cinsiyet, doğum tarihi ve
          son bağış tarihi bilgileri alınabilir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">2. Verilerin İşlenme Amacı</h2>
        <p>
          Kişisel veriler, kullanıcı kaydı oluşturmak, kan bağışı taleplerini yönetmek ve uygun
          bağışçılarla ihtiyaç sahiplerini eşleştirmek amacıyla kullanılır.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">3. Verilerin Paylaşılması</h2>
        <p>
          Bağışçının telefon numarası ve tam konumu, bağışçı talebi kabul etmeden talep eden
          kullanıcıya gösterilmez. Haritada yaklaşık 500 metreye yuvarlanmış konum gösterilir. Talep
          kabul edildiğinde iletişim kurulabilmesi için bağışçının telefon numarası talep eden
          kullanıcıyla paylaşılabilir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">4. Verilerin Saklanması</h2>
        <p>
          Kişisel verilerin saklama süresi, işleme amacı ve ilgili mevzuat kapsamındaki
          yükümlülükler doğrultusunda belirlenir. Kesin saklama süresi platform yöneticisi
          tarafından açıklanmalıdır.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">5. Veri Silme Talepleri</h2>
        <p>
          Kullanıcılar, kişisel verilerinin silinmesini veya işlenmesine ilişkin bilgi verilmesini
          talep edebilir. Bu talepler için platform yöneticisinin ilan edeceği iletişim kanalı
          kullanılmalıdır.
        </p>
      </section>
    </main>
  );
}
