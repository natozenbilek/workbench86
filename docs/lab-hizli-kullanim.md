# workbench86: Labda Hızlı Kullanım (Microprocessors / BBM436)

workbench86 tek bir web sayfasıdır. Assembly programınızı orada yazar, assemble eder
(makine koduna çevirir), simülatörde çalıştırır ve gerçek karta yüklersiniz. Kurulacak
bir şey yok: DOSBox ya da başka bir program gerekmez. Karta bağlanmak için yalnız bir
USB-RS232 çevirici gerekir.

Çalışma iki adımdır:

- **(A)** Programı simülatörde yazın; **Step** ve **← Back** ile adım adım ilerleyip
  hatalarını ayıklayın.
- **(B)** Program simülatörde doğru çalışınca **Upload and Run** ile karta yükleyip
  çalıştırın.

Bağlantılar ve tarayıcı:

- **Site:** https://natozenbilek.github.io/workbench86/
- **Tarayıcı:** Simülatör (A) her tarayıcıda çalışır. Karta yüklemek (B) için
  **Chrome** ya da **Edge** kullanın. Yükleme için WebSerial gerekir. WebSerial,
  bir web sayfasının seri portu kullanmasını sağlayan tarayıcı özelliğidir. WebSerial
  olmayan bir tarayıcıda **Device** ve **Upload and Run** düğmeleri gri kalır.
- **Adım adım anlatım (57 slayt):** https://natozenbilek.github.io/workbench86/howto/?lang=tr
  Aynı anlatımın sayfa üzerinde yapılan hali derslerdir: üst çubuktaki ⋮ menüsünde
  **How to use**.

---

## A) Simülatörde çalışma (kart olmadan)

1. Siteyi açın. Labda karta da yükleyeceğiniz için Chrome ya da Edge kullanın.
2. Soldaki dosya listesinin (**Explorer**) üstündeki **New**'e basın, bir ad yazın
   (örneğin `toplam`) ve Enter'a basın. Uzantı yazmazsanız dosya `.asm` olur.
   `toplam.asm` şu satırlarla açılır:

   ```asm
   ; toplam
           ORG     0100H
           INCLUDE PATCALLS.INC
   ```

   `ORG 0100H` ilk komutu 0100H offset'ine koyar. `INCLUDE PATCALLS.INC`, kartla
   birlikte gelen assembler olan Merlin'e kartın portlarının ve INT 28H çağrılarının
   adlarını verir; aşağıdaki `EXIT` bunlardan biridir. workbench86 bu adları zaten
   bilir; satır, aynı dosya Merlin'de de çalışsın diye durur.
3. Bu satırların altına programın geri kalanını yazın:

   ```asm
           MOV     AL,5        ; AL = 5
           MOV     BL,3        ; BL = 3
           ADD     AL,BL       ; AL = AL + BL = 8
           MOV     AH,EXIT     ; AH = 4: EXIT çağrısı
           INT     28H         ; monitörü çağır: program biter
   ```

   Son iki satır programı bitirir. Kartta DOS yok, bu yüzden `INT 21H` orada
   çalışmaz. Kartın servisleri, kartın ROM'unda duran küçük bir program olan
   monitörden `INT 28H` ile gelir. Hangi servisin istendiğini AH'deki numara söyler;
   EXIT'in numarası 4'tür. Bütün çağrılar kılavuzun
   [PAT monitör çağrıları (INT 28H)](manual.tr.md#pat-monitör-çağrıları-int-28h)
   bölümünde.
4. **Ctrl+Enter**'a (Mac'te **Cmd+Enter** de olur) ya da sağdaki Debug panelinin
   üstündeki **▶ Assemble**'a basın. Program assemble edilir ve simülatöre yüklenir.
   Hatalı bir satırın numarası kırmızı olur; mesaj editörün üstündeki şeritte ve en
   alttaki durum çubuğunda görünür. Editör sekmelerinin sağındaki düğme hata sayısını
   gösterir ve **Problems** listesini açar. Listede bir hataya tıklayınca imleç o
   satıra gider.
5. Debug panelindeki kutular register'ları, bayrakları (FLAGS), belleği (Memory),
   yığını (Stack) ve I/O'yu gösterir. Kapalı bir kutuyu başlığına tıklayarak açın;
   tarayıcı hangi kutuları açtığınızı hatırlar.
6. **Step** (Assemble'ın yanındaki düğmelerden biri) tek bir komut çalıştırır. Bir kez
   basın: `MOV AL,5` çalışır. Debug panelinin en üstündeki **Current instruction**
   kutusu komutu ve neyi değiştirdiğini gösterir: AL artık 05. Step'e dört kez daha basın. `ADD AL,BL`'den sonra AL 08 olur.
   `INT 28H`'den sonra program durur: durum çubuğunun solundaki etikette **HALTED**,
   yanında `HALT. 5 instr.` yazar. **General purpose registers** kutusunda AX 0408
   gösterir: AH, `MOV AH,EXIT`'ten gelen 04; AL ise 08.
7. **← Back** son adımı geri alır. **Fwd →** geri alınan adımı yeniden yapar.
   Register'lar, bellek, portlar ve çevre birimlerinin durumu birlikte geri ve ileri
   gider.
8. **Reset** programı yeniden assemble eder ve ilk satırından başlatır. **Run**
   programı durmadan çalıştırır, **Pause** durdurur. Hız, bu düğmelerin sağındaki
   listededir. Oradaki Hz, saniyedeki komut sayısıdır: varsayılan 20 Hz, saniyede
   yaklaşık 20 komut çalıştırır. **Max** çok daha hızlıdır. Run'dan sonra **← Back**,
   Run'ın başladığı yere döner, çünkü Run'ın içindeki komutlar tek tek kaydedilmez.
9. **Breakpoint**, Run'ın durduğu satırdır. Koymak için satırın numarasına tıklayın ya
   da imleç o satırdayken **F9**'a basın (Mac'te **Fn+F9**). Aynı tıklama ya da F9 onu
   kaldırır. Run o satıra gelince, satırdaki komutu çalıştırmadan durur ve durum
   çubuğunda `Breakpoint: line n` yazar. Oradan Step ya da Run ile devam edin.

MUART timer'ını ya da `WTNMS`'yi kullanan programlar 20 Hz'de çok yavaş ilerler. MUART,
kartın portlarını ve zamanlayıcılarını (timer) tutan Intel 8256 yongasıdır. Simülatörde
MUART timer'ı zamanı değil, çalışan komutları sayar (her 50 komutta bir tık). `WTNMS`,
monitörün BX milisaniye bekleyen çağrısıdır. Simülatörde de BX milisaniye gerçek zamanla
bekler, ama aradaki komutlar seçili hızda çalışır. Bu yüzden ikisinden birini kullanan
bir program 20 Hz'de dakikalar sürebilir. Run'dan önce hız listesinden **Max**'ı seçin.
Böyle bir programı Max'ın altında çalıştırırsanız durum çubuğu bunu hatırlatır.

Bütün hata ayıklamayı burada, simülatörde yapın. Kart bağlıyken Debug paneli kartta
olanı göstermez (aşağıda "Kart modu").

Hazır örnekler Explorer'daki klasörlerde durur: `assignments` (lab ödevleri), `demos`,
`hardware` ve `scripts`. Bir örneğe tıklayınca örnek açılır ve kendiliğinden assemble
edilir.

---

## Dosyalarınız nerede durur

- New ile açtığınız dosyalar Explorer'daki **My files** klasöründe durur. My files ve
  açık sekmeler bu tarayıcıda kendiliğinden kaydedilir; basılacak bir kaydet düğmesi
  yok. Sayfa yenilense, tarayıcı kapanıp açılsa da geri gelirler.
- Bir örneği değiştirmeye başlayınca sayfa onu My files'a kopyalar; örnek dosyanın
  kendisi değişmez.
- Dosyalar yalnız o bilgisayardaki o tarayıcıda durur: başka bir bilgisayarda ya da
  başka bir tarayıcıda yoktur. Safari, workbench86'yı açmadığınız yedi Safari kullanım
  gününden sonra dosyaları siler.
- Ortak bir bilgisayar kullanıyorsanız aynı tarayıcıyı açan bir sonraki kişi
  dosyalarınızı görür: çıkmadan önce gerekenleri indirin, gerisini My files'tan silin.
- Yedek almak için açık dosyayı Explorer'daki **Download** ile (kısayol: **Ctrl+S**,
  Mac'te **Cmd+S**), hepsini de My files satırındaki zip düğmesinden
  **Download all as zip** ile indirin. Bu her tarayıcıda çalışır.
- Kendi bilgisayarınızda Chrome ya da Edge kullanıyorsanız My files'ı bilgisayarınızdaki
  bir klasöre bağlayabilirsiniz: Explorer'a sağ tıklayıp
  **Use a folder on this computer…**'ı seçin ya da My files satırının üzerine gelince
  çıkan klasör düğmesine basın. Dosyalar o zaman diskte, sıradan dosyalar olarak durur.
  Bir değişiklik, **Ctrl+S** ile klasöre kaydedene kadar yalnız tarayıcıda durur;
  sekmedeki nokta dosyanın henüz kaydedilmediğini gösterir. Firefox ve Safari'de klasöre
  bağlama yok.
- My files'ta klasör de açabilirsiniz: My files'a ya da Explorer'ın boş yerine sağ tıklayıp
  **New folder**'ı seçin, ya da New veya Rename kutusuna yol yazın: `lab3/odev1`, `lab3`
  klasörünü ve içinde `odev1.asm`'yi açar. Klasörünüz olunca dosyaları fareyle bir klasörün
  üstüne sürükleyerek de taşıyabilirsiniz. İçinde dosya olan bir klasörü silerken sayfa önce
  sorar ve dosyaları zip olarak indirmenizi önerir.
- Editörün üstünde `Files cannot be kept in this browser` yazıyorsa tarayıcı sayfanın dosya
  saklamasına izin vermiyor (ör. site verileri engelli). Sayfa yine çalışır ama
  yenilenince her şey gider; işinizi indirin.
  `Your saved files have not loaded yet` yazıyorsa tarayıcının deposu geç cevap veriyor;
  dosyalarınız gelince My files'a kendiliğinden döner.

---

## B) Gerçek PAT kartına yükleme (Chrome ya da Edge ile)

1. Kartı bilgisayara **USB-RS232 çevirici** ile bağlayın. Çeviricinin sürücüsü
   kurulu olmalı; değilse bilgisayar portu görmez.
2. Üst çubuktaki **Device** düğmesine basın, açılan listeden çeviricinin portunu seçin ve
   izin verin. Bağlanınca editörün altında terminal açılır ve Debug paneli kilitlenir
   (aşağıda "Kart modu").
3. Karttaki **PAT RESET**'e basın. Terminalde yeni bir `PAT:` satırı görünür. `PAT:`,
   monitörün istemidir. Monitör kartın ROM'unda duran küçük bir programdır, bir ekran
   değildir. `PAT:` görününce monitör komut bekliyor demektir.
4. **Upload and Run**'a basın. Sayfa editördeki kodu kendisi assemble eder; önce
   Assemble'a basmanız gerekmez. Assemble hatası varsa karta hiçbir şey gitmez, hata
   durum çubuğunda görünür. Hata yoksa sayfa byte'ları monitörün `C` komutuyla
   (change memory: belleği değiştir) karta tek tek yazar, sonra programı `G` komutuyla
   (Go: çalıştır) başlatır. Terminalde `TX:` ile başlayan satırlar, sayfanın karta
   gönderdiği komutlardır. Yükleme sürerken düğmede `Uploading 12/142` gibi bir sayaç
   görünür.
5. Sonuç terminalde görünür:
   - `=== SUCCESS ===`: program EXIT ile bitti ve monitöre döndü. A bölümündeki toplama
     programı böyle biter.
   - `--- Program is running on the board. Press PAT RESET before the next upload.`:
     program 8 saniye içinde monitöre dönmedi; kartta çalışmaya devam ediyor. Döngüyle
     biten LED ve motor programları böyle biter; sonucu kartın üstünde izleyin. Monitör
     EXIT'te MUART portlarını sıfırlar ve LED'ler söner. Bu yüzden LED'leri yanık tutan
     programlar döngüyle biter. Onları PAT RESET ile durdurun.
   - `=== FAILED: the board reported ERROR ... ===`: kart `G`'den sonra bir `ERROR`
     satırı yazdı. Ne yapacağınız aşağıda, "Takılırsanız" bölümünde.

---

## Her yüklemeden önce PAT RESET

- Her **Upload and Run**'dan önce karttaki **PAT RESET**'e basın ve terminalde yeni bir
  `PAT:` görün.
- Ekranda daha önceden kalmış bir `PAT:` olması kartın hazır olduğunu göstermez.
- Döngüyle biten bir programdan sonra (örneğin `HERE: JMP HERE` ile biten LED
  programları) kart o programı çalıştırmaya devam eder ve sayfayı duymaz. Yeni
  yüklemeden önce PAT RESET'e basın.
- Kart cevap vermezse sayfa terminale `[WARN] No PAT: prompt.` yazar ve karta başka bir
  şey göndermez. PAT RESET'e basıp tekrar deneyin.

---

## Kart modu: Debug paneli kilitli

Kart bağlıyken Debug paneli kilitlenir. Panelin üstünde **Board connected** yazan bir şerit
çıkar. Step, ← Back, Fwd →, Step'in yanındaki **▾**, Run, Reset ve hız seçimi kapanır.
Durum çubuğunun solundaki etiket **BOARD** olur; yükleme sırasında **UPLOADING**, program
kartta çalışırken **BOARD RUNNING** yazar.

Bu bir hata değil. Program kartın işlemcisinde çalışır ve kart sayfaya register ya da
bellek durumu göndermez. Bu yüzden panel kartta olanı göstermez. Editör, Assemble ve
Explorer kilitli değildir.

Simülatöre dönmek için iki yol var:

- **Disconnect**'e (bağlıyken Device düğmesi) basıp bağlantıyı kesin, ya da
- şeritteki **Simulate anyway** düğmesine basın. Bağlantı açık kalır; bir sonraki
  Upload paneli yeniden kilitler.

---

## Kartta farklı olanlar

Simülatörde doğru çalışan bir program kartta şu iki noktada farklı davranabilir.
Ayrıntılar kılavuzun [Kart notları](manual.tr.md#kart-notları) bölümünde.

- **Yığın başka yerde.** Simülatör Assemble'dan sonra SS'yi 0080'e, SP'yi FFF0'a
  ayarlar. Kartta ölçülen değerler: CS = DS = 0080, ama SS = 0F80 ve SP = 0800.
  `PUSH`, `CALL` ya da yığında BP ile değişken kullanan bir program, SS ve SP'yi
  kendisi yüklemelidir. SS'ye sayı doğrudan yazılamaz, bir register üzerinden
  yüklenir. Bunlar kartın kendi değerleri olduğu için program sonra ikisinde de aynı
  çalışır:

  ```asm
          MOV     AX,0F80H
          MOV     SS,AX
          MOV     SP,0800H
  ```
- **`INT 28H` register'ları değiştirebilir,** özellikle DX'i. Çağrıdan sonra lazım
  olan bir register'ı çağrıdan önce saklayın, örneğin çağrıdan önce `PUSH DX`, sonra
  `POP DX` ile.

---

## Büyük adımlar (▾)

Step'in yanındaki **▾** daha büyük adımların menüsünü açar. Menüde beş madde var,
aşağıda tek tek anlatılıyor. Step over, Step out, Next iteration ve To the loop's end
tek bir adım sayılır: tek bir **← Back** onu bütün olarak geri alır. Back out ise
yalnız geri gider. Hız ayarı ne olursa olsun tam hızda çalışırlar; breakpoint'te, `HLT`'de
ve Pause'da dururlar. Ayrıntılar kılavuzun
[Çalıştırma düğmeleri](manual.tr.md#çalıştırma-düğmeleri) bölümünde.

Yordamlar (`CALL`) için:

- **Step over** (`F10`): sıradaki satırdaki `CALL`'u, yordam dönene kadar çalıştırır ve
  `CALL`'dan sonraki satırda durur. Örneğin `CALL DELAY` satırında DELAY'in tamamını
  tek adımda çalıştırır. `CALL` olmayan bir satırda Step gibidir.
- **Step out** (`Shift+F11`): Step ile girdiğiniz yordamı, dönene kadar çalıştırır.
- **Back out**: Step ile girdiğiniz `CALL`'dan önceki ana döner. **Fwd →** adımları
  yeniden tek tek getirir.
- Yordam çağrıldığı yere dönmezse Step over ve Step out gittiği yerde durur, durum
  çubuğu da nedenini yazar. En sık neden `POP`'suz kalmış bir `PUSH`'tur.

Mac'te `F10` ve `F11` tuşlarına `Fn` ile basılır.

Döngüler için:

- Döngü, programın geri sıçrayarak tekrar ettiği satırlardır. Geri giden bir koşullu
  sıçrama, `JMP`, `LOOP` ya da `JCXZ` döngü kurar. Assemble'dan sonra, sıradaki satırı
  içine alan döngünün satır numaralarının yanında yeşil bir çizgi görünür.
- **Next iteration** döngüyü bir tur, **To the loop's end** sonuna kadar çalıştırır.
  Örneğin `CX` = 3 iken `DELY: LOOP DELY` satırında Next iteration `CX`'i 2 yapar;
  To the loop's end döngüyü `CX` 0 olana kadar çalıştırır ve sonraki satırda durur.
- Bir tuşu ya da bir algılayıcıyı bekleyen döngüde To the loop's end 5.000.000 komuttan
  sonra durur; döngü bir port okuyorsa durum çubuğu o portu söyler. `HERE: JMP HERE`
  gibi çıkışı olmayan bir döngüde To the loop's end bunu hemen söyler.

Kendi adımlarınız için (bölgeler):

- Yorumu `;@step` olan satırdan yorumu `;@end` olan satıra kadarki satırlar bir
  bölgedir. Program oraya gelince **Step** bölgeyi tek adımda çalıştırır. İşaretler
  yorum olduğu için Merlin dosyayı aynı şekilde assemble eder.
- Bölgenin içine bakmak için satırlarından birine breakpoint koyun.
- `;@step changes AX DS:1000H..1001H` bölgenin neyi değiştirebileceğini yazar. Bölge
  başka bir şeyi de değiştirirse durum çubuğu onu söyler.

---

## Takılırsanız

- Terminalde `PAT:` çıkmıyor → kart monitörde değil. Karttaki **PAT RESET**'e tekrar
  basın.
- **Device** düğmesi gri, basılmıyor → tarayıcıda WebSerial yok. Sayfayı Chrome ya da
  Edge'de açın.
- **Device**'a basınca açılan listede port yok → çeviricinin sürücüsü eksik ya da
  çevirici takılı değil. Port PuTTY gibi başka bir programda açıksa o programı kapatın.
- Assemble hatası → kırmızı numaralı satırı ve mesajı okuyun; çoğu hata yanlış operand
  ya da tanımsız etikettir. Upload sırasında da aynı hata çıkar
  (`Error A02: Upload cancelled. Fix the assembler errors first:`) ve karta bir şey gitmez.
  Editörün altında Problems sekmesi açılır: her hata bir satırdır, birine tıklayınca imleç
  o satıra gider.
- **Seri port hatası:**
  - `Warning W01 ... Still listening.` → bir şey yapmanız gerekmez.
    Bazı çeviriciler PAT RESET sırasında bu hatayı üretir; sayfa dinlemeye devam eder.
  - `Error C04: Board link lost ...` → bağlantı koptu. Kabloyu ve
    çeviriciyi kontrol edin, **Device**'a tekrar basıp portu seçin, sonra PAT RESET.
  - `Error C01: Could not open the serial port.` → port başka bir yerde açık. Diğer workbench86
    sekmelerini ve PuTTY gibi programları kapatın, çeviriciyi çıkarıp takın, **Device**'a
    tekrar basın. Linux'ta portu başka bir şey kullanmıyorsa kullanıcınız `dialout`
    grubunda değildir (Arch'ta `uucp`): `sudo usermod -aG dialout $USER` yazın, oturumu
    kapatıp yeniden açın.
  - `Warning W03: This USB adapter has a Prolific PL2303 chip.` → yalnızca Windows'ta, seçtiğiniz
    çeviricide Prolific çipi varsa, port açılmadan önce bir kez çıkar. Sayfa portu yine de açar:
    çip orijinalse ya da eski sürücü kuruluysa bağlantı kurulur, bir şey yapmanız gerekmez.
    Ardından C07 gelirse bir alttaki adımlara bakın.
  - `Error C07: Could not open the USB adapter (Prolific PL2303 chip).` → çeviricide taklit
    Prolific PL2303 çipi var ve Windows'un yeni Prolific sürücüsü bu çipi çalıştırmıyor. Aygıt
    Yöneticisi'nde "THIS IS NOT PROLIFIC" ya da Kod 10 görünür. Çözüm: Aygıt Yöneticisi'nde
    cihazı sürücüsüyle birlikte kaldırın ("Bu aygıtın sürücü yazılımını silmeye çalış"),
    sonra eski bir Prolific sürücüsü kurun. Prolific bu eski sürücüleri artık dağıtmıyor;
    sınıfın kullandığı kopyalar ve dosyaların doğrulanması donanım rehberinin (İngilizce)
    [Prolific bölümünde](hardware-guide.md#prolific-pl2303-adapters-on-windows-error-c07).
    Önce 3.8.38.2 sürücü paketini deneyin: `.cab` dosyasındaki dört dosyayı bir klasöre
    çıkarın, Sürücüyü güncelleştir → Sürücüler için bilgisayarıma gözat → listeden seçmeme
    izin ver → Disketi Var ile o klasörü seçin. Paket
    Microsoft imzalı, Windows kurmadan önce imzayı kendisi kontrol eder. Hala "THIS IS NOT
    PROLIFIC" görünürse 3.3.2.105 kurulum dosyası işe yarıyor, ama dijital imzası yok, kaynağı
    doğrulanamıyor; kurmak sizin kararınız. FTDI, CH340 ya da CP2102 çipli bir çeviricide bu
    sorun yok.
  - `Error C05: Serial write error` → **Disconnect**, sonra **Device** ile yeniden bağlanın,
    sonra PAT RESET'e basın.
- `Error U04` (`[ABORT] The board left change-memory mode`) → yükleme sürerken PAT RESET'e basıldı ya
  da kart hata verdi. `G` gönderilmedi. PAT RESET'e basın, yeni `PAT:` gelince tekrar Upload.
- `ERROR 33 : Uninitialized Interrupt Vector` → program kartta tanımlı olmayan bir kesmeye gitti.
  Kartta DOS ve BIOS yok: `INT 21H` ya da `INT 10H` yerine monitörün servisleri `INT 28H` ile
  çağrılır; program `MOV AH,EXIT` (yani `MOV AH,4`) ve `INT 28H` ile biter. `INT 40H` de
  yanlış: PATCALLS.INC'deki `USER` adı ondalık 40'tır, yani 28H. `INT USER` ile `INT 28H`
  aynı komuttur; `INT 40H` başka bir interrupt'tır. Kesmeli programlarda vektörü `STI`'dan
  ve MUART'ta kesmeyi açmadan önce yazın.
- `ERROR 30 : Invalid Opcode Exception` → işlemci kod olmayan bir adrese gitti. Terminaldeki
  `TX: C 0080:xxxx` adresi ORG'unuzla aynı olmalı. Programınız kesme vektörü kuruyorsa
  vektörün gösterdiği adreste gerçekten kod olmalı.

## Hata kodları

Sayfa algılayabildiği her hatada kısa bir kod yazar: terminalde `[Error U01] ...`,
alttaki durum çubuğunda `Error U01: ...`. Uyarılar `Warning W01` diye geçer. Harf olduğu
için kartın kendi `ERROR 30` satırıyla karışmaz. Bir sorun olduğunda GitHub'da bir issue
açın (https://github.com/natozenbilek/workbench86/issues): hata kodunu yazın, terminaldeki
**Copy** ile aldığınız kaydı da ekleyin. Copy kaydın başına sürümün tarihini, tarayıcıyı, son kodu ve
son yüklemeyi de ekler. Terminal kapalıysa bir kod gelince kendiliğinden açılır. U05 ve A02
açmaz: U05, Disconnect'e sizin basmanızdan sonra gelir; A02 terminal yerine Problems
sekmesini açar. Durum çubuğunun solundaki terminal düğmesi de terminali açıp kapatır.

| Kod | Ne oldu | Ne yapmalı |
|---|---|---|
| C01 | Port açılamadı, başka bir sekme ya da program kullanıyor | Diğer workbench86 sekmelerini ve PuTTY gibi programları kapatın, çeviriciyi çıkarıp takın, Device'a basın. Linux'ta portu başka bir şey kullanmıyorsa: `sudo usermod -aG dialout $USER`, sonra oturumu kapatıp açın |
| C02 | Port önceki bağlantıdan açık kalmış | Çeviriciyi çıkarıp takın, Device'a basın |
| C03 | Port açılırken başka bir hata | Çeviriciyi çıkarıp takın, Device'a basın |
| C04 | Kartla bağlantı koptu | Kabloyu kontrol edin, Device'a basın, sonra PAT RESET |
| C05 | Porta yazılamadı | Disconnect'e, sonra Device'a, sonra PAT RESET'e basın |
| C06 | Kart bağlı değil | Device'a basın |
| C07 | Windows, Prolific PL2303 çipli çeviriciyi açamadı; sebep çoğunlukla sürücü | Eski Prolific sürücüsünü kurun (yukarıda, önce 3.8.38.2 paketi) ya da FTDI, CH340, CP2102 çipli bir çevirici kullanın |
| U01 | Kart cevap vermedi; büyük ihtimalle önceki program hala çalışıyor | PAT RESET'e basın, `PAT:` gelince tekrar Upload. PAT RESET'ten sonra `PAT:` yerine `[00]` geliyor ve status LED'i yanık kalıyorsa kart takılmıştır: başka bir karta geçin |
| U02 | `C` komutuna cevap gelmedi | PAT RESET'e basıp tekrar deneyin; tekrarlarsa Copy ile aldığınız kayıtla GitHub'da issue açın |
| U03 | Bir blok yazıldıktan sonra `PAT:` gelmedi | PAT RESET'e basıp tekrar deneyin |
| U04 | Yükleme sürerken kart yazma modundan çıktı (PAT RESET'e basıldı ya da hata); `G` gönderilmedi | PAT RESET'e basın, `PAT:` gelince tekrar Upload |
| U05 | Yükleme sırasında bağlantı kapandı | Device ile yeniden bağlanın, tekrar Upload |
| U06 | Başka bir iş sürüyor: bir yükleme ya da terminaldeki **G** veya **T** düğmesinin gönderdiği komut | Bitmesini bekleyin |
| U09 | Beklenmeyen durum | Copy ile aldığınız kayıtla GitHub'da issue açın |
| A01 | Açık sekme `.asm` değil | Kod C, Python gibi bir dildeyse onu assembly'ye çeviren **Translate to ASM**'e basın; sonra `.asm` sekmesini açın |
| A02 | Kod assemble olmuyor, karta bir şey gitmedi | Assemble hatalarını düzeltin |
| A03 | Program boş | Bir program yazın ya da açın |
| B01 | Kart `G`'den sonra `ERROR` yazdı (ör. `ERROR 30 : Invalid Opcode Exception`, `ERROR 33 : Uninitialized Interrupt Vector`) | `TX: C 0080:xxxx` adresinin ORG'unuzla aynı olup olmadığına bakın; kesme vektörü kuruyorsanız vektörün gösterdiği adreste kod olmalı |
| W01 | Seri hatta bozulma (Break, Framing vb.), sayfa dinlemeye devam ediyor | Genelde bir şey yapmanız gerekmez; bazı çeviriciler PAT RESET'te bunu üretir. Sürekli tekrarlarsa kabloya bakın |
| W02 | Yüklemede bazı byte'lara karttan cevap gelmedi | Program tuhaf davranırsa PAT RESET'e basıp tekrar Upload |
| W03 | Windows'ta seçilen çeviricide Prolific PL2303 çipi var; taklitleri yeni sürücüyle açılmaz. Sayfa portu yine de açar | Bağlanırsa bir şey yapmanız gerekmez; ardından C07 gelirse yukarıdaki adımlara bakın |

---

## Donanım örnekleri ve bilinen sınırlar

- **Yükleme adresi:** Program kendi `ORG` adresine yüklenir ve oradan çalıştırılır.
  Komutlar segmenti de yazar: `ORG 0500H` için terminalde `TX: C 0080:0500` ve
  `TX: G 0080:0500` görünür. Kartta çalıştığı görülen yükleme `ORG 0100H` ile yapıldı
  (`C 0080:0100` ve `G 0080:0100`); `0100` dışındaki bir ORG ile yükleme kartta henüz
  denenmedi.
- **Çoklu-`ORG` programları** (ör. pa27, pa29): her `ORG` bloğu ayrı bir `C 0080:...` ile
  yüklenir; aralardaki boş bölge gönderilmez. Bu da kartta henüz denenmedi.
- **T düğmesi:** Terminaldeki **T**, son yüklenen programın ORG'una `T 0080:xxxx`
  gönderir. Bu biçim kartta henüz denenmedi.
- **Organ/piyano:** `assignments/pa24-organ-keypad.asm` dosyasında 1..8 tuşları
  do'dan bir üst do'ya kadar gamı çalar, 0 tuşu programı bitirir. Simülatörde tuşlar PC
  klavyesinden gelir; orada hızı **Max** yapın, yoksa tek bir nota çok uzun sürer.
  Simülatör her tuşta aynı sesi verir; gerçek perdeler ancak kartta duyulur, ama bu
  örnek orada henüz denenmedi.
- **Keypad ve 7-seg display (gerçek kart):** Kartın keypad ve display denetleyicisinin
  adresi bilinmiyor, bu yüzden workbench86 onları kartta kullanmanın hazır bir yolunu
  vermiyor; `scripts/` klasöründe birkaç deneme (probe) programı var. Simülatörde keypad
  PC klavyesidir (ya da Debug panelindeki Keypad kutusu; program tuşları INT 28H `GETIN` ile
  okur), display de INT 28H metin çıktısıdır (PAT Display kutusu). Kart bilgisayara
  bağlıyken `INT 28H` `WRCHAR` metni 7-seg ekrana değil, sayfadaki terminale gider.
- **Canlı port aktarımı yok:** Simülatör çalışırken portlar gerçek karta
  yansıtılmaz. Desteklenen yol, programı karta yükleyip orada çalıştırmaktır.
