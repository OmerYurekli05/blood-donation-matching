import { useTranslation } from "react-i18next";

export default function Privacy() {
  const { i18n } = useTranslation();
  const isEnglish = i18n.language.startsWith("en");

  return (
    <article className="ui-panel mx-4 my-8 max-w-3xl space-y-6 p-5 leading-relaxed sm:p-8 md:mx-auto md:my-12">
      <h1 className="text-3xl font-bold tracking-tight text-primary">
        {isEnglish ? "KVKK Privacy Notice" : "KVKK Aydınlatma Metni"}
      </h1>

      <section className="space-y-2 border-t border-border pt-5">
        <h2 className="text-xl font-semibold">
          {isEnglish ? "1. Collected Data" : "1. Toplanan Veriler"}
        </h2>
        <p className="text-muted-foreground">
          {isEnglish
            ? "Personal data such as first name, last name, email address, phone number, location and blood type may be processed on the blood donation matching platform. Gender, date of birth and last donation date may also be collected from donors."
            : "Kan bağışı eşleştirme platformunda ad, soyad, e-posta adresi, telefon numarası, konum ve kan grubu gibi kişisel veriler işlenebilir. Bağışçılardan ayrıca cinsiyet, doğum tarihi ve son bağış tarihi bilgileri alınabilir."}
        </p>
      </section>

      <section className="space-y-2 border-t border-border pt-5">
        <h2 className="text-xl font-semibold">
          {isEnglish ? "2. Purpose of Data Processing" : "2. Verilerin İşlenme Amacı"}
        </h2>
        <p className="text-muted-foreground">
          {isEnglish
            ? "Personal data is used to create user accounts, manage blood donation requests and match suitable donors with people in need."
            : "Kişisel veriler, kullanıcı kaydı oluşturmak, kan bağışı taleplerini yönetmek ve uygun bağışçılarla ihtiyaç sahiplerini eşleştirmek amacıyla kullanılır."}
        </p>
      </section>

      <section className="space-y-2 border-t border-border pt-5">
        <h2 className="text-xl font-semibold">
          {isEnglish ? "3. Data Sharing" : "3. Verilerin Paylaşılması"}
        </h2>
        <p className="text-muted-foreground">
          {isEnglish
            ? "The donor's phone number and exact location are not shown to the requesting user before the donor accepts the request. The map displays an approximate location rounded to 500 meters. Once the request is accepted, the donor's phone number may be shared with the requesting user to enable communication."
            : "Bağışçının telefon numarası ve tam konumu, bağışçı talebi kabul etmeden talep eden kullanıcıya gösterilmez. Haritada yaklaşık 500 metreye yuvarlanmış konum gösterilir. Talep kabul edildiğinde iletişim kurulabilmesi için bağışçının telefon numarası talep eden kullanıcıyla paylaşılabilir."}
        </p>
      </section>

      <section className="space-y-2 border-t border-border pt-5">
        <h2 className="text-xl font-semibold">
          {isEnglish ? "4. Data Retention" : "4. Verilerin Saklanması"}
        </h2>
        <p className="text-muted-foreground">
          {isEnglish
            ? "The retention period for personal data is determined according to the purpose of processing and obligations under applicable legislation. The exact retention period must be disclosed by the platform administrator."
            : "Kişisel verilerin saklama süresi, işleme amacı ve ilgili mevzuat kapsamındaki yükümlülükler doğrultusunda belirlenir. Kesin saklama süresi platform yöneticisi tarafından açıklanmalıdır."}
        </p>
      </section>

      <section className="space-y-2 border-t border-border pt-5">
        <h2 className="text-xl font-semibold">
          {isEnglish ? "5. Data Deletion Requests" : "5. Veri Silme Talepleri"}
        </h2>
        <p className="text-muted-foreground">
          {isEnglish
            ? "Users may request the deletion of their personal data or information regarding its processing. The communication channel announced by the platform administrator must be used for these requests."
            : "Kullanıcılar, kişisel verilerinin silinmesini veya işlenmesine ilişkin bilgi verilmesini talep edebilir. Bu talepler için platform yöneticisinin ilan edeceği iletişim kanalı kullanılmalıdır."}
        </p>
      </section>
    </article>
  );
}
