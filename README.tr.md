# workbench86

English: [README.md](README.md)

workbench86, mikroişlemciler laboratuvarı için bir web sayfasıdır. İçinde bir kod editörü, bir assembler ve DIGIAC 2000 eğitim setinin 80286 CPU kartının bir simülatörü var. Labda bu karta PAT denir. 8086 real mode assembly programınızı yazar, simülatörde komut komut çalıştırırsınız. Register'ların, belleğin ve kartın portlarının nasıl değiştiğini izlersiniz; geri de adım atabilirsiniz. Program doğru çalışınca onu seri kabloyla gerçek karta yüklersiniz.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png">
  <img src="docs/screenshots/overview.png" alt="workbench86 penceresi: solda dosyalar, ortada editördeki program, sağda register'lar ve son atılan adım.">
</picture>

Site: <https://natozenbilek.github.io/workbench86/>. Adım adım anlatım (slaytlar): <https://natozenbilek.github.io/workbench86/howto/?lang=tr>.

Labda programlar Merlin için, yani kartla birlikte gelen assembler için yazılır. `INCLUDE PATCALLS.INC` ile yazılmış bir Merlin programı burada da değişmeden assemble olur. Simülatörün çalıştırdığı byte'lar, karta gönderilen byte'ların aynısıdır. Bu README 24 Aralık 2026 sürümünü anlatıyor.

## Hızlı başlangıç

1. <https://natozenbilek.github.io/workbench86/> adresini Chrome ya da Edge'de açın. Kurulacak bir şey yok. Simülatör her tarayıcıda çalışır. Karta yüklemek için Chrome ya da Edge kullanın (bkz. [Karta yükleme](#karta-yükleme)).
2. Soldaki dosya listesinin (Explorer) üstündeki **New**'e basın. Bir ad yazın, örneğin `toplam`, ve Enter'a basın. `toplam.asm` dosyası şu satırlarla açılır:

   ```asm
   ; toplam
           ORG     0100H
           INCLUDE PATCALLS.INC
   ```

   `ORG 0100H` ilk komutu 0100H offset'ine koyar. `INCLUDE PATCALLS.INC` Merlin'e kartın portlarının ve INT 28H çağrılarının adlarını verir; aşağıdaki `EXIT` bunlardan biridir. workbench86 bu adları zaten bilir; satır, aynı dosya Merlin'de de çalışsın diye durur.
3. Bu satırların altına programın geri kalanını yazın:

   ```asm
           MOV     AL,5        ; AL = 5
           MOV     BL,3        ; BL = 3
           ADD     AL,BL       ; AL = AL + BL = 8
           MOV     AH,EXIT     ; AH = 4: EXIT çağrısı
           INT     28H         ; monitörü çağır: program biter
   ```

   Son iki satır programı bitirir. Kartta DOS yok, bu yüzden `INT 21H` orada çalışmaz. Kartın servisleri, kartın ROM'unda duran küçük bir program olan monitörden `INT 28H` ile gelir. Hangi servisin istendiğini AH'deki numara söyler. EXIT'in numarası 4'tür. Bütün çağrılar kılavuzun [PAT monitör çağrıları (INT 28H)](docs/manual.tr.md#pat-monitör-çağrıları-int-28h) bölümünde.
4. `Ctrl+Enter`'a (Mac'te `Cmd+Enter` de olur) ya da sağdaki Debug panelinin üstündeki **▶ Assemble**'a basın. Program assemble edilir ve simülatöre yüklenir. Bir satırda hata varsa satırın numarası kırmızı olur. Mesaj editörün üstünde ve sayfanın en altındaki durum çubuğunda görünür.
5. **Step**'e (Assemble'ın yanındaki düğmelerden) bir kez basın. Simülatör tek bir komutu, `MOV AL,5`'i çalıştırır. Debug panelinin en üstündeki **Current instruction** kutusu komutu ve neyi değiştirdiğini gösterir: AL artık 05. **Step**'e dört kez daha basın. `ADD AL,BL`'den sonra AL 08 olur. `INT 28H`'den sonra program durur. Durum çubuğunun solundaki etikette HALTED, durum çubuğunda `HALT. 5 instr.` yazar. **General purpose registers** kutusunda AX şimdi 0408'dir: AH, `MOV AH,EXIT`'ten gelen 04; AL ise 08.
6. Son adımı geri almak için **← Back**'e basın. Onu yeniden yapmak için **Fwd →**'ye basın. Register'lar, bellek, portlar ve çevre birimlerinin durumu birlikte geri ve ileri gider.
7. **Reset**'e basın. Reset programı yeniden assemble eder ve ilk satırından başlatır. Şimdi **Run**'a basın: program durmadan çalışır. **Pause** Run'ı durdurur. Hız, bu düğmelerin sağındaki listededir. Oradaki Hz, saniyedeki komut sayısı demektir: varsayılan 20 Hz, saniyede yaklaşık 20 komut çalıştırır. Run'dan sonra **← Back**, Run'ın başladığı yere döner.
8. Daha uzun bir program denemek için Explorer'da `demos` klasörünü açıp `fibonacci.asm`'ye tıklayın. Bir örnek, açılır açılmaz assemble edilir.

[Kılavuz](docs/manual.tr.md) buradan devam eder: [Breakpoint'ler](docs/manual.tr.md#breakpointler), [Tarayıcıda saklanan dosyalar](docs/manual.tr.md#tarayıcıda-saklanan-dosyalar) ve [Donanım köprüsü](docs/manual.tr.md#donanım-köprüsü). [Laboratuvar notu](docs/lab-hizli-kullanim.md) aynı konuları kısaca anlatır.

## Karta yükleme

Karta yüklemek için Chrome ya da Edge kullanın. Yükleme için WebSerial gerekir: bir web sayfasının seri portu kullanmasını sağlayan tarayıcı özelliği. WebSerial olmayan bir tarayıcıda **Device** ve **Upload and Run** düğmeleri gri kalır.

1. Kartı bilgisayara USB-RS232 çeviriciyle bağlayın. Çeviricinin sürücüsü kurulu olmalı.
2. Üst çubuktaki **Device**'a basın ve tarayıcının listesinden çeviricinin portunu seçin. Editörün altında bir terminal açılır. Kart bağlıyken Debug paneli kilitlenir, çünkü kart register'larını ve belleğini sayfaya göndermez.
3. Karttaki **PAT RESET**'e basın ve terminalde yeni bir `PAT:` satırı bekleyin. `PAT:` monitörün istemidir. Monitör, kartın ROM'undaki küçük programdır, bir ekran değildir. İstemi, monitörün komut beklediğini gösterir.
4. **Upload and Run**'a basın. Sayfa editördeki kodu assemble eder ve byte'ları monitörün `C` (change memory, belleği değiştir) komutuyla kartın belleğine yazar. Sonra programı `G` (Go, çalıştır) komutuyla başlatır. EXIT ile biten bir programdan sonra terminalde `=== SUCCESS ===` görünür.

Her yüklemeden önce PAT RESET'e basın. Gerisi laboratuvar notunda ve [donanım rehberinde](docs/hardware-guide.md) (İngilizce): terminaldeki her mesajın anlamı, hata kodları ve kart cevap vermezse yapılacaklar.

## Kendi bilgisayarınızda çalıştırma

Lab için buna gerek yok: canlı sitede her şey var. Kendi kopyanızı çalıştırmak için git ve Python 3 gerekir:

```bash
git clone https://github.com/natozenbilek/workbench86.git
cd workbench86
python3 -m http.server 8000
```

Sonra <http://localhost:8000> adresini Chrome ya da Edge'de açın. Başka bir statik web sunucusu da olur.

`index.html` dosyasını çift tıklayarak açmayın. Adres o zaman `file://` ile başlar ve iki şey çalışmaz. Tarayıcı sayfanın örnekleri yüklemesine izin vermez, bu yüzden Explorer'daki dört örnek klasörü (`assignments`, `demos`, `hardware` ve `scripts`) boş kalır; yalnız `languages` altındaki yerleşik örnekler açılır. Karta yükleme de çalışmaz, çünkü WebSerial secure context ister: `https://` ile başlayan bir adresten ya da `localhost`'tan gelen bir sayfa.

Her adres kendi dosyalarını tutar. Canlı sitede açtığınız dosyalar `localhost`'ta görünmez, `localhost`'ta açtığınız dosyalar da canlı sitede görünmez.

## Belgeler

- [docs/lab-hizli-kullanim.md](docs/lab-hizli-kullanim.md): laba gelmeden önce okunacak kısa kılavuz.
- How to use sayfası: simülatörde çalışmaktan kartın hata kodlarına kadar 57 slayt, Türkçe ve İngilizce. Bir dersin ilk adımındaki Slaytlar bağlantısı onu açar; adresi <https://natozenbilek.github.io/workbench86/howto/?lang=tr>.
- [docs/manual.tr.md](docs/manual.tr.md): sayfanın yaptığı her şey ve nasıl yaptığı: dosyalar, editör, debugger ve adımları, portlar, yükleme, transpiler, notlandırıcı, kısayollar ve testler.
- [docs/hardware-guide.md](docs/hardware-guide.md): kartı bağlamak, yüklemek ve bir şey ters gidince yapılacaklar (İngilizce).
- [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md): açık kalanlar ve kartta henüz denenmemiş olanlar (İngilizce).
- [CHANGELOG.md](CHANGELOG.md): her sürümde ne değişti (İngilizce).
- [tests/README.md](tests/README.md) ve [grader/README.md](grader/README.md): testler ve hocanın bilgisayarında notlandırma (İngilizce).

## Katkı

Hata bildirimi ve pull request için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bakın. Güvenlik sorunlarını issue açarak değil, gizlice bildirin: [SECURITY.md](SECURITY.md).

## Teşekkür

workbench86, Hacettepe Üniversitesi Bilgisayar Mühendisliği Bölümü'nde okutulan BBM436 Mikroişlemciler Laboratuvarı dersi için yapıldı. Dersi veren Doç. Dr. Harun Artuner'e, problemi ortaya koyduğu ve çalışma boyunca yol gösterdiği için teşekkür ederim. Tasarım ve uygulama bana ait.

Programı çağrılarına, döngülerine ve işaretli bölgelerine göre adımlama fikri de, bir adımın net etkisi fikri de Cyrus Omar'ın (University of Michigan). `DAA`, `DAS`, `AAA` ve `AAS`'ın 80286 sonuçları, gerçek bir 80286'nın SingleStepTests kayıtlarıyla karşılaştırıldı.

Port haritası, INT 28H çağrı kümesi ve C komutu yükleme protokolü, kartın kendi ROM monitörünün davranışı gözlenerek çıkarıldı. Komut ve çevre birimi semantiği için Intel 8086 kullanıcı kılavuzu ile Intel 8256 MUART datasheet'i kaynak alındı.

## Lisans

Telif hakkı (C) 2025-2026 Nezih Arhan Tözenbilek. workbench86 özgür bir yazılımdır ve GNU Affero Genel Kamu Lisansı'nın yalnız 3. sürümüyle (AGPL-3.0-only) dağıtılır; bkz. [LICENSE](LICENSE). Herkese açık depodaki 17 Kasım 2026'ya kadarki bütün commit'ler MIT Lisansı ile yayımlandı ve onlar için bu lisans geçerliliğini koruyor. AGPL'nin izin vermediği kullanımlar için (örneğin kapalı kaynaklı bir ürün ya da hizmet) yazardan ticari lisans alınabilir: <https://github.com/natozenbilek>.

`fonts/` içindeki fontlar, Atkinson Hyperlegible Next ve JetBrains Mono, SIL Open Font License 1.1 ile lisanslıdır ve ayrılmış font adları (Reserved Font Name) yoktur; bkz. [fonts/FONTS.md](fonts/FONTS.md).

DIGIAC 2000'i LJ Technical Systems (LJ Create) üretir. workbench86 onlar tarafından yapılmadı, onaylanmadı ve desteklenmiyor; ürün adları yalnızca hangi eğitim setiyle çalıştığını söylemek için geçiyor.
